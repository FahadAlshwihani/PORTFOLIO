import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import HeroSection from './HeroSection';
import { matchCommands } from '../../components/commands/commandRegistry';
import { resume } from '../../app/professionalProfile';

jest.mock('../../components/ui/Lanyard/Lanyard', () => () => null);

function Location() { return <output>{useLocation().hash}</output>; }

test.each([['en', en], ['ar', ar]])('%s Hero paths navigate to their registered sections', async (lng, translation) => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng, resources: { [lng]: { translation } } });
  render(<I18nextProvider i18n={i18n}><MemoryRouter><HeroSection /><Location /></MemoryRouter></I18nextProvider>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(translation.hero.name);
  expect(screen.getByText(lng === 'ar'
    ? 'متاح للمشاريع والتعاون والفرص المهنية'
    : 'Open to projects, collaborations & opportunities')).toBeVisible();
  const links = screen.getAllByRole('link');
  for (const [index, section] of ['experience', 'projects'].entries()) {
    expect(links[index]).toHaveAttribute('href', `/#${section}`);
    fireEvent.click(links[index]);
    expect(screen.getByText(`#${section}`)).toBeInTheDocument();
  }
  expect(screen.getByRole('navigation', { name: translation.hero.paths.label })).toBeInTheDocument();
  expect(links[2]).toHaveAttribute('href', resume.href);
  expect(links[2]).toHaveAttribute('download', resume.filename);
  expect(links[2]).toHaveAccessibleName(new RegExp(translation.hero.paths.cv.title));
  expect(matchCommands('about', i18n.t)[0].section).toBe('about');
  expect(matchCommands('contact', i18n.t)[0].id).toBe('contact');
});
