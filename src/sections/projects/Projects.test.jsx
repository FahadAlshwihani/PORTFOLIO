import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import Projects from './Projects';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import { getShowcaseReturn } from './projectNavigation';
import { mountGallery } from './galleryRenderer';

jest.mock('./projectMedia', () => ({ getProjectPreview: (slug) => ({ src: `/${slug}/preview.webp` }) }));
jest.mock('./galleryRenderer', () => ({ mountGallery: jest.fn() }));
let mockWebgl = true;
jest.mock('../../hooks/usePerformanceTier', () => ({ usePerformanceTier: () => ({ webgl: mockWebgl }) }));

const observed = new Map();
const originalObserver = window.IntersectionObserver;
let i18n;
beforeAll(() => {
  window.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; }
    observe(target) { observed.set(this, [...(observed.get(this) || []), target]); }
    unobserve(target) { observed.set(this, observed.get(this).filter(node => node !== target)); }
    disconnect() { observed.delete(this); }
  };
});
afterAll(() => { window.IntersectionObserver = originalObserver; });
beforeEach(async () => {
  mockWebgl = true;
  i18n = i18next.createInstance();
  await i18n.init({ lng: 'en', resources: { en: { translation: en }, ar: { translation: ar } } });
});

async function enter(slug) {
  await act(async () => {
    for (const [observer, nodes] of observed) {
      const target = nodes.find(node => node.dataset.art === slug);
      if (target) observer.callback([{ target, isIntersecting: true }]);
    }
  });
  const img = document.querySelector(`[data-art="${slug}"] img`);
  if (img) await act(async () => { fireEvent.load(img); });
}

function show() {
  return render(<I18nextProvider i18n={i18n}><MemoryRouter><Projects /></MemoryRouter></I18nextProvider>);
}

test.each([['en', en], ['ar', ar]])('one gallery with a named direct link per verified project in %s', async (lng, locale) => {
  await i18n.changeLanguage(lng);
  show();
  const gallery = screen.getByRole('region', { name: locale.projects.eyebrow });
  expect(within(gallery).getAllByRole('link')).toHaveLength(10);
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(10);
  for (const item of locale.projects.items) {
    const link = screen.getByRole('link', { name: item.title + ' ' + locale.projects.exploreProject });
    expect(link).toHaveAttribute('href', '/projects/' + item.slug);
    expect(link).toHaveAccessibleDescription(item.subtitle);
    expect(link).toHaveTextContent(item.tags[0]);
  }
});

test('only visible previews load and one renderer is shared and released', async () => {
  const cleanup = jest.fn();
  mountGallery.mockReturnValue(cleanup);
  const { container, unmount } = show();
  expect(container.querySelector('video,img')).toBeNull();
  expect(mountGallery).not.toHaveBeenCalled();
  await enter('aarc');
  expect(screen.getByRole('img')).toHaveAttribute('src', '/aarc/preview.webp');
  await enter('social');
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(mountGallery).toHaveBeenCalledTimes(1);
  unmount();
  expect(cleanup).toHaveBeenCalledTimes(1);
});

test('no graphics capability leaves all case links and static artwork available', async () => {
  mockWebgl = false;
  show();
  await enter('kneeguide');
  expect(mountGallery).not.toHaveBeenCalled();
  expect(screen.getByRole('img')).toHaveAttribute('src', '/kneeguide/preview.webp');
  expect(screen.getAllByRole('link')).toHaveLength(10);
});

test('a renderer error and a missing preview do not affect other projects', async () => {
  mountGallery.mockImplementation(() => { throw Error('forced failure'); });
  show();
  await enter('aarc');
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByText(en.projects.previewUnavailable)).toBeVisible();
  await enter('social');
  expect(mountGallery).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('img')).toHaveAttribute('src', '/social/preview.webp');
  expect(screen.getByRole('link', { name: /AARC/ })).toHaveAttribute('href', '/projects/aarc');
});

test('language switching retains the current focus and project URL', async () => {
  show();
  const link = screen.getByRole('link', { name: /Shahm Law/ });
  link.focus();
  await act(async () => { await i18n.changeLanguage('ar'); });
  expect(link).toHaveFocus();
  expect(link).toHaveAttribute('href', '/projects/shahm-law');
  expect(link).toHaveTextContent(ar.projects.items[1].title);
});

function HistoryControls() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>Back</button><button onClick={() => navigate(1)}>Forward</button></>;
}

test('opening a case records the exact source project for browser Back and Forward', () => {
  render(<I18nextProvider i18n={i18n}><MemoryRouter><HistoryControls /><Routes>
    <Route path="/" element={<Projects />} />
    <Route path="/projects/shahm-law" element={<h1>Case study</h1>} />
  </Routes></MemoryRouter></I18nextProvider>);
  fireEvent.click(screen.getByRole('link', { name: /Shahm Law/ }));
  expect(getShowcaseReturn('default')).toMatchObject({ slug: 'shahm-law', top: window.scrollY });
  expect(getShowcaseReturn('other')).toBeNull();
  fireEvent.click(screen.getByText('Back'));
  expect(screen.getByRole('link', { name: /Shahm Law/ })).toHaveAttribute('href', '/projects/shahm-law');
  fireEvent.click(screen.getByText('Forward'));
  expect(screen.getByRole('heading', { name: 'Case study' })).toBeInTheDocument();
});
