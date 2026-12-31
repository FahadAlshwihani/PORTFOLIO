import { act, render, screen, waitFor } from '@testing-library/react';
import EndingScene from './EndingScene';
import { Renderer } from 'ogl';

jest.mock('ogl', () => ({ Renderer: jest.fn() }));
jest.mock('../../hooks/usePointerCapabilities', () => () => ({ finePointer: true }));

test('keeps the foreground when the backdrop cannot be measured', () => {
  const original = window.ResizeObserver;
  window.ResizeObserver = class { constructor() { throw new Error('observation blocked'); } };
  try {
    render(<EndingScene skills="Expertise"><a href="#contact">Contact</a></EndingScene>);
    expect(screen.getByRole('link')).toBeVisible();
  } finally {
    window.ResizeObserver = original;
  }
});

test('defers the shader, isolates failed initialization and never retries on scroll', async () => {
  const original = window.IntersectionObserver;
  let report;
  window.IntersectionObserver = class {
    constructor(cb) { report = cb; }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Renderer.mockImplementation(() => { throw new Error('context refused'); });
  try {
    const { container } = render(<EndingScene skills="Expertise"><a href="#contact">Contact</a></EndingScene>);
    const enter = isIntersecting => act(() => report([{ target: container.querySelector('.ending-scene-viewport'), isIntersecting }]));
    await act(async () => enter(false));
    expect(Renderer).not.toHaveBeenCalled();
    enter(true);
    await waitFor(() => expect(Renderer).toHaveBeenCalledTimes(1));
    enter(false);
    enter(true);
    expect(Renderer).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link')).toBeVisible();
    expect(screen.getByText('Expertise')).toBeVisible();
    expect(container.querySelector('canvas')).toBeNull();
  } finally {
    window.IntersectionObserver = original;
  }
});
