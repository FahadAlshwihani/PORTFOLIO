import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import useRevealObserver from '../../hooks/useRevealObserver';
import ArabicDisplay from '../../i18n/ArabicDisplay';
import { getProjectPreview } from './projectMedia';
import { projectPath, rememberProject, selectedProjectIndex, rememberShowcaseScroll } from './projectNavigation';
import './ProjectStudio.css';

// The project light stays on the display. Surrounding controls use FYAA ink.
const lights = {
  aarc: '#a9d7be', 'shahm-law': '#e5cbb0', kneeguide: '#b1c5f4',
  tripsplit: '#c6c4fb', 'dorina-pro': '#9dd9ed', 'student-results': '#c7c4ef',
  terhal: '#efc2a8', oqol: '#eac2a5', codeduo: '#ddbae9', social: '#ebc1e3',
};

function Preview({ project }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const src = getProjectPreview(project.slug)?.src;
  if (!src || failed) return <span>{t('projects.previewUnavailable')}</span>;
  return <img src={src} alt={t('projects.screenshotAlt', { title: project.title })}
    width="1280" height="720" decoding="async" onError={() => setFailed(true)} />;
}

export default function Projects({ initialSlug }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const projects = useMemo(() => t('projects.items', { returnObjects: true }), [t]);
  const [index, setIndex] = useState(() => selectedProjectIndex(projects, initialSlug || location.state?.project));
  const [studio, visible] = useRevealObserver(0, undefined, { once: true });
  const language = i18n.resolvedLanguage || i18n.language;
  const number = useMemo(() => new Intl.NumberFormat(language, { minimumIntegerDigits: 2 }), [language]);
  const project = projects[index];

  return (
    <section className="projects-section" aria-labelledby="projects-showcase-title">
      <div className="studio" ref={studio} data-visible={visible || undefined}>
        <header className="studio-heading">
          <h2 id="projects-showcase-title"><ArabicDisplay>{t('projects.eyebrow')}</ArabicDisplay></h2>
          <bdi dir="ltr" aria-hidden="true">~/projects</bdi>
        </header>

        <div className="studio-index" role="radiogroup" aria-labelledby="studio-index-label">
          <div className="studio-strip">
            <span id="studio-index-label">{t('projects.index')}</span>
          </div>
          {projects.map(({ slug, title, shortTitle }, position) => (
            <label key={slug} className="studio-choice">
              <input type="radio" name="studio-project" value={slug} checked={position === index}
                onChange={() => { setIndex(position); rememberProject(slug); }} />
              <span>
                <bdi aria-hidden="true">{number.format(position + 1)}</bdi>
                {shortTitle || title}
                <PixelArrow />
              </span>
            </label>
          ))}
        </div>

        <article className="studio-feature" aria-labelledby="studio-title">
          <bdi className="studio-number" dir="ltr">
            {number.format(index + 1)} <span>/ {number.format(projects.length)}</span>
          </bdi>
          {/* Share one grid cell so even the longest localized copy reserves its space. */}
          <div className="studio-copy" aria-live="polite" aria-atomic="true">
            {projects.map(({ slug, title, subtitle }, position) => (
              <div key={slug} aria-hidden={index !== position || undefined}>
                <h3 id={index === position ? 'studio-title' : undefined}>{title}</h3>
                <p><ArabicDisplay tokens>{subtitle}</ArabicDisplay></p>
              </div>
            ))}
          </div>
          <div className="studio-display" style={{ '--project-light': lights[project.slug] }}>
            <div className="studio-screen">
              {visible && <Preview key={project.slug} project={project} />}
            </div>
          </div>
          <div className="studio-caption">
            <div className="studio-rail">
              {project.tags.slice(0, 2).map(tag => <span key={tag}><bdi>{tag}</bdi></span>)}
            </div>
            <Link id="showcase-explore" className="pixel-action studio-action" to={projectPath(project.slug)}
              state={{ showcaseDepth: 1 }} aria-describedby="studio-title"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                rememberProject(project.slug);
                rememberShowcaseScroll(location.key, window.scrollY, project.slug);
              }}>
              {t('projects.exploreProject')} <PixelArrow />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
