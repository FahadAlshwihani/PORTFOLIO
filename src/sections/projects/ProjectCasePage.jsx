import ArabicDisplay from '../../i18n/ArabicDisplay';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import EngineeringStudy from './EngineeringStudy';
import { getProjectMedia, getProjectImageAlt } from './projectMedia';
import { projectPath, rememberProject, wrapProjectIndex } from './projectNavigation';
import { portfolioOrigin } from '../../app/professionalProfile';
import { tryCopyPublicLink } from '../../app/publicClipboard';
import './Projects.css';

const ArrowIcon = () => (
  <svg className="project-case-link-icon project-case-link-icon--arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M3 8h9M8 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LockIcon = () => (
  <svg className="project-case-link-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const ShareIcon = () => (
  <svg className="project-case-share-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <circle cx="4" cy="8" r="1.75" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="12" cy="3.5" r="1.75" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="12" cy="12.5" r="1.75" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.5 7.1 10.4 4.4M5.5 8.9l4.9 2.7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const copyShareUrl = async (url) => {
  if (await tryCopyPublicLink(url)) return;

  const textarea = document.createElement('textarea');
  textarea.value = url;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const focus = document.activeElement;
  let copied;
  try { copied = document.execCommand?.('copy'); }
  finally { textarea.remove(); focus?.focus?.({ preventScroll: true }); }
  if (!copied) throw new Error('Unable to copy project share URL');
};

export function ProjectCaseContent({ project, media, t, back, previous, next }) {
  const videoRef = useRef(null);
  const shareFeedbackTimerRef = useRef(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [shareStatus, setShareStatus] = useState('');
  const [videoError, setVideoError] = useState(false);
  const gallery = media.items || [];
  useEffect(() => {
    const video = videoRef.current;
    if (video && !video.getAttribute('src')) video.setAttribute('src', media.src);
    return () => {
      window.clearTimeout(shareFeedbackTimerRef.current);
      if (!video) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [media.src]);

  const architecture = project.architecture || {};
  const architectureRows = [
    { key: 'frontend', label: t('projects.architectureFrontend'), value: architecture.frontend },
    { key: 'backend', label: t('projects.architectureBackend'), value: architecture.backend },
    { key: 'database', label: t('projects.architectureDatabase'), value: architecture.database },
    { key: 'deployment', label: t('projects.architectureDeployment'), value: architecture.deployment },
  ].filter((row) => row.value);

  const infoRows = [
    { key: 'client', label: t('projects.clientLabel'), value: project.client },
    { key: 'year', label: t('projects.yearLabel'), value: project.year },
    { key: 'role', label: t('projects.roleLabel'), value: project.role },
    { key: 'status', label: t('projects.statusLabel'), value: project.status },
    {
      key: 'repository',
      label: t('projects.repositoryLabel'),
      value: project.isPrivate ? t('projects.repoPrivate') : t('projects.repoPublic'),
    },
  ].filter((row) => row.value);

  const overviewSegments = Array.isArray(project.overview) ? project.overview : [];
  const safeImageIndex = activeImageIndex < gallery.length ? activeImageIndex : 0;
  const activeImage = gallery[safeImageIndex];
  const activeImageAlt = getProjectImageAlt(project.title, activeImage);

  const handleShare = async () => {
    const shareUrl = new URL(projectPath(project.slug), portfolioOrigin);
    const payload = {
      title: project.title,
      text: t('projects.shareVideoText', { title: project.title }),
      url: shareUrl.toString(),
    };

    try {
      if (navigator.share) {
        await navigator.share(payload);
        setShareStatus(t('projects.sharedVideo'));
      } else {
        await copyShareUrl(payload.url);
        setShareStatus(t('projects.copiedVideoLink'));
      }
    } catch (error) {
      if (error?.name === 'AbortError') return;
      try {
        await copyShareUrl(payload.url);
        setShareStatus(t('projects.copiedVideoLink'));
      } catch {
        setShareStatus(t('projects.shareVideoFailed'));
      }
    }

    window.clearTimeout(shareFeedbackTimerRef.current);
    shareFeedbackTimerRef.current = window.setTimeout(() => setShareStatus(''), 2400);
  };

  return (
    <main id="main-content" tabIndex={-1} className="project-case-page">
      <article className="project-case">
        {back}
            <Reveal as="header" chapter className="project-case-header"><div className="reveal-content">
              <h1 id="project-case-title" className="project-case-title" tabIndex={-1}>{project.title}</h1>
              {project.subtitle && <p className="project-case-subtitle"><ArabicDisplay tokens>{project.subtitle}</ArabicDisplay></p>}
              {project.badge && <span className="project-case-badge">{project.badge}</span>}
            </div></Reveal>

            {media.type === 'video' && (
              <div className="project-case-media-block">
                <div className="project-case-media project-case-media--video">
                  <video
                    ref={videoRef}
                    src={media.src}
                    poster={media.preview?.src}
                    controls
                    playsInline
                    preload="metadata"
                    onError={() => setVideoError(true)}
                    dir="ltr"
                    aria-label={t('projects.videoAria', { title: project.title })}
                  >
                    {t('projects.videoUnsupported')}
                  </video>
                </div>
                {videoError && <p className="project-case-video-error" role="status">
                  {t('projects.videoError')} <a href={media.src}>{t('projects.openVideo')}</a>
                </p>}
                <Reveal chapter><div className="project-case-media-actions reveal-content">
                  <button
                    type="button"
                    className="project-case-share"
                    onClick={handleShare}
                    aria-label={t('projects.shareVideoAria', { title: project.title })}
                  >
                    <ShareIcon />
                    <span>{t('projects.shareVideo')}</span>
                  </button>
                  <span className="project-case-share-status" role="status" aria-live="polite">
                    {shareStatus}
                  </span>
                </div></Reveal>
              </div>
            )}

            {media.type === 'images' && activeImage && (
              <Reveal chapter className="project-case-media-block">
                <div className="project-case-media project-case-media--images reveal-content">
                  <img src={activeImage.src} alt={activeImageAlt} decoding="async" />
                </div>
              </Reveal>
            )}

            {infoRows.length > 0 && (
              <Reveal chapter><div className="project-case-info reveal-content">
                {infoRows.map((row) => (
                  <div className="project-case-info-item" key={row.key}>
                    <span className="project-case-info-label">{row.label}</span>
                    <span className="project-case-info-value">{row.value}</span>
                  </div>
                ))}
              </div></Reveal>
            )}

            <EngineeringStudy project={project} t={t} />
            <div className="project-case-body">
              <div className="project-case-narrative">
            {overviewSegments.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading"><ArabicDisplay>{t('projects.overviewLabel')}</ArabicDisplay></h2>
                <p className="project-case-overview">
                  {overviewSegments.map((seg, i) => (
                    <span key={i} className={seg.h ? 'project-case-highlight' : undefined}>{seg.t}</span>
                  ))}
                </p>
              </div></Reveal>
            )}

            {architectureRows.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading"><ArabicDisplay>{t('projects.architectureLabel')}</ArabicDisplay></h2>
                <div className="project-case-architecture">
                  {architectureRows.map((row) => (
                    <div className="project-case-architecture-item" key={row.key}>
                      <span className="project-case-architecture-label">{row.label}</span>
                      <span className="project-case-architecture-value">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div></Reveal>
            )}

            {project.highlights?.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading">{t('projects.highlightsLabel')}</h2>
                <ul className="project-case-checklist">
                  {project.highlights.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div></Reveal>
            )}

            {project.challenges?.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading">{t('projects.challengesLabel')}</h2>
                <ul className="project-case-list">
                  {project.challenges.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div></Reveal>
            )}

            {project.solutions?.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading">{t('projects.solutionsLabel')}</h2>
                <ul className="project-case-list">
                  {project.solutions.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div></Reveal>
            )}

              </div>
              <div className="project-case-support">
            {project.tags?.length > 0 && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading">{t('projects.technologiesLabel')}</h2>
                <div className="project-case-tech-grid">
                  {project.tags.map((tag, i) => (
                    <span className="project-case-chip" key={i}>{tag}</span>
                  ))}
                </div>
              </div></Reveal>
            )}

            {gallery.length > 0 && (media.type === 'video' || gallery.length > 1) && (
              <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
                <h2 className="project-case-heading">{t('projects.galleryLabel')}</h2>
                {media.type === 'video' && activeImage && (
                  <div className="project-case-media project-case-media--images">
                    <img src={activeImage.src} alt={activeImageAlt} loading="lazy" decoding="async" />
                  </div>
                )}
                <div className="project-case-thumbs">
                  {gallery.map((image, i) => (
                    <button
                      type="button"
                      key={`${image.filename}:${image.src}`}
                      className={`project-case-thumb${i === safeImageIndex ? ' is-active' : ''}`}
                      onClick={() => setActiveImageIndex(i)}
                      aria-pressed={i === safeImageIndex}
                      aria-label={getProjectImageAlt(project.title, image)}
                    >
                      <img src={image.src} alt="" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              </div></Reveal>
            )}

            <Reveal as="section" chapter className="project-case-section"><div className="reveal-content">
              <h2 className="project-case-heading">{t('projects.linksLabel')}</h2>
              <div className="project-case-link-list">
                <a
                  className="project-case-link"
                  href={project.liveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ArrowIcon />
                  {t('projects.openLive')}
                </a>
                {project.isPrivate ? (
                  <span className="project-case-link project-case-link--locked">
                    <LockIcon />
                    {t('projects.repositoryLabel')} — {t('projects.repoPrivate')}
                  </span>
                ) : (
                  <a
                    className="project-case-link"
                    href={project.codeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ArrowIcon />
                    {t('projects.openRepository')}
                  </a>
                )}
              </div>
            </div></Reveal>
              </div>
            </div>
        <nav className="project-case-pagination" aria-label={t('projects.carouselLabel')}>
          {previous}
          {next}
        </nav>
      </article>
    </main>
  );
}

export default function ProjectCasePage() {
  const { slug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const projects = t('projects.items', { returnObjects: true });
  const index = projects.findIndex(project => project.slug === slug);
  const project = projects[index];

  useLayoutEffect(() => {
    if (index < 0) return;
    rememberProject(slug);
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('project-case-title')?.focus({ preventScroll: true });
  }, [slug, index]);

  if (!project) return <Navigate to="/#projects" replace />;
  const previous = projects[wrapProjectIndex(index - 1, projects.length)];
  const next = projects[wrapProjectIndex(index + 1, projects.length)];
  const showcaseDepth = location.state?.showcaseDepth;
  const link = (item, label) => <Link to={projectPath(item.slug)} state={showcaseDepth ? { showcaseDepth: showcaseDepth + 1 } : undefined}>
    <span>{t(label)}</span><strong>{item.title}</strong>
  </Link>;

  return <ProjectCaseContent key={slug} project={project} media={getProjectMedia(slug)} t={t}
    back={showcaseDepth
      ? <button className="project-case-back" type="button" onClick={() => navigate(-showcaseDepth)}>{t('projects.backToProjects')}</button>
      : <Link className="project-case-back" to="/#projects" state={{ project: slug }}>{t('projects.backToProjects')}</Link>}
    previous={link(previous, 'projects.previousProject')}
    next={link(next, 'projects.nextProject')} />;
}
