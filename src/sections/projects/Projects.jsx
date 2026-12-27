import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { getProjectPreview } from './projectMedia';
import { presentProject } from './projectPresentation';
import { projectPath, rememberProject, selectedProjectIndex, rememberShowcaseScroll } from './projectNavigation';
import LiquidDrag from './LiquidDrag';
import './Projects.css';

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
    <section className="projects-section" aria-labelledby="projects-showcase-title">
      <LiquidDrag slides={slides} index={index} dir={i18n.dir()} label={t('projects.carouselLabel')}
        onChange={(next) => { setIndex(next); rememberProject(projects[next].slug); }}>
        {(go, title) => <>
          <header className="showcase-heading">
            <div><p>{t('projects.eyebrow')}</p><h2 id="projects-showcase-title">{t('projects.title')}</h2></div>
            <p className="showcase-introduction">{t('projects.subtitle')}</p>
          </header>
          {title}
          <div className="showcase-bottom">
            <p className="showcase-summary">{project.subtitle}</p>
            <Link id="showcase-explore" className="showcase-explore" to={projectPath(project.slug)}
              state={{ showcaseDepth: 1 }}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                rememberProject(project.slug);
                rememberShowcaseScroll(location.key, window.scrollY, project.slug);
              }}>
              {t('projects.exploreProject')} <span className="showcase-direction" aria-hidden="true">↗</span>
            </Link>
            <div className="showcase-controls">
              <button type="button" onClick={() => go(-1)} aria-label={t('projects.previousProject')}><span aria-hidden="true">←</span></button>
              <bdi className="showcase-count" dir="ltr" aria-hidden="true">{counter}</bdi>
              <button type="button" onClick={() => go(1)} aria-label={t('projects.nextProject')}><span aria-hidden="true">→</span></button>
            </div>
          </div>
          <p className="visually-hidden" aria-live="polite" aria-atomic="true">{counter}. {project.title}</p>
        </>}
      </LiquidDrag>
    </section>
  );
}
