import { paintFace, restPose } from './faceRig';

test.each([0, .006, .012, .35])('lip tissue keeps its height outside the aperture at %s', mouth => {
  const draws = [];
  let clipped = false;
  const methods = {
    clip: () => { clipped = true; },
    drawImage: (...args) => draws.push({ clipped, sample: args.slice(1, 5), height: args[8] }),
  };
  const ctx = new Proxy(methods, { get: (target, key) => (target[key] ??= () => {}) });
  paintFace(ctx, {}, { ...restPose, mouth }, 60);
  const lips = draws.filter(draw => draw.sample[0] === 240 && [192, 198].includes(draw.sample[1]));
  expect(lips.map(draw => draw.clipped)).toEqual([false, false]);
  expect(lips.map(draw => 376 * draw.height)).toEqual([7, 15]);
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
