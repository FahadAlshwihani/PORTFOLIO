import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import useRevealObserver from '../../hooks/useRevealObserver';
import ArabicDisplay from '../../i18n/ArabicDisplay';
import { getProjectPreview } from './projectMedia';
import { projectLinkId, projectPath, rememberShowcaseScroll } from './projectNavigation';
import './ProjectGallery.css';

// Editorial order is independent of the case-page sequence.
const gallery = [
  ['aarc', '#91cbb6'], ['shahm-law', '#dfb891'], ['dorina-pro', '#7aaaff'],
  ['kneeguide', '#8476d4'], ['tripsplit', '#a79ce5'], ['student-results', '#65bfbf'],
  ['terhal', '#efb798'], ['oqol', '#d78e63'], ['codeduo', '#b98ce9'], ['social', '#d189cd'],
];

function Artwork({ project, light, onPreview }) {
  const { t } = useTranslation();
  const [ref, visible] = useRevealObserver(0, undefined, { once: true });
  const [failed, setFailed] = useState(false);
  const src = getProjectPreview(project.slug)?.src;
  return (
    <div ref={ref} className="gallery-stage" data-art={project.slug}
      style={{ '--project-light': light }} data-entered={visible || undefined}>
      {visible && (src && !failed
        ? <img width="1280" height="720" src={src} decoding="async"
            onLoad={onPreview} alt={t('projects.screenshotAlt', { title: project.title })} onError={() => setFailed(true)} />
        : <span>{t('projects.previewUnavailable')}</span>)}
      <canvas aria-hidden="true" width="1" height="1" />
    </div>
  );
}

export default function Projects() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { webgl } = usePerformanceTier();
  const [host, entered] = useRevealObserver(0, undefined, { once: true });
  const [firstPreview, setFirstPreview] = useState(null);
  const projects = useMemo(() => t('projects.items', { returnObjects: true }), [t]);
  const number = new Intl.NumberFormat(i18n.resolvedLanguage || i18n.language, { minimumIntegerDigits: 2 });

  useEffect(() => {
    const area = host.current;
    if (!webgl || !area || !firstPreview || typeof IntersectionObserver === 'undefined') return undefined;
    let stopped = false;
    let dispose;
    // Let the first photograph and stage lighting paint before allocating GL.
    // With motion disabled the animation list is empty and resolves immediately.
    async function enhance() {
      const animations = firstPreview.getAnimations?.() || [];
      await Promise.allSettled(animations.map(animation => animation.finished));
      if (stopped) return;
      const { mountGallery } = await import('./galleryRenderer');
      if (!stopped) dispose = mountGallery(area);
    }
    enhance().catch(() => { /* The static artwork and links remain usable. */ });
    return () => { stopped = true; dispose?.(); };
  }, [webgl, firstPreview, host]);

  return (
    <section data-entered={entered || undefined} className="projects-section" aria-labelledby="projects-showcase-title">
      <header className="gallery-heading">
        <h2 id="projects-showcase-title"><ArabicDisplay>{t('projects.eyebrow')}</ArabicDisplay></h2>
        <bdi dir="ltr" aria-hidden="true">~/projects</bdi>
      </header>
      <ol className="project-gallery" ref={host}>
        {gallery.map(([slug, light], index) => {
          const project = projects.find(item => item.slug === slug);
          const titleId = `work-title-${slug}`;
          return (
            <li key={slug} className="gallery-piece">
              <Link id={projectLinkId(slug)} to={projectPath(slug)} state={{ showcaseDepth: 1 }}
                aria-labelledby={`${titleId} case-${slug}`} aria-describedby={`summary-${slug}`}
                onClick={event => {
                  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                    rememberShowcaseScroll(location.key, window.scrollY, slug);
                  }
                }}>
                <div className="gallery-story">
                  <div className="gallery-spec">
                    <bdi aria-hidden="true">{number.format(index + 1)}</bdi>
                    {project.tags.slice(0, 2).map(tag => <span key={tag}><bdi>{tag}</bdi></span>)}
                  </div>
                  <h3 id={titleId}>{project.title}</h3>
                  <p id={`summary-${slug}`}><ArabicDisplay tokens>{project.subtitle}</ArabicDisplay></p>
                </div>
                <Artwork project={project} light={light} onPreview={event => {
                  if (!firstPreview) setFirstPreview(event.currentTarget);
                }} />
                <span id={`case-${slug}`} className="pixel-action gallery-action">
                  {t('projects.exploreProject')} <PixelArrow />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
