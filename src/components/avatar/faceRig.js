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

/** @typedef {{yaw:number,pitch:number,roll:number,gazeX:number,gazeY:number,leftEye:number,rightEye:number,leftBrow:number,rightBrow:number,smile:number,mouth:number,round:number}} Pose */
export const restPose = Object.freeze({
  yaw: 0, pitch: 0, roll: 0, gazeX: 0, gazeY: 0,
  leftEye: 1, rightEye: 1, leftBrow: 0, rightBrow: 0, smile: .28, mouth: .31, round: 0,
});
export const limit = (v, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
export const clampParameter = (key, v) => limit(v,
  /Eye|mouth|smile|round/.test(key) ? 0 : -1, /Eye/.test(key) ? 1.1 : 1);

function paintEye(ctx, image, e, openness, pose, side) {
  const cx = e.cx + d(pose.yaw * 3.4);
  const cy = e.cy + d(pose.pitch * 2.5);
  const upper = e.top * openness;
  const lower = e.bottom * (.1 + .9 * openness);
  const w = e.width * (1 + side * pose.yaw * .12);
  const lidArc = d(7) * Math.max(0, 1 - openness * 3);
  // Move the real iris inside a Bézier aperture with independent eyelid timing.
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + d(3));
  ctx.bezierCurveTo(cx - w * .55, cy - upper * 1.43 - lidArc, cx + w * .5, cy - upper * 1.37 - lidArc, cx + w, cy + d(4));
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
  ctx.bezierCurveTo(cx - w * .55, cy - upper * 1.43 - lidArc, cx + w * .5, cy - upper * 1.37 - lidArc, cx + w, cy + d(4));
  ctx.lineCap = 'round';
  ctx.strokeStyle = openness > .13 ? '#34231a' : '#74513c';
  ctx.lineWidth = d(2.5 - .75 * openness);
  ctx.stroke();
}

const mouthRows = [0, 15, 40, 61];

function paintMouth(ctx, image, pose) {
  // Continuous, pinned local texture warp. Crown, cheeks and outer beard
  // never move with the mouth. Preserve the source specular and lip pixels.
  const shift = (pose.mouth - .62) * 13 + (pose.smile - .35) * 2.8;
  const target = [0, 15 - (pose.smile - .35) * 2, 40 + shift, 61];
  for (let i = 0; i < 3; i++) {
    ctx.drawImage(image, 240, 218 + mouthRows[i], 134, mouthRows[i+1] - mouthRows[i],
      x(174), y(282) + d(target[i] * 76 / 61), d(168), d((target[i+1] - target[i]) * 76 / 61));
  }
  const relaxed = Math.max(0, 1 - pose.mouth / .28);
  const replace = Math.max(relaxed, pose.round);
  if (replace < .007) return;
  const cx = x(258), cy = y(302 + pose.round * 13);
  const w = d(49 - 26 * pose.round - 13 * relaxed);
  const h = d(Math.max(1.5, (8 + pose.mouth * 12) * (1 - relaxed * .83)));
  ctx.save();
  ctx.globalAlpha = replace;
  ctx.drawImage(image, 240, 176, 128, 42, x(189), y(292), d(136), d(58));
  // Preserve the top smile rows (especially the moustache) over the
  // feathered backing; they belong to the neutral face in every pose.
  ctx.globalAlpha = 1;
  ctx.drawImage(image, 240, 218, 134, 14, x(174), y(282), d(168), d(14 * 76 / 61));
  ctx.globalAlpha = replace;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
  ctx.clip();
  if (pose.round > .02) {
    ctx.drawImage(image, 310, 128, 64, 48, cx-w, cy-h, w*2, h*2);
  } else {
    // Reuse a shaded interior strip from the smile texture for closed poses.
    ctx.drawImage(image, 268, 237, 73, 11, cx-w, cy-h, w*2, h*2);
  }
  ctx.restore();
}

// Piecewise depth squeeze after facial compositing: each region shares an edge
// with the next, so eyelids, nose, mouth and scarf never slide independently.
const buffers = new WeakMap();
const rows = [0, .27, .44, .59, .76, 1];
const bend = [0, .019, .052, .052, .024, 0];
export const headShift = (yaw, pitch) => [d(yaw * 22), d(pitch * 14)];

export function paintFace(ctx, image, pose, size) {
  ctx.setTransform(size, 0, 0, size, 0, 0);
  ctx.clearRect(0, 0, 1, 1);
  let buffer = buffers.get(ctx);
  if (!buffer) {
    const canvas = document.createElement('canvas');
    buffer = { canvas, face: canvas.getContext('2d') };
    buffers.set(ctx, buffer);
  }
  const { canvas, face } = buffer;
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
  face.setTransform(size, 0, 0, size, 0, 0);
  face.clearRect(0, 0, 1, 1);
  face.drawImage(image, 0, 0, 240, 240, 0, 0, 1, 1);
  paintMouth(face, image, pose);
  for (const side of ['left','right']) {
    const e = landmarks[side], brow = e.brow;
    face.drawImage(image, brow.sx, brow.sy, brow.w, brow.h,
      brow.x + d(pose.yaw * 3.4), brow.y + d(pose.pitch * 2.5 - pose[side + 'Brow'] * 3.8), d(brow.w), d(brow.h));
    paintEye(face, image, e, pose[side + 'Eye'], pose, side === 'left' ? -1 : 1);
  }
  ctx.save();
  const [px, py] = landmarks.pivot;
  const [dx, dy] = headShift(pose.yaw, pose.pitch);
  ctx.translate(px, py);
  ctx.rotate(pose.roll * .123 + pose.yaw * .052);
  ctx.transform(1 - .11 * Math.abs(pose.yaw), d(pose.yaw * 17),
    d(pose.yaw * -21), 1 - .115 * Math.abs(pose.pitch), dx, dy);
  ctx.translate(-px, -py);
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i+1];
    const top = a + bend[i] * pose.pitch;
    const bottom = b + bend[i+1] * pose.pitch;
    // Subpixel overlap prevents transparent hairline seams on affine edges.
    const pad = i === rows.length - 2 ? 0 : 1;
    ctx.drawImage(canvas, 0, a*size, size, (b-a)*size + pad, 0, top, 1, bottom-top + pad/size);
  }
  ctx.restore();
}
