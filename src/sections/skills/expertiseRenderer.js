import observeSize from '../../hooks/observeSize';
import { REVISION, WebGLRenderer } from 'three';
import { createExpertiseAssets, createExpertiseScene } from './expertiseScenes';
import { frameCamera } from './dioramaKit';
import { automaticMotion, shouldRenderExpertise } from './expertiseMotion';

// One transparent scissor surface inside the same Reveal transform as the cards.
export function mountExpertise(host, surface, lab) {
  const setupStart = process.env.NODE_ENV !== 'production' ? performance.now() : 0;
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return () => {};
  }
  renderer.debug.onShaderError = () => { throw new Error('Miniature shader unavailable'); };
  surface.style.visibility = '';
  const assets = createExpertiseAssets();
  if (process.env.NODE_ENV !== 'production') surface.dataset.engine = `three.js r${REVISION}`;
  const cards = Array.from(host.querySelectorAll('[data-miniature]'), slot => ({
    slot, card: slot.closest('li'), ...createExpertiseScene(slot.dataset.miniature, assets),
    visible: false, hover: false, amount: 0, x: 0, y: 0, tx: 0, ty: 0, t: 0,
  }));
  const lookup = new Map(cards.map(card => [card.slot, card]));
  if (process.env.NODE_ENV !== 'production') surface.dataset.setupMs = (performance.now() - setupStart).toFixed(1);
  const compact = window.matchMedia('(hover: none), (pointer: coarse)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let density;
  let lastPointer = '';
  let scheduled = 0;
  let lost = false;
  let dirty = true;
  let dimensionsDirty = true;
  let painted = false;
  let last = 0;
  let rendered = 0;
  let disposed = false;
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;
  const isAutomatic = () => lab ? lab.pose().play : automaticMotion(compact.matches, lastPointer);
  const motionAt = (id, time) => {
    if (id !== 'web' && id !== 'deployment') return .74;
    const phase = (time % 5.5) / 5.5;
    return .06 + .91 * Math.sin(phase * Math.PI) ** 4;
  };
  const canDraw = item => shouldRenderExpertise({
    visible: item.visible, hidden: document.hidden, lost, reduced: reduced.matches, dirty,
    automatic: isAutomatic(), engaged: item.hover,
    moving: item.amount > .005 || Math.abs(item.x) > .005 || Math.abs(item.y) > .005,
  });
  function wake() {
    if (!scheduled && !disposed && needsFrame()) scheduled = requestAnimationFrame(frame);
  }
  // If the last slot left, clear the old bitmap and change the fallback in
  // that same frame (not in the observer callback before the clear).
  const needsFrame = () => !document.hidden && !lost && (cards.some(canDraw) || (dirty && painted));
  function suspend() {
    cancelAnimationFrame(scheduled);
    scheduled = 0;
    last = 0;
  }
  function refresh() {
    dirty = true;
    wake();
  }
  lab?.bind(refresh);
  function measure() {
    const bounds = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const dpr = Math.min(window.devicePixelRatio || 1, compact.matches ? 1.15 : 1.45, Math.sqrt(800000 / (w * h)));
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    for (const item of cards) {
      const r = item.slot.getBoundingClientRect();
      const x = Math.round(r.left - bounds.left);
      const y = Math.round(h - (r.bottom - bounds.top));
      item.rect = [x, y, Math.round(r.right - bounds.left) - x, Math.round(h - (r.top - bounds.top)) - y];
      if (item.rect[2] > 0 && item.rect[3] > 0) frameCamera(item.camera, item.bounds, item.rect[2], item.rect[3]);
    }
    // Resizing clears the buffer; untouched offscreen slots keep their SVG.
    host.querySelectorAll('[data-miniature-ready]').forEach(slot => delete slot.dataset.miniatureReady);
    dimensionsDirty = false;
  }
  function frame(now) {
    try { draw(now); } catch { dispose(); }
  }
  function draw(now) {
    scheduled = 0;
    if (disposed || !needsFrame()) { last = 0; return; }
    // Budget dynamic drawing to ~30 Hz. Pointer movement is interpolated below.
    if (last && now - last < 30 && !dirty) { wake(); return; }
    const submitStart = process.env.NODE_ENV !== 'production' ? performance.now() : 0;
    const dt = last ? Math.min(.07, (now - last) / 1000) : 1 / 30;
    last = now;
    if (dimensionsDirty) measure();
    renderer.info.reset();
    renderer.setScissorTest(false);
    renderer.clear();
    painted = false;
    renderer.setScissorTest(true);
    const auto = isAutomatic();
    const still = reduced.matches;
    const override = lab?.pose();
    for (const item of cards) {
      if (!item.visible || !item.rect[2] || !item.rect[3]) {
        delete item.slot.dataset.miniatureReady;
        continue;
      }
      if (!still && (auto || item.hover)) item.t += dt;
      const amount = item.hover ? 1 : auto ? motionAt(item.slot.dataset.miniature, item.t) : 0;
      const x = auto && !item.hover ? .34 * Math.sin(item.t * .67) : item.tx;
      const y = auto && !item.hover ? .24 * Math.sin(item.t * .73) : item.ty;
      const mix = 1 - Math.exp(-(item.hover ? 11 : 7) * dt);
      item.amount = still ? 0 : item.amount + (amount - item.amount) * mix;
      item.x = still ? 0 : item.x + (x - item.x) * mix;
      item.y = still ? 0 : item.y + (y - item.y) * mix;
      if (override && !override.play && !still) item.update(override.time, override.strength, override.x, override.y);
      else item.update(item.t, item.amount, item.x, item.y);
      renderer.setViewport(...item.rect);
      renderer.setScissor(...item.rect);
      renderer.render(item.scene, item.camera);
      painted = true;
      if (!item.slot.hasAttribute('data-miniature-ready')) item.slot.dataset.miniatureReady = '';
    }
    if (process.env.NODE_ENV !== 'production') {
      surface.dataset.frames = String(++rendered);
      surface.dataset.drawCalls = String(renderer.info.render.calls);
      surface.dataset.triangles = String(renderer.info.render.triangles);
      surface.dataset.geometries = String(renderer.info.memory.geometries);
      surface.dataset.textures = String(renderer.info.memory.textures);
      surface.dataset.buffer = `${surface.width}×${surface.height}`;
      surface.dataset.frameInterval = dt.toFixed(4);
      surface.dataset.submitMs = (performance.now() - submitStart).toFixed(2);
    }
    dirty = false;
    if (needsFrame()) wake();
    else last = 0;
  }
  const resized = () => { dimensionsDirty = true; refresh(); };
  const densityChanged = () => {
    density?.removeEventListener('change', densityChanged);
    density = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    density.addEventListener('change', densityChanged);
    resized();
  };
  densityChanged();
  const sizes = observeSize(resized, host, ...lookup.keys());
  const observer = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = lookup.get(entry.target);
      item.visible = entry.isIntersecting;
      if (!item.visible) {
        item.hover = false;
        item.tx = item.ty = 0;
      }
    }
    refresh();
  }) : null;
  const stops = cards.map(item => {
    observer?.observe(item.slot);
    // With no visibility API we keep the SVG rather than animate offscreen.
    const move = event => {
      if (event.pointerType === 'touch') return;
      const rect = item.card.getBoundingClientRect();
      item.hover = event.pointerType === 'mouse' || event.pointerType === 'pen';
      item.tx = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
      item.ty = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
      if (!reduced.matches) wake();
    };
    const leave = () => {
      item.hover = false;
      item.tx = item.ty = 0;
      refresh();
    };
    item.card.addEventListener('pointermove', move, { passive: true });
    item.card.addEventListener('pointerleave', leave);
    item.card.addEventListener('pointercancel', leave);
    return () => {
      item.card.removeEventListener('pointermove', move);
      item.card.removeEventListener('pointerleave', leave);
      item.card.removeEventListener('pointercancel', leave);
    };
  });
  const pointer = event => {
    if (lastPointer !== event.pointerType) {
      lastPointer = event.pointerType;
      if (lastPointer === 'touch') cards.forEach(item => { item.hover = false; item.tx = item.ty = 0; });
      refresh();
    }
  };
  const visibility = () => document.hidden ? suspend() : refresh();
  const motionChanged = () => {
    if (reduced.matches) cards.forEach(item => { item.t = 0; });
    refresh();
  };
  const contextLost = event => {
    event.preventDefault();
    lost = true;
    painted = false;
    suspend();
    surface.style.visibility = 'hidden';
    cards.forEach(({ slot }) => delete slot.dataset.miniatureReady);
  };
  const restored = () => { lost = false; surface.style.visibility = ''; resized(); };
  surface.addEventListener('webglcontextlost', contextLost);
  surface.addEventListener('webglcontextrestored', restored);
  document.addEventListener('visibilitychange', visibility);
  host.addEventListener('pointerdown', pointer, { passive: true });
  host.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('resize', resized, { passive: true });
  window.visualViewport?.addEventListener('resize', resized, { passive: true });
  compact.addEventListener('change', resized);
  reduced.addEventListener('change', motionChanged);
  return dispose;
  function dispose() {
    if (disposed) return;
    disposed = true;
    surface.style.visibility = 'hidden';
    suspend();
    stops.forEach(stop => stop());
    sizes?.disconnect();
    observer?.disconnect();
    window.removeEventListener('resize', resized);
    window.visualViewport?.removeEventListener('resize', resized);
    density.removeEventListener('change', densityChanged);
    reduced.removeEventListener('change', motionChanged);
    compact.removeEventListener('change', resized);
    document.removeEventListener('visibilitychange', visibility);
    host.removeEventListener('pointerdown', pointer);
    host.removeEventListener('pointermove', pointer);
    surface.removeEventListener('webglcontextlost', contextLost);
    surface.removeEventListener('webglcontextrestored', restored);
    cards.forEach(item => { item.dispose(); delete item.slot.dataset.miniatureReady; });
    assets.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
