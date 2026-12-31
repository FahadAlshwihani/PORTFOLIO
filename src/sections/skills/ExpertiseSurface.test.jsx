import { act, render, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import ExpertiseSurface from './ExpertiseSurface';
import { mountExpertise } from './expertiseRenderer';

jest.mock('./expertiseRenderer', () => ({ mountExpertise: jest.fn() }));

test('keeps the HTML and SVG layer when viewport observation fails', () => {
  const original = window.IntersectionObserver;
  window.IntersectionObserver = class { constructor() { throw new Error('unavailable'); } };
  try {
    const { container } = render(<Host />);
    expect(container.firstChild).toBeInTheDocument();
    expect(mountExpertise).not.toHaveBeenCalled();
  } finally {
    window.IntersectionObserver = original;
  }
});

function Host() {
  const host = useRef(null);
  return <div ref={host}><ExpertiseSurface host={host} /></div>;
}

test('waits until near the viewport, starts only once, and disposes on unmount', async () => {
  const original = window.IntersectionObserver;
  let report;
  const disconnect = jest.fn();
  window.IntersectionObserver = jest.fn().mockImplementation(callback => {
    report = callback;
    return { observe: jest.fn(), disconnect };
  });
  const cleanup = jest.fn();
  mountExpertise.mockReturnValue(cleanup);
  try {
    const view = render(<Host />);
    act(() => report([{ isIntersecting: false }]));
    expect(mountExpertise).not.toHaveBeenCalled();
    act(() => report([{ isIntersecting: true }]));
    await waitFor(() => expect(mountExpertise).toHaveBeenCalledTimes(1));
    expect(disconnect).toHaveBeenCalled();
    view.unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  } finally {
    window.IntersectionObserver = original;
  }
});
