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

/** @typedef {{yaw:number,pitch:number,roll:number,gazeX:number,gazeY:number,leftEye:number,rightEye:number,leftBrow:number,rightBrow:number,browAngle:number,asymmetry:number,smile:number,mouth:number,round:number,cheek:number,lowerJaw:number}} Pose */
export const restPose = Object.freeze({
  yaw: 0, pitch: 0, roll: 0, gazeX: 0, gazeY: 0,
  leftEye: .93, rightEye: .96, leftBrow: .035, rightBrow: 0, browAngle: 0, asymmetry: 0,
  smile: .045, mouth: .012, round: 0, cheek: 0, lowerJaw: 0,
});
export const limit = (v, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
export const clampParameter = (key, v) => limit(v,
  /Eye|mouth|round|cheek|lowerJaw/.test(key) ? 0 : -1, /Eye/.test(key) ? 1.1 : 1);

function paintEye(ctx, image, e, openness, pose, side) {
  const cx = e.cx + d(pose.yaw * 2.0);
  const cy = e.cy + d(pose.pitch * .6 - pose.cheek * 2.2);
  const upper = e.top * openness;
  const lower = e.bottom * openness * (1 - pose.cheek * .53);
  const w = e.width * (1 + side * pose.yaw * .038);
  const lidArc = d(6) * Math.max(0, 1 - openness * 2.3);
  const slope = side * d(pose.browAngle * 5 * openness);
  const tip = cy + d(3);
  const c1 = cy - upper * 1.43 - lidArc - slope * .6;
  const c2 = cy - upper * 1.37 - lidArc + slope * .6;
  // Move the real iris inside a Bézier aperture with independent eyelid timing.
  ctx.beginPath();
  ctx.moveTo(cx - w, tip - slope);
  ctx.bezierCurveTo(cx - w * .55, c1, cx + w * .5, c2, cx + w, tip + slope);
  ctx.bezierCurveTo(cx + w * .66, cy + lower, cx - w * .48, cy + lower, cx - w, tip - slope);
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
  ctx.moveTo(cx - w, tip - slope);
  ctx.bezierCurveTo(cx - w * .55, c1, cx + w * .5, c2, cx + w, tip + slope);
  ctx.lineCap = 'round';
  ctx.strokeStyle = openness > .13 ? '#34231a' : '#74513c';
  ctx.lineWidth = d(2.5 - .75 * openness);
  ctx.stroke();
}

// Each path begins at the same registered resting texture. When a reaction
// interrupts another, both retreat towards rest instead of overlapping two
// unrelated mouths. Inputs and their timing still belong to the existing rig.
export function mouthSample({ smile, mouth, round, lowerJaw = 0 }) {
  const r = round * limit(mouth / .64, 0, 1);
  const s = Math.max(0, (smile - .07) / .87,
    (mouth - .035) / .315 * limit(1 + smile, 0, 1) * (1 - round) ** 3) * (1 - round);
  const tense = limit((-smile - .20) / .71, 0, 1) * (1 - round);
  const smileTravel = s - Math.max(r, tense);
  if (smileTravel >= 1) return [4, 5, Math.min(4 * (smileTravel - 1), 3 * limit((mouth - .35) / .63, 0, 1))];
  if (smileTravel >= 0) return [0, 1, smileTravel * 4];
  if (tense > r) return [0, 15, 3 * (tense - Math.max(s, r))];
  const depth = 2 * limit((lowerJaw - .57) / .43, 0, 1);
  return [0, 8, (r - Math.max(s, tense)) * (5 + depth)];
}

function drawMouthPlate(ctx, image, index) {
  // Atlas coordinates and destination match scripts/avatar_lower_face.py.
  ctx.drawImage(image, 1 + index % 4 * 85, 242 + Math.floor(index / 4) * 56, 83, 54,
    x(178), y(272), d(157), d(101));
}

function paintMouth(ctx, image, pose) {
  const [start, next, position] = mouthSample(pose);
  const i = Math.floor(position);
  const first = i ? next + i - 1 : start;
  const fraction = position - i;
  drawMouthPlate(ctx, image, first);
  if (fraction > .005) {
    ctx.save();
    ctx.globalAlpha = fraction;
    drawMouthPlate(ctx, image, next + i);
    ctx.restore();
  }
}

export const headShift = (yaw, pitch) => [d(yaw * 22), d(pitch * 14)];
export const headAngle = (yaw, roll) => roll * .095 + yaw * .036;

export function paintFace(ctx, image, pose, size) {
  ctx.setTransform(size, 0, 0, size, 0, 0);
  ctx.clearRect(0, 0, 1, 1);
  ctx.save();
  const [px, py] = landmarks.pivot;
  const [dx, dy] = headShift(pose.yaw, pose.pitch);
  ctx.translate(px + dx, py + dy);
  ctx.rotate(headAngle(pose.yaw, pose.roll));
  ctx.translate(-px, -py);
  ctx.drawImage(image, 0, 0, 240, 240, 0, 0, 1, 1);
  paintMouth(ctx, image, pose);
  for (const side of ['left','right']) {
    const e = landmarks[side], brow = e.brow, sign = side === 'left' ? 1 : -1;
    ctx.save();
    ctx.translate(brow.x + d(brow.w/2 + pose.yaw*2), brow.y + d(brow.h/2 - pose[side+'Brow']*5.8));
    ctx.rotate(sign * pose.browAngle * .38 + pose.asymmetry * .16);
    ctx.drawImage(image, brow.sx, brow.sy, brow.w, brow.h, -d(brow.w/2), -d(brow.h/2), d(brow.w), d(brow.h));
    ctx.restore();
    paintEye(ctx, image, e, pose[side + 'Eye'], pose, -sign);
  }
  ctx.restore();
}
