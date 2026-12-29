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

function paintMouth(ctx, image, { smile, mouth, round, yaw, lowerJaw = 0 }) {
  const cx = x(257) + d(yaw * 1.7);
  const openedRound = round * limit(mouth * 2.2, 0, 1);
  // Keep the moustache and head locked to the base. Move only internal chin
  // and beard shading, then seat the opening beneath the upper lip.
  const jaw = lowerJaw * openedRound;
  if (jaw > .003) {
    ctx.save();
    ctx.globalAlpha = jaw;
    ctx.drawImage(image, 240, 288, 103, 59, x(204), y(320), d(103), d(59));
    ctx.restore();
  }
  const positive = Math.max(0, smile);
  const w = d((30 + 17 * positive + 3 * Math.max(0, -smile)) * (1 - .48 * round));
  const cy = y(308 + round * 5);
  const corner = cy - d(smile * 9);
  const top = cy - d(1 + 14 * mouth * round);
  const bottom = cy + d(2 + mouth * (21 + 6 * round));
  // Lip tissue has a minimum height even when there is no visible gap.
  // Register its upper and lower halves against the moving mouth edges;
  // only the interior is clipped to the aperture.
  const lipOpacity = (1 - openedRound) * limit((.66 - mouth) / .41, 0, 1);
  if (lipOpacity > .004) {
    ctx.save();
    ctx.globalAlpha = lipOpacity;
    const upperEdge = corner + (top - corner) * .75;
    const lowerEdge = corner + (bottom - corner) * .75;
    // A continuous sprite span avoids vertical seams in intermediate smiles.
    const span = w * (1 - mouth * .31);
    ctx.drawImage(image, 240, 192, 68, 7, cx-span, upperEdge - d(5.8), span*2, d(7));
    ctx.drawImage(image, 240, 198, 68, 18, cx-span, lowerEdge - d(3), span*2, d(15));
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = 1 - openedRound;
  ctx.beginPath();
  ctx.moveTo(cx - w, corner);
  ctx.bezierCurveTo(cx - w * .75, top, cx + w * .75, top, cx + w, corner);
  ctx.bezierCurveTo(cx + w * .64, bottom, cx - w * .64, bottom, cx - w, corner);
  ctx.closePath();
  ctx.clip();
  const py = Math.min(top, corner);
  const h = Math.max(bottom, corner) - py;
  // One silhouette for all channels. Fade only the registered pixels inside
  // it, never two independent lips, cheek patches or beard outlines.
  const opening = limit(mouth * 2.8, 0, 1);
  const smileInk = opening * (1 - round);
  if (smileInk > .002) {
    ctx.globalAlpha = smileInk * (1 - openedRound);
    ctx.drawImage(image, 240, 218, 104, 42, cx-w, py, w*2, h);
  }
  ctx.restore();
  if (openedRound > .004) {
    // The rim and interior remain one photographed local texture. Its
    // upper attachment stays fixed as the lower rim follows jaw intent.
    const width = d(28 + 28 * mouth - 7 * lowerJaw);
    const height = d(5 + 34 * mouth + 11 * jaw);
    ctx.save();
    ctx.globalAlpha = openedRound;
    ctx.drawImage(image, 310, 128, 64, 56, cx - width / 2, y(302), width, height);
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
