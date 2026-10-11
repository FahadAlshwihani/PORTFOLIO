import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Projects from './Projects';

const mockProjects = [
  { slug: 'aarc', title: 'AARC', subtitle: 'Recruitment platform' },
  { slug: 'shahm-law', title: 'Shahm Law', subtitle: 'Law firm CMS' },
];
const mockCloseFocus = jest.fn();
const mockSetDetailOpen = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en', dir: () => 'ltr' },
    t: (key, options) => {
      if (key === 'projects.items' && options?.returnObjects) return mockProjects;
      if (key === 'projects.previewAlt') return `${options.title} project preview`;
      return key;
    },
  }),
}));

jest.mock('../../hooks/useReducedMotion', () => () => true);
jest.mock('../../components/ui/Reveal/Reveal', () => (props) => {
  const { as: Tag = 'div', children } = props;
  const domProps = { ...props };
  delete domProps.as;
  delete domProps.children;
  delete domProps.resetOnExit;
  delete domProps.preset;
  delete domProps.delay;
  return <Tag {...domProps}>{children}</Tag>;
});
jest.mock('./projectMedia', () => ({
  getProjectPreview: (slug) => ({ src: `/${slug}/preview.webp`, filename: 'preview.webp' }),
  getProjectMedia: (slug) => slug === 'shahm-law'
    ? { type: 'images', items: [{ src: '/shahm/home.png', filename: 'home.png' }] }
    : { type: 'video', src: '/aarc/AARC.mp4', preview: { src: '/aarc/preview.webp' } },
}));
jest.mock('./FlexCarousel', () => {
  const { forwardRef, useImperativeHandle } = require('react');
  return {
    __esModule: true,
    default: forwardRef(({ items, onSelect, ariaLabel }, ref) => {
      useImperativeHandle(ref, () => ({ closeFocus: mockCloseFocus, setDetailOpen: mockSetDetailOpen, focus: jest.fn() }));
      return (
        <div role="region" aria-label={ariaLabel}>
          {items.map((item, index) => (
            <button key={item.slug} type="button" onClick={() => onSelect(index, item, { left: 10, top: 20, width: 320, height: 180 })}>{item.title}</button>
          ))}
        </div>
      );
    }),
  };
});
jest.mock('./ProjectExpandedView', () => ({
  __esModule: true,
  default: ({ project, media, onHandoffReady, onCloseStart, onClosed }) => (
    <div role="dialog" aria-label={project.title}>
      <span>{media.type}</span>
      <button type="button" onClick={onHandoffReady}>complete handoff</button>
      <button type="button" onClick={() => { onCloseStart(); onClosed(); }}>close case</button>
    </div>
  ),
}));

describe('Projects carousel integration', () => {
  beforeEach(() => {
    mockCloseFocus.mockClear();
    mockSetDetailOpen.mockClear();
  });

  test('renders every localized project once and opens the matching media case study', async () => {
    render(<Projects />);

    expect(await screen.findByRole('button', { name: 'AARC' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'AARC' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Shahm Law' })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Shahm Law' }));
    expect(await screen.findByRole('dialog', { name: 'Shahm Law' })).toHaveTextContent('images');
  });

  test('returns to the same mounted carousel when the case study closes', async () => {
    render(<Projects />);
    fireEvent.click(await screen.findByRole('button', { name: 'AARC' }));
    expect(await screen.findByRole('dialog', { name: 'AARC' })).toHaveTextContent('video');

    fireEvent.click(screen.getByRole('button', { name: 'close case' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockSetDetailOpen).toHaveBeenCalledWith(false);
    expect(mockCloseFocus).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'AARC' })).toBeInTheDocument();
  });
});
