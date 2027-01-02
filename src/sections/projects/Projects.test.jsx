import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import Projects from './Projects';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import { getShowcaseReturn } from './projectNavigation';

jest.mock('./projectMedia', () => ({ getProjectPreview: slug => ({ src: '/' + slug + '/preview.webp' }) }));
jest.mock('../../hooks/usePerformanceTier', () => ({ usePerformanceTier: () => ({ webgl: false, reducedMotion: true }) }));
let mockEntered;
jest.mock('../../hooks/useRevealObserver', () => () => [null, mockEntered]);

async function show(lng = 'en', initialSlug) {
  const i18n = i18next.createInstance();
  await i18n.init({ lng, resources: { en: { translation: en }, ar: { translation: ar } } });
  render(<I18nextProvider i18n={i18n}><MemoryRouter><Projects initialSlug={initialSlug} /></MemoryRouter></I18nextProvider>);
  return i18n;
}

beforeEach(() => { mockEntered = true; });

test.each([['en', en], ['ar', ar]])('one case action follows all ten named options in %s', async (lng, locale) => {
  await show(lng);
  const picker = screen.getByRole('combobox', { name: locale.projects.allProjects });
  expect(screen.getAllByRole('option')).toHaveLength(10);
  for (const item of locale.projects.items) {
    fireEvent.change(picker, { target: { value: item.slug } });
    expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/' + item.slug);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(item.title);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/' + item.slug + '/preview.webp');
    expect(document.querySelectorAll('.depth-carousel img')).toHaveLength(3);
    expect(screen.getByRole('list')).toHaveTextContent(item.tags[0]);
  }
});

test('previews wait until the section enters the viewport', async () => {
  mockEntered = false;
  await show();
  expect(document.querySelector('.depth-carousel img')).toBeNull();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/aarc');
});

test('keys mirror on a language switch, buttons wrap and focus stays on the scene', async () => {
  const i18n = await show();
  const rail = screen.getByRole('group');
  rail.focus();
  fireEvent.keyDown(rail, { key: 'ArrowLeft' });
  expect(screen.getByRole('combobox')).toHaveValue('social');
  await act(async () => { await i18n.changeLanguage('ar'); });
  expect(rail).toHaveFocus();
  expect(screen.getByRole('combobox')).toHaveValue('social');
  fireEvent.keyDown(rail, { key: 'ArrowLeft' });
  expect(screen.getByRole('combobox')).toHaveValue('aarc');
  fireEvent.click(screen.getByRole('button', { name: ar.projects.previousProject }));
  expect(screen.getByRole('combobox')).toHaveValue('social');
  fireEvent.click(screen.getByRole('button', { name: ar.projects.nextProject }));
  expect(screen.getByRole('combobox')).toHaveValue('aarc');
});

test('a returning project remains navigable when its image fails', async () => {
  await show('en', 'tripsplit');
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByText(en.projects.previewUnavailable)).toBeVisible();
  const link = screen.getByRole('link');
  expect(link.id).toBe('work-tripsplit');
  fireEvent.click(link);
  expect(getShowcaseReturn('default')).toEqual({ slug: 'tripsplit', top: window.scrollY, key: 'default' });
});

test('a touch swipe survives implicit pointer capture transferring from the card to the rail', async () => {
  await show();
  const rail = screen.getByRole('group');
  const card = screen.getByRole('img').parentElement;
  rail.setPointerCapture = jest.fn();
  const touch = (target, type, clientX) => {
    const event = new MouseEvent(type, { clientX, clientY: 50, bubbles: true });
    fireEvent(target, Object.assign(event, { isPrimary: true, pointerId: 1, pointerType: 'touch' }));
  };
  touch(card, 'pointerdown', 150);
  touch(card, 'pointermove', 140);
  expect(rail.setPointerCapture).toHaveBeenCalledWith(1);
  touch(card, 'lostpointercapture', 140);
  touch(rail, 'pointermove', 50);
  touch(rail, 'pointerup', 50);
  expect(screen.getByRole('combobox')).toHaveValue('shahm-law');
});
