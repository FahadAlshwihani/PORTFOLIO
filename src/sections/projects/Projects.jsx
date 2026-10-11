import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import useReducedMotion from '../../hooks/useReducedMotion';
import { getProjectMedia, getProjectPreview } from './projectMedia';
import './Projects.css';

const FlexCarousel = lazy(() => import('./FlexCarousel'));
const ProjectExpandedView = lazy(() => import('./ProjectExpandedView'));

const Projects = () => {
  const { t, i18n } = useTranslation();
  const reducedMotion = useReducedMotion();
  const direction = i18n.dir();
  const sectionRef = useRef(null);
  const carouselRef = useRef(null);
  const originRectRef = useRef(null);
  const [carouselReady, setCarouselReady] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const projects = useMemo(
    () => t('projects.items', { returnObjects: true }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language]
  );

  const carouselItems = useMemo(() => projects.map((project) => {
    const preview = getProjectPreview(project.slug);
    return {
      src: preview?.src || '',
      alt: t('projects.previewAlt', { title: project.title }),
      title: project.title,
      slug: project.slug,
      projectIndex: projects.indexOf(project),
    };
  }).filter((item) => item.src), [projects, t]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || carouselReady) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setCarouselReady(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setCarouselReady(true);
      observer.disconnect();
    }, { rootMargin: '700px 0px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, [carouselReady]);

  const openProject = useCallback((index, originRect) => {
    originRectRef.current = originRect;
    setSelectedProject(index);
  }, []);

  const finishClosingProject = useCallback(() => {
    setSelectedProject(null);
    carouselRef.current?.closeFocus();
    window.requestAnimationFrame(() => carouselRef.current?.focus());
  }, []);

  const showCarouselCard = useCallback(() => carouselRef.current?.setDetailOpen(false), []);
  const hideCarouselCard = useCallback(() => carouselRef.current?.setDetailOpen(true), []);

  const activeProject = selectedProject === null ? null : projects[selectedProject];

  return (
    <section ref={sectionRef} className="projects-section">
      <div className="projects-inner">
        <div className="projects-heading projects-content-boundary">
          <Reveal as="p" preset="subtitle" className="projects-eyebrow" resetOnExit>{t('projects.eyebrow')}</Reveal>
          <Reveal as="h2" preset="title" className="projects-title" delay={0.08} resetOnExit>{t('projects.title')}</Reveal>
          <Reveal as="p" preset="paragraph" className="projects-subtitle" delay={0.16} resetOnExit>{t('projects.subtitle')}</Reveal>
        </div>

        <div className="projects-carousel-shell" dir="ltr">
          {carouselReady ? (
            <Suspense fallback={<div className="projects-carousel-skeleton" aria-hidden="true" />}>
              <FlexCarousel
                ref={carouselRef}
                items={carouselItems}
                preset="liquid"
                intro="rise"
                fit="landscape"
                cardHeight={0.5}
                gap={12}
                radius={12}
                squeeze={0.2}
                focusOnClick
                captions
                captureWheel={false}
                suspended={selectedProject !== null}
                onSelect={(_, item, originRect) => openProject(item.projectIndex, originRect)}
                ariaLabel={t('projects.carouselLabel')}
                previousLabel={t('projects.previousProject')}
                nextLabel={t('projects.nextProject')}
              />
            </Suspense>
          ) : (
            <div className="projects-carousel-skeleton" aria-hidden="true" />
          )}
        </div>

        <p className="projects-carousel-hint projects-content-boundary" dir={direction}>{t('projects.carouselHint')}</p>
      </div>

      {activeProject && (
        <Suspense fallback={null}>
          <ProjectExpandedView
            project={activeProject}
            media={getProjectMedia(activeProject.slug)}
            originRect={originRectRef.current}
            reducedMotion={reducedMotion}
            onHandoffReady={hideCarouselCard}
            onCloseStart={showCarouselCard}
            onClosed={finishClosingProject}
            t={t}
          />
        </Suspense>
      )}
    </section>
  );
};

export default Projects;
