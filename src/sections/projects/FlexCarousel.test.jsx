import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FlexCarousel from './FlexCarousel';

jest.mock('ogl', () => ({
  Renderer: function MockRenderer() {
    this.isWebgl2 = false;
    this.gl = { getExtension: () => null };
  },
  Mesh: jest.fn(),
  Plane: jest.fn(),
  Program: jest.fn(),
  RenderTarget: jest.fn(),
  Texture: jest.fn(),
  Triangle: jest.fn(),
}));

const items = [
  { src: '/one.webp', alt: 'First preview', title: 'First', slug: 'first' },
  { src: '/two.webp', alt: 'Second preview', title: 'Second', slug: 'second' },
];

describe('FlexCarousel non-WebGL fallback', () => {
  test('keeps every project reachable and selectable when WebGL2 is unavailable', async () => {
    const onSelect = jest.fn();
    render(
      <div style={{ width: 800, height: 500 }}>
        <FlexCarousel
          items={items}
          ariaLabel="Projects"
          previousLabel="Previous project"
          nextLabel="Next project"
          onSelect={onSelect}
        />
      </div>
    );

    expect(await screen.findByRole('button', { name: 'First preview' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    expect(await screen.findByRole('button', { name: 'Second preview' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Second preview' }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(1, items[1], expect.any(Object)));
  });
});
