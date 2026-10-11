import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Mesh, Plane, Program, RenderTarget, Renderer, Texture, Triangle } from 'ogl';
import './FlexCarousel.css';

const PRESETS = {
  liquid: { lensWidth: 0.74, lensHeight: 1.18, tilt: 62, roundness: 1, bend: 0.34, reach: 0.38, curl: 'twist', dispersion: 0.45 },
  ribbon: { lensWidth: 0.8, lensHeight: 0.8, tilt: 0, roundness: 1, bend: 0.34, reach: 0.34, curl: 'twist', dispersion: 0.4 },
  vortex: { lensWidth: 0.7, lensHeight: 0.95, tilt: 30, roundness: 1, bend: 0.46, reach: 0.3, curl: 'twist', dispersion: 0.5 },
  arch: { lensWidth: 0.8, lensHeight: 0.8, tilt: 0, roundness: 1, bend: 0.3, reach: 0.36, curl: 'rise', dispersion: 0.4 },
};
const FIT_ASPECT = { portrait: 0.75, square: 1, landscape: 16 / 9 };
const PIXEL_BUDGET = 3.2e6;
const TAPS = 12;
// max(smootherstep(t) + 0.35 * 16t²(1-t)²), matching the lens shader's
// vertical lift plus swirl envelope. Dispersion is added separately below.
const MAX_LENS_VERTICAL_FACTOR = 1.094;
const RENDER_GUTTER_SAFETY = 4;
const wrap = (value, size) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
const easeOut = (value) => 1 - Math.pow(1 - clamp01(value), 3);
const easeOutQuint = (value) => 1 - Math.pow(1 - clamp01(value), 5);
const easeInOut = (value) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export const calculateVerticalRenderGutter = ({
  width,
  viewportHeight,
  cardHeight,
  lensWidth,
  lensHeight,
  bend,
  dispersion,
}) => {
  const cardHalf = Math.max(64, cardHeight * viewportHeight) / 2;
  const lensHalfWidth = lensWidth * width / 2;
  const lensHalfHeight = lensHeight * width / 2;
  const flow = Math.abs(bend * (lensHalfWidth + lensHalfHeight) * 0.45);
  const dispersionEnvelope = Math.abs(dispersion) * 0.06;
  const deformedHalfHeight = cardHalf + flow * (MAX_LENS_VERTICAL_FACTOR + dispersionEnvelope);

  return Math.max(0, Math.ceil(deformedHalfHeight - viewportHeight / 2 + RENDER_GUTTER_SAFETY));
};

export const calculateIntroBottomGutter = ({ viewportHeight, cardHeight }) => {
  const cardHalfAtIntroStart = Math.max(64, cardHeight * viewportHeight) * 0.55 / 2;
  const introTravel = viewportHeight * 0.56;
  return Math.max(0, Math.ceil(introTravel + cardHalfAtIntroStart - viewportHeight / 2 + RENDER_GUTTER_SAFETY));
};

const CARD_VERTEX = `#version 300 es
in vec3 position; in vec2 uv;
uniform vec4 uRect; uniform vec2 uResolution;
out vec2 vUv; out vec2 vLocal;
void main(){vUv=uv;vLocal=vec2(position.x,-position.y)*uRect.zw;vec2 px=uRect.xy+vLocal;gl_Position=vec4(px.x/uResolution.x*2.0-1.0,1.0-px.y/uResolution.y*2.0,0.0,1.0);}`;

const CARD_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tMap; uniform vec2 uSize; uniform vec2 uImage; uniform float uRadius; uniform float uAlpha; uniform float uReady; uniform float uShift; uniform float uDpr; uniform vec3 uPlaceholder;
in vec2 vUv; in vec2 vLocal; out vec4 fragColor;
float roundedBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
void main(){float sd=roundedBox(vLocal,uSize*0.5,min(uRadius,min(uSize.x,uSize.y)*0.5));float mask=clamp(0.5-sd*uDpr,0.0,1.0);vec2 local=vLocal/uSize+0.5;float ca=uSize.x/uSize.y;float ia=uImage.x/max(uImage.y,1.0);vec2 scale=ia>ca?vec2(ca/ia,1.0):vec2(1.0,ia/ca);vec2 uv=vec2(local.x,1.0-local.y);uv=(uv-0.5)*scale+0.5;uv.x+=uShift*(1.0-scale.x)*0.5;vec3 image=texture(tMap,uv).rgb;vec3 color=mix(uPlaceholder,image,uReady);float alpha=mask*uAlpha;fragColor=vec4(color*alpha,alpha);}`;

const LENS_VERTEX = `#version 300 es
in vec2 position; void main(){gl_Position=vec4(position,0.0,1.0);}`;

const LENS_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tScene; uniform vec2 uResolution; uniform float uDpr; uniform vec2 uCenter; uniform vec2 uHalf; uniform float uAngle; uniform float uExponent; uniform float uInner; uniform float uOuter; uniform float uFlow; uniform float uCurl; uniform float uDispersion; uniform float uStrength; uniform float uSceneAlpha;
out vec4 fragColor;
void main(){vec2 frag=gl_FragCoord.xy/uDpr;vec2 uv=frag/uResolution;vec2 rel=frag-vec2(uCenter.x,uResolution.y-uCenter.y);float ca=cos(uAngle),sa=sin(uAngle);vec2 local=vec2(ca*rel.x+sa*rel.y,-sa*rel.x+ca*rel.y);vec2 k=max(abs(local)/uHalf,vec2(1e-5));float nd=pow(pow(k.x,uExponent)+pow(k.y,uExponent),1.0/uExponent);vec2 grad=pow(k,vec2(uExponent-1.0))*sign(local)/uHalf*pow(nd,1.0-uExponent);float glen=max(length(grad),1e-6);float edge=(nd-1.0)/glen;vec2 outward=grad/glen;vec2 normal=vec2(ca*outward.x-sa*outward.y,sa*outward.x+ca*outward.y);vec2 along=vec2(-normal.y,normal.x);float t=clamp((edge+uInner)/(uInner+uOuter),0.0,1.0);float ramp=t*t*t*(t*(t*6.0-15.0)+10.0);float slope=16.0*t*t*(1.0-t)*(1.0-t);float reachX=rel.x/(uResolution.x*0.5);float side=smoothstep(0.02,0.3,abs(reachX))*(uCurl==0.0?sign(reachX):uCurl);float lift=ramp*side*uFlow*uStrength;vec2 swirl=along*along.y*side*slope*uFlow*uStrength*0.35;vec2 shifted=uv+(vec2(0.0,-lift)-swirl)/uResolution;vec2 texels=uResolution*uDpr;vec2 gx=dFdx(shifted),gy=dFdy(shifted);gx*=min(1.0,3.0/max(length(gx*texels),1e-4));gy*=min(1.0,3.0/max(length(gy*texels),1e-4));vec4 color=textureGrad(tScene,shifted,gx,gy);vec2 spread=vec2(0.0,side*slope*uFlow*uStrength)/uResolution*uDispersion;float spreadPx=length(spread*texels);if(color.a>0.002&&spreadPx>0.25){vec3 base=color.rgb/color.a;vec3 sumColor=vec3(0.0),sumWeight=vec3(0.0);for(int i=0;i<${TAPS};i++){float s=(float(i)+0.5)/float(${TAPS});vec4 c=textureGrad(tScene,shifted+spread*(s-0.5),gx,gy);vec3 w=max(1.0-abs(vec3(s)-vec3(0.15,0.5,0.85))*2.6,0.0)*c.a;sumColor+=c.rgb*(w/max(c.a,0.002));sumWeight+=w;}vec3 split=mix(base,sumColor/max(sumWeight,vec3(1e-4)),clamp(sumWeight*2.0,0.0,1.0));color.rgb=mix(color.rgb,clamp(split,0.0,1.0)*color.a,smoothstep(0.25,1.5,spreadPx));}fragColor=color*uSceneAlpha;}`;

const Digits = ({ value }) => (
  <span className="flex-carousel__digits">
    {String(value).padStart(2, '0').split('').map((digit, index) => (
      <span key={index} className="flex-carousel__digit">
        <span className="flex-carousel__reel" style={{ transform: `translateY(${-Number(digit) * 10}%)` }}>
          {'0123456789'.split('').map((number) => <span key={number}>{number}</span>)}
        </span>
      </span>
    ))}
  </span>
);

const FlexCarousel = forwardRef(({
  items = [], preset = 'liquid', intro = 'rise', cardHeight = 0.5, gap = 12, radius = 12,
  fit = 'landscape', squeeze = 0.2, focusOnClick = true, captions = true,
  captureWheel = false, suspended = false, onChange, onSelect, ariaLabel, previousLabel, nextLabel,
  className = '', style,
}, forwardedRef) => {
  const containerRef = useRef(null);
  const fallbackCardRef = useRef(null);
  const engineRef = useRef(null);
  const itemsRef = useRef(items);
  const callbacksRef = useRef({ onChange, onSelect });
  const settingsRef = useRef(null);
  const [active, setActive] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [fallback, setFallback] = useState(false);
  const base = PRESETS[preset] || PRESETS.liquid;
  const itemsKey = useMemo(() => items.map((item) => item.src).join('|'), [items]);

  itemsRef.current = items;
  callbacksRef.current = { onChange, onSelect };
  settingsRef.current = { intro, cardHeight, gap, radius, fit, squeeze, focusOnClick, captureWheel, suspended, ...base };

  useImperativeHandle(forwardedRef, () => ({
    closeFocus: () => engineRef.current?.closeFocus(),
    setDetailOpen: (value) => engineRef.current?.setDetailOpen(value),
    focus: () => containerRef.current?.focus(),
    getElement: () => containerRef.current,
  }), []);

  useEffect(() => { engineRef.current?.setItems(itemsRef.current); }, [itemsKey]);
  useEffect(() => { engineRef.current?.wake(); });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !itemsRef.current.length) return undefined;
    let renderer;
    try {
      renderer = new Renderer({ dpr: 1, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, webgl: 2 });
    } catch {
      setFallback(true);
      setRevealed(true);
      return undefined;
    }
    const gl = renderer.gl;
    if (!renderer.isWebgl2) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setFallback(true);
      setRevealed(true);
      return undefined;
    }
    const canvas = gl.canvas;
    canvas.className = 'flex-carousel__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.prepend(canvas);
    gl.clearColor(0, 0, 0, 0);

    const cardProgram = new Program(gl, { vertex: CARD_VERTEX, fragment: CARD_FRAGMENT, transparent: true, depthTest: false, depthWrite: false, uniforms: {
      tMap: { value: new Texture(gl) }, uRect: { value: [0, 0, 1, 1] }, uResolution: { value: [1, 1] },
      uSize: { value: [1, 1] }, uImage: { value: [1, 1] }, uRadius: { value: 12 }, uAlpha: { value: 1 },
      uReady: { value: 0 }, uShift: { value: 0 }, uDpr: { value: 1 }, uPlaceholder: { value: [0.16, 0.08, 0.28] },
    } });
    cardProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cardMesh = new Mesh(gl, { geometry: new Plane(gl), program: cardProgram });
    const target = new RenderTarget(gl, { width: 2, height: 2, depth: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR });
    const lensUniforms = {
      tScene: { value: target.texture }, uResolution: { value: [1, 1] }, uDpr: { value: 1 }, uCenter: { value: [0, 0] },
      uHalf: { value: [1, 1] }, uAngle: { value: 0 }, uExponent: { value: 2 }, uInner: { value: 60 }, uOuter: { value: 80 },
      uFlow: { value: 0 }, uCurl: { value: 0 }, uDispersion: { value: 0 }, uStrength: { value: 0 }, uSceneAlpha: { value: 0 },
    };
    const lensMesh = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: LENS_VERTEX, fragment: LENS_FRAGMENT, uniforms: lensUniforms, depthTest: false, depthWrite: false }) });
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const anisotropy = renderer.getExtension('EXT_texture_filter_anisotropic') ? 8 : 0;
    let slots = [], width = 1, height = 1, viewportHeight = 1, rowCenter = 0.5;
    const initialStyle = getComputedStyle(container);
    let topGutter = Number.parseFloat(initialStyle.getPropertyValue('--flex-carousel-render-gutter-top')) || 0;
    let bottomGutter = Number.parseFloat(initialStyle.getPropertyValue('--flex-carousel-render-gutter-bottom')) || 0;
    let pos = 0, goal = 0, velocity = 0, raf = 0, last = performance.now();
    let visible = true, alive = true, dirty = true, activeIndex = -1, layout = null, resnap = false, instances = [], hover = '';
    let pendingSelection = -1, detailOpen = false;
    let introT = 0, introRunning = true, introDone = false, introReadyAt = performance.now();
    const focus = { index: -1, t: 0, v: 0, target: 0 };
    const pointer = { x: 0, y: 0, down: false, over: false, dragging: false, touch: false, id: -1, startX: 0, startY: 0, startPos: 0, samples: [] };

    const start = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const disposeSlot = (slot) => { slot.image.onload = null; slot.image.onerror = null; gl.deleteTexture(slot.texture.texture); };
    const loadSlot = (item, index) => {
      const texture = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR, anisotropy });
      const image = new Image();
      image.decoding = 'async';
      const slot = { item, index, texture, image, aspect: 16 / 9, size: [16, 9], color: [0.16, 0.08, 0.28], loaded: false, failed: false, ready: 0 };
      image.onload = () => { if (!alive || !slots.includes(slot)) return; texture.image = image; texture.needsUpdate = true; slot.size = [image.naturalWidth || 16, image.naturalHeight || 9]; slot.aspect = slot.size[0] / slot.size[1]; slot.loaded = true; dirty = true; start(); };
      image.onerror = () => { if (!alive) return; slot.failed = true; dirty = true; start(); };
      image.src = item.src;
      return slot;
    };
    const closeFocus = () => {
      if (!focus.target) return false;
      pendingSelection = -1; focus.target = 0; setFocusOpen(false); dirty = true; start(); return true;
    };
    const setDetailOpen = (value) => { detailOpen = Boolean(value); dirty = true; start(); };
    const setItems = (next) => {
      slots.forEach(disposeSlot); slots = next.map(loadSlot); activeIndex = -1; layout = null; resnap = true;
      focus.target = 0; focus.t = 0; focus.v = 0; setFocusOpen(false);
      introT = 0; introRunning = true; introDone = false; introReadyAt = performance.now(); setRevealed(false); dirty = true; start();
    };
    const metrics = (settings) => {
      const cardH = Math.max(64, settings.cardHeight * viewportHeight);
      const widths = slots.map((slot) => (FIT_ASPECT[settings.fit] || slot.aspect) * cardH);
      const centers = []; let cursor = 0;
      widths.forEach((cardWidth) => { centers.push(cursor + cardWidth / 2); cursor += cardWidth + settings.gap; });
      return { cardH, widths, centers, gap: settings.gap, loop: Math.max(cursor, 1) };
    };
    const nearest = (m, at) => m.centers.reduce((best, center, index) => Math.abs(wrap(center - at, m.loop)) < best.distance ? { index, distance: Math.abs(wrap(center - at, m.loop)) } : best, { index: 0, distance: Infinity }).index;
    const snap = (m, at) => at + wrap(m.centers[nearest(m, at)] - at, m.loop);
    const step = (m, delta) => {
      let at = snap(m, goal), index = nearest(m, at); const count = m.centers.length;
      for (let i = 0; i < Math.abs(delta); i += 1) { const next = (index + (delta > 0 ? 1 : count - 1)) % count; at += (delta > 0 ? 1 : -1) * (m.widths[index] / 2 + m.gap + m.widths[next] / 2); index = next; }
      goal = at; dirty = true; start();
    };
    const openFocus = (index) => { focus.index = index; focus.target = 1; setFocusOpen(true); dirty = true; start(); };
    const resize = () => {
      width = Math.max(1, container.clientWidth);
      viewportHeight = Math.max(1, container.clientHeight - topGutter - bottomGutter);
      const liquidGutter = calculateVerticalRenderGutter({
        width,
        viewportHeight,
        cardHeight: settingsRef.current.cardHeight,
        lensWidth: settingsRef.current.lensWidth,
        lensHeight: settingsRef.current.lensHeight,
        bend: settingsRef.current.bend,
        dispersion: settingsRef.current.dispersion,
      });
      const introBottomGutter = calculateIntroBottomGutter({
        viewportHeight,
        cardHeight: settingsRef.current.cardHeight,
      });
      const nextTopGutter = liquidGutter;
      const nextBottomGutter = Math.max(liquidGutter, introBottomGutter);
      if (nextTopGutter !== topGutter || nextBottomGutter !== bottomGutter) {
        topGutter = nextTopGutter;
        bottomGutter = nextBottomGutter;
        container.style.setProperty('--flex-carousel-render-gutter-top', `${topGutter}px`);
        container.style.setProperty('--flex-carousel-render-gutter-bottom', `${bottomGutter}px`);
      }
      height = viewportHeight + topGutter + bottomGutter;
      rowCenter = topGutter + viewportHeight / 2;
      container.style.setProperty('--flex-carousel-card-half', `${Math.max(64, settingsRef.current.cardHeight * viewportHeight) / 2}px`);
      container.style.setProperty('--flex-carousel-row-center', `${rowCenter}px`);
      const cap = width < 768 ? 1.35 : 1.75;
      renderer.dpr = Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(PIXEL_BUDGET / (width * height)));
      renderer.setSize(width, height); target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
      lensUniforms.tScene.value = target.texture; dirty = true; start();
    };
    function frame(now) {
      raf = 0; if (!alive) return;
      const settings = settingsRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      if (!settings || !slots.length) return;
      const m = metrics(settings); let animating = false;
      if (resnap) { goal = snap(m, goal); pos = goal; velocity = 0; resnap = false; }
      else if (layout && layout.loop !== m.loop) { const index = nearest(layout, pos); const offset = wrap(pos - layout.centers[index], layout.loop); pos = m.centers[index] + offset * (m.widths[index] / layout.widths[index]); goal = snap(m, pos); animating = true; }
      layout = m;
      if (introRunning && (slots.every((slot) => slot.loaded || slot.failed) || now - introReadyAt > 3000)) {
        introT = Math.min(1, introT + dt / (reduced ? 0.35 : 1.65));
        if (introT >= 1) { introRunning = false; introDone = true; setRevealed(true); }
        animating = true;
      }
      if (!pointer.dragging) {
        const stiffness = 55, damping = 2 * Math.sqrt(stiffness), steps = Math.ceil(dt / (1 / 240)), h = dt / steps;
        for (let i = 0; i < steps; i += 1) { const acceleration = stiffness * (goal - pos) - damping * velocity; velocity += acceleration * h; pos += velocity * h; }
        if (Math.abs(goal - pos) < 0.05 && Math.abs(velocity) < 0.5) { pos = goal; velocity = 0; } else animating = true;
      } else animating = true;
      if (Math.abs(pos) > m.loop * 8) { const shift = Math.round(pos / m.loop) * m.loop; pos -= shift; goal -= shift; pointer.startPos -= shift; }
      const current = nearest(m, pos);
      if (current !== activeIndex) { activeIndex = current; setActive(current); callbacksRef.current.onChange?.(current, itemsRef.current[current]); }
      const focusK = 64; focus.v += (focusK * (focus.target - focus.t) - 2 * Math.sqrt(focusK) * focus.v) * dt; focus.t += focus.v * dt;
      if (Math.abs(focus.target - focus.t) < 0.0005 && Math.abs(focus.v) < 0.001) { focus.t = focus.target; focus.v = 0; } else animating = true;
      const focusEase = easeInOut(clamp01(focus.t));
      const cardW = focus.index >= 0 ? m.widths[focus.index] : m.cardH * 16 / 9;
      const focusScale = Math.max(1, Math.min(1.28, viewportHeight * 0.82 / m.cardH, width * 0.88 / cardW));
      container.style.setProperty('--flex-carousel-lift', (1 + (focusScale - 1) * focusEase).toFixed(4));
      slots.forEach((slot) => { if (slot.loaded && slot.ready < 1) { slot.ready = Math.min(1, slot.ready + dt / 0.35); animating = true; } });
      if (dirty || animating || pointer.dragging) {
        dirty = false; instances = [];
        const sceneAlpha = introDone ? 1 : easeOut(introT * 2.2); const strength = introDone ? 1 : easeInOut((introT - 0.28) / 0.72);
        const travel = Math.min(Math.abs(velocity) / 2600, 1), shrink = 1 - clamp01(settings.squeeze) * travel;
        const draws = [], homeX = width / 2, homeY = rowCenter;
        slots.forEach((slot, index) => {
          const cardWidth = m.widths[index], baseRel = wrap(m.centers[index] - pos, m.loop);
          for (let copy = -3; copy <= 3; copy += 1) {
            const rel = baseRel + copy * m.loop; if (Math.abs(rel) - cardWidth / 2 > width + 40) continue;
            const delay = Math.min(Math.abs(rel) / (width * 0.6), 1) * 0.26;
            const localIntro = introDone ? 1 : clamp01((introT - delay) / 0.66);
            let x = homeX + rel, alpha = sceneAlpha * clamp01(localIntro * 4), scale = shrink * (0.55 + 0.45 * easeOutQuint(localIntro));
            let y = homeY + (1 - easeOutQuint(localIntro)) * viewportHeight * 0.56;
            if (focus.t > 0) {
              if (index === focus.index && Math.abs(rel) < cardWidth) scale *= 1 + (focusScale - 1) * focusEase;
              else { const part = easeInOut(clamp01(focus.t * 1.25 - Math.min(Math.abs(rel) / width, 1) * 0.25)); x += Math.sign(rel) * part * width * 0.7; alpha *= 1 - part; }
            }
            const cw = cardWidth * scale, ch = m.cardH * scale; if (alpha <= 0.001 || x + cw / 2 < -40 || x - cw / 2 > width + 40) continue;
            draws.push({ index, rel, x, y, cw, ch, alpha });
          }
        });
        draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel)); let first = true;
        cardProgram.uniforms.uResolution.value = [width, height]; cardProgram.uniforms.uDpr.value = renderer.dpr; cardProgram.uniforms.uRadius.value = settings.radius;
        draws.forEach((draw) => { const slot = slots[draw.index]; cardProgram.uniforms.tMap.value = slot.texture; cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2]; cardProgram.uniforms.uSize.value = [draw.cw, draw.ch]; cardProgram.uniforms.uImage.value = slot.size; cardProgram.uniforms.uAlpha.value = detailOpen && draw.index === focus.index && Math.abs(draw.rel) < draw.cw ? 0 : draw.alpha; cardProgram.uniforms.uReady.value = slot.ready; cardProgram.uniforms.uShift.value = reduced ? 0 : Math.max(-1, Math.min(1, draw.rel / (width * 0.75))); cardProgram.uniforms.uPlaceholder.value = slot.color; renderer.render({ scene: cardMesh, target, clear: first }); first = false; instances.push({ index: draw.index, x0: draw.x - draw.cw / 2, x1: draw.x + draw.cw / 2, y0: draw.y - draw.ch / 2, y1: draw.y + draw.ch / 2, rel: draw.rel }); });
        if (first) { renderer.bindFramebuffer(target); gl.viewport(0, 0, target.width, target.height); gl.clear(gl.COLOR_BUFFER_BIT); }
        renderer.bindFramebuffer(); target.texture.bind(); gl.generateMipmap(gl.TEXTURE_2D);
        const halfW = settings.lensWidth * width / 2, halfH = settings.lensHeight * width / 2, inner = Math.max(4, settings.reach * (halfW + halfH) * 0.5);
        Object.assign(lensUniforms.uResolution, { value: [width, height] }); lensUniforms.uDpr.value = renderer.dpr; lensUniforms.uCenter.value = [width / 2, rowCenter]; lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)]; lensUniforms.uAngle.value = settings.tilt * Math.PI / 180; lensUniforms.uExponent.value = 2 + Math.pow(1 - clamp01(settings.roundness), 1.5) * 10; lensUniforms.uInner.value = inner; lensUniforms.uOuter.value = inner * 1.6; lensUniforms.uFlow.value = settings.bend * (halfW + halfH) * 0.45; lensUniforms.uCurl.value = settings.curl === 'rise' ? 1 : settings.curl === 'fall' ? -1 : 0; lensUniforms.uDispersion.value = settings.dispersion * 0.12; lensUniforms.uStrength.value = strength * (1 - focusEase); lensUniforms.uSceneAlpha.value = sceneAlpha; renderer.render({ scene: lensMesh });
      }
      if (pendingSelection >= 0 && focus.t >= 0.96) {
        const focusedCard = instances
          .filter((item) => item.index === pendingSelection)
          .sort((a, b) => Math.abs(a.rel) - Math.abs(b.rel))[0];
        if (focusedCard) {
          const rect = container.getBoundingClientRect();
          const index = pendingSelection;
          pendingSelection = -1;
          callbacksRef.current.onSelect?.(index, itemsRef.current[index], {
            left: rect.left + focusedCard.x0,
            top: rect.top + focusedCard.y0,
            width: focusedCard.x1 - focusedCard.x0,
            height: focusedCard.y1 - focusedCard.y0,
          });
        }
      }
      let nextHover = '';
      if (!settings.suspended && pointer.over && !pointer.dragging && introDone && settings.focusOnClick) { const hit = instances.find((item) => pointer.x >= item.x0 && pointer.x <= item.x1 && pointer.y >= item.y0 && pointer.y <= item.y1); nextHover = focus.target > 0 ? 'close' : hit ? 'open' : ''; }
      if (nextHover !== hover) { hover = nextHover; if (hover) container.dataset.hover = hover; else delete container.dataset.hover; }
      if (visible && (animating || introRunning || dirty || pointer.down)) raf = requestAnimationFrame(frame);
    }
    const localPoint = (event) => { const rect = container.getBoundingClientRect(); return [event.clientX - rect.left, event.clientY - rect.top]; };
    const pointerDown = (event) => { if (settingsRef.current.suspended || (event.button !== undefined && event.button > 0)) return; const [x, y] = localPoint(event); pointer.down = true; pointer.id = event.pointerId; pointer.touch = event.pointerType === 'touch'; pointer.startX = x; pointer.startY = y; pointer.x = x; pointer.y = y; pointer.startPos = pos; pointer.dragging = false; pointer.samples = [{ x, time: performance.now() }]; if (introRunning) introT = 1; dirty = true; start(); };
    const pointerMove = (event) => { const [x, y] = localPoint(event); pointer.x = x; pointer.y = y; pointer.over = true; if (pointer.down && event.pointerId === pointer.id) { const dx = x - pointer.startX, dy = y - pointer.startY, slop = pointer.touch ? 10 : 5; if (!pointer.dragging) { if (pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) { pointer.down = false; return; } if (Math.abs(dx) > slop) { pointer.dragging = true; pointer.startX = x; pointer.startPos = pos; closeFocus(); try { container.setPointerCapture(event.pointerId); } catch {} container.dataset.dragging = ''; } } if (pointer.dragging) { pos = pointer.startPos - (x - pointer.startX); goal = pos; velocity = 0; const time = performance.now(); pointer.samples.push({ x, time }); while (pointer.samples.length > 2 && time - pointer.samples[0].time > 100) pointer.samples.shift(); } } dirty = true; start(); };
    const pointerUp = (event) => { if (!pointer.down || event.pointerId !== pointer.id) return; pointer.down = false; delete container.dataset.dragging; const m = metrics(settingsRef.current); if (pointer.dragging) { pointer.dragging = false; const first = pointer.samples[0], lastSample = pointer.samples[pointer.samples.length - 1], now = performance.now(); velocity = first && lastSample && lastSample.time > first.time && now - lastSample.time < 70 ? -((lastSample.x - first.x) / (lastSample.time - first.time)) * 1000 : 0; goal = snap(m, pos + velocity * 0.32); start(); return; } if (closeFocus()) return; const [x, y] = localPoint(event); const hit = instances.find((item) => x >= item.x0 && x <= item.x1 && y >= item.y0 && y <= item.y1); if (!hit) return; if (hit.index === activeIndex && Math.abs(goal - pos) < 2) { if (settingsRef.current.focusOnClick) { pendingSelection = hit.index; openFocus(hit.index); } else callbacksRef.current.onSelect?.(hit.index, itemsRef.current[hit.index]); } else { const rel = (hit.x0 + hit.x1) / 2 - width / 2; goal = snap(m, pos + rel); start(); } };
    const pointerLeave = () => { pointer.over = false; dirty = true; start(); };
    const pointerCancel = () => { pointer.down = false; pointer.dragging = false; delete container.dataset.dragging; goal = snap(metrics(settingsRef.current), pos); start(); };
    const wheel = (event) => { if (settingsRef.current.suspended || event.ctrlKey) return; let dx = event.deltaX, dy = event.deltaY; if (event.shiftKey && Math.abs(dx) < Math.abs(dy)) { dx = dy; dy = 0; } const horizontal = Math.abs(dx) > Math.abs(dy); if (!horizontal && !settingsRef.current.captureWheel) return; event.preventDefault(); closeFocus(); goal += Math.max(-120, Math.min(120, horizontal ? dx : dy)) * 1.25; start(); };
    const keyDown = (event) => { if (settingsRef.current.suspended) return; const m = metrics(settingsRef.current); if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); closeFocus(); step(m, 1); } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); closeFocus(); step(m, -1); } else if (event.key === 'Home') { event.preventDefault(); closeFocus(); goal += wrap(m.centers[0] - goal, m.loop); start(); } else if (event.key === 'End') { event.preventDefault(); closeFocus(); goal += wrap(m.centers[m.centers.length - 1] - goal, m.loop); start(); } else if (event.key === 'Escape') { if (closeFocus()) event.preventDefault(); } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (closeFocus() || activeIndex < 0) return; if (settingsRef.current.focusOnClick) { pendingSelection = activeIndex; openFocus(activeIndex); } else callbacksRef.current.onSelect?.(activeIndex, itemsRef.current[activeIndex]); } };
    const contextLost = (event) => { event.preventDefault(); alive = false; cancelAnimationFrame(raf); setFallback(true); setRevealed(true); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    }, { rootMargin: '180px 0px' });
    const resizeObserver = new ResizeObserver(([entry]) => {
      if (Math.abs(entry.contentRect.width - width) < 0.5) return;
      resize();
    });
    container.addEventListener('pointerdown', pointerDown); container.addEventListener('pointermove', pointerMove); container.addEventListener('pointerup', pointerUp); container.addEventListener('pointerleave', pointerLeave); container.addEventListener('pointercancel', pointerCancel); container.addEventListener('wheel', wheel, { passive: false }); container.addEventListener('keydown', keyDown); canvas.addEventListener('webglcontextlost', contextLost); observer.observe(container); resizeObserver.observe(container);
    engineRef.current = { wake: () => { dirty = true; start(); }, setItems, closeFocus, setDetailOpen };
    resize(); setItems(itemsRef.current);
    return () => { alive = false; visible = false; engineRef.current = null; cancelAnimationFrame(raf); observer.disconnect(); resizeObserver.disconnect(); container.removeEventListener('pointerdown', pointerDown); container.removeEventListener('pointermove', pointerMove); container.removeEventListener('pointerup', pointerUp); container.removeEventListener('pointerleave', pointerLeave); container.removeEventListener('pointercancel', pointerCancel); container.removeEventListener('wheel', wheel); container.removeEventListener('keydown', keyDown); canvas.removeEventListener('webglcontextlost', contextLost); slots.forEach(disposeSlot); gl.getExtension('WEBGL_lose_context')?.loseContext(); container.style.removeProperty('--flex-carousel-render-gutter-top'); container.style.removeProperty('--flex-carousel-render-gutter-bottom'); container.style.removeProperty('--flex-carousel-card-half'); container.style.removeProperty('--flex-carousel-row-center'); canvas.remove(); };
  }, []);

  const current = items[active] || items[0];
  const selectFallback = () => {
    if (!current || suspended) return;
    const rect = fallbackCardRef.current?.getBoundingClientRect();
    callbacksRef.current.onSelect?.(active, current, rect ? {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    } : null);
  };
  const moveFallback = (delta) => {
    if (suspended) return;
    setActive((index) => {
      const next = (index + delta + items.length) % items.length;
      callbacksRef.current.onChange?.(next, items[next]);
      return next;
    });
  };

  return (
    <div ref={containerRef} className={`flex-carousel ${fallback ? 'is-fallback' : ''} ${className}`.trim()} style={{ ...style, '--flex-carousel-half': `${Math.min(Math.max(cardHeight, 0.05), 1) * 50}%` }} role="region" aria-roledescription="carousel" aria-label={ariaLabel} aria-hidden={suspended || undefined} tabIndex={suspended ? -1 : 0}>
      {fallback && current && (
        <div className="flex-carousel__fallback">
          <button type="button" className="flex-carousel__fallback-nav" onClick={() => moveFallback(-1)} aria-label={previousLabel} tabIndex={suspended ? -1 : 0}>←</button>
          <button ref={fallbackCardRef} type="button" className="flex-carousel__fallback-card" onClick={selectFallback} aria-label={current.alt} tabIndex={suspended ? -1 : 0}>
            <img src={current.src} alt="" decoding="async" />
          </button>
          <button type="button" className="flex-carousel__fallback-nav" onClick={() => moveFallback(1)} aria-label={nextLabel} tabIndex={suspended ? -1 : 0}>→</button>
        </div>
      )}
      {captions && current && (revealed || fallback) && (
        <div className="flex-carousel__caption" aria-hidden="true">
          <span key={`${active}-${current.title}`} className="flex-carousel__title">{current.title}{current.subtitle && <span className="flex-carousel__subtitle">{current.subtitle}</span>}</span>
          <span className="flex-carousel__count" data-hidden={focusOpen ? '' : undefined}><Digits value={active + 1} /><span className="flex-carousel__slash">/</span><span>{String(items.length).padStart(2, '0')}</span></span>
        </div>
      )}
      <div className="flex-carousel__live" aria-live="polite" aria-atomic="true">{current ? `${current.alt}, ${active + 1} / ${items.length}` : ''}</div>
    </div>
  );
});

FlexCarousel.displayName = 'FlexCarousel';
export default FlexCarousel;
