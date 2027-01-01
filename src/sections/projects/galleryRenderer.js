import { WebGLRenderer } from 'three';
import { registerSharedFrame } from '../../hooks/useSharedRAF';
import observeSize from '../../hooks/observeSize';
import { createGalleryKit } from './galleryObjects';

// One bounded drawing surface. Visible slots hold a 2D copy of their last
// frame so scrolling needs neither a tall GL buffer nor a redraw per scroll.
export function mountGallery(host) {
  const stages = new Map();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(pointer: coarse)');
  const surface = document.createElement('canvas');
  let renderer, kit, observer, resize, stop;
  let failed = false;
  let last = 0;

  function sleep() {
    stop?.();
    stop = undefined;
    last = 0;
  }
  function wake() {
    if (!failed && !stop && !document.hidden) stop = registerSharedFrame(frame);
  }
  function release(item) {
    item.object?.dispose();
    item.object = null;
    item.x = item.y = item.amount = 0;
    item.pointer = false;
    delete item.stage.dataset.rendered;
    item.canvas.width = item.canvas.height = 1;
  }
  function dispose() {
    if (failed) return;
    failed = true;
    sleep();
    observer?.disconnect();
    resize?.disconnect();
    motion.removeEventListener('change', refresh);
    document.removeEventListener('visibilitychange', visibility);
    surface.removeEventListener('webglcontextlost', dispose);
    for (const item of stages.values()) {
      item.unbind();
      release(item);
    }
    stages.clear();
    kit?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  function dirty(item) {
    item.dirty = true;
    if (item.visible) wake();
  }
  function refresh() { stages.forEach(dirty); }
  function visibility() {
    if (document.hidden) sleep();
    else refresh();
  }

  function frame(now, delta) {
    if (now - last < 30 && last) return;
    const dt = last ? now - last : delta || 16;
    last = now;
    try {
      let more = false;
      let drawn = false;
      for (const item of stages.values()) {
        if (!item.visible || !item.dirty) continue;
        const image = item.stage.querySelector('img');
        if (!image?.naturalWidth || !item.stage.clientWidth || !item.stage.clientHeight) continue;
        // Separate first uploads across frames when several rows enter together.
        if (drawn && !item.object) { more = true; continue; }
        if (!renderer) {
          renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: true, powerPreference: 'low-power' });
          renderer.debug.onShaderError = () => { throw new Error('Gallery shader unavailable'); };
          kit = createGalleryKit();
        }
        if (!item.object) item.object = kit.createObject(item.stage.dataset.art, image);
        const { canvas, stage } = item;
        const width = stage.clientWidth;
        const height = stage.clientHeight;
        const density = Math.min(window.devicePixelRatio || 1, compact.matches ? 1.3 : 1.5,
          1152 / width, 768 / height, Math.sqrt(720000 / (width * height)));
        const w = Math.round(width * density);
        const h = Math.round(height * density);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        if (surface.width < w || surface.height < h) {
          renderer.setSize(Math.max(w, surface.width), Math.max(h, surface.height), false);
        }
        renderer.setViewport(0, 0, w, h);
        renderer.setScissor(0, 0, w, h);
        renderer.setScissorTest(true);
        const engaged = !motion.matches && (item.pointer || item.link.matches(':focus-visible'));
        const mix = motion.matches ? 1 : 1 - Math.exp(-dt / 120);
        item.dirty = false;
        function ease(current, target) {
          if (Math.abs(target - current) < .004) return target;
          if (!motion.matches) item.dirty = true;
          return current + (target - current) * mix;
        }
        item.x = ease(item.x, engaged && item.pointer ? item.tx : 0);
        item.y = ease(item.y, engaged && item.pointer ? item.ty : 0);
        item.amount = ease(item.amount, engaged ? 1 : 0);
        item.object.draw(renderer, width / height, item.x, item.y, item.amount);
        if (renderer.getContext().isContextLost()) { dispose(); return; }
        const ctx = canvas.getContext('2d');
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(surface, 0, surface.height - h, w, h, 0, 0, w, h);
        stage.dataset.rendered = '';
        drawn = true;
        more ||= item.dirty;
      }
      if (!more) sleep();
    } catch { dispose(); }
  }

  try {
    observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const item = stages.get(target);
        if (!item) continue;
        item.visible = isIntersecting;
        if (isIntersecting) dirty(item);
        else release(item);
      }
    });
    for (const stage of host.querySelectorAll('[data-art]')) {
      const link = stage.closest('a');
      const item = { stage, link, canvas: stage.querySelector('canvas'), x: 0, y: 0, amount: 0 };
      const update = () => dirty(item);
      const move = event => {
        if (motion.matches || event.pointerType === 'touch') return;
        const rect = stage.getBoundingClientRect();
        item.pointer = true;
        item.tx = (event.clientX - rect.left) / rect.width * 2 - 1;
        item.ty = (event.clientY - rect.top) / rect.height * 2 - 1;
        update();
      };
      const leave = () => { item.pointer = false; update(); };
      stage.addEventListener('load', update, true);
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerleave', leave);
      link.addEventListener('focus', update);
      link.addEventListener('blur', update);
      item.unbind = () => {
        stage.removeEventListener('load', update, true);
        stage.removeEventListener('pointermove', move);
        stage.removeEventListener('pointerleave', leave);
        link.removeEventListener('focus', update);
        link.removeEventListener('blur', update);
      };
      stages.set(stage, item);
      observer.observe(stage);
    }
    resize = observeSize(refresh, ...stages.keys());
    motion.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', visibility);
    surface.addEventListener('webglcontextlost', dispose);
  } catch { dispose(); }
  return dispose;
}
