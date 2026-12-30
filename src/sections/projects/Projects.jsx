import ArabicDisplay from '../../i18n/ArabicDisplay';
import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import Reveal from '../../components/ui/Reveal/Reveal';
import { getProjectPreview } from './projectMedia';
import { presentProject } from './projectPresentation';
import { projectPath, rememberProject, selectedProjectIndex, rememberShowcaseScroll } from './projectNavigation';
import LiquidDrag from './LiquidDrag';
import './Projects.css';

function PixelArrow({ diagonal = false }) {
  const size = diagonal ? 16 : 24;
  return <svg aria-hidden="true" className={diagonal ? 'showcase-direction' : undefined}
    width={size} height={size} viewBox={diagonal ? '0 0 16 16' : '0 0 12 12'} shapeRendering="crispEdges">
    <path fill="currentColor" d={diagonal
      ? 'M5 2h9v9h-2V6h-2v2H8v2H6v2H4v2H2v-2h2v-2h2V8h2V6h2V4H5z'
      : 'M7 1h2v2h2v2h1v2h-1v2H9v2H7V9h2V7H1V5h8V3H7z'} />
  </svg>;
}

export default function Projects({ initialSlug }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const projects = useMemo(() => t('projects.items', { returnObjects: true }), [t]);
  const [index, setIndex] = useState(() => selectedProjectIndex(projects, initialSlug || location.state?.project));
  const language = i18n.resolvedLanguage || i18n.language;
  const number = useMemo(() => new Intl.NumberFormat(language, { minimumIntegerDigits: 2 }), [language]);
  const slides = useMemo(() => projects.map(project => presentProject(project, getProjectPreview(project.slug)?.src)), [projects]);
  const project = projects[index];
  const counter = t('projects.showcaseCounter', { current: number.format(index + 1), total: number.format(projects.length) });

  return (
    <Reveal chapter as="section" className="projects-section" aria-labelledby="projects-showcase-title">
      <div className="reveal-content showcase-presentation">
      <LiquidDrag slides={slides} index={index} dir={i18n.dir()} label={t('projects.carouselLabel')}
        onChange={(next) => { setIndex(next); rememberProject(projects[next].slug); }}>
        {(go, title, artwork) => <>
          <header className="showcase-heading">
            <h2 id="projects-showcase-title"><ArabicDisplay>{t('projects.eyebrow')}</ArabicDisplay> <span className="showcase-heading-divider" aria-hidden="true">/</span> <ArabicDisplay>{t('projects.title')}</ArabicDisplay></h2>
            <p className="visually-hidden">{t('projects.subtitle')}</p>
          </header>
          {title}
          <div className="showcase-stage">
            {artwork}
            <div className="showcase-controls">
              <button className="showcase-arrow showcase-arrow--previous" type="button" onClick={() => go(-1)} aria-label={t('projects.previousProject')}><PixelArrow /></button>
              <bdi className="showcase-count showcase-count--controls" dir="ltr" aria-hidden="true">{counter}</bdi>
              <button className="showcase-arrow showcase-arrow--next" type="button" onClick={() => go(1)} aria-label={t('projects.nextProject')}><PixelArrow /></button>
            </div>
          </div>
          <div className="showcase-bottom">
            <div className="showcase-summary-stack">
              {projects.map(({ slug, subtitle }, position) => (
                <p className="showcase-summary" key={slug} aria-hidden={position !== index ? true : undefined}>
                  <ArabicDisplay tokens>{subtitle}</ArabicDisplay>
                </p>
              ))}
            </div>
            <Link id="showcase-explore" className="showcase-explore" to={projectPath(project.slug)}
              state={{ showcaseDepth: 1 }}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                rememberProject(project.slug);
                rememberShowcaseScroll(location.key, window.scrollY, project.slug);
              }}>
              <ArabicDisplay>{t('projects.exploreProject')}</ArabicDisplay> <PixelArrow diagonal />
            </Link>
          </div>
          <div className="showcase-footer">
            <bdi className="showcase-count" dir="ltr" aria-hidden="true">{counter}</bdi>
            <span>{t('projects.showcaseHint')}</span>
          </div>
          <p className="visually-hidden" aria-live="polite" aria-atomic="true">{counter}. {project.title}</p>
        </>}
      </LiquidDrag>
      </div>
    </Reveal>
  );
}
