import { canDragCard, movedPastTap, shouldFlipCard } from './cardGesture';

test('only mouse input can drag, including on hybrid devices', () => {
  expect(canDragCard('mouse', false)).toBe(true);
  expect(canDragCard('pen', false)).toBe(false);
  expect(canDragCard('touch', false)).toBe(false);
  expect(canDragCard('mouse', true)).toBe(false);
});

test.each(['mouse', 'touch', 'pen'])('%s flips only on a short, uncancelled press without travel', type => {
  const start = { x: 10, y: 10, time: 10, type };
  const release = { type: 'pointerup', clientX: 12, clientY: 13 };
  expect(shouldFlipCard(start, release, 200)).toBe(true);
  expect(shouldFlipCard(start, { ...release, type: 'pointercancel' }, 200)).toBe(false);
  expect(shouldFlipCard(start, { ...release, clientY: 45 }, 200)).toBe(false);
  expect(shouldFlipCard(start, release, 600)).toBe(false);
  expect(movedPastTap(start, { clientX: 35, clientY: 10 })).toBe(true);
  expect(shouldFlipCard(null, release, 200)).toBe(false);
});
