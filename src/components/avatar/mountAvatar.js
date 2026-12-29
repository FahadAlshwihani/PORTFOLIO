import { createAvatarBehavior, getPointerGaze } from './avatarBehavior';
import { paintFace } from './faceRig';
import { loadAvatar } from './loadAvatar';

export async function mountAvatar({ link, canvas, signal }) {
  const image = await loadAvatar();
  if (signal.aborted) return undefined;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  const coarse = window.matchMedia('(pointer: coarse)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const vp = window.visualViewport;
  let rect, width, height;
  let raf = 0, timer = 0, previous = 0;
  let y = window.scrollY, lastScroll = performance.now();
  let visible = true;
  let engine;
  let frames = 0;
  let lastPaintCost = 0;
  const active = () => !document.hidden && visible && !reduced.matches && !signal.aborted;

  function cancel() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = timer = previous = 0;
  }
  function measure() {
    rect = link.getBoundingClientRect();
    width = window.innerWidth;
    height = window.innerHeight;
    const size = Math.max(44, Math.min(144, Math.ceil(rect.width * Math.min(window.devicePixelRatio || 1, 2.5))));
    if (canvas.width !== size) canvas.width = canvas.height = size;
  }
  function wake() {
    if (!active() || raf) return;
    clearTimeout(timer);
    timer = 0;
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (!active() || !engine) return;
    const dt = previous ? Math.min(.05, (now - previous) / 1000) : 1 / 60;
    previous = now;
    const moving = engine.step(now, dt);
    const start = process.env.NODE_ENV === 'development' ? performance.now() : 0;
    paintFace(ctx, image, engine.current, canvas.width);
    if (process.env.NODE_ENV === 'development') {
      lastPaintCost = Math.max(lastPaintCost, performance.now() - start);
      link.dataset.avatarFrames = String(++frames);
      link.dataset.avatarMaxPaint = lastPaintCost.toFixed(2);
    }
    if (moving) wake();
    else {
      previous = 0;
      timer = setTimeout(wake, Math.max(1, engine.next(now) - now));
    }
  }
  function sync() {
    cancel();
    if (!active()) {
      engine = null;
      delete link.dataset.avatarLive;
      return;
    }
    y = window.scrollY;
    lastScroll = performance.now();
    engine = createAvatarBehavior(lastScroll, coarse.matches);
    measure();
    paintFace(ctx, image, engine.current, canvas.width);
    link.dataset.avatarLive = '';
    wake();
  }
  const resize = () => { if (active()) { measure(); wake(); } };
  const pointer = event => {
    if (!engine || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
    engine.setInput(event.pointerType);
    const [x, y] = getPointerGaze(event.clientX, event.clientY, rect, width, height);
    engine.pointer(x, y, performance.now());
    wake();
  };
  const pointerDown = event => { engine?.setInput(event.pointerType); wake(); };
  const leave = () => { engine?.leave(); wake(); };
  const moveOut = event => { if (!event.relatedTarget) leave(); };
  const enter = event => {
    if (event.pointerType === 'touch' || !engine) return;
    engine.setInput(event.pointerType);
    if (engine.hover(performance.now())) wake();
  };
  const activate = event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (engine?.activate(performance.now())) wake();
  };
  const scroll = () => {
    const now = performance.now(), next = window.scrollY;
    if (engine?.scroll(next - y, now - lastScroll, now)) wake();
    y = next;
    lastScroll = now;
  };
  const watcher = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === visible) return;
    visible = entry.isIntersecting;
    sync();
  });
  watcher?.observe(link);
  const listeners = [
    [window, 'pointermove', pointer], [window, 'pointerdown', pointerDown], [window, 'pointerout', moveOut],
    [window, 'blur', leave], [window, 'resize', resize], [window, 'scroll', scroll],
    [document, 'visibilitychange', sync], [vp, 'resize', resize],
    [coarse, 'change', sync], [reduced, 'change', sync],
    [link, 'pointerenter', enter], [link, 'click', activate],
  ];
  for (const [node, type, fn] of listeners) node?.addEventListener(type, fn, { passive: true });
  sync();
  function dispose() {
    cancel();
    watcher?.disconnect();
    for (const [node, type, fn] of listeners) node?.removeEventListener(type, fn);
    delete link.dataset.avatarLive;
    signal.removeEventListener('abort', dispose);
  }
  signal.addEventListener('abort', dispose, { once: true });
  return dispose;
}
