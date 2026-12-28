import { frameHeroCard, lanyardDpr, resistEdge } from './heroFraming';

test('projects the resting card above the copy independently of the full canvas', () => {
  const { size, top } = frameHeroCard(390, 844, 610, 395, 16, 1.6 / 2.25);
  expect(size * 1.6 / 2.25).toBeCloseTo(280.8);
  expect(top + size).toBe(594);
});

test('resists either edge smoothly and preserves motion inside the safe region', () => {
  expect(resistEdge(2, -10, 10, 3)).toBe(2);
  expect(resistEdge(7, -10, 10, 3)).toBe(7);
  expect(resistEdge(16, -10, 10, 3)).toBeLessThan(10);
  expect(resistEdge(-16, -10, 10, 3)).toBeGreaterThan(-10);
});

test('preserves the existing pixel ceiling on a full ultrawide surface', () => {
  const dpr = lanyardDpr(3440, 1440, 2, 2);
  expect(Math.floor(3440 * dpr) * Math.floor(1440 * dpr)).toBeLessThanOrEqual(2200000);
});
