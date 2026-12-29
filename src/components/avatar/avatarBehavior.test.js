import { clampParameter, headShift, restPose } from './faceRig';
import { createAvatarBehavior, getPointerGaze, timing } from './avatarBehavior';
import { expressions } from './expressions';

test('gaze coordinates and all pose limits are bounded', () => {
  expect(getPointerGaze(10000, -900, { left: 340, top: 12, width: 44, height: 44 }, 700, 800)).toEqual([1, -1]);
  expect(clampParameter('yaw', -23)).toBe(-1);
  expect(clampParameter('leftEye', -1)).toBe(0);
  expect(clampParameter('rightEye', 9)).toBe(1.1);
});

test('neutral, laughing, angry, surprise, yawn and sleeping use distinct facial channels', () => {
  expect(restPose).toMatchObject({ round: 0, leftEye: .93, rightEye: .96 });
  expect(restPose.smile).toBeLessThan(.07);
  expect(restPose.mouth).toBeLessThan(.04);
  expect(expressions.happy.mouth).toBeLessThan(expressions.laughing.mouth);
  expect(expressions.laughing.cheek).toBeGreaterThan(.7);
  expect(expressions.angry.smile).toBeLessThan(-.8);
  expect(expressions.angry.browAngle).toBeGreaterThan(.8);
  expect(expressions.yawning.round).toBeGreaterThan(.9);
  expect(expressions.yawning.smile).toBe(0);
  expect(expressions.surprised.leftEye).toBeGreaterThan(1);
  expect({ ...restPose, ...expressions.sleeping }).toMatchObject({ leftEye: 0, rightEye: 0, smile: 0, cheek: 0 });
  expect(expressions.sleeping.mouth).toBeLessThan(.015);
});

test('a sleeping activation first wakes with a closed mouth before greeting and returning to rest', () => {
  const model = createAvatarBehavior(0, false, () => .5);
  const advance = (from, through) => { for (let t = from; t <= through; t += 20) model.step(t, .02); };
  advance(timing.sleep, timing.sleep + 2000);
  const start = timing.sleep + 2100;
  model.activate(start);
  advance(start, start + 500);
  expect(model.mood).toBe('waking');
  expect(model.current.mouth).toBeLessThan(.04);
  expect(model.current.leftEye).toBeGreaterThan(.25);
  advance(start + 520, start + 1200);
  expect(model.current.smile).toBeGreaterThan(.5);
  advance(start + 1220, start + 2850);
  expect(model.current.smile).toBe(restPose.smile);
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

test('blink closes quickly, then gradually restores both asymmetric resting apertures', () => {
  const model = createAvatarBehavior(0, false, () => 0);
  const sample = offset => {
    model.step(timing.blinkMin + offset, .012);
    return model.current.leftEye / restPose.leftEye;
  };
  expect(model.next(0)).toBe(timing.blinkMin);
  for (let offset = 0; offset <= 72; offset += 12) sample(offset);
  expect(model.current.leftEye).toBeLessThan(.2);
  expect(model.current.rightEye).toBeLessThan(.2);
  for (let offset = 84; offset <= 132; offset += 12) sample(offset);
  expect(model.current.leftEye).toBeGreaterThan(.22);
  expect(model.current.leftEye).toBeLessThan(restPose.leftEye);
  for (let offset = 144; offset <= 432; offset += 12) sample(offset);
  expect(model.current.leftEye).toBe(restPose.leftEye);
  expect(model.current.rightEye).toBe(restPose.rightEye);
});

test('touch reacts to scroll direction, fast scroll, then later switches to mouse without remount', () => {
  const model = createAvatarBehavior(0, true, () => 0);
  model.scroll(12, 70, 100);
  model.step(120, .04);
  expect(model.current.gazeY).toBeGreaterThan(0);
  model.scroll(-160, 20, 140);
  model.step(160, .05);
  expect(model.current.gazeY).toBeLessThan(0);
  expect(model.current.pitch).toBeLessThan(0);
  expect(model.expression).toBe('surprise');
  expect(model.current.round).toBeGreaterThan(.2);
  model.setInput('mouse');
  expect(model.scroll(100, 15, 170)).toBe(false);
  model.pointer(-1, 0, 190);
  model.step(206, .04);
  expect(model.current.gazeX).toBeLessThan(0);
});

test('yawn gets heavy lids before opening and closes before completing recovery', () => {
  const m = createAvatarBehavior(0, true, () => .25);
  const advance = (from, to) => {
    for (let t = from; t <= to; t += 10) m.step(timing.yawnAt + t, .01);
  };
  advance(-500, -10);
  const drowsyEye = m.current.leftEye;
  advance(0, 240);
  expect(m.current.leftEye).toBeLessThan(drowsyEye);
  expect(m.current.mouth).toBeLessThan(.08);
  advance(250, 1160);
  expect(m.current.mouth).toBeGreaterThan(.72);
  expect(m.current.lowerJaw).toBeGreaterThan(.2);
  expect(m.current.leftEye).toBeLessThan(.22);
  advance(1170, 1900);
  expect(m.current.mouth).toBeLessThan(.25);
  expect(m.current.leftEye).toBeLessThan(drowsyEye);
  advance(1910, 2950);
  expect(m.expression).toBe('');
  expect(m.current.lowerJaw).toBe(restPose.lowerJaw);
  expect(m.current.mouth).toBeCloseTo(expressions.drowsy.mouth, 2);
});

test('activation overrides hover, hover is cooled down, and idle can smile autonomously', () => {
  const model = createAvatarBehavior(0, false, () => 0);
  expect(model.hover(20)).toBe(true);
  expect(model.activate(30)).toBe(true);
  expect(model.hover(1900)).toBe(false);
  model.step(80, .05);
  expect(model.current.smile).toBeGreaterThan(.2);
  const idle = createAvatarBehavior(0, true, () => 0);
  idle.step(timing.idleMin + 5, .05);
  expect(idle.current.smile).toBeGreaterThan(.2);
});

test('viewport top, bottom and diagonal movement produce bounded visible pitch and yaw', () => {
  const r = { left: 350, top: 12, width: 60, height: 60 };
  expect(getPointerGaze(380, 0, r, 760, 800)[1]).toBeLessThan(-.9);
  expect(getPointerGaze(380, 790, r, 760, 800)).toEqual([0, 1]);
  expect(getPointerGaze(745, 790, r, 760, 800)).toEqual([1, 1]);
  const [x, y] = headShift(.96, .97);
  expect(x * 60).toBeGreaterThan(3);
  expect(y * 48).toBeGreaterThan(1.6);
});

test('relaxes, yawns only once, settles indefinitely while asleep, and wakes on selection', () => {
  const model = createAvatarBehavior(0, true, () => .25);
  const advance = (start, end) => { for (let t = start; t <= end; t += 20) model.step(t, .02); };
  model.step(timing.relaxed + 20, .02);
  expect(model.mood).toBe('relaxed');
  model.step(timing.drowsy + 100, .02);
  expect(model.mood).toBe('drowsy');
  advance(timing.yawnAt, timing.yawnAt + 900);
  expect(model.expression).toBe('yawn');
  expect(model.current.round).toBeGreaterThan(.6);
  advance(51000, 54000);
  expect(model.expression).not.toBe('yawn');
  advance(timing.sleep, timing.sleep + 2600);
  expect(model.mood).toBe('sleeping');
  expect(model.current.leftEye).toBe(0);
  expect(model.next(timing.sleep + 2640)).toBe(Infinity);
  expect(model.step(timing.sleep + 2700, .02)).toBe(false);
  model.notice('focus', .45, .8, 71000);
  model.step(71040, .04);
  expect(model.mood).toBe('waking');
  expect(model.current.leftEye).toBeGreaterThan(0);
  model.clearFocus();
  expect(model.expression).toBe('');
});

test('scroll bursts trigger no repeat surprise and selected-text focus never overrides greeting', () => {
  const model = createAvatarBehavior(0, true, () => .5);
  for (let t = 100; t < 500; t += 20) model.scroll(13, 20, t);
  expect(model.expression).not.toBe('surprise');
  model.scroll(160, 20, 520);
  expect(model.expression).toBe('surprise');
  model.step(1440, .05);
  model.scroll(200, 20, 1450);
  expect(model.expression).not.toBe('surprise');
  model.activate(1500);
  model.notice('focus', -.8, .4, 1510);
  expect(model.expression).toBe('greeting');
});
