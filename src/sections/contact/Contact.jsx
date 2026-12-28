import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import { resume, professionalLinks, projectInquiryUrl } from '../../app/professionalProfile';
import './Contact.css';

export default function Contact() {
  const { t } = useTranslation();
  return (
    <Reveal as="section" once className="contact-section" aria-labelledby="contact-title">
      <div className="contact-terminal">
        <div className="contact-terminal-header" dir="ltr" aria-hidden="true">
          <span className="contact-terminal-dots"><i /><i /><i /></span>
          <span>fahad@portfolio:~$</span>
        </div>
        <div className="contact-terminal-body">
          <bdi className="contact-command" dir="ltr" aria-hidden="true"><span>$</span> ./contact</bdi>
          <h2 id="contact-title">{t('navigation.contact')}</h2>
          <p className="contact-inquiry-intro">{t('contact.unified.intro')}</p>
          <div className="contact-actions">
            <a id="contact-whatsapp" className="contact-action contact-action--primary"
              href={projectInquiryUrl(t('contact.projectInquiry.message'))} target="_blank" rel="noopener noreferrer">
              <strong>{t('contact.actions.whatsappTitle')}</strong>
              <span>{t('contact.unified.whatsapp')}</span>
            </a>
            <a className="contact-action" href={professionalLinks.linkedin} target="_blank" rel="noopener noreferrer">
              <strong><bdi dir="ltr">LinkedIn</bdi></strong>
              <span>{t('contact.unified.linkedin')}</span>
            </a>
            <a className="contact-action" href={resume.href} download={resume.filename}>
              <strong>{t('contact.actions.resumeSubtitle')}</strong>
            </a>
            <a className="contact-action" href={professionalLinks.github} target="_blank" rel="noopener noreferrer">
              <strong><bdi dir="ltr">GitHub</bdi></strong>
            </a>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
