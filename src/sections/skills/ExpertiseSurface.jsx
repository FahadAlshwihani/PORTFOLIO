import { useEffect, useRef } from 'react';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';

export default function ExpertiseSurface({ host }) {
  const canvas = useRef(null);
  const { webgl } = usePerformanceTier();
  useEffect(() => {
    const area = host.current;
    const surface = canvas.current;
    if (!webgl || !area || !surface || typeof IntersectionObserver === 'undefined') return undefined;
    let disposed = false;
    let cleanup;
    const load = entries => {
      if (disposed || !entries.some(entry => entry.isIntersecting)) return;
      preload.disconnect();
      import('./expertiseRenderer').then(({ mountExpertise }) => {
        if (!disposed) cleanup = mountExpertise(area, surface);
      }).catch(() => { /* The original SVGs remain visible. */ });
    };
    let preload;
    try {
      preload = new IntersectionObserver(load, { rootMargin: '160px 0px' });
      preload.observe(area);
    } catch {
      preload?.disconnect();
      return undefined;
    }
    return () => { disposed = true; preload.disconnect(); cleanup?.(); };
  }, [host, webgl]);
  return <canvas ref={canvas} className="expertise-surface" aria-hidden="true" />;
}
