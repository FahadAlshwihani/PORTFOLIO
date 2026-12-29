import { useEffect, useRef } from 'react';

export default function ExpertiseSurface({ host }) {
  const canvas = useRef(null);
  useEffect(() => {
    const area = host.current;
    const surface = canvas.current;
    if (!area || !surface || typeof IntersectionObserver === 'undefined') return undefined;
    let disposed = false;
    let cleanup;
    const preload = new IntersectionObserver(entries => {
      if (disposed || !entries.some(entry => entry.isIntersecting)) return;
      preload.disconnect();
      import('./expertiseRenderer').then(({ mountExpertise }) => {
        if (!disposed) cleanup = mountExpertise(area, surface);
      }).catch(() => { /* The original SVGs remain visible. */ });
    }, { rootMargin: '160px 0px' });
    preload.observe(area);
    return () => { disposed = true; preload.disconnect(); cleanup?.(); };
  }, [host]);
  return <canvas ref={canvas} className="expertise-surface" aria-hidden="true" />;
}
