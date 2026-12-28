import { useEffect } from 'react';
import { useLocation, matchPath } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectPath } from '../sections/projects/projectNavigation';
import { portfolioOrigin } from './professionalProfile';

export default function PageMetadata() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  useEffect(() => {
    const match = matchPath('/projects/:slug', pathname);
    const project = match && t('projects.items', { returnObjects: true })
      .find(({ slug }) => slug === match.params.slug);
    const isIndex = pathname === '/' || pathname === '/projects' || pathname === '/projects/';
    const title = project ? `${project.title} | FYAA` : isIndex ? t('seo.h1') : `${t('notFound.title')} | FYAA`;
    const description = project?.subtitle || (isIndex ? t('seo.description') : t('notFound.description'));
    const canonical = `${portfolioOrigin}${project ? projectPath(project.slug) : '/'}`;
    const set = (selector, name, value) => document.querySelector(selector)?.setAttribute(name, value);
    document.title = title;
    set('meta[name="description"]', 'content', description);
    set('meta[property="og:title"]', 'content', title);
    set('meta[property="og:description"]', 'content', description);
    set('meta[property="og:url"]', 'content', canonical);
    set('meta[name="twitter:title"]', 'content', title);
    set('meta[name="twitter:description"]', 'content', description);
    set('link[rel="canonical"]', 'href', canonical);
    const robots = isIndex || project ? 'index, follow, max-image-preview:large' : 'noindex, follow';
    set('meta[name="robots"]', 'content', robots);
    set('meta[name="googlebot"]', 'content', robots);
  }, [pathname, t]);
  return null;
}
