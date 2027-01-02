import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { sectionDestination, sectionFocus } from '../components/commands/commandRegistry';
import './MobileDock.css';

const destinations = {
  home: 'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
  projects: 'M3 4h7l2 3h9v13H3ZM3 10h18',
  about: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
  contact: 'M3 4h18v13H10l-6 4v-4H3ZM8 10.5h.1m3.9 0h.1m3.9 0h.1'
};
const sections = ['home', 'about', 'experience', 'projects', 'skills', 'contact'];

export default function MobileDock() {
  const { t, i18n } = useTranslation();
  const [active, setActive] = useState('home');
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 600px)');
    const nodes = sections.map(id => document.getElementById(id)).filter(Boolean);
    let frame;
    const update = () => {
      frame = null;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = nodes.filter(node => node.getBoundingClientRect().top <= window.innerHeight * .32).pop();
      const id = atBottom ? 'contact' : current?.id || 'home';
      setActive(destinations[id] ? id : null);
    };
    const schedule = () => {
      if (!frame && mobile.matches) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      window.removeEventListener('scroll', schedule);
      if (mobile.matches) {
        window.addEventListener('scroll', schedule, { passive: true });
        schedule();
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', schedule);
    };
  }, []);

  return <nav className="mobile-dock" aria-label={t('navigation.headerLabel')}>
    <div className="dock-surface">
      <span hidden={!active} className="dock-lens" aria-hidden="true" style={{ '--item': Object.keys(destinations).indexOf(active) }} />
      {Object.entries(destinations).map(([id, path]) =>
        <Link key={id} to={sectionDestination(id)} state={sectionFocus} aria-current={active === id ? 'location' : undefined}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} />
          </svg>
          {t(id === 'contact' && i18n.resolvedLanguage === 'ar' ? 'navigation.connect' : 'navigation.' + id)}
        </Link>
      )}
    </div>
  </nav>;
}
