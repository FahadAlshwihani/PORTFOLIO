import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { getProjectImageAlt } from './projectMedia';

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])';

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
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return;
    } catch {
      // Clipboard permissions can be denied even when the API exists.
      // Continue to the synchronous fallback instead of failing the share.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = url;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Unable to copy project share URL');
};

// The WebGL card and the HTML case study share one visual handoff. A native
// preview layer starts at the exact focused-card rectangle reported by OGL,
// travels to the real media frame, then yields to the video/gallery. The
// carousel stays mounted underneath and its matching GPU card is hidden only
// while this layer is covering it. Closing plays the same timeline backward.
const CONTENT_SELECTOR = '.project-case-header, .project-case-info, .project-case-media-block, .project-case-section';

const ProjectExpandedView = ({
  project,
  media,
  originRect,
  reducedMotion,
  onHandoffReady,
  onCloseStart,
  onClosed,
  t,
}) => {
  const stageRef = useRef(null);
  const surfaceRef = useRef(null);
  const scrollRef = useRef(null);
  const previewRef = useRef(null);
  const mediaFrameRef = useRef(null);
  const closeBtnRef = useRef(null);
  const closingRef = useRef(false);
  const tlRef = useRef(null);
  const onClosedRef = useRef(onClosed);
  const onCloseStartRef = useRef(onCloseStart);
  const onHandoffReadyRef = useRef(onHandoffReady);
  const videoRef = useRef(null);
  const shareFeedbackTimerRef = useRef(null);
  onClosedRef.current = onClosed;
  onCloseStartRef.current = onCloseStart;
  onHandoffReadyRef.current = onHandoffReady;
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [shareStatus, setShareStatus] = useState('');
  const gallery = media.type === 'images' ? media.items : [];
  const gallerySignature = gallery.map((image) => `${image.filename}:${image.src}`).join('|');

  useEffect(() => {
    setActiveImageIndex(0);
    setShareStatus('');
  }, [project.slug, gallerySignature]);

  useEffect(() => () => {
    window.clearTimeout(shareFeedbackTimerRef.current);
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    try {
      video.currentTime = 0;
    } catch {
      // Metadata may not have loaded before a very fast close.
    }
  }, [project.slug, media.type, media.src]);

  // Lock page scrolling without letting the disappearing browser scrollbar
  // widen the carousel underneath the shared-element handoff. Logical
  // padding keeps the compensation correct in both LTR and RTL.
  useLayoutEffect(() => {
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingInlineEnd = body.style.paddingInlineEnd;
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    body.style.overflow = 'hidden';
    if (scrollbarWidth) body.style.paddingInlineEnd = `${scrollbarWidth}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingInlineEnd = previousPaddingInlineEnd;
    };
  }, []);

  // Closing mirrors opening exactly because it IS the same timeline, played
  // backward — the container-transform, the content stagger, and the
  // buttons-last gap all reverse in lockstep with no separately hand-tuned
  // close animation to keep in sync.
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const video = videoRef.current;
    if (video) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        // A source that has not loaded metadata cannot be seeked yet.
      }
    }

    if (reducedMotion || !tlRef.current) {
      onCloseStartRef.current?.();
      onClosedRef.current();
      return;
    }
    onCloseStartRef.current?.();
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    tlRef.current.reverse();
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const surface = surfaceRef.current;
    const preview = previewRef.current;
    const mediaFrame = mediaFrameRef.current;
    if (!stage || !surface || !preview || !mediaFrame) return undefined;

    if (reducedMotion || !originRect) {
      gsap.set([stage, surface], { opacity: 1 });
      gsap.set(preview, { opacity: 0 });
      onHandoffReadyRef.current?.();
      closeBtnRef.current?.focus();
      return undefined;
    }

    const contentBlocks = Array.from(surface.querySelectorAll(CONTENT_SELECTOR));
    const buttonsBlock = contentBlocks.length ? contentBlocks[contentBlocks.length - 1] : null;
    const bodyBlocks = buttonsBlock ? contentBlocks.slice(0, -1) : contentBlocks;

    const ctx = gsap.context(() => {
      const finalRect = mediaFrame.getBoundingClientRect();
      const dx = (originRect.left + originRect.width / 2) - (finalRect.left + finalRect.width / 2);
      const dy = (originRect.top + originRect.height / 2) - (finalRect.top + finalRect.height / 2);
      const scale = Math.max(originRect.width / finalRect.width, 0.05);

      gsap.set(stage, { opacity: 1 });
      gsap.set(surface, { opacity: 0 });
      gsap.set(preview, {
        left: finalRect.left,
        top: finalRect.top,
        width: finalRect.width,
        height: finalRect.height,
        x: dx,
        y: dy,
        scale,
        opacity: 1,
      });
      if (bodyBlocks.length) gsap.set(bodyBlocks, { opacity: 0, y: 14 });
      if (buttonsBlock) gsap.set(buttonsBlock, { opacity: 0, y: 10 });

      onHandoffReadyRef.current?.();

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => closeBtnRef.current?.focus(),
        onReverseComplete: () => onClosedRef.current(),
      });
      tl.to(surface, { opacity: 1, duration: 0.28, ease: 'power2.out' }, 0);
      tl.to(preview, { x: 0, y: 0, scale: 1, duration: 0.62, ease: 'power4.inOut' }, 0);
      if (bodyBlocks.length) {
        tl.to(bodyBlocks, { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out', stagger: 0.035 }, 0.24);
      }
      tl.to(preview, { opacity: 0, duration: 0.16, ease: 'power1.out' }, 0.54);
      if (buttonsBlock) tl.to(buttonsBlock, { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' }, 0.48);

      tlRef.current = tl;
      tl.play(0);
    }, stage);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key !== 'Tab' || !surfaceRef.current) return;
      const focusables = surfaceRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [requestClose]);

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
    const shareUrl = new URL(window.location.href);
    shareUrl.search = '';
    shareUrl.hash = 'projects';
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

  const transitionPreview = media.type === 'video' ? media.preview?.src : activeImage?.src;

  return (
    <div className="project-expanded-stage" ref={stageRef}>
      <div className="project-expanded-preview" ref={previewRef} aria-hidden="true">
        {transitionPreview && <img src={transitionPreview} alt="" />}
      </div>
      <div
        className="project-expanded-surface"
        ref={surfaceRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-expanded-title"
      >
        {/* Decorative only — the project name tiled at ~2% opacity, giving
            the case file a faint printed-paper depth without distracting
            from the content in front of it. */}
        <div className="project-expanded-watermark" aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <span key={i}>{project.title}</span>
          ))}
        </div>

        <button
          type="button"
          className="project-expanded-close"
          onClick={requestClose}
          ref={closeBtnRef}
          aria-label={t('projects.closeModal')}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M5 5 L19 19 M19 5 L5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div className="project-expanded-scroll" ref={scrollRef}>
          <div className="project-case">
            <header className="project-case-header">
              <h3 id="project-expanded-title" className="project-case-title">{project.title}</h3>
              {project.subtitle && <p className="project-case-subtitle">{project.subtitle}</p>}
              {project.badge && <span className="project-case-badge">{project.badge}</span>}
            </header>

            {infoRows.length > 0 && (
              <div className="project-case-info">
                {infoRows.map((row) => (
                  <div className="project-case-info-item" key={row.key}>
                    <span className="project-case-info-label">{row.label}</span>
                    <span className="project-case-info-value">{row.value}</span>
                  </div>
                ))}
              </div>
            )}

            {media.type === 'video' && (
              <div className="project-case-media-block">
                <div ref={mediaFrameRef} className="project-case-media project-case-media--video">
                  <video
                    ref={videoRef}
                    src={media.src}
                    poster={media.preview?.src}
                    controls
                    playsInline
                    preload="metadata"
                    dir="ltr"
                    aria-label={t('projects.videoAria', { title: project.title })}
                  >
                    {t('projects.videoUnsupported')}
                  </video>
                </div>
                <div className="project-case-media-actions">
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
                </div>
              </div>
            )}

            {media.type === 'images' && activeImage && (
              <div className="project-case-media-block">
                <div ref={mediaFrameRef} className="project-case-media project-case-media--images">
                  <img src={activeImage.src} alt={activeImageAlt} decoding="async" />
                </div>
              </div>
            )}

            {overviewSegments.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.overviewLabel')}</h4>
                <p className="project-case-overview">
                  {overviewSegments.map((seg, i) => (
                    <span key={i} className={seg.h ? 'project-case-highlight' : undefined}>{seg.t}</span>
                  ))}
                </p>
              </section>
            )}

            {architectureRows.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.architectureLabel')}</h4>
                <div className="project-case-architecture">
                  {architectureRows.map((row) => (
                    <div className="project-case-architecture-item" key={row.key}>
                      <span className="project-case-architecture-label">{row.label}</span>
                      <span className="project-case-architecture-value">{row.value}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {project.highlights?.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.highlightsLabel')}</h4>
                <ul className="project-case-checklist">
                  {project.highlights.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </section>
            )}

            {project.challenges?.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.challengesLabel')}</h4>
                <ul className="project-case-list">
                  {project.challenges.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </section>
            )}

            {project.solutions?.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.solutionsLabel')}</h4>
                <ul className="project-case-list">
                  {project.solutions.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </section>
            )}

            {project.tags?.length > 0 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.technologiesLabel')}</h4>
                <div className="project-case-tech-grid">
                  {project.tags.map((tag, i) => (
                    <span className="project-case-chip" key={i}>{tag}</span>
                  ))}
                </div>
              </section>
            )}

            {media.type === 'images' && gallery.length > 1 && (
              <section className="project-case-section">
                <h4 className="project-case-heading">{t('projects.galleryLabel')}</h4>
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
              </section>
            )}

            <section className="project-case-section">
              <h4 className="project-case-heading">{t('projects.linksLabel')}</h4>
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
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectExpandedView;
