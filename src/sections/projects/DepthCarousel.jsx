/*! Adapted from React Bits DepthCarousel (David Haz, 4c1952c). See /ReactBits-LICENSE.md */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import { wrapProjectIndex as wrap } from './projectNavigation';
import './DepthCarousel.css';

function distance(index, position, count) {
  const d = wrap(index - position, count);
  return d > count / 2 ? d - count : d;
}

function Preview({ item, current, unavailable }) {
  const [failed, setFailed] = useState(false);
  if (!item.image || failed) return <span>{unavailable}</span>;
  return <img className="depth-carousel__img" src={item.image} alt={current ? item.alt : ''}
    width="1280" height="720" draggable={false} decoding="async" onError={() => setFailed(true)} />;
}

// A controlled, mirrored rail. CSS container units scale perspective and depth
// together. Only the incoming/outgoing neighbours need image elements.
export default function DepthCarousel({ items, active, onChange, rtl, label, unavailable, entered }) {
  const { reducedMotion } = usePerformanceTier();
  const count = items.length;
  const dir = rtl ? -1 : 1;
  // Keep animation code off the Hero path. Navigation is immediate if the
  // optional chunk is unavailable or still loading.
  const motion = useRef(null);
  useEffect(() => {
    if (!entered || reducedMotion) return;
    let cancelled = false;
    import('gsap').then(({ gsap }) => {
      if (!cancelled) motion.current = gsap;
    }).catch(() => {});
    return () => { cancelled = true; motion.current = null; };
  }, [entered, reducedMotion]);

  const position = useRef(active);
  const cards = useRef([]);
  const tween = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [previous, setPrevious] = useState(active);

  const layout = useCallback(pos => {
    position.current = pos;
    cards.current.forEach((el, i) => {
      const d = distance(i, pos, count);
      const back = Math.abs(d);
      if (back >= 2) {
        el.style.visibility = 'hidden';
        return;
      }
      const x = Math.sign(d) * dir * (Math.min(back, 1) * 57 + Math.max(back - 1, 0) * 23);
      const tilt = dir * Math.sign(d) * Math.min(back, 1) * 32;
      el.style.visibility = 'visible';
      el.style.transform = `translate(-50%, -50%) translate3d(${x}%,0,${-back * 25}cqw) rotateY(${tilt}deg)`;
      el.style.opacity = Math.min(1, 2 - back);
      el.style.zIndex = Math.round(100 - back * 40);
      el.style.setProperty('--shade', Math.min(.82, back * .53));
    });
  }, [count, dir]);

  const settle = useCallback(index => {
    tween.current?.kill();
    const proxy = { p: position.current };
    const delta = distance(index, proxy.p, count);
    const finish = () => { layout(index); setPrevious(index); };
    // Direct jumps skip intermediate previews so they never fetch the archive.
    if (!motion.current || reducedMotion || Math.abs(delta) > 1.99 || !delta) {
      finish();
      return;
    }
    tween.current = motion.current.to(proxy, {
      p: proxy.p + delta, duration: .52, ease: 'power3.out',
      onUpdate: () => layout(proxy.p), onComplete: finish
    });
  }, [count, layout, reducedMotion]);

  useLayoutEffect(() => {
    if (!entered) return;
    drag.current = null;
    setDragging(false);
    settle(active);
    return () => tween.current?.kill();
  }, [active, settle, entered]);

  const start = e => {
    if (!entered || e.button !== 0 || !e.isPrimary) return;
    suppressClick.current = false;
    drag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp,
      step: Math.max(100, cards.current[active].offsetWidth * .55), velocity: 0
    };
  };
  const move = e => {
    const grip = drag.current;
    if (!grip || grip.id !== e.pointerId) return;
    const dx = e.clientX - grip.x;
    if (!grip.moved) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dx) <= Math.abs(e.clientY - grip.y)) { drag.current = null; return; }
      e.currentTarget.setPointerCapture(e.pointerId);
      tween.current?.kill();
      grip.moved = true;
      if (!reducedMotion) setDragging(true);
      suppressClick.current = true;
      grip.origin = position.current;
    }
    grip.velocity = (e.clientX - grip.last) / Math.max(1, e.timeStamp - grip.time);
    grip.last = e.clientX;
    grip.time = e.timeStamp;
    if (!reducedMotion) layout(grip.origin - dir * Math.max(-1, Math.min(1, dx / grip.step)));
  };
  const end = e => {
    // Touch transfers implicit capture from a child card to the rail.
    // The child's lostpointercapture bubbles before our second move.
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return;
    const grip = drag.current;
    if (!grip || grip.id !== e.pointerId) return;
    drag.current = null;
    if (!grip.moved) return;
    setDragging(false);
    const dx = e.clientX - grip.x;
    const velocity = e.timeStamp - grip.time < 80 ? grip.velocity : 0;
    const advance = e.type === 'pointerup' && Math.abs(dx) > 14 &&
      Math.abs(dx + velocity * 90) > grip.step * .3;
    if (advance) onChange(wrap(active - dir * Math.sign(dx), count));
    else settle(active);
  };

  return <div className="depth-carousel" role="group" aria-label={label} tabIndex={0}
    onPointerDown={start} onPointerMove={move} onPointerUp={end}
    onPointerCancel={end} onLostPointerCapture={end}
    onKeyDown={e => {
      const step = { ArrowLeft: -dir, ArrowRight: dir }[e.key];
      if (!step) return;
      e.preventDefault();
      onChange(wrap(active + step, count));
    }}>
    <div className="depth-carousel__stage">
      {items.map((item, i) => {
        const current = i === active;
        const near = Math.abs(distance(i, active, count)) <= 1;
        const incoming = dragging && Math.abs(distance(i, active, count)) === 2;
        const outgoing = previous !== active && Math.abs(distance(i, previous, count)) <= 1;
        return <div className="depth-carousel__card" key={item.slug} ref={el => { cards.current[i] = el; }}
          aria-hidden={!current} data-current={current || undefined}
          onClick={() => {
            if (near && !current && !suppressClick.current) onChange(i);
          }}>
          {entered && (near || outgoing || incoming) && <Preview item={item} current={current} unavailable={unavailable} />}
        </div>;
      })}
    </div>
  </div>;
}
