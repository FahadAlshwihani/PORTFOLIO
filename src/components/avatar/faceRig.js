// Landmark space is the 376px square crop in the preparation script. All
// positions are normalized here; render resolution does not affect the rig.
const x = n => (n - 68) / 376;
const y = n => (n - 64) / 376;
const d = n => n / 376;
const eye = (cx, cy, width, top, bottom, brow, index) => ({
  cx: x(cx), cy: y(cy), width: d(width), top: d(top), bottom: d(bottom),
  iris: { sx: 240 + index * 34, sy: 88, w: 32, h: 34, cx: x(index ? 307 : 213), cy: y(index ? 232 : 224) },
  brow: { sx: 240, sy: index * 28, w: index ? 57 : 59, h: index ? 24 : 25, x: x(brow[0]), y: y(brow[1]) },
});
export const landmarks = Object.freeze({
  left: eye(211, 231, 28, 24, 12, [182,171], 0),
  right: eye(306, 239, 28, 24, 12, [283,174], 1),
  pivot: [x(255), y(261)], nose: [x(255), y(270)], chin: [x(254), y(371)],
  lipCorners: [[x(205), y(298)], [x(314), y(301)]],
});

/** @typedef {{yaw:number,pitch:number,roll:number,gazeX:number,gazeY:number,leftEye:number,rightEye:number,leftBrow:number,rightBrow:number,smile:number,mouth:number}} Pose */
export const restPose = Object.freeze({
  yaw: 0, pitch: 0, roll: 0, gazeX: 0, gazeY: 0,
  leftEye: 1, rightEye: 1, leftBrow: 0, rightBrow: 0, smile: .28, mouth: .31,
});
export const limit = (v, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
export const clampParameter = (key, v) => limit(v,
  /Eye|mouth|smile/.test(key) ? 0 : -1, /Eye/.test(key) ? 1.1 : 1);

function paintEye(ctx, image, e, openness, pose, side) {
  const cx = e.cx + d(pose.yaw * 2.3);
  const cy = e.cy + d(pose.pitch * 1.55);
  const upper = e.top * openness;
  const lower = e.bottom * (.1 + .9 * openness);
  const w = e.width * (1 + side * pose.yaw * .058);
  // Move the real iris inside a Bézier aperture with independent eyelid timing.
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + d(3));
  ctx.bezierCurveTo(cx - w * .57, cy - upper * 1.43, cx + w * .59, cy - upper * 1.37, cx + w, cy + d(4));
  ctx.bezierCurveTo(cx + w * .66, cy + lower, cx - w * .48, cy + lower, cx - w, cy + d(3));
  ctx.closePath();
  if (openness > .045) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e8dac8';
    ctx.fillRect(cx - w, cy - e.top * 1.4, w * 2, e.top * 1.4 + lower + d(4));
    const iris = e.iris;
    ctx.drawImage(image, iris.sx, iris.sy, iris.w, iris.h,
      iris.cx - d(16) + (cx - e.cx) + d(8 * pose.gazeX),
      iris.cy - d(17) + (cy - e.cy) + d(5 * pose.gazeY), d(32), d(34));
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + d(3));
  ctx.bezierCurveTo(cx - w * .57, cy - upper * 1.43, cx + w * .59, cy - upper * 1.37, cx + w, cy + d(4));
  ctx.lineCap = 'round';
  ctx.strokeStyle = openness > .13 ? '#34231a' : '#74513c';
  ctx.lineWidth = d(2.5 - .75 * openness);
  ctx.stroke();
}

function paintMouth(ctx, image, pose) {
  // Continuous, pinned local texture warp. Crown, cheeks and outer beard
  // never move with the mouth. Preserve the source specular and lip pixels.
  const source = [0, 15, 40, 61];
  const shift = (pose.mouth - .62) * 13 + (pose.smile - .35) * 2.8;
  const target = [0, 15 - (pose.smile - .35) * 2, 40 + shift, 61];
  for (let i = 0; i < 3; i++) {
    ctx.drawImage(image, 240, 218 + source[i], 134, source[i+1] - source[i],
      x(174), y(282) + d(target[i] * 76 / 61), d(168), d((target[i+1] - target[i]) * 76 / 61));
  }
}

export function paintFace(ctx, image, pose, size) {
  ctx.setTransform(size, 0, 0, size, 0, 0);
  ctx.clearRect(0, 0, 1, 1);
  ctx.save();
  const [px, py] = landmarks.pivot;
  ctx.translate(px, py);
  ctx.rotate(pose.roll * .087 + pose.yaw * .022);
  ctx.transform(1 - .043 * Math.abs(pose.yaw), d(pose.yaw * 10),
    d(pose.pitch * -9), 1 - .035 * Math.abs(pose.pitch), d(pose.yaw * 8), d(pose.pitch * 7));
  ctx.translate(-px, -py);
  ctx.drawImage(image, 0, 0, 240, 240, 0, 0, 1, 1);
  paintMouth(ctx, image, pose);
  for (const side of ['left','right']) {
    const e = landmarks[side], brow = e.brow;
    ctx.drawImage(image, brow.sx, brow.sy, brow.w, brow.h,
      brow.x + d(pose.yaw * 2), brow.y + d(pose.pitch * 1.5 - pose[side + 'Brow'] * 3.8),
      d(brow.w), d(brow.h));
    paintEye(ctx, image, e, pose[side + 'Eye'], pose, side === 'left' ? -1 : 1);
  }
  ctx.restore();
}
