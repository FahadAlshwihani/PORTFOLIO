import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CommandTrigger } from '../components/commands/CommandShell';
import './notFound.css';

export default function NotFound() {
  const { t } = useTranslation();
  const title = useRef(null);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    title.current.focus({ preventScroll: true });
  }, []);
  return <main id="main-content" tabIndex={-1} className="terminal-not-found">
    <p><code dir="ltr">ERROR 404 — ROUTE_NOT_FOUND</code></p>
    <h1 ref={title} tabIndex={-1}>{t('notFound.title')}</h1>
    <p>{t('notFound.description')}</p>
    <div><Link to="/">{t('notFound.home')}</Link><CommandTrigger labelled /></div>
  </main>;
}
