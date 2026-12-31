import observeSize from '../../hooks/observeSize';
import { useEffect, useLayoutEffect, useRef } from 'react';
import useInViewport from '../../hooks/useInViewport';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import { registerSharedFrame } from '../../hooks/useSharedRAF';
import { createLiquidRenderer } from './liquidRenderer';
import { atmosphereBackground } from './liquidAtmosphere';
import { swipeDirection, wrapProjectIndex } from './projectNavigation';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const interactive = 'a,button,input,select,textarea,[contenteditable]';

function idle(callback) {
  if (window.requestIdleCallback) {
  const id = window.requestIdleCallback(callback, { timeout: 250 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 80);
  return () => window.clearTimeout(id);
}

export default function LiquidDrag({ slides, index, onChange, dir, label, children }) {
  const host = useRef(null);
  const canvas = useRef(null);
  const controls = useRef(null);
  const near = useInViewport(host, { rootMargin: '700px 0px', initial: false });
  const visible = useInViewport(host, { rootMargin: '0px', initial: false });
  const quality = usePerformanceTier();
  const latest = useRef(null);
  latest.current = { slides, index, dir, onChange, near, visible, quality };

  useEffect(() => {
    const root = host.current;
    const surface = canvas.current;
    const images = new Map();
    let renderer, metrics, work, stopFrame, gesture, transition, pending, handoff;
    let queuedStep = 0;
    let preparing = false;
    let failed = latest.current.quality.webgl === false;
    let disposed = false;
    let lost = false;
    let progress = 0;
    let pointerY = .5;
    const drawing = () => latest.current.visible && !document.hidden && !latest.current.quality.reducedMotion;
    const showCanvas = (show) => { surface.hidden = !show; };
    const stop = () => {
      stopFrame?.();
      stopFrame = undefined;
    };
    let layoutVersion = 0;
    const keyFor = (slide) => `${layoutVersion}|${slide.title}|${slide.image}`;
    const at = (i) => wrapProjectIndex(i, latest.current.slides.length);
    const reset = () => {
      gesture = transition = pending = handoff = undefined;
      queuedStep = 0;
      progress = 0;
      stop();
      showCanvas(false);
    };

    function measure() {
      // Keep the bitmap and its reference geometry intact during a gesture.
      // The canvas scales with CSS until the committed DOM can take over.
      if (transition || gesture || handoff) return;
      const { clientWidth: width, clientHeight: height } = root;
      if (!width || !height) return;
      const { quality, dir } = latest.current;
      const dpr = Math.min(window.devicePixelRatio || 1, quality.dpr, 1.25,
        Math.sqrt((width < 768 ? 440000 : 900000) / (width * height)));
      const title = root.querySelector('.liquid-project-title');
      const stage = root.querySelector('.showcase-art-frame');
      const titleStyle = getComputedStyle(title);
      const bounds = root.getBoundingClientRect();
      const titleBounds = title.getBoundingClientRect();
      const artBounds = stage.getBoundingClientRect();
      const next = { width, height, dir, font: titleStyle.fontFamily,
        fontSize: parseFloat(titleStyle.fontSize), lineHeight: parseFloat(titleStyle.lineHeight),
        titleWidth: titleBounds.width,
        titleHeight: titleBounds.height,
        titleY: titleBounds.top - bounds.top,
        imageY: artBounds.top - bounds.top + artBounds.height / 2,
        artWidth: artBounds.width, artHeight: artBounds.height,
        pixelsWide: Math.max(1, Math.floor(width * dpr)), pixelsHigh: Math.max(1, Math.floor(height * dpr)) };
      if (metrics && Object.keys(next).every(key => metrics[key] === next[key])) return;
      metrics = next;
      layoutVersion += 1;
      prepare();
    }

    function preload(slide) {
      if (!slide?.image || images.has(slide.id)) return;
      const image = new Image();
      const request = { image };
      images.set(slide.id, request);
      image.decoding = 'async';
      image.onload = async () => {
        try { await image.decode?.(); } catch { /* onload still supplies a usable image. */ }
        if (!disposed && images.get(slide.id) === request) { request.ready = true; prepare(); }
      };
      image.onerror = () => {
        if (disposed || images.get(slide.id) !== request) return;
        if (slide.preview && image.getAttribute('src') !== slide.preview) image.src = slide.preview;
        else { request.failed = true; prepare(); }
      };
      image.src = slide.image;
    }

    function disableEffects() {
      failed = true;
      showCanvas(false);
      renderer?.dispose();
      renderer = undefined;
      const action = pending;
      pending = undefined;
      if (action) commitSelection(at(latest.current.index + action.step));
    }

    function prepare() {
      if (work || preparing || disposed || lost || failed || !metrics || document.hidden ||
          !latest.current.near || latest.current.quality.reducedMotion ||
          latest.current.quality.tier === 'very-low') return;
      work = idle(async () => {
        work = undefined;
        const { slides: items, index: current, near: close } = latest.current;
        if (disposed || lost || !close || document.hidden || transition || handoff ||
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
        if (pending && [items[current], items[at(current + pending.step)]].some(slide => images.get(slide.id)?.failed)) {
          const { step } = pending;
          pending = undefined;
          commitSelection(at(current + step));
          return;
        }
        if (!renderer && images.get(items[current].id)?.ready) {
          try { renderer = createLiquidRenderer(surface); } catch { /* DOM remains interactive. */ }
          if (!renderer) { disableEffects(); return; }
        }
        if (!renderer) return;
        try { renderer.retain(ids); } catch { disableEffects(); return; }
        if (pending && pairReady(current, at(current + pending.step))) {
          const action = pending;
          pending = undefined;
          go(action.step, true, action.speed);
          return;
        }
        const nextTexture = nearby.find(slide => images.get(slide.id)?.ready && !renderer.has(slide.id, keyFor(slide)));
        if (!nextTexture) return;
        const localMetrics = metrics;
        preparing = true;
        try { await document.fonts?.load(`700 ${localMetrics.fontSize}px ${localMetrics.font}`, nextTexture.title); } catch { /* Use the resolved fallback font. */ }
        preparing = false;
        if (disposed || lost || !renderer || !latest.current.near || document.hidden ||
            transition || handoff || localMetrics !== metrics || latest.current.slides !== items ||
            latest.current.index !== current) { prepare(); return; }
        work = idle(() => {
          work = undefined;
          if (disposed || lost || !renderer || !latest.current.near || document.hidden || transition || handoff || gesture?.visual ||
              latest.current.quality.reducedMotion || latest.current.quality.tier === 'very-low' ||
              metrics !== localMetrics || latest.current.slides !== items || latest.current.index !== current) {
            if (!gesture?.visual) prepare();
            return;
          }
          if (surface.width !== metrics.pixelsWide) surface.width = metrics.pixelsWide;
          if (surface.height !== metrics.pixelsHigh) surface.height = metrics.pixelsHigh;
          try {
            renderer.prepare(nextTexture, images.get(nextTexture.id).image, metrics, keyFor(nextTexture));
            prepare();
          } catch {
            disableEffects();
          }
        });
      });
    }

    function pairReady(from, to) {
      const items = latest.current.slides;
      return Boolean(renderer && metrics &&
        [items[from], items[to]].every(slide => renderer.has(slide.id, keyFor(slide))));
    }

    function draw(from, to, amount, speed, direction) {
      const items = latest.current.slides;
      if (!drawing() || !pairReady(from, to)) return false;
      try {
        const ok = renderer.draw(items[from].id, items[to].id, amount, speed, pointerY, direction);
        if (ok) showCanvas(true);
        return ok;
      } catch {
        disableEffects();
        return false;
      }
    }

    function go(step, commit = true, releaseSpeed = 0) {
      if (!step || !latest.current.slides.length) { reset(); measure(); prepare(); return; }
      const { index, dir: direction } = latest.current;
      const from = index;
      const to = at(from + step);
      if (transition || handoff || pending || gesture) {
        if (commit) queuedStep = clamp(queuedStep + step, -3, 3);
        return;
      }
      const sign = step * (direction === 'rtl' ? -1 : 1);
      const start = surface.hidden ? 0 : progress;
      stop();
      const needsTexture = drawing() && latest.current.near && !failed && !lost && metrics &&
        Boolean(latest.current.slides[from].image && latest.current.slides[to].image) &&
        latest.current.quality.tier !== 'very-low';
      if (commit && needsTexture && !pairReady(from, to)) {
        pending = { step, speed: releaseSpeed };
        prepare();
        return;
      }
      if (!draw(from, to, start, releaseSpeed, sign)) {
        if (commit) commitSelection(to);
        else { reset(); prepare(); }
        return;
      }
      let began;
      transition = { to: commit ? to : from };
      stopFrame = registerSharedFrame((now) => {
        began ??= now;
        const t = clamp((now - began) / (commit ? 570 : 280), 0, 1);
        const finish = commit ? 1 : 0;
        const duration = commit ? .57 : .28;
        const slope = finish === start ? 0 : clamp(releaseSpeed * duration / (finish - start), 0, 2);
        const ease = t * t * (3 - 2 * t) + slope * t * (1 - t) ** 2;
        const frame = start + (finish - start) * ease;
        const speed = (finish - start) * (6 * t * (1 - t) + slope * (1 - t) * (1 - 3 * t)) / duration;
        if (!draw(from, to, frame, speed, sign)) {
          stop();
          transition = undefined;
          if (commit) commitSelection(to);
          else { reset(); prepare(); }
        } else if (t >= 1) {
          stop();
          transition = undefined;
          progress = 0;
          if (commit) {
            commitSelection(to, true);
          } else {
            showCanvas(false);
            measure();
            prepare();
          }
        }
      });
    }

    function commitSelection(to, retainEndpoint = false) {
      if (!retainEndpoint) showCanvas(false);
      progress = 0;
      handoff = { to, retainEndpoint };
      latest.current.onChange(to);
    }

    function completeHandoff() {
      const token = handoff;
      if (!token || token.to !== latest.current.index) return;
      const image = root.querySelector('.liquid-artwork');
      const finish = () => {
        if (disposed || handoff !== token) return;
        handoff = undefined;
        showCanvas(false);
        measure();
        if (queuedStep) {
          const step = Math.sign(queuedStep);
          queuedStep -= step;
          go(step);
        } else prepare();
      };
      if (!token.retainEndpoint || !image || (image.complete && image.naturalWidth)) finish();
      else if (image.decode) image.decode().then(finish, finish);
      else finish();
    }

    function down(event) {
      if (event.button !== 0 || event.isPrimary === false || event.target.closest(interactive) || gesture) return;
      if (transition || handoff || pending) return;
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
        if (!gesture) return;
        const from = latest.current.index;
        if (!gesture.step) {
          if (gesture.visual) {
            draw(from, from, 0, 0, direction);
            gesture.lastDrawn = undefined;
          }
          return;
        }
        // A visible drag can reverse without crossing into an unprepared texture.
        if (!gesture.visual && ![at(from - 1), at(from + 1)].every(index => pairReady(from, index))) return;
        gesture.visual = draw(from, at(from + gesture.step), progress, gesture.speed, gesture.step * direction);
        if (gesture.visual) gesture.lastDrawn = { progress, speed: gesture.speed, step: gesture.step, pointerY };
      });
    }
    function up(event) {
      if (gesture?.id !== event.pointerId) return;
      // Touch implicitly captures on the original hit element. Transferring
      // capture to the showcase bubbles that child's lostcapture event here;
      // it is not the end of the showcase's gesture.
      if (event.type === 'lostpointercapture' && event.target !== root) return;
      const { x, y, bounds, step, axis, speed, lastDrawn } = gesture;
      gesture = undefined;
      if (root.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
      const advance = axis === 'x' && swipeDirection(event.clientX - x, event.clientY - y, bounds.width, event.type !== 'pointerup');
      const match = lastDrawn && lastDrawn.step === step;
      if (match) {
        progress = lastDrawn.progress;
        pointerY = lastDrawn.pointerY;
      } else if (!surface.hidden) {
        progress = 0;
      }
      go(step, Boolean(advance), match ? lastDrawn.speed : speed);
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
      if (!drawing() && (gesture || transition || pending || handoff)) {
        const destination = transition?.to ?? (pending ? at(latest.current.index + pending.step) : undefined);
        reset();
        if (destination !== undefined && destination !== latest.current.index) latest.current.onChange(destination);
      }
      prepare();
    }
    const resize = observeSize(measure, root, root.querySelector('.showcase-art-frame'));
    if (!resize) window.addEventListener('resize', measure);
    const downEvents = [['pointerdown', down], ['pointermove', move], ['pointerup', up],
      ['pointercancel', up], ['lostpointercapture', up]];
    downEvents.forEach(([event, fn]) => root.addEventListener(event, fn));
    surface.addEventListener('webglcontextlost', lostContext);
    surface.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', refresh);
    controls.current = { go, refresh, measure, completeHandoff };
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
  useLayoutEffect(() => { controls.current?.completeHandoff(); }, [index]);
  const slide = slides[index];
  return (
    <div ref={host} className="liquid-showcase" dir={dir} role="region" aria-label={label} tabIndex={0}
      style={{ '--slide-atmosphere': atmosphereBackground(slide.background), '--slide-ink': slide.color,
        '--slide-key': slide.background }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest(interactive)) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        controls.current?.go((event.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -1 : 1));
      }}>
      {children((step) => controls.current?.go(step),
        <div className="showcase-title-stack">
          <h3 className="liquid-project-title" dir="auto">{slide.title}</h3>
          {slides.map(({ id, title }) => (
            <span key={id} className="liquid-project-title showcase-title-sizer" dir="auto" aria-hidden="true">{title}</span>
          ))}
        </div>,
        <div className="showcase-art-frame">
      {slide.image && <img key={slide.id} className="liquid-artwork" src={slide.image} loading={near ? 'eager' : 'lazy'} decoding="async"
        alt="" draggable={false} onError={(event) => {
          const image = event.currentTarget;
          if (slide.preview && image.getAttribute('src') !== slide.preview) image.src = slide.preview;
          else image.style.visibility = 'hidden';
        }} />}
        </div>)}
      <canvas ref={canvas} className="liquid-showcase-canvas" aria-hidden="true" hidden />
    </div>
  );
}
