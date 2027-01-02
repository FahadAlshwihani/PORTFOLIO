import ArabicDisplay from '../../i18n/ArabicDisplay';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { sectionDestination, sectionFocus } from '../../components/commands/commandRegistry';
import { awsCredentialUrl, professionalLinks } from '../../app/professionalProfile';
import { projectPath } from '../projects/projectNavigation';
import Reveal from '../../components/ui/Reveal/Reveal';
import useRevealObserver from '../../hooks/useRevealObserver';
import awsBadge from '../../assets/images/aws-certified-cloud-practitioner.png';
import './About.css';

const certifications = [{
  name: 'AWS Certified Cloud Practitioner',
  issuer: 'Amazon Web Services (AWS)',
  exam: 'CLF-C02',
  badge: awsBadge,
  issued: '2026-12-26',
  expires: '2029-12-26',
  credentialUrl: awsCredentialUrl,
  profileUrl: 'https://www.credly.com/users/fahad-alshwihani',
}];

const coreTechnologies = {
  backend: ['Python', 'Django', 'Django REST Framework'],
  frontend: ['React', 'JavaScript'],
  databases: ['PostgreSQL', 'MySQL'],
  infrastructure: ['Linux', 'Nginx', 'Gunicorn', 'Docker', 'Git'],
};

const Profile = () => {
  const [section, entered] = useRevealObserver(0, undefined, { once: true });
  const { t, i18n } = useTranslation();
  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage === 'ar' ? 'ar-SA' : 'en-US', {
    dateStyle: 'long', calendar: 'gregory', timeZone: 'UTC',
  });
  const formatDate = (date) => dates.format(new Date(date));

  const paragraphs = t('profile.paragraphs', { returnObjects: true });
  const specializationItems = t('profile.specialization.items', { returnObjects: true });

  return (
    <section className="profile-section">
      <div className="profile-inner">
        <div className="profile-editorial">
          <Reveal chapter><div className="reveal-content">
          {/* .profile-eyebrow is a pure class selector (no tag qualifier),
              so promoting this from <p> to <h2> is a semantic-only change —
              identical CSS applies either way. Was the only main section
              with no heading at all; this is what gives the page a proper
              H1 > H2 structure instead of jumping straight to paragraphs. */}
          <h2 className="profile-eyebrow"><ArabicDisplay>{t('profile.eyebrow')}</ArabicDisplay></h2>
          <h3 className="profile-lede"><ArabicDisplay>{t('profile.lede')}</ArabicDisplay></h3>
          {paragraphs.map((segments, i) => (
            <p className="profile-paragraph" key={i}>
              {segments.map((seg, j) => (
                <span key={j} className={seg.h ? 'profile-highlight' : undefined}>
                  {seg.lang ? <bdi lang={seg.lang} dir="ltr">{seg.t}</bdi> : <ArabicDisplay tokens>{seg.t}</ArabicDisplay>}
                </span>
              ))}
            </p>
          ))}
          <div className="profile-credential-links profile-references">
            <Link to={sectionDestination('experience')} state={sectionFocus}><bdi dir="ltr">Flint Consulting</bdi></Link>
            <Link to={projectPath('aarc')}><bdi dir="ltr">AARC</bdi></Link>
            <Link to={sectionDestination('certifications')} state={sectionFocus}><bdi dir="ltr">AWS Certified Cloud Practitioner</bdi></Link>
            <a href={professionalLinks.github} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">GitHub</bdi></a>
          </div>
          </div></Reveal>
          <Reveal chapter as="section" id="certifications" className="profile-certifications" aria-labelledby="profile-certifications-title">
            <div className="reveal-content" ref={section}>
            <h3 id="profile-certifications-title" className="profile-meta-label">
              <ArabicDisplay>{t('profile.certifications.title')}</ArabicDisplay>
            </h3>
            <ul>
              {certifications.map(({ name, issuer, exam, badge, issued, expires, credentialUrl, profileUrl }) => (
                <li key={name} className="profile-certification">
                  {badge && <img src={entered ? badge : undefined} alt="" width="600" height="600" loading="lazy" />}
                  <div>
                    <strong><bdi lang="en" dir="ltr">{name}</bdi></strong>
                    {issuer && <span><bdi lang="en" dir="ltr">{issuer}</bdi></span>}
                    {exam && <span>{t('profile.certifications.exam')} <bdi lang="en" dir="ltr">{exam}</bdi></span>}
                    {issued && <span>{t('profile.certifications.issued')} <time dateTime={issued}>{formatDate(issued)}</time></span>}
                    {expires && <span>{t('profile.certifications.expires')} <time dateTime={expires}>{formatDate(expires)}</time></span>}
                    <div className="profile-credential-links">
                      {credentialUrl && <a href={credentialUrl} target="_blank" rel="noopener noreferrer">{t('profile.certifications.verify')}</a>}
                      {profileUrl && <a href={profileUrl} target="_blank" rel="noopener noreferrer">{t('profile.certifications.profile')}</a>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            </div>
          </Reveal>
        </div>

        <Reveal chapter><div className="profile-meta reveal-content">
          <section className="profile-meta-row" aria-labelledby="core-technologies-title">
            <h3 id="core-technologies-title" className="profile-meta-label"><ArabicDisplay>{t('profile.coreTechnologies.title')}</ArabicDisplay></h3>
            <dl className="profile-core-tools">
              {Object.entries(coreTechnologies).map(([group, tools]) => <div key={group}>
                <dt>{t(`profile.coreTechnologies.${group}`)}</dt>
                <dd><ul>{tools.map(tool => <li key={tool}><bdi lang="en" dir="ltr">{tool}</bdi></li>)}</ul></dd>
              </div>)}
            </dl>
          </section>
          <div className="profile-meta-row">
            <span className="profile-meta-label">{t('profile.specialization.label')}</span>
            <ul className="profile-meta-list">
              {specializationItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="profile-meta-row">
            <span className="profile-meta-label">{t('profile.location.label')}</span>
            <span className="profile-meta-value">{t('profile.location.value')}</span>
          </div>

        </div></Reveal>
      </div>
    </section>
  );
};

export default Profile;
