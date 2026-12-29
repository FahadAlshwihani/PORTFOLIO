import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import AvatarHome from './AvatarHome';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: () => 'Return home' }) }));

function Location() {
  const location = useLocation();
  return <output>{location.pathname + location.hash}</output>;
}

test('the reduced-motion static control still links Home with a single accessible name', () => {
  const original = window.matchMedia;
  const remove = jest.fn();
  window.matchMedia = () => ({ matches: true, addEventListener: jest.fn(), removeEventListener: remove });
  try {
    const view = render(<MemoryRouter initialEntries={['/projects/aarc']}><AvatarHome /><Location /></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'Return home' });
    expect(link).toHaveAttribute('href', '/#home');
    expect(link).not.toHaveAttribute('data-avatar-live');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    fireEvent.click(link);
    expect(screen.getByRole('status')).toHaveTextContent('/#home');
    view.unmount();
    expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
  } finally {
    window.matchMedia = original;
  }
});
