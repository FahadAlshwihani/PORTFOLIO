import { render, screen } from '@testing-library/react';
import ArabicDisplay, { arabicDisplay, displayArabic } from './ArabicDisplay';
import { matchCommands } from '../components/commands/commandRegistry';
import ar from './locales/ar.json';

test('every visual variant differs only by literal Unicode Tatweel', () => {
  Object.entries(arabicDisplay).forEach(([canonical, visual]) => {
    expect(visual).toContain('ـ');
    expect(visual.replaceAll('ـ', '')).toBe(canonical);
    expect(visual).not.toMatch(/[ادذرزو][ـ]/);
  });
  expect(displayArabic('فهد الشويحاني · Django', true)).toBe('فهد الشويحاني · Django');
});

test('screen readers receive the canonical heading once', () => {
  render(<h2><ArabicDisplay>{ar.navigation.contact}</ArabicDisplay></h2>);
  expect(screen.getByRole('heading', { name: ar.navigation.contact })).toBeInTheDocument();
  expect(screen.getByText('خلّنــا نتواصـل')).toHaveAttribute('aria-hidden', 'true');
});

test('command matching accepts copied Tatweel without modifying the registry', () => {
  const t = key => key.split('.').reduce((obj, part) => obj?.[part], ar) || key;
  expect(matchCommands('الخبـرات المهنيـة', t)[0].id).toBe('experience');
});
