import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import Projects from './Projects';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import { getShowcaseReturn, rememberProject } from './projectNavigation';

jest.mock('./projectMedia', () => ({ getProjectPreview: (slug) => ({ src: `/${slug}/preview.webp` }) }));

const catalog = ['aarc', 'shahm-law', 'kneeguide', 'tripsplit', 'dorina-pro',
  'student-results', 'terhal', 'oqol', 'codeduo', 'social'];
let i18n;
let intersect;
const originalObserver = window.IntersectionObserver;

beforeAll(() => {
  window.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; }
    observe(target) { intersect = isIntersecting => act(() => this.callback([{ target, isIntersecting }])); }
    unobserve() {}
  };
});
afterAll(() => { window.IntersectionObserver = originalObserver; });
beforeEach(async () => {
  sessionStorage.clear();
  i18n = i18next.createInstance();
  await i18n.init({ lng: 'en', resources: { en: { translation: en }, ar: { translation: ar } } });
});

function show(props) {
  return render(<I18nextProvider i18n={i18n}><MemoryRouter>
    <Projects {...props} />
  </MemoryRouter></I18nextProvider>);
}

test.each([['en', en], ['ar', ar]])('all ten projects are directly selectable in %s', async (lng, locale) => {
  await i18n.changeLanguage(lng);
  const { container } = show();
  expect(screen.getByRole('radiogroup', { name: locale.projects.index })).toBeInTheDocument();
  const choices = screen.getAllByRole('radio');
  expect(choices.map(choice => choice.value)).toEqual(catalog);
  intersect(true);
  for (const index of [9, 6, 1, 3, 7, 4, 2, 8, 5, 0]) {
    const item = locale.projects.items[index];
    expect(item.slug).toBe(catalog[index]);
    expect(choices[index]).toHaveAccessibleName(item.shortTitle || item.title);
    fireEvent.click(choices[index]);
    expect(screen.getByRole('radio', { checked: true })).toBe(choices[index]);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(item.title);
    expect(screen.getByRole('link', { name: locale.projects.exploreProject })).toHaveAttribute('href', '/projects/' + item.slug);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/' + item.slug + '/preview.webp');
  }
  expect(container.querySelector('canvas,video')).toBeNull();
});

test('defers media until the Studio intersects and only requests the selected preview', () => {
  const { container } = show();
  intersect(false);
  expect(container.querySelector('.studio')).not.toHaveAttribute('data-visible');
  fireEvent.click(screen.getByRole('radio', { name: 'TripSplit' }));
  expect(container.querySelector('img')).toBeNull();
  intersect(true);
  expect(container.querySelector('.studio')).toHaveAttribute('data-visible');
  expect(screen.getByRole('img')).toHaveAttribute('src', '/tripsplit/preview.webp');
});

test('a missing preview leaves the case accessible and the next selection recovers', () => {
  show();
  intersect(true);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByText(en.projects.previewUnavailable)).toBeVisible();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/aarc');
  fireEvent.click(screen.getByRole('radio', { name: 'Terhal' }));
  expect(screen.getByRole('img')).toHaveAttribute('src', '/terhal/preview.webp');
});

test('language change preserves the selection and case URL', async () => {
  show();
  fireEvent.click(screen.getByRole('radio', { name: 'Shahm Law' }));
  await act(async () => { await i18n.changeLanguage('ar'); });
  expect(screen.getByRole('radio', { checked: true })).toHaveAttribute('value', 'shahm-law');
  expect(screen.getByRole('link', { name: ar.projects.exploreProject })).toHaveAttribute('href', '/projects/shahm-law');
});

test('explicit history selection takes priority over the last case visited', () => {
  rememberProject('social');
  show({ initialSlug: 'tripsplit' });
  expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/tripsplit');
});

test('stale storage defaults to the first project', () => {
  rememberProject('missing');
  show();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/aarc');
});

function HistoryControls() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>Back</button><button onClick={() => navigate(1)}>Forward</button></>;
}

test('opening a case records its history entry and preserves browser Back and Forward', () => {
  render(<I18nextProvider i18n={i18n}><MemoryRouter><HistoryControls /><Routes>
    <Route path="/" element={<Projects />} />
    <Route path="/projects/shahm-law" element={<h1>Case study</h1>} />
  </Routes></MemoryRouter></I18nextProvider>);
  fireEvent.click(screen.getByRole('radio', { name: 'Shahm Law' }));
  fireEvent.click(screen.getByRole('link'));
  expect(getShowcaseReturn('default')).toMatchObject({ slug: 'shahm-law', top: window.scrollY });
  expect(getShowcaseReturn('other')).toBeNull();
  fireEvent.click(screen.getByText('Back'));
  expect(screen.getByRole('link')).toHaveAttribute('href', '/projects/shahm-law');
  fireEvent.click(screen.getByText('Forward'));
  expect(screen.getByRole('heading', { name: 'Case study' })).toBeInTheDocument();
});
