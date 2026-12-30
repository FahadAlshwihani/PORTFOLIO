import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import Projects from './Projects';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import { getShowcaseReturn, swipeDirection } from './projectNavigation';

let mockLanguage = 'en';
jest.mock('react-i18next', () => ({
  useTranslation: () => {
    const translations = mockLanguage === 'ar' ? require('../../i18n/locales/ar.json') : require('../../i18n/locales/en.json');
    return {
      i18n: { dir: () => mockLanguage === 'ar' ? 'rtl' : 'ltr', language: mockLanguage },
      t: (key) => translations.projects[key.split('.')[1]],
    };
  },
}));
jest.mock('./projectPresentation', () => ({
  presentProject: (project, preview) => ({ id: project.slug, title: project.title, image: preview, scale: 1 }),
}));
jest.mock('./projectMedia', () => ({ getProjectPreview: (slug) => ({ src: `/${slug}/preview.webp` }) }));
jest.mock('../../hooks/usePerformanceTier', () => ({
  usePerformanceTier: () => ({ reducedMotion: true, tier: 'very-low', dpr: 1 }),
}));

const catalog = ['aarc', 'shahm-law', 'kneeguide', 'tripsplit', 'dorina-pro',
  'student-results', 'terhal', 'oqol', 'codeduo', 'social'];

function HistoryControls() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>History back</button><button onClick={() => navigate(1)}>History forward</button></>;
}

function Tree({ restore = false }) {
  return <MemoryRouter><HistoryControls /><Routes>
    <Route path="/" element={<Projects initialSlug={restore ? getShowcaseReturn('default')?.slug : undefined} />} />
    <Route path="/projects/shahm-law" element={<h1>Case study</h1>} />
  </Routes></MemoryRouter>;
}

beforeEach(() => { sessionStorage.clear(); mockLanguage = 'en'; });

const revealTargets = new Map();
const originalObserver = window.IntersectionObserver;
beforeAll(() => {
  window.IntersectionObserver = class {
    constructor(callback, { threshold }) {
      this.callback = threshold === .2 ? callback : null;
    }
    observe(target) { if (this.callback) revealTargets.set(target, this.callback); }
    unobserve(target) { revealTargets.delete(target); }
  };
});
afterAll(() => { window.IntersectionObserver = originalObserver; });

test('all project records and locale ordering remain aligned', () => {
  for (const locale of [en, ar]) {
    expect(locale.projects.items.map(item => item.slug)).toEqual(catalog);
    expect(locale.projects.items.every(item => item.title && typeof item.liveLink === 'string')).toBe(true);
  }
});

test('DOM fallback supports arrows, route selection, and history', () => {
  render(<Tree restore />);
  fireEvent.keyDown(screen.getByRole('region', { name: 'Selected projects carousel' }), { key: 'ArrowRight' });
  const explore = screen.getByRole('link', { name: /Explore project/ });
  expect(explore).toHaveAttribute('href', '/projects/shahm-law');
  fireEvent.click(explore);
  expect(screen.getByRole('heading', { name: 'Case study' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'History back' }));
  expect(screen.getByRole('link', { name: /Explore project/ })).toHaveAttribute('href', '/projects/shahm-law');
  fireEvent.click(screen.getByRole('button', { name: 'History forward' }));
  expect(screen.getByRole('heading', { name: 'Case study' })).toBeInTheDocument();
});

test('language changes preserve selection and RTL keyboard navigation', () => {
  const { rerender } = render(<Tree />);
  fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
  mockLanguage = 'ar';
  rerender(<Tree />);
  expect(screen.getByRole('link', { name: /استكشف المشروع/ })).toHaveAttribute('href', '/projects/shahm-law');
  fireEvent.keyDown(screen.getByRole('region', { name: 'عارض المشاريع المختارة' }), { key: 'ArrowLeft' });
  expect(screen.getByRole('link', { name: /استكشف المشروع/ })).toHaveAttribute('href', '/projects/kneeguide');
});

test('uses one navigation pair and keeps sizing titles out of the accessibility tree', () => {
  const { container } = render(<Tree />);
  const controls = container.querySelector('.showcase-controls');
  expect(controls.children[0]).toBe(screen.getByRole('button', { name: 'Previous project' }));
  expect(controls.children[1]).toHaveClass('showcase-count--controls');
  expect(controls.children[2]).toBe(screen.getByRole('button', { name: 'Next project' }));
  expect(container.querySelectorAll('.showcase-title-sizer[aria-hidden="true"]')).toHaveLength(catalog.length);
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1);
  expect(container.querySelectorAll('.showcase-title-sizer')).toHaveLength(catalog.length);
  expect(container.querySelector('.liquid-showcase').style.getPropertyValue('--art-scale')).toBe('');
});

test('one shared reveal moves the DOM and canvas without remounting the carousel', () => {
  const { container } = render(<Tree />);
  const section = container.querySelector('.projects-section');
  const canvas = section.querySelector('canvas');
  const layer = canvas.closest('.reveal-content');
  expect(layer.parentNode).toBe(section);
  expect(layer.querySelectorAll('.reveal-content')).toHaveLength(0);
  expect(layer.querySelector('.showcase-arrow')).not.toBeNull();
  const reveal = (isIntersecting, intersectionRatio) => act(() => {
    revealTargets.get(section)([{ target: section, isIntersecting, intersectionRatio }]);
  });
  reveal(true, .2);
  expect(section).toHaveClass('is-visible');
  fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
  reveal(false, 0);
  expect(section).not.toHaveClass('is-visible');
  reveal(true, .2);
  expect(section).toHaveClass('is-visible');
  expect(section.querySelector('canvas')).toBe(canvas);
  expect(screen.getByRole('link', { name: 'Explore project' })).toHaveAttribute('href', '/projects/shahm-law');
});

test('a failed cover does not break project browsing', () => {
  const { container } = render(<Tree />);
  const img = container.querySelector('.liquid-artwork');
  fireEvent.error(img);
  expect(img.style.visibility).toBe('hidden');
  expect(screen.getByRole('link', { name: /Explore project/ })).toBeInTheDocument();
});

test('a tap, a vertical scroll, and a cancelled swipe do not advance', () => {
  expect(swipeDirection(2, 1, 390, false)).toBe(0);
  expect(swipeDirection(60, 120, 390, false)).toBe(0);
  expect(swipeDirection(-120, 12, 390, true)).toBe(0);
  expect(swipeDirection(-120, 12, 390, false)).toBe(1);
});
