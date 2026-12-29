import { clampParameter } from './faceRig';
import { createAvatarBehavior, getPointerGaze, timing } from './avatarBehavior';

test('gaze coordinates and all pose limits are bounded', () => {
  expect(getPointerGaze(10000, -900, { left: 340, top: 12, width: 44, height: 44 }, 700, 800)).toEqual([1, -1]);
  expect(clampParameter('yaw', -23)).toBe(-1);
  expect(clampParameter('leftEye', -1)).toBe(0);
  expect(clampParameter('rightEye', 9)).toBe(1.1);
});

test('mouse gaze leads head, returns at timeout, and settles without continuous work', () => {
  const model = createAvatarBehavior(0, false, () => 0);
  expect(model.step(10, .016)).toBe(false);
  model.pointer(.9, -.6, 15);
  expect(model.step(33, .018)).toBe(true);
  expect(model.current.gazeX).toBeGreaterThan(model.current.yaw);
  expect(model.current.pitch).toBeLessThan(0);
  for (let time = 1500; time < 3150; time += 20) model.step(time, .02);
  expect(model.current.gazeX).toBe(0);
  expect(model.step(3170, .02)).toBe(false);
});

test('blink is scheduled and interpolates both independent openings', () => {
  const model = createAvatarBehavior(0, false, () => 0);
  expect(model.next(0)).toBe(timing.blinkMin);
  model.step(timing.blinkMin, .016);
  model.step(timing.blinkMin + 80, .05);
  expect(model.current.leftEye).toBeLessThan(.6);
  expect(model.current.leftEye).toBe(model.current.rightEye);
});

test('touch reacts to scroll direction, fast scroll, then later switches to mouse without remount', () => {
  const model = createAvatarBehavior(0, true, () => 0);
  model.scroll(12, 70, 100);
  model.step(120, .04);
  expect(model.current.gazeY).toBeGreaterThan(0);
  model.scroll(-160, 20, 140);
  model.step(160, .05);
  expect(model.current.gazeY).toBeLessThan(0);
  expect(model.current.mouth).toBeGreaterThan(.4);
  model.setInput('mouse');
  expect(model.scroll(100, 15, 170)).toBe(false);
  model.pointer(-1, 0, 190);
  model.step(206, .04);
  expect(model.current.gazeX).toBeLessThan(0);
});

test('activation overrides hover, hover is cooled down, and idle can smile autonomously', () => {
  const model = createAvatarBehavior(0, false, () => 0);
  expect(model.hover(20)).toBe(true);
  expect(model.activate(30)).toBe(true);
  expect(model.hover(1900)).toBe(false);
  model.step(80, .05);
  expect(model.current.smile).toBeGreaterThan(.45);
  const idle = createAvatarBehavior(0, true, () => 0);
  idle.step(timing.idleMin + 5, .05);
  expect(idle.current.smile).toBeGreaterThan(.28);
});
