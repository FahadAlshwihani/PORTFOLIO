import { mountAvatar } from './mountAvatar';
import { loadAvatar } from './loadAvatar';
import { paintFace } from './faceRig';

jest.mock('./loadAvatar', () => ({ loadAvatar: jest.fn() }));
jest.mock('./faceRig', () => ({
  ...jest.requireActual('./faceRig'), paintFace: jest.fn(),
}));

test('the one-shot idle scheduler stops drawing when reduced, hidden, or unmounted', async () => {
  jest.useFakeTimers();
  const oldMatch = window.matchMedia;
  const oldHidden = Object.getOwnPropertyDescriptor(document, 'hidden');
  const oldRaf = window.requestAnimationFrame;
  const oldCancel = window.cancelAnimationFrame;
  const setHidden = value => Object.defineProperty(document, 'hidden', { configurable: true, value });
  const media = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = query => query.includes('reduce') ? media : Object.assign(new EventTarget(), { matches: false });
  window.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 16);
  window.cancelAnimationFrame = clearTimeout;
  const controller = new AbortController();
  const link = document.createElement('a');
  const canvas = document.createElement('canvas');
  canvas.getContext = () => ({});
  loadAvatar.mockResolvedValue({});
  setHidden(false);
  try {
    await mountAvatar({ link, canvas, signal: controller.signal });
    expect(link).toHaveAttribute('data-avatar-live');
    jest.advanceTimersByTime(100);
    const settled = paintFace.mock.calls.length;
    jest.advanceTimersByTime(1000);
    expect(paintFace).toHaveBeenCalledTimes(settled);
    setHidden(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(link).not.toHaveAttribute('data-avatar-live');
    expect(jest.getTimerCount()).toBe(0);
    setHidden(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(link).toHaveAttribute('data-avatar-live');
    media.matches = true;
    media.dispatchEvent(new Event('change'));
    expect(link).not.toHaveAttribute('data-avatar-live');
    expect(jest.getTimerCount()).toBe(0);
    media.matches = false;
    media.dispatchEvent(new Event('change'));
    controller.abort();
    expect(link).not.toHaveAttribute('data-avatar-live');
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    controller.abort();
    window.matchMedia = oldMatch;
    window.requestAnimationFrame = oldRaf;
    window.cancelAnimationFrame = oldCancel;
    if (oldHidden) Object.defineProperty(document, 'hidden', oldHidden);
    else delete document.hidden;
    jest.useRealTimers();
  }
});

test('atlas failure or cancellation during decode never reveals the moving canvas', async () => {
  const link = document.createElement('a');
  const controller = new AbortController();
  const canvas = document.createElement('canvas');
  loadAvatar.mockRejectedValueOnce(new Error('unavailable'));
  await expect(mountAvatar({ link, canvas, signal: controller.signal })).rejects.toThrow('unavailable');
  expect(link).not.toHaveAttribute('data-avatar-live');
  loadAvatar.mockResolvedValueOnce({});
  const work = mountAvatar({ link, canvas, signal: controller.signal });
  controller.abort();
  await expect(work).resolves.toBeUndefined();
  expect(link).not.toHaveAttribute('data-avatar-live');
});
