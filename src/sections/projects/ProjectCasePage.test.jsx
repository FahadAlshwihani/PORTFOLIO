jest.mock('./projectMedia', () => ({
  getProjectImageAlt: jest.fn(() => ''),
  getProjectMedia: () => ({ type: 'video', src: '/aarc.mp4', preview: { src: '/aarc.webp' } }),
}));

import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import ProjectCasePage, { copyShareUrl } from './ProjectCasePage';

test.each([['en', en], ['ar', ar]])('preserves every case study and its outgoing links in %s', async (lng, locale) => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng, resources: { [lng]: { translation: locale } } });
  const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const pause = jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const load = jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  try {
    const { items } = locale.projects;
    items.forEach((item, index) => {
      const { container, unmount } = render(<I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[`/projects/${item.slug}`]}><Routes>
          <Route path="/projects/:slug" element={<ProjectCasePage />} />
        </Routes></MemoryRouter>
      </I18nextProvider>);
      expect(container.querySelector('h1')).toHaveTextContent(item.title);
      expect(container.querySelector('.project-case-overview')).toHaveTextContent(item.overview[0].t.trim());
      const links = [...container.querySelectorAll('.project-case-link-list a')].map(link => link.getAttribute('href'));
      if (item.liveLink) expect(links).toContain(item.liveLink);
      if (!item.isPrivate && item.codeLink) expect(links).toContain(item.codeLink);
      expect(container.querySelector('.project-case-pagination a:last-child')).toHaveAttribute(
        'href', `/projects/${items[(index + 1) % items.length].slug}`
      );
      unmount();
    });
  } finally {
    scroll.mockRestore();
    pause.mockRestore();
    load.mockRestore();
  }
});

test('direct route renders case content and releases the video on exit', async () => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng: 'en', resources: { en: { translation: en } } });
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const pause = jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const load = jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const { unmount } = render(<I18nextProvider i18n={i18n}>
    <MemoryRouter initialEntries={['/projects/aarc']}><Routes>
      <Route path="/projects/:slug" element={<ProjectCasePage />} />
    </Routes></MemoryRouter>
  </I18nextProvider>);
  expect(screen.getByRole('heading', { name: 'AARC', level: 1 })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Architecture' })).toBeInTheDocument();
  const video = screen.getByLabelText('AARC showcase video');
  expect(video).toHaveAttribute('src', '/aarc.mp4');
  expect(video).toHaveAttribute('controls');
  unmount();
  expect(video).not.toHaveAttribute('src');
  expect(pause).toHaveBeenCalled();
  expect(load).toHaveBeenCalled();
  jest.restoreAllMocks();
});

describe('project video share fallback', () => {
  const originalClipboard = navigator.clipboard;
  const originalExecCommand = document.execCommand;

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: originalClipboard,
    });
    document.execCommand = originalExecCommand;
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  test('copies with the Clipboard API when permission is available', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    await copyShareUrl('https://portfolio.test/#projects');

    expect(writeText).toHaveBeenCalledWith('https://portfolio.test/#projects');
  });

  test('falls back to a temporary textarea when Clipboard API access is denied', async () => {
    const writeText = jest.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    document.execCommand = jest.fn().mockReturnValue(true);

    await copyShareUrl('https://portfolio.test/#projects');

    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });
});
