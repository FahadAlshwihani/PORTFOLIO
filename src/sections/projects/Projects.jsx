import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import useRevealObserver from '../../hooks/useRevealObserver';
import ArabicDisplay from '../../i18n/ArabicDisplay';
import DepthCarousel from './DepthCarousel';
import { getProjectPreview } from './projectMedia';
import { projectLinkId, projectPath, rememberShowcaseScroll, wrapProjectIndex } from './projectNavigation';
import './SelectedWork.css';

const number = value => String(value).padStart(2, '0');

export default function Projects({ initialSlug }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [host, entered] = useRevealObserver(0, undefined, { once: true });
  const projects = t('projects.items', { returnObjects: true });
  const [slug, setSlug] = useState(initialSlug);
  const active = Math.max(0, projects.findIndex(item => item.slug === slug));
  const project = projects[active];
  const count = projects.length;
  const select = i => setSlug(projects[wrapProjectIndex(i, count)].slug);
  const items = projects.map(({ title, slug }) => ({
    slug, image: getProjectPreview(slug)?.src, alt: t('projects.previewAlt', { title })
  }));

  return <div className="projects-section" ref={host} data-entered={entered || undefined}>
    <header className="work-heading">
      <h2 id="projects-showcase-title"><ArabicDisplay>{t('projects.eyebrow')}</ArabicDisplay></h2>
      <div className="work-picker">
        <svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M1 4h2m3 0h11M1 9h2m3 0h11M1 14h2m3 0h11"/>
        </svg>
        {t('projects.allProjects')}
        <svg aria-hidden="true" viewBox="0 0 12 8" width="12" height="8" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m1 1 5 5 5-5"/></svg>
        <select aria-label={t('projects.allProjects')} value={project.slug} onChange={e => setSlug(e.target.value)}>
          {projects.map((item, i) => <option key={item.slug} value={item.slug}>{number(i + 1)} — {item.title}</option>)}
        </select>
      </div>
    </header>

    <DepthCarousel items={items} active={active} onChange={select} entered={entered}
      label={t('projects.carouselLabel')} rtl={i18n.dir() === 'rtl'} unavailable={t('projects.previewUnavailable')} />

    <div className="work-controls">
      <button type="button" className="pixel-action work-prev" aria-label={t('projects.previousProject')}
        onClick={() => select(active - 1)}><PixelArrow /></button>
      <bdi dir="ltr"><strong>{number(active + 1)}</strong> / {number(count)}</bdi>
      <div className="work-progress" aria-hidden="true">
        {projects.map((item, i) => <span key={item.slug} data-active={i === active || undefined} />)}
      </div>
      <button type="button" className="pixel-action work-next" aria-label={t('projects.nextProject')}
        onClick={() => select(active + 1)}><PixelArrow /></button>
    </div>

    <div className="work-details">
      <div className="work-copy" aria-live="polite" aria-atomic="true">
        <h3 id="work-title">{project.title}</h3>
        <p><ArabicDisplay tokens>{project.subtitle}</ArabicDisplay></p>
        <ul>{project.tags.slice(0, 3).map(tag => <li key={tag}><bdi>{tag}</bdi></li>)}</ul>
      </div>
      <Link id={projectLinkId(project.slug)} className="pixel-action work-case" to={projectPath(project.slug)}
        state={{ showcaseDepth: 1 }} aria-labelledby="work-case-label work-title"
        onClick={event => {
          if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            rememberShowcaseScroll(location.key, window.scrollY, project.slug);
          }
        }}>
        <span id="work-case-label">{t('projects.exploreProject')}</span><PixelArrow />
      </Link>
    </div>
  </div>;
}
