import { paintFace, restPose } from './faceRig';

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
