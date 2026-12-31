import observeSize from '../../hooks/observeSize';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import usePointerCapabilities from '../../hooks/usePointerCapabilities';
import useInViewport from '../../hooks/useInViewport';
import GraphicsBoundary from '../../components/ui/GraphicsBoundary';
import './EndingScene.css';

// ogl + this heavy shader are pulled into their own chunk. The canvas
// lives behind Skills/Contact/Footer content and a blur stack, and its
// container carries the scene's solid backdrop, so there is no visible
// flash while the chunk loads — it simply starts a beat later.
const FaultyTerminal = lazy(() => import('./FaultyTerminal'));

// Per-tier budget for the shared background shader. `maxPixels` is the
// real governor (see FaultyTerminal's resize()): the canvas is now only
// ~one viewport tall, and this ceiling keeps a large/high-DPR monitor
// from rendering this very heavy shader at native 4K when it sits behind
// an 18px blur where the extra resolution isn't perceptible anyway.
const GRID = [2, 1];
const SHADER_TIER = {
  high: { dpr: 2, maxPixels: 3_500_000, glyphAA: 1 },
  medium: { dpr: 1.5, maxPixels: 2_200_000, glyphAA: 1 },
  low: { dpr: 1, maxPixels: 1_500_000, glyphAA: 0 },
  'very-low': { dpr: 0.8, maxPixels: 1_000_000, glyphAA: 0 }
};

// The single, shared FaultyTerminal canvas behind Skills' lower half +
// Contact + Footer. Mirrors HeroSilkTransition's role at the top of the
// page, running in reverse: strongest at the very bottom (Footer),
// dissolving to nothing above Skills' own midpoint. Never render a second
// instance of this.
//
// `skills` renders first (measured via ResizeObserver so the mask/blur can
// anchor precisely to its own, content-dependent height regardless of
// viewport or language), `children` (Contact + Footer) render after it —
// both sit in the same normal-flow foreground layer, above the canvas.
export default function EndingScene({ skills, children }) {
  const viewportRef = useRef(null);
  const skillsRef = useRef(null);
  const isNearViewport = useInViewport(viewportRef, { initial: false, fallback: false });
  const [started, setStarted] = useState(false);
  const [skillsHeight, setSkillsHeight] = useState(700);
  const { tier, reducedMotion, webgl } = usePerformanceTier();
  const { finePointer } = usePointerCapabilities();
  const shaderCfg = SHADER_TIER[tier] || SHADER_TIER.medium;

  // Defer both the import and GL setup. After first entry, pause in place.
  useEffect(() => {
    if (isNearViewport && webgl && !reducedMotion) setStarted(true);
  }, [isNearViewport, webgl, reducedMotion]);

  useEffect(() => {
    const el = skillsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    // Round and only commit real changes — this drives a CSS var, and a
    // sub-pixel ResizeObserver jitter shouldn't re-render EndingScene
    // (and recompute the mask) for a difference nobody can see.
    const ro = observeSize(([entry]) => {
      const next = Math.round(entry.contentRect.height);
      setSkillsHeight(prev => (Math.abs(prev - next) < 1 ? prev : next));
    }, el);
    return () => ro?.disconnect();
  }, []);

  return (
    <div className="ending-scene" style={{ '--skills-height': `${skillsHeight}px` }}>
      <div className="ending-scene-background" aria-hidden="true">
        <div className="ending-scene-viewport" ref={viewportRef} />
        {/* The shader canvas is pinned to one maximum viewport (sticky)
            instead of being stretched to the full Skills+Contact+Footer height.
            That alone cuts its per-frame fragment count by ~4-15x. The
            dissolve still reads correctly because the mask lives on the
            full-height parent above, not on this element. */}
        <div className="ending-scene-canvas">
          {started && <GraphicsBoundary>
            {fail => <Suspense fallback={null}>
              <FaultyTerminal
                onFailure={fail}
                dpr={shaderCfg.dpr}
                maxPixels={shaderCfg.maxPixels}
                glyphAA={shaderCfg.glyphAA}
                scale={2.6}
                gridMul={GRID}
                digitSize={0.85}
                timeScale={0.24}
                pause={reducedMotion || !isNearViewport}
                scanlineIntensity={0.22}
                glitchAmount={0.35}
                flickerAmount={0.18}
                noiseAmp={1.1}
                chromaticAberration={0}
                dither={0}
                curvature={0.08}
                tint="#5227FF"
                mouseReact={finePointer}
                mouseStrength={0.4}
                pageLoadAnimation={false}
                brightness={0.6}
              />
            </Suspense>}
          </GraphicsBoundary>}
        </div>
        {/* Two progressive backdrop-blur bands (was three). Each one
            re-blurs the animated shader behind it every frame, so the
            count and radii are kept as low as the look allows and scale
            down further by tier — see EndingScene.css. */}
        <div className="ending-scene-blur ending-scene-blur-1" />
        <div className="ending-scene-blur ending-scene-blur-2" />
      </div>
      <div className="ending-scene-foreground">
        <div ref={skillsRef}>{skills}</div>
        {children}
      </div>
    </div>
  );
}
