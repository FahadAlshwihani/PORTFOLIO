import { mouthSample, paintFace, restPose } from './faceRig';
import { expressions } from './expressions';

test.each(['neutral','sleeping','happy','laughing','angry','surprised','yawning'])('draws one coherent lower-face tile (or two neighbors) for %s', expression => {
  const draws = [];
  let clipped = false;
  const methods = {
    clip: () => { clipped = true; },
    drawImage: (...args) => draws.push({ clipped, sample: args.slice(1, 5), height: args[8] }),
  };
  const ctx = new Proxy(methods, { get: (target, key) => (target[key] ??= () => {}) });
  paintFace(ctx, {}, { ...restPose, ...expressions[expression] }, 60);
  const lowerFace = draws.filter(draw => draw.sample[1] >= 242);
  expect(lowerFace.length).toBeGreaterThanOrEqual(1);
  expect(lowerFace.length).toBeLessThanOrEqual(2);
  for (const tile of lowerFace) {
    expect(tile.clipped).toBe(false);
    expect(tile.sample.slice(2)).toEqual([83,54]);
    expect(tile.height * 376).toBeCloseTo(101);
  }
});

test('sleep uses the resting texture and strong reactions have distinct paths', () => {
  const sample = name => mouthSample({ ...restPose, ...expressions[name] });
  expect(sample('neutral')).toEqual([0,1,0]);
  expect(sample('sleeping')).toEqual(sample('neutral'));
  const [base, next, travel] = sample('happy');
  expect(travel ? next - 1 + travel : base).toBeCloseTo(4);
  expect(sample('laughing')).toEqual([4,5,3]);
  expect(sample('angry')).toEqual([0,15,3]);
  expect(sample('yawning')[2]).toBeGreaterThan(sample('surprised')[2]);
});

test('round-to-tense change passes through a common resting texture', () => {
  const a = mouthSample({ ...restPose, smile: -.91, round: .499, mouth: .65 });
  const b = mouthSample({ ...restPose, smile: -.91, round: .501, mouth: .65 });
  expect(a[2]).toBeLessThan(.04);
  expect(b[2]).toBeLessThan(.04);
});

test.each([{ pitch: 1 }, { pitch: -1 }, { yaw: 1 }, { yaw: -1 }, { yaw: 1, pitch: 1 }])(
  'never scales, shears or slices the base silhouette for %j', patch => {
    const calls = {};
    const ctx = new Proxy(calls, { get: (target, key) => (target[key] ??= jest.fn()) });
    paintFace(ctx, {}, { ...restPose, ...patch }, 60);
    expect(ctx.setTransform.mock.calls).toEqual([[60, 0, 0, 60, 0, 0]]);
    expect(calls.scale).toBeUndefined();
    expect(calls.transform).toBeUndefined();
    expect(ctx.drawImage.mock.calls[0].slice(1)).toEqual([0, 0, 240, 240, 0, 0, 1, 1]);
  });
