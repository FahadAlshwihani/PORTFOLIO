import { WebGLRenderer } from 'three';
import { createExpertiseAssets, createExpertiseScene } from './expertiseScenes';
import { automaticMotion, shouldRenderExpertise } from './expertiseMotion';

// One transparent scissor surface inside the same Reveal transform as the cards.
export function mountExpertise(host, surface) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return () => {};
  }
  const assets = createExpertiseAssets();
  const cards = Array.from(host.querySelectorAll('[data-miniature]'), slot => ({
    slot, card: slot.closest('li'), ...createExpertiseScene(slot.dataset.miniature, assets),
    visible: false, hover: false, amount: 0, x: 0, y: 0, tx: 0, ty: 0, t: 0,
  }));
  const lookup = new Map(cards.map(card => [card.slot, card]));
  const compact = window.matchMedia('(hover: none), (pointer: coarse)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastPointer = '';
  let scheduled = 0;
  let lost = false;
  let dirty = true;
  let dimensionsDirty = true;
  let last = 0;
  let rendered = 0;
  let disposed = false;
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;
  const isAutomatic = () => automaticMotion(compact.matches, lastPointer);
  const canDraw = item => shouldRenderExpertise({
    visible: item.visible, hidden: document.hidden, lost, reduced: reduced.matches, dirty,
    automatic: isAutomatic(), engaged: item.hover,
    moving: item.amount > .005 || Math.abs(item.x) > .005 || Math.abs(item.y) > .005,
  });
  function wake() {
    if (!scheduled && !disposed && cards.some(canDraw)) scheduled = requestAnimationFrame(frame);
  }
  function suspend() {
    cancelAnimationFrame(scheduled);
    scheduled = 0;
    last = 0;
  }
  function refresh() {
    dirty = true;
    wake();
  }
  function measure() {
    const bounds = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const dpr = Math.min(window.devicePixelRatio || 1, compact.matches ? 1.15 : 1.45, Math.sqrt(800000 / (w * h)));
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    for (const item of cards) {
      const r = item.slot.getBoundingClientRect();
      item.rect = [Math.round(r.left - bounds.left), Math.round(h - (r.bottom - bounds.top)), Math.round(r.width), Math.round(r.height)];
      const halfHeight = Math.max(1.36, 2.95 * r.height / Math.max(1, r.width));
      item.camera.top = halfHeight;
      item.camera.bottom = -halfHeight;
      item.camera.right = halfHeight * r.width / Math.max(1, r.height);
      item.camera.left = -item.camera.right;
      item.camera.updateProjectionMatrix();
    }
    // Resizing clears the buffer; untouched offscreen slots keep their SVG.
    host.querySelectorAll('[data-miniature-ready]').forEach(slot => delete slot.dataset.miniatureReady);
    dimensionsDirty = false;
  }
  function frame(now) {
    scheduled = 0;
    if (disposed || document.hidden || lost || !cards.some(canDraw)) { last = 0; return; }
    // Budget dynamic drawing to ~30 Hz. Pointer movement is interpolated below.
    if (last && now - last < 30 && !dirty) { wake(); return; }
    const dt = last ? Math.min(.07, (now - last) / 1000) : 1 / 30;
    last = now;
    if (dimensionsDirty) measure();
    renderer.info.reset();
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    const auto = isAutomatic();
    const mix = 1 - Math.exp(-8 * dt);
    for (const item of cards) {
      if (!item.visible || !item.rect[2] || !item.rect[3]) {
        delete item.slot.dataset.miniatureReady;
        continue;
      }
      const amount = reduced.matches ? 0 : item.hover ? 1 : auto ? .53 : 0;
      item.t += dt * (amount || item.amount > .005 ? 1 : 0);
      const x = auto && !item.hover ? .61 * Math.sin(item.t * .78) : item.tx;
      const y = auto && !item.hover ? .40 * Math.cos(item.t * .92) : item.ty;
      item.amount = reduced.matches ? 0 : item.amount + (amount - item.amount) * mix;
      item.x = reduced.matches ? 0 : item.x + (x - item.x) * mix;
      item.y = reduced.matches ? 0 : item.y + (y - item.y) * mix;
      item.update(item.t, item.amount, item.x, item.y);
      renderer.setViewport(...item.rect);
      renderer.setScissor(...item.rect);
      renderer.render(item.scene, item.camera);
      if (!item.slot.hasAttribute('data-miniature-ready')) item.slot.dataset.miniatureReady = '';
    }
    if (process.env.NODE_ENV !== 'production') {
      surface.dataset.frames = String(++rendered);
      surface.dataset.drawCalls = String(renderer.info.render.calls);
      surface.dataset.frameInterval = dt.toFixed(4);
    }
    dirty = false;
    if (cards.some(canDraw)) wake();
    else last = 0;
  }
  const resized = () => { dimensionsDirty = true; refresh(); };
  const sizes = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resized) : null;
  sizes?.observe(host);
  const observer = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = lookup.get(entry.target);
      item.visible = entry.isIntersecting;
      if (!item.visible) {
        item.hover = false;
        item.tx = item.ty = 0;
        delete item.slot.dataset.miniatureReady;
      }
    }
    refresh();
  }) : null;
  const stops = cards.map(item => {
    sizes?.observe(item.slot);
    observer?.observe(item.slot);
    // With no visibility API we keep the SVG rather than animate offscreen.
    const move = event => {
      if (event.pointerType === 'touch') return;
      const rect = item.card.getBoundingClientRect();
      item.hover = event.pointerType === 'mouse' || event.pointerType === 'pen';
      item.tx = (event.clientX - rect.left) / rect.width * 2 - 1;
      item.ty = (event.clientY - rect.top) / rect.height * 2 - 1;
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
      refresh();
    }
  };
  const visibility = () => document.hidden ? suspend() : refresh();
  const contextLost = event => {
    event.preventDefault();
    lost = true;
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
  compact.addEventListener('change', resized);
  reduced.addEventListener('change', refresh);
  return () => {
    disposed = true;
    suspend();
    stops.forEach(stop => stop());
    sizes?.disconnect();
    observer?.disconnect();
    window.removeEventListener('resize', resized);
    reduced.removeEventListener('change', refresh);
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
  };
}
