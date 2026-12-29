import ArabicDisplay from '../../i18n/ArabicDisplay';
import { engineeringStudies } from './engineeringStudies';
import './engineeringStudy.css';

export default function EngineeringStudy({ project, t }) {
  const study = engineeringStudies[project.slug];
  if (!study) return null;
  const copy = (key) => t(`engineering.${project.slug}.${key}`);
  return <details id="engineering" className="engineering-study">
    <summary><ArabicDisplay>{t('engineering.title')}</ArabicDisplay></summary>
    <div className="engineering-content">
      <div className="engineering-notes engineering-lead">
        {['problem', 'solution'].map(key => <section key={key}>
          <h2><ArabicDisplay>{t(`engineering.sections.${key}`)}</ArabicDisplay></h2><p>{copy(key)}</p>
        </section>)}
      </div>
      <figure>
        <figcaption>{t('engineering.diagram')}</figcaption>
        <ol className="engineering-flow">
          {study.flow.map(({ id, tech }, index) => <li key={id}>
            <span>{copy(`flow.${id}`)}</span><bdi lang="en" dir="ltr">{tech}</bdi>
            {index < study.flow.length - 1 && <svg aria-hidden="true" viewBox="0 0 14 14" width="14" height="14">
              <path d="M1 7h11M8 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>}
          </li>)}
        </ol>
      </figure>
      <div className="engineering-notes">
        {study.sections.filter(key => key !== 'problem' && key !== 'solution').map(key => <section key={key}>
          <h2><ArabicDisplay>{t(`engineering.sections.${key}`)}</ArabicDisplay></h2><p>{copy(key)}</p>
        </section>)}
        {project.status && <section><h2>{t('projects.statusLabel')}</h2><p>{project.status}</p></section>}
      </div>
    </div>
  </details>;
}
