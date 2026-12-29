import { useContext, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import fallback from '../../assets/avatar/avatar-home.webp';
import { sectionDestination, sectionFocus } from '../commands/commandRegistry';
import { CommandOpenContext } from '../commands/CommandContext';
import './AvatarHome.css';

export default function AvatarHome() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const opened = useContext(CommandOpenContext);
  const language = i18n?.resolvedLanguage || i18n?.language;
  const previous = useRef({ pathname: location.pathname, hash: location.hash, language, opened });
  const link = useRef(null);
  const canvas = useRef(null);
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    let started = false;
    let kickoff;
    let timer;
    const start = () => {
      kickoff = timer = undefined;
      if (started || controller.signal.aborted || motion?.matches || document.hidden) return;
      started = true;
      import('./mountAvatar').then(({ mountAvatar }) => mountAvatar({
        link: link.current, canvas: canvas.current, signal: controller.signal,
      })).catch(() => { /* The permanent static Home control remains usable. */ });
    };
    const schedule = () => {
      if (started || kickoff !== undefined || timer !== undefined || motion?.matches || document.hidden) return;
      if (typeof window.requestIdleCallback === 'function') kickoff = window.requestIdleCallback(start, { timeout: 1600 });
      else timer = setTimeout(start, 750);
    };
    schedule();
    motion?.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      controller.abort();
      window.cancelIdleCallback?.(kickoff);
      clearTimeout(timer);
      motion?.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);
  useEffect(() => {
    const old = previous.current;
    const changedRoute = old.pathname !== location.pathname || old.hash !== location.hash;
    const onHome = location.pathname === '/' && (!location.hash || location.hash === '#home');
    const event = old.opened !== opened ? (opened ? 'palette' : 'close')
      : changedRoute && onHome ? 'home'
      : changedRoute || old.language !== language ? 'acknowledgment' : null;
    if (event) link.current?.dispatchEvent(new CustomEvent('avatar-context', { detail: event }));
    previous.current = { pathname: location.pathname, hash: location.hash, language, opened };
  }, [language, location.pathname, location.hash, opened]);
  return <Link ref={link} to={sectionDestination('home')} state={sectionFocus}
    replace={location.pathname === '/' && location.hash === '#home'}
    className="avatar-home" aria-label={t('navigation.avatarHome')}>
    <img src={fallback} alt="" width="192" height="192" decoding="async" draggable={false} />
    <canvas ref={canvas} width="56" height="56" aria-hidden="true" />
  </Link>;
}
