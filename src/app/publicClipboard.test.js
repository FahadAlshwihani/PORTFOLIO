import { tryCopyPublicLink } from './publicClipboard';

const url = 'https://fyaa.io';
const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
afterEach(() => {
  if (original) Object.defineProperty(navigator, 'clipboard', original);
  else delete navigator.clipboard;
});

test.each([[true, () => Promise.resolve()], [false, () => Promise.reject(new Error('denied'))]])(
  'reports clipboard result %s after the browser responds', async (expected, impl) => {
    const writeText = jest.fn(impl);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    expect(await tryCopyPublicLink(url)).toBe(expected);
    expect(writeText).toHaveBeenCalledWith(url);
  }
);

test('reports unavailable clipboard without throwing', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
  expect(await tryCopyPublicLink(url)).toBe(false);
});
