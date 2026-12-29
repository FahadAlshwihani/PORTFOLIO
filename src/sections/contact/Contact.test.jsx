import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import { professionalLinks, resume } from '../../app/professionalProfile';
import Contact from './Contact';

test.each([['en', en], ['ar', ar]])('%s terminal presents four equal actions with a canonical WhatsApp link', async (lng, translation) => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng, resources: { [lng]: { translation } } });
  render(<I18nextProvider i18n={i18n}><Contact /></I18nextProvider>);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(4);
  links.forEach(link => expect(link).toHaveClass('pixel-action'));
  const drafts = links.filter(link => link.href.startsWith(professionalLinks.whatsapp));
  expect(drafts).toHaveLength(1);
  expect(drafts[0].href).toBe(professionalLinks.whatsapp);
  expect(new URL(drafts[0].href).search).toBe('');
  expect(drafts[0]).toHaveAccessibleName(new RegExp(translation.contact.unified.whatsapp));
  expect(drafts[0]).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', professionalLinks.linkedin);
  expect(links.find(link => link.hasAttribute('download'))).toHaveAttribute('download', resume.filename);
  expect(links.some(link => link.href.startsWith('mailto:'))).toBe(false);
});
