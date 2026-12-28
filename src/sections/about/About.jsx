import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { sectionDestination, sectionFocus } from '../../components/commands/commandRegistry';
import { professionalLinks } from '../../app/professionalProfile';
import { projectPath } from '../projects/projectNavigation';
import Reveal from '../../components/ui/Reveal/Reveal';
import awsBadge from '../../assets/images/aws-certified-cloud-practitioner.png';
import './About.css';

const certifications = [{
  name: 'AWS Certified Cloud Practitioner',
  issuer: 'Amazon Web Services (AWS)',
  exam: 'CLF-C02',
  badge: awsBadge,
  issued: '2026-12-26',
  expires: '2029-12-26',
  credentialUrl: 'https://www.credly.com/badges/6fcb1d2a-1bcd-4651-af5c-09f3a75eb7de/public_url',
  profileUrl: 'https://www.credly.com/users/fahad-alshwihani',
}];

const Profile = () => {
  const { t, i18n } = useTranslation();
  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage === 'ar' ? 'ar-SA' : 'en-US', {
    dateStyle: 'long', calendar: 'gregory', timeZone: 'UTC',
  });
  const formatDate = (date) => dates.format(new Date(date));

  const paragraphs = t('profile.paragraphs', { returnObjects: true });
  const specializationItems = t('profile.specialization.items', { returnObjects: true });
  const focusItems = t('profile.focus.items', { returnObjects: true });

  return (
    <Reveal as="section" className="profile-section">
      <div className="profile-inner">
        <div className="profile-editorial">
          {/* .profile-eyebrow is a pure class selector (no tag qualifier),
              so promoting this from <p> to <h2> is a semantic-only change —
              identical CSS applies either way. Was the only main section
              with no heading at all; this is what gives the page a proper
              H1 > H2 structure instead of jumping straight to paragraphs. */}
          <h2 className="profile-eyebrow">{t('profile.eyebrow')}</h2>
          <h3 className="profile-lede">{t('profile.lede')}</h3>
          {paragraphs.map((segments, i) => (
            <p className="profile-paragraph" key={i}>
              {segments.map((seg, j) => (
                <span key={j} className={seg.h ? 'profile-highlight' : undefined}>
                  {seg.lang ? <bdi lang={seg.lang} dir="ltr">{seg.t}</bdi> : seg.t}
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
          <section id="certifications" className="profile-certifications" aria-labelledby="profile-certifications-title">
            <h3 id="profile-certifications-title" className="profile-meta-label">
              {t('profile.certifications.title')}
            </h3>
            <ul>
              {certifications.map(({ name, issuer, exam, badge, issued, expires, credentialUrl, profileUrl }) => (
                <li key={name} className="profile-certification">
                  {badge && <img src={badge} alt="" width="600" height="600" loading="lazy" />}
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
          </section>
        </div>

        <div className="profile-meta">
          <div className="profile-meta-row">
            <span className="profile-meta-label">{t('profile.role.label')}</span>
            <span className="profile-meta-value">{t('profile.role.value')}</span>
          </div>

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

          <div className="profile-meta-row">
            <span className="profile-meta-label">{t('profile.focus.label')}</span>
            <ul className="profile-meta-list">
              {focusItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Reveal>
  );
};

export default Profile;
