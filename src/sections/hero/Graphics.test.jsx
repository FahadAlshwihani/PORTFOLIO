import { render, screen } from '@testing-library/react';
import { PerformanceTierProvider } from '../../hooks/usePerformanceTier';
import Lanyard from '../../components/ui/Lanyard/Lanyard';
import Silk from '../../components/ui/Silk/Silk';
import en from '../../i18n/locales/en.json';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: key => require('../../i18n/locales/en.json').hero.lanyard[key.split('.').pop()], i18n: { resolvedLanguage: 'en' } })
}));

const original = window.matchMedia;
beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  window.matchMedia = original;
  jest.restoreAllMocks();
});

function Home() {
  return <PerformanceTierProvider>
    <Silk />
    <Lanyard frontImage="/ME.jpeg" flipLabel="Flip" identityFirst />
    <a href="#contact">Contact</a>
  </PerformanceTierProvider>;
}

test.each(['missing', 'blocked', 'fails after probe'])('%s graphics keep a legible identity without a dead control', mode => {
  const loseContext = jest.fn();
  const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    if (mode === 'missing') return null;
    throw new Error('GPU unavailable');
  });
  if (mode === 'fails after probe') {
    // Three logs the expected constructor failures before rethrowing.
    jest.spyOn(console, 'error').mockImplementation(() => {});
    context.mockReturnValueOnce({
      getExtension: name => name === 'WEBGL_lose_context' ? { loseContext } : null
    });
  }
  const view = render(<Home />);
  const calls = context.mock.calls.length;
  view.rerender(<Home />);
  expect(context).toHaveBeenCalledTimes(calls);
  if (mode === 'fails after probe') expect(loseContext).toHaveBeenCalledTimes(1);
  else expect(calls).toBe(1);
  expect(view.container.querySelector('.silk-still')).toBeInTheDocument();
  expect(view.container.querySelector('canvas')).toBeNull();
  expect(view.container.querySelector('img')).toHaveAttribute('src', '/ME.jpeg');
  for (const text of Object.values(en.hero.lanyard)) expect(screen.getByText(text)).toBeVisible();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('link')).toHaveAttribute('href', '#contact');
});
