import { automaticMotion, shouldRenderExpertise } from './expertiseMotion';

const rest = { visible: true, hidden: false, lost: false, reduced: false, dirty: false };

test('one dirty frame at rest, then desktop refreshes only during interaction or settling', () => {
  expect(shouldRenderExpertise(rest)).toBe(false);
  for (const mode of ['dirty', 'engaged', 'moving']) {
    expect(shouldRenderExpertise({ ...rest, [mode]: true })).toBe(true);
  }
});

test('coarse input animates only visible scenes and mouse overrides coarse mode on hybrids', () => {
  expect(automaticMotion(true, 'touch')).toBe(true);
  expect(automaticMotion(true, 'mouse')).toBe(false);
  expect(automaticMotion(false, 'mouse')).toBe(false);
  expect(shouldRenderExpertise({ ...rest, automatic: true })).toBe(true);
  expect(shouldRenderExpertise({ ...rest, automatic: true, visible: false })).toBe(false);
  expect(shouldRenderExpertise({ ...rest, automatic: true, hidden: true })).toBe(false);
  expect(shouldRenderExpertise({ ...rest, automatic: true, lost: true })).toBe(false);
  expect(shouldRenderExpertise({ ...rest, automatic: true, reduced: true })).toBe(false);
  expect(shouldRenderExpertise({ ...rest, automatic: true, reduced: true, dirty: true })).toBe(true);
});
