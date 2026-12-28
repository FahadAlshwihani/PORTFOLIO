import { fireEvent, render, screen } from '@testing-library/react';
import EngineeringStudy from './EngineeringStudy';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';

test.each([en, ar])('only renders the structured study for a supported project', (locale) => {
  const t = key => key.split('.').reduce((value, part) => value[part], locale);
  const { container, rerender } = render(<EngineeringStudy project={{ slug: 'aarc' }} t={t} />);
  expect(container.querySelector('details')).not.toHaveAttribute('open');
  fireEvent.click(screen.getByText(locale.engineering.title));
  expect(container.querySelector('details')).toHaveAttribute('open');
  expect(screen.getByText('MySQL')).toHaveAttribute('dir', 'ltr');
  expect(screen.getByText(locale.engineering.aarc.evidence)).toBeInTheDocument();
  rerender(<EngineeringStudy project={{ slug: 'dorina-pro' }} t={t} />);
  expect(screen.getByText('localStorage')).toHaveAttribute('dir', 'ltr');
  expect(screen.getByText(locale.engineering['dorina-pro'].decisions)).toBeInTheDocument();
  rerender(<EngineeringStudy project={{ slug: 'shahm-law' }} t={t} />);
  expect(container).toBeEmptyDOMElement();
});
