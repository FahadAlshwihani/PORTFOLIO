import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import LiquidDrag from './LiquidDrag';

const mockDraw = jest.fn(() => true);
const mockTextures = new Map();
const mockFrames = new Set();
jest.mock('./liquidRenderer', () => ({
  createLiquidRenderer: () => ({
    has: (id, key) => mockTextures.get(id) === key,
    prepare: (slide, image, metrics, key) => mockTextures.set(slide.id, key),
    retain: () => {},
    draw: (...args) => mockDraw(...args),
    dispose: () => {},
  }),
}));
jest.mock('../../hooks/usePerformanceTier', () => ({
  usePerformanceTier: () => ({ reducedMotion: false, tier: 'low', dpr: 1 }),
}));
jest.mock('../../hooks/useSharedRAF', () => ({
  registerSharedFrame: callback => {
    mockFrames.add(callback);
    return () => mockFrames.delete(callback);
  },
}));

test('a child losing implicit touch capture does not cancel showcase swipe', () => {
  const change = jest.fn();
  const slides = ['a','b','c'].map(title => ({id:title,title,background:'#000'}));
  const { container } = render(<LiquidDrag slides={slides} index={0} onChange={change} dir="ltr" label="Slides">
    {(go,title,art) => <>{title}{art}</>}
  </LiquidDrag>);
  const root = container.querySelector('.liquid-showcase');
  const target = root.querySelector('.showcase-art-frame');
  function dispatch(type, x, element) {
    const event = new MouseEvent(type,{bubbles:true,clientX:x,clientY:200});
    Object.defineProperty(event,'pointerId',{value:1});
    fireEvent(element,event);
  }
  dispatch('pointerdown', 270, target);
  dispatch('pointermove', 170, target);
  dispatch('lostpointercapture', 170, target);
  dispatch('pointerup', 120, root);
  expect(change).toHaveBeenCalledWith(1);
});

test.each([false, true])('commits the incoming project after texture preparation (draw failure: %s)', async fails => {
  mockDraw.mockReturnValue(true);
  jest.useFakeTimers();
  const originalImage = window.Image;
  const decodeDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'decode');
  let decoded;
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: () => new Promise(resolve => { decoded = resolve; }),
  });
  const requests = new Map();
  window.Image = class {
    set src(value) { requests.set(value, this); }
  };
  const width = jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
  const height = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(560);
  const slides = ['first', 'second', 'third'].map(id => ({
    id, title: id, image: `/${id}.webp`, background: '#121212', color: '#fff', scale: 1,
  }));
  function Harness() {
    const [index, setIndex] = useState(0);
    return <LiquidDrag slides={slides} index={index} onChange={setIndex} dir="ltr" label="Slides">
      {(go, title, artwork) => <>{title}{artwork}<button onClick={() => go(1)}>Next</button></>}
    </LiquidDrag>;
  }
  const advance = async () => {
    for (let i = 0; i < 7; i++) await act(async () => { jest.advanceTimersByTime(100); });
  };
  const { container, unmount } = render(<Harness />);
  try {
    await advance();
    requests.get('/first.webp').onload();
    await advance();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading')).toHaveTextContent('first');
    expect(mockDraw).not.toHaveBeenCalled();
    if (fails) mockDraw.mockImplementationOnce(() => { throw new Error('draw failed'); });
    requests.get('/second.webp').onload();
    await advance();
    if (fails) {
      expect(screen.getByRole('heading')).toHaveTextContent('second');
      expect(container.querySelector('canvas').hidden).toBe(true);
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByRole('heading')).toHaveTextContent('third');
      expect(mockDraw).toHaveBeenCalledTimes(1);
      return;
    }
    act(() => { for (const frame of [...mockFrames]) frame(1000); });
    expect(screen.getByRole('heading')).toHaveTextContent('first');
    act(() => { for (const frame of [...mockFrames]) frame(1600); });
    expect(mockDraw).toHaveBeenLastCalledWith('first', 'second', 1, 0, .5, 1);
    expect(screen.getByRole('heading')).toHaveTextContent('second');
    expect(mockFrames.size).toBe(0);
    const surface = container.querySelector('canvas');
    expect(surface.hidden).toBe(false);
    await act(async () => decoded());
    expect(surface.hidden).toBe(true);
  } finally {
    unmount();
    window.Image = originalImage;
    if (decodeDescriptor) Object.defineProperty(HTMLImageElement.prototype, 'decode', decodeDescriptor);
    else delete HTMLImageElement.prototype.decode;
    width.mockRestore();
    height.mockRestore();
    jest.useRealTimers();
    mockTextures.clear();
    mockFrames.clear();
  }
});
