import { useEffect, useRef } from 'react';
import useInViewport from '../../hooks/useInViewport';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import { registerSharedFrame } from '../../hooks/useSharedRAF';
import { createLiquidRenderer } from './liquidRenderer';
import { swipeDirection, wrapProjectIndex } from './projectNavigation';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const interactive = 'a,button,input,select,textarea,[contenteditable]';

function idle(callback) {
  if (window.requestIdleCallback) {
    const id = window.requestIdleCallback(callback);
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 80);
  return () => window.clearTimeout(id);
}

export default function LiquidDrag({ slides, index, onChange, dir, label, children }) {
  const host = useRef(null);
  const canvas = useRef(null);
  const controls = useRef(null);
  const near = useInViewport(host, { rootMargin: '700px 0px' });
  const visible = useInViewport(host, { rootMargin: '0px' });
  const quality = usePerformanceTier();
  const latest = useRef(null);
  latest.current = { slides, index, dir, onChange, near, visible, quality };

  useEffect(() => {
    const root = host.current;
    const surface = canvas.current;
    const images = new Map();
    let renderer, metrics, work, stopFrame, gesture, transition;
    let failed = false;
    let disposed = false;
    let lost = false;
    let progress = 0;
    let pointerY = .5;
    const drawing = () => latest.current.visible && !document.hidden && !latest.current.quality.reducedMotion;
    const showCanvas = (show) => { surface.hidden = !show; };
    const stop = () => {
      stopFrame?.();
      stopFrame = undefined;
      showCanvas(false);
    };
    let layoutVersion = 0;
    const keyFor = (slide) => `${layoutVersion}|${slide.title}|${slide.image}`;
    const at = (i) => wrapProjectIndex(i, latest.current.slides.length);
    const reset = () => {
      gesture = transition = undefined;
      progress = 0;
      stop();
    };

    function measure() {
      const { clientWidth: width, clientHeight: height } = root;
      if (!width || !height) return;
      const { quality, dir } = latest.current;
      const dpr = Math.min(window.devicePixelRatio || 1, quality.dpr, 1.25,
        Math.sqrt((width < 768 ? 440000 : 900000) / (width * height)));
      const style = getComputedStyle(root);
      const next = { width, height, dir, font: style.getPropertyValue('--font-display').trim() || 'serif',
        fontSize: Math.min(width * .144, height * .24, 200),
        titleY: height * (width <= 700 ? .38 : .28), imageY: height * (width <= 700 ? .55 : .59),
        artSize: Math.min(width * (width <= 700 ? 1.04 : .82), window.innerHeight * 1.14),
        pixelsWide: Math.max(1, Math.floor(width * dpr)), pixelsHigh: Math.max(1, Math.floor(height * dpr)) };
      if (metrics && Object.keys(next).every(key => metrics[key] === next[key])) return;
      metrics = next;
      layoutVersion += 1;
      reset();
      prepare();
    }

    function preload(slide) {
      if (!slide?.image || images.has(slide.id)) return;
      const image = new Image();
      const request = { image };
      images.set(slide.id, request);
      image.decoding = 'async';
      image.onload = () => {
        if (!disposed && images.get(slide.id) === request) { request.ready = true; prepare(); }
      };
      image.onerror = () => {
        if (disposed || images.get(slide.id) !== request) return;
        if (slide.preview && image.getAttribute('src') !== slide.preview) image.src = slide.preview;
      };
      image.src = slide.image;
    }

    function prepare() {
      if (work || disposed || lost || failed || !metrics || document.hidden ||
          !latest.current.near || latest.current.quality.reducedMotion ||
          latest.current.quality.tier === 'very-low') return;
      work = idle(async () => {
        work = undefined;
        const { slides: items, index: current, near: close } = latest.current;
        if (disposed || lost || !close || document.hidden || gesture || transition ||
            latest.current.quality.reducedMotion || latest.current.quality.tier === 'very-low') return;
        if (!renderer) {
          const bounds = root.getBoundingClientRect();
          if (bounds.top > window.innerHeight + 700 || bounds.bottom < -700) return;
        }
        const nearby = [items[current], items[at(current + 1)], items[at(current - 1)]];
        const ids = nearby.map(slide => slide.id);
        for (const [id, request] of images) {
          if (ids.includes(id)) continue;
          request.image.onload = request.image.onerror = null;
          images.delete(id);
        }
        nearby.forEach(preload);
        if (!renderer && images.get(items[current].id)?.ready) {
          try { renderer = createLiquidRenderer(surface); } catch { /* DOM remains interactive. */ }
          if (!renderer) { failed = true; return; }
        }
        if (!renderer) return;
        renderer.retain(ids);
        const pending = nearby.find(slide => images.get(slide.id)?.ready && !renderer.has(slide.id, keyFor(slide)));
        if (!pending) return;
        const localMetrics = metrics;
        try { await document.fonts?.load(`700 ${localMetrics.fontSize}px ${localMetrics.font}`, pending.title); } catch { /* Use the resolved fallback font. */ }
        if (disposed || lost || !renderer || !latest.current.near || document.hidden ||
            gesture || transition || localMetrics !== metrics || latest.current.slides !== items ||
            latest.current.index !== current) return;
        work = idle(() => {
          work = undefined;
          if (disposed || lost || !renderer || !latest.current.near || document.hidden || gesture || transition ||
              latest.current.quality.reducedMotion || latest.current.quality.tier === 'very-low' ||
              metrics !== localMetrics || latest.current.slides !== items || latest.current.index !== current) return;
          if (surface.width !== metrics.pixelsWide) surface.width = metrics.pixelsWide;
          if (surface.height !== metrics.pixelsHigh) surface.height = metrics.pixelsHigh;
          try {
            renderer.prepare(pending, images.get(pending.id).image, metrics, keyFor(pending));
            prepare();
          } catch {
            renderer.dispose();
            renderer = undefined;
            failed = true;
          }
        });
      });
    }

    function draw(from, to, amount, speed, direction) {
      const items = latest.current.slides;
      if (!drawing() || !renderer || !metrics ||
          ![items[from], items[to]].every(slide => renderer.has(slide.id, keyFor(slide)))) return false;
      const ok = renderer.draw(items[from].id, items[to].id, amount, speed, pointerY, direction);
      showCanvas(ok && amount > 0 && amount < 1);
      return ok;
    }

    function go(step, commit = true) {
      if (!step || !latest.current.slides.length) { reset(); prepare(); return; }
      const { index, dir: direction, onChange: select } = latest.current;
      const from = transition?.to ?? index;
      const to = at(from + step);
      if (transition) {
        reset();
        if (commit) select(to);
        prepare();
        return;
      }
      const sign = step * (direction === 'rtl' ? -1 : 1);
      const start = progress;
      stop();
      if (!draw(from, to, start, 0, sign)) {
        reset();
        if (commit) select(to);
        prepare();
        return;
      }
      let began;
      transition = { to: commit ? to : from };
      stopFrame = registerSharedFrame((now) => {
        began ??= now;
        const t = clamp((now - began) / (commit ? 570 : 280), 0, 1);
        const ease = t * t * (3 - 2 * t);
        const finish = commit ? 1 : 0;
        const frame = start + (finish - start) * ease;
        if (t >= 1 || !draw(from, to, frame, (finish - start) * 6 * t * (1 - t), sign)) {
          reset();
          if (commit) select(to);
          prepare();
        }
      });
    }

    function down(event) {
      if (event.button !== 0 || event.isPrimary === false || event.target.closest(interactive) || gesture) return;
      if (transition) return;
      const bounds = root.getBoundingClientRect();
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds, axis: null, step: 0, speed: 0, time: event.timeStamp };
    }
    function move(event) {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
      if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
        gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (gesture.axis === 'x') root.setPointerCapture?.(event.pointerId);
      }
      if (gesture.axis !== 'x') return;
      const direction = latest.current.dir === 'rtl' ? -1 : 1;
      gesture.step = -Math.sign(dx) * direction;
      const next = clamp(Math.abs(dx) / Math.max(1, gesture.bounds.width) * 1.65, 0, .98);
      gesture.speed = (next - progress) * 1000 / Math.max(8, event.timeStamp - gesture.time);
      gesture.time = event.timeStamp;
      progress = next;
      pointerY = clamp((event.clientY - gesture.bounds.top) / gesture.bounds.height, 0, 1);
      if (!stopFrame && drawing()) stopFrame = registerSharedFrame(() => {
        stopFrame?.();
        stopFrame = undefined;
        if (!gesture?.step) { showCanvas(false); return; }
        const from = latest.current.index;
        if (!draw(from, at(from + gesture.step), progress, gesture.speed, gesture.step * direction)) showCanvas(false);
      });
    }
    function up(event) {
      if (gesture?.id !== event.pointerId) return;
      const { x, y, bounds, step, axis } = gesture;
      gesture = undefined;
      if (root.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
      const advance = axis === 'x' && swipeDirection(event.clientX - x, event.clientY - y, bounds.width, event.type !== 'pointerup');
      go(step, Boolean(advance));
    }
    function lostContext(event) {
      event.preventDefault();
      lost = true;
      reset();
      renderer?.dispose();
      renderer = undefined;
    }
    function restored() { lost = false; prepare(); }
    function refresh() {
      if (!drawing() && (gesture || transition)) {
        const destination = transition?.to;
        reset();
        if (destination !== undefined && destination !== latest.current.index) latest.current.onChange(destination);
      }
      prepare();
    }
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    resize?.observe(root);
    if (!resize) window.addEventListener('resize', measure);
    const downEvents = [['pointerdown', down], ['pointermove', move], ['pointerup', up],
      ['pointercancel', up], ['lostpointercapture', up]];
    downEvents.forEach(([event, fn]) => root.addEventListener(event, fn));
    surface.addEventListener('webglcontextlost', lostContext);
    surface.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', refresh);
    controls.current = { go, refresh, measure };
    measure();
    return () => {
      disposed = true;
      work?.();
      stop();
      resize?.disconnect();
      window.removeEventListener('resize', measure);
      downEvents.forEach(([event, fn]) => root.removeEventListener(event, fn));
      surface.removeEventListener('webglcontextlost', lostContext);
      surface.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', refresh);
      for (const { image } of images.values()) image.onload = image.onerror = null;
      renderer?.dispose();
      controls.current = null;
    };
  }, []);

  useEffect(() => { controls.current?.refresh(); }, [near, visible, index, slides]);
  useEffect(() => { controls.current?.measure(); }, [quality.dpr, quality.reducedMotion, dir]);
  const slide = slides[index];
  return (
    <div ref={host} className="liquid-showcase" dir={dir} role="region" aria-label={label} tabIndex={0}
      style={{ '--slide-bg': slide.background, '--slide-ink': slide.color, '--art-scale': slide.scale }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest(interactive)) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        controls.current?.go((event.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -1 : 1));
      }}>
      {children((step) => controls.current?.go(step), <h3 className="liquid-project-title" dir="auto">{slide.title}</h3>)}
      {slide.image && <img key={slide.id} className="liquid-artwork" src={slide.image} loading="lazy" decoding="async"
        alt="" draggable={false} onError={(event) => {
          const image = event.currentTarget;
          if (slide.preview && image.getAttribute('src') !== slide.preview) image.src = slide.preview;
          else image.style.visibility = 'hidden';
        }} />}
      <canvas ref={canvas} className="liquid-showcase-canvas" aria-hidden="true" hidden />
    </div>
  );
}
