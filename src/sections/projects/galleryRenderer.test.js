import { WebGLRenderer } from 'three';
import { registerSharedFrame } from '../../hooks/useSharedRAF';
import { createGalleryKit } from './galleryObjects';
import { mountGallery } from './galleryRenderer';

jest.mock('three', () => ({ WebGLRenderer: jest.fn() }));
jest.mock('./galleryObjects', () => ({ createGalleryKit: jest.fn() }));
jest.mock('../../hooks/useSharedRAF', () => ({ registerSharedFrame: jest.fn() }));
jest.mock('../../hooks/observeSize', () => () => ({ disconnect: jest.fn() }));

const { matchMedia, IntersectionObserver } = window;
let dispose, intersect, frame, stop, renderer, kit, stages, object;
beforeEach(() => {
  document.body.innerHTML = ['aarc', 'shahm-law'].map(slug =>
    `<a href="/projects/${slug}"><div data-art="${slug}"><img><canvas></canvas></div></a>`).join('');
  stages = [...document.querySelectorAll('[data-art]')];
  stages.forEach(stage => {
    Object.defineProperties(stage, { clientWidth: { value: 600 }, clientHeight: { value: 400 } });
    Object.defineProperty(stage.querySelector('img'), 'naturalWidth', { value: 1280 });
  });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: jest.fn() });
  window.matchMedia = jest.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  window.IntersectionObserver = class {
    constructor(callback) {
      intersect = (target, isIntersecting) => callback([{ target, isIntersecting }]);
    }
    observe() {}
    disconnect() {}
  };
  stop = jest.fn();
  registerSharedFrame.mockImplementation(fn => { frame = fn; return stop; });
  renderer = {
    debug: {}, setSize() {}, setViewport() {}, setScissor() {}, setScissorTest() {},
    getContext: () => ({ isContextLost: () => false }), dispose: jest.fn(), forceContextLoss: jest.fn()
  };
  WebGLRenderer.mockImplementation(() => renderer);
  object = { draw: jest.fn(), dispose: jest.fn() };
  kit = { createObject: jest.fn(() => object), dispose: jest.fn() };
  createGalleryKit.mockReturnValue(kit);
  dispose = mountGallery(document.body);
});

afterEach(() => {
  dispose();
  window.matchMedia = matchMedia;
  window.IntersectionObserver = IntersectionObserver;
  document.body.innerHTML = '';
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('shares one renderer, staggers uploads, sleeps at rest and releases offscreen resources', () => {
  expect(WebGLRenderer).not.toHaveBeenCalled();
  stages.forEach(stage => intersect(stage, true));
  frame(100, 16);
  expect(kit.createObject).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
  frame(140, 16);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(stages.every(stage => stage.hasAttribute('data-rendered'))).toBe(true);
  intersect(stages[0], false);
  expect(object.dispose).toHaveBeenCalledTimes(1);
  expect(stages[0].hasAttribute('data-rendered')).toBe(false);
  intersect(stages[0], true);
  frame(200, 16);
  expect(kit.createObject).toHaveBeenCalledTimes(3);
  expect(WebGLRenderer).toHaveBeenCalledTimes(1);
  dispose();
  expect(kit.dispose).toHaveBeenCalledTimes(1);
  expect(renderer.dispose).toHaveBeenCalledTimes(1);
});

test.each(['loss', 'draw'])('%s failure restores every static preview without retrying', failure => {
  stages.forEach(stage => intersect(stage, true));
  frame(100, 16);
  if (failure === 'loss') {
    WebGLRenderer.mock.calls[0][0].canvas.dispatchEvent(new Event('webglcontextlost'));
  } else {
    object.draw.mockImplementation(() => { throw new Error('draw failed'); });
    frame(140, 16);
  }
  expect(document.querySelector('[data-rendered]')).toBeNull();
  expect(document.querySelectorAll('a img')).toHaveLength(2);
  expect(renderer.dispose).toHaveBeenCalledTimes(1);
  intersect(stages[0], true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(registerSharedFrame).toHaveBeenCalledTimes(1);
});
