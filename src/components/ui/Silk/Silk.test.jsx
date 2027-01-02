import { StrictMode } from 'react';
import { act, render } from '@testing-library/react';
import { WebGLRenderer } from 'three';
import Silk from './Silk';

jest.mock('three', () => ({ ...jest.requireActual('three'), WebGLRenderer: jest.fn() }));
jest.mock('../../../hooks/usePerformanceTier', () => ({ usePerformanceTier: () => ({ webgl: true, dpr: 1 }) }));
jest.mock('../../../hooks/useSharedRAF', () => ({ registerSharedFrame: () => jest.fn() }));
jest.mock('../../../hooks/useHasScrolled', () => () => false);
jest.mock('../../../hooks/useInViewport', () => () => true);

test('Strict Mode can reclaim the same canvas before a real unmount releases the context', async () => {
  const original = window.ResizeObserver;
  window.ResizeObserver = class { observe() {} disconnect() {} };
  const forceContextLoss = jest.fn();
  const dispose = jest.fn();
  WebGLRenderer.mockImplementation(() => ({ debug: {}, dispose, forceContextLoss }));
  try {
    const { container, unmount } = render(<StrictMode><Silk /></StrictMode>);
    await act(async () => {});
    expect(container.querySelector('canvas')).toBeInTheDocument();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(forceContextLoss).not.toHaveBeenCalled();
    unmount();
    await act(async () => {});
    expect(forceContextLoss).toHaveBeenCalledTimes(1);
    expect(dispose).toHaveBeenCalledTimes(2);
  } finally {
    window.ResizeObserver = original;
  }
});
