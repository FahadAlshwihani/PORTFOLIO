import ArabicDisplay from '../../i18n/ArabicDisplay';
import { useTranslation } from 'react-i18next';
import Reveal from '../../components/ui/Reveal/Reveal';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import { resume, professionalLinks } from '../../app/professionalProfile';
import './Contact.css';

const icons = {
  chat: 'M3 4h18v12H9l-6 4V4Zm4 5h10m-10 3h7',
  network: 'M3 4h18v16H3z M7 10v6m0-9v1m5 8v-6m0 2c0-3 5-3 5 0v4',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
};

function ContactIcon({ name }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18">
    <path d={icons[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export default function Contact() {
  const { t } = useTranslation();
  return (
    <Reveal as="section" preset="section" threshold={0.08} resetOnExit className="contact-section reveal--lightweight" aria-labelledby="contact-title">
      <div className="contact-terminal terminal-surface">
        <div className="contact-terminal-header" dir="ltr" aria-hidden="true">
          <span className="contact-terminal-dots"><i /><i /><i /></span>
          <span>fahad@portfolio:~$</span>
        </div>
        <div className="contact-terminal-body">
          <bdi className="contact-command" dir="ltr" aria-hidden="true"><span>$</span> ./contact</bdi>
          <h2 id="contact-title"><ArabicDisplay>{t('navigation.contact')}</ArabicDisplay></h2>
          <p className="contact-inquiry-intro"><ArabicDisplay>{t('contact.unified.intro')}</ArabicDisplay></p>
          <div className="contact-actions">
            <a id="contact-whatsapp" className="contact-action pixel-action"
              href={professionalLinks.whatsapp} target="_blank" rel="noopener noreferrer">
              <ContactIcon name="chat" />
              <strong>{t('contact.actions.whatsappTitle')}</strong>
              <span>{t('contact.unified.whatsapp')}</span>
              <PixelArrow />
            </a>
            <a className="contact-action pixel-action" href={professionalLinks.linkedin} target="_blank" rel="noopener noreferrer">
              <ContactIcon name="network" />
              <strong><bdi dir="ltr">LinkedIn</bdi></strong>
              <span>{t('contact.unified.linkedin')}</span>
              <PixelArrow />
            </a>
            <a className="contact-action pixel-action" href={resume.href} download={resume.filename}>
              <ContactIcon name="download" />
              <strong>{t('contact.unified.resume')}</strong>
              <span>{t('contact.actions.resumeSubtitle')}</span>
              <PixelArrow />
            </a>
            <a className="contact-action pixel-action" href={professionalLinks.github} target="_blank" rel="noopener noreferrer">
              <ContactIcon name="code" />
              <strong><bdi dir="ltr">GitHub</bdi></strong>
              <span>{t('contact.unified.github')}</span>
              <PixelArrow />
            </a>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
