import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import About from '../about/About';
import Skills from './Skills';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';

test.each([['en', en], ['ar', ar]])('%s professional references use existing destinations', async (lng, translation) => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng, resources: { [lng]: { translation } } });
  render(<I18nextProvider i18n={i18n}><MemoryRouter><About /><Skills /></MemoryRouter></I18nextProvider>);
  expect(screen.getByRole('link', { name: 'Flint Consulting' })).toHaveAttribute('href', '/#experience');
  expect(screen.getByRole('link', { name: 'AWS Certified Cloud Practitioner' })).toHaveAttribute('href', '/#certifications');
  const core = screen.getByRole('heading', { name: translation.profile.coreTechnologies.title }).parentElement;
  expect(within(core).getByText(translation.profile.coreTechnologies.infrastructure)).toBeInTheDocument();
  expect(within(core).getByText('Docker')).toHaveAttribute('dir', 'ltr');
  const capabilities = screen.getByText(translation.capabilities.title).closest('section');
  const links = within(capabilities).getAllByRole('link');
  expect(capabilities.querySelectorAll('.expertise-surface')).toHaveLength(1);
  expect(capabilities.querySelectorAll('[data-miniature] svg')).toHaveLength(4);
  expect(capabilities.querySelectorAll('[data-miniature-ready]')).toHaveLength(0);
  links.forEach(link => expect(link).toHaveClass('pixel-action'));
  expect(links.map(link => link.getAttribute('href'))).toEqual([
    '/projects/aarc', '/projects/aarc', '/projects/aarc', '/projects/shahm-law',
  ]);
});
