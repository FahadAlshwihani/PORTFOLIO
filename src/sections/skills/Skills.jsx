import ArabicDisplay from '../../i18n/ArabicDisplay';
import { Link } from 'react-router-dom';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import { projectPath } from '../projects/projectNavigation';
import './Skills.css';
import ExpertiseSurface from './ExpertiseSurface';

const evidence = [
  ['web', 'React · Django · Django REST Framework', 'aarc', 'AARC'],
  ['backend', 'Python · Django REST Framework · MySQL', 'aarc', 'AARC'],
  ['deployment', 'Linux · Nginx · Gunicorn', 'aarc', 'AARC'],
  ['business', null, 'shahm-law', 'Shahm Law'],
];

const diagrams = {
  web: 'M10 6h104v50H10z M10 17h104 M17 12h5m5 0h5m5 0h5 M19 26h34v20H19z M62 27h40m-40 9h26m-26 9h34 M114 32h21v13h16 M151 33h49v24h-49z M160 45h30',
  backend: 'M8 13h37v16H8z M8 40h37v16H8z M45 21h17v13h15 M45 48h17V34 M77 18h53v33H77z M88 25l-6 9 6 9m28-18 6 9-6 9 M130 34h28 M150 28l8 6-8 6 M162 20c0-10 42-10 42 0v28c0 10-42 10-42 0z M162 20c0 10 42 10 42 0m-42 14c0 10 42 10 42 0',
  deployment: 'M17 35h42l12-15h52m0 0 20 15h47 M13 28h14v14H13z M183 28h14v14h-14z M71 6h52v13H71z m0 16h52v13H71z m0 16h52v13H71z M79 12h10m-10 16h10m-10 16h10 M112 12h3m-3 16h3m-3 16h3',
  business: 'M10 13h24v24H10z M17 20h10m-10 7h10 M34 25h36l14 10 M84 35l19-18 20 18-20 18z M123 35h24V14h24 M147 35v21h24 M171 5h30v19h-30z M171 47h30v19h-30z M179 14l4 3 8-6m-12 45 4 3 8-6',
};

export default function Skills() {
  const { t } = useTranslation();
  const miniatureHost = useRef(null);
  return <section className="skills-section" aria-labelledby="capabilities-title">
    <div className="skills-container">
      <Reveal chapter><header className="reveal-content">
      <p className="skills-eyebrow"><bdi dir="ltr">$ ls capabilities/</bdi></p>
      <h2 id="capabilities-title" className="skills-title"><ArabicDisplay>{t('capabilities.title')}</ArabicDisplay></h2>
      </header></Reveal>
      <Reveal chapter className="expertise-reveal"><div ref={miniatureHost} className="expertise-miniatures reveal-content">
      <ol className="capability-list">
        {evidence.map(([id, stack, slug, name], index) => <li key={id} className="dark-glass">
          <span className="capability-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div className="capability-visual" data-miniature={id} aria-hidden="true">
          <svg className="capability-diagram" viewBox="0 0 212 72" aria-hidden="true" focusable="false">
            <path d={diagrams[id]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          </div>
          <h3><ArabicDisplay>{t(`capabilities.${id}.title`)}</ArabicDisplay></h3>
            <p><ArabicDisplay tokens>{t(`capabilities.${id}.description`)}</ArabicDisplay></p>
            {stack && <p className="capability-stack"><bdi dir="ltr" lang="en">{stack}</bdi></p>}
            <Link className="pixel-action capability-action" to={projectPath(slug)}>
              <span>{t('capabilities.evidence')} <bdi dir="ltr">{name}</bdi></span><PixelArrow />
            </Link>
        </li>)}
      </ol>
      <ExpertiseSurface host={miniatureHost} />
      </div></Reveal>
    </div>
  </section>;
}
