import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import { projectPath } from '../projects/projectNavigation';
import './Skills.css';

const evidence = [
  ['web', 'React · Django · Django REST Framework', 'aarc', 'AARC'],
  ['backend', 'Python · Django REST Framework · MySQL', 'aarc', 'AARC'],
  ['deployment', 'Linux · Nginx · Gunicorn', 'aarc', 'AARC'],
  ['business', null, 'dorina-pro', 'Dorina Pro'],
];

export default function Skills() {
  const { t } = useTranslation();
  return <Reveal as="section" className="skills-section">
    <div className="skills-container">
      <p className="skills-eyebrow"><bdi dir="ltr">$ ls capabilities/</bdi></p>
      <h2 className="skills-title">{t('capabilities.title')}</h2>
      <ol className="capability-list">
        {evidence.map(([id, stack, slug, name], index) => <li key={id}>
          <span className="capability-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div><h3>{t(`capabilities.${id}.title`)}</h3>
            <p>{t(`capabilities.${id}.description`)}</p>
            {stack && <p><bdi dir="ltr" lang="en">{stack}</bdi></p>}
            <Link to={projectPath(slug)}>{t('capabilities.evidence')} <bdi dir="ltr">{name}</bdi></Link>
          </div>
        </li>)}
      </ol>
    </div>
  </Reveal>;
}
