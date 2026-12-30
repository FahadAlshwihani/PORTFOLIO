import ArabicDisplay from '../../i18n/ArabicDisplay';
import Reveal from '../../components/ui/Reveal/Reveal';
import { engineeringStudies } from './engineeringStudies';
import './engineeringStudy.css';

export default function EngineeringStudy({ project, t }) {
  const study = engineeringStudies[project.slug];
  if (!study) return null;
  const copy = (key) => t(`engineering.${project.slug}.${key}`);
  return <details id="engineering" className="engineering-study">
    <summary><ArabicDisplay>{t('engineering.title')}</ArabicDisplay></summary>
    <div className="engineering-content">
      <Reveal chapter><div className="engineering-notes engineering-lead reveal-content">
        {['problem', 'solution'].map(key => <section key={key}>
          <h2><ArabicDisplay>{t(`engineering.sections.${key}`)}</ArabicDisplay></h2><p>{copy(key)}</p>
        </section>)}
      </div></Reveal>
      <Reveal chapter><figure className="reveal-content">
        <figcaption>{t('engineering.diagram')}</figcaption>
        <ol className="engineering-flow">
          {study.flow.map(({ id, tech }, index) => <li key={id}>
            <span>{copy(`flow.${id}`)}</span><bdi lang="en" dir="ltr">{tech}</bdi>
            {index < study.flow.length - 1 && <svg aria-hidden="true" viewBox="0 0 14 14" width="14" height="14">
              <path d="M1 7h11M8 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>}
          </li>)}
        </ol>
      </figure></Reveal>
      <Reveal chapter><div className="engineering-notes reveal-content">
        {study.sections.filter(key => key !== 'problem' && key !== 'solution').map(key => <section key={key}>
          <h2><ArabicDisplay>{t(`engineering.sections.${key}`)}</ArabicDisplay></h2><p>{copy(key)}</p>
        </section>)}
        {project.status && <section><h2>{t('projects.statusLabel')}</h2><p>{project.status}</p></section>}
      </div></Reveal>
    </div>
  </details>;
}
