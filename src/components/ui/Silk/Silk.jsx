import { useEffect, useRef } from 'react';
import { Color, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, WebGLRenderer } from 'three';
import './Silk.css';
import { usePerformanceTier } from '../../../hooks/usePerformanceTier';
import useInViewport from '../../../hooks/useInViewport';
import useHasScrolled from '../../../hooks/useHasScrolled';
import { registerSharedFrame } from '../../../hooks/useSharedRAF';
import GraphicsBoundary from '../GraphicsBoundary';

const hexToNormalizedRGB = hex => {
  hex = hex.replace('#', '');
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255
  ];
};

const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vPosition = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
varying vec2 vUv;
varying vec3 vPosition;

uniform float uTime;
uniform vec3  uColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uNoiseIntensity;

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2  r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2  rot = mat2(c, -s, s, c);
  return rot * uv;
}

void main() {
  float rnd        = noise(gl_FragCoord.xy);
  vec2  uv         = rotateUvs(vUv * uScale, uRotation);
  vec2  tex        = uv * uScale;
  float tOffset    = uSpeed * uTime;

  tex.y += 0.03 * sin(8.0 * tex.x - tOffset);

  float pattern = 0.6 +
                  0.4 * sin(5.0 * (tex.x + tex.y +
                                   cos(3.0 * tex.x + 5.0 * tex.y) +
                                   0.02 * tOffset) +
                           sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));

  vec4 col = vec4(uColor, 1.0) * vec4(pattern) - rnd / 15.0 * uNoiseIntensity;
  col.a = 1.0;
  gl_FragColor = col;
}
`;

// A single full-screen plane. Own its renderer synchronously so context
// creation, shader errors and frame callbacks share one failure path.
function SilkPlane({ speed, scale, color, noiseIntensity, rotation, active, dpr, fail }) {
  const canvasRef = useRef(null);
  const surface = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    let renderer, geometry, material, observer, stop;
    let failed = false;
    function fallback() {
      if (failed) return;
      failed = true;
      stop?.();
      fail();
    }
    canvas.addEventListener('webglcontextlost', fallback);
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.debug.onShaderError = fallback;
      geometry = new PlaneGeometry(2, 2);
      material = new ShaderMaterial({
        uniforms: {
          uSpeed: { value: speed },
          uScale: { value: scale },
          uNoiseIntensity: { value: noiseIntensity },
          uColor: { value: new Color(...hexToNormalizedRGB(color)) },
          uRotation: { value: rotation },
          uTime: { value: 0 }
        },
        vertexShader, fragmentShader
      });
      const mesh = new Mesh(geometry, material);
      const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
      camera.position.z = 1;
      let dirty = true;
      let pixelRatio;
      const draw = (_, delta) => {
        if (failed) return;
        try {
          if (dirty) {
            renderer.setDrawingBufferSize(canvas.clientWidth, canvas.clientHeight, pixelRatio);
            dirty = false;
          }
          material.uniforms.uTime.value += delta * .0001;
          renderer.render(mesh, camera);
        } catch { fallback(); }
      };
      observer = new ResizeObserver(() => { dirty = true; });
      observer.observe(canvas);
      surface.current = (enabled, limit) => {
        stop?.();
        if (failed || !enabled) return;
        const next = Math.min(window.devicePixelRatio || 1, limit);
        if (pixelRatio !== next) dirty = true;
        pixelRatio = next;
        stop = registerSharedFrame(draw);
      };
    } catch { fallback(); }
    return () => {
      failed = true;
      surface.current = null;
      stop?.();
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', fallback);
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
      // Strict Mode replays this effect on the same canvas. Only lose the
      // context if a new renderer hasn't already claimed it in this commit.
      queueMicrotask(() => {
        if (!surface.current) renderer?.forceContextLoss();
      });
    };
  }, [speed, scale, color, noiseIntensity, rotation, fail]);

  useEffect(() => { surface.current?.(active, dpr); }, [active, dpr, speed, scale, color, noiseIntensity, rotation]);
  return <canvas ref={canvasRef} />;
}

export default function Silk({ speed = 5, scale = 1, color = '#7B7481', noiseIntensity = 1.5, rotation = 0 }) {
  const wrapperRef = useRef(null);
  const { dpr, reducedMotion, webgl } = usePerformanceTier();
  const inView = useInViewport(wrapperRef, { rootMargin: '400px 0px' });
  const hasScrolled = useHasScrolled();

  return (
    <div className="silk-wrapper" ref={wrapperRef}>
      <GraphicsBoundary disabled={!webgl || reducedMotion} fallback={<div className="silk-still" />}>
        {fail => <SilkPlane {...{ speed, scale, color, noiseIntensity, rotation, dpr, fail }}
          active={inView || !hasScrolled} />}
      </GraphicsBoundary>
    </div>
  );
}
