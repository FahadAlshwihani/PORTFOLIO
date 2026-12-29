import { clampParameter, limit, restPose } from './faceRig';

export const timing = Object.freeze({
  blinkMin: 3400, blinkRange: 3400, blink: 168,
  idleMin: 14000, idleRange: 11000, pointerHold: 1450, scrollHold: 260,
  hoverCooldown: 8500, surpriseCooldown: 19000, fastScroll: 1.55,
});

const reactions = {
  greeting: { priority: 4, duration: 920, pose: { smile: .83, mouth: .52, leftBrow: .54, rightBrow: .3, pitch: .22 } },
  hover: { priority: 3, duration: 740, pose: { smile: .73, mouth: .48, rightBrow: .3 } },
  surprise: { priority: 3, duration: 710, pose: { mouth: .8, leftBrow: .73, rightBrow: .73, leftEye: 1.09, rightEye: 1.09 } },
  smile: { priority: 1, duration: 950, pose: { smile: .62, mouth: .42, leftBrow: .24 } },
  laugh: { priority: 1, duration: 750, pose: { smile: .91, mouth: .88, leftEye: .62, rightEye: .65 } },
  wink: { priority: 1, duration: 375, pose: { rightEye: .035, rightBrow: .35, smile: .7 } },
  glance: { priority: 1, duration: 850, pose: { gazeX: -.42, gazeY: .3, yaw: -.14 } },
};
const idleReactions = ['smile', 'glance', 'wink', 'smile', 'laugh'];
const keys = Object.keys(restPose);

export function getPointerGaze(px, py, rect, viewportWidth, viewportHeight) {
  return [limit((px - (rect.left + rect.width / 2)) / Math.max(110, viewportWidth * .33)),
    limit((py - (rect.top + rect.height / 2)) / Math.max(96, viewportHeight * .43))];
}

export function createAvatarBehavior(now, coarse = false, random = Math.random) {
  const current = { ...restPose };
  const target = { ...restPose };
  let input = coarse ? 'touch' : 'mouse';
  let reaction = null;
  let blinkAt = now + timing.blinkMin + timing.blinkRange * random();
  let blinkUntil = 0;
  let idleAt = now + timing.idleMin + timing.idleRange * random();
  let trackUntil = 0;
  let gx = 0;
  let gy = 0;
  let lastHover = -Infinity;
  let lastSurprise = -Infinity;
  let movement = false;

  const react = (name, time) => {
    const config = reactions[name];
    if (reaction && reaction.until > time && reaction.priority >= config.priority) return false;
    reaction = { ...config, until: time + config.duration };
    return true;
  };
  const track = (x, y, until) => { gx = limit(x); gy = limit(y); trackUntil = until; };
  return {
    current,
    get input() { return input; },
    setInput(type) {
      if (type !== 'mouse' && type !== 'touch' && type !== 'pen') return;
      if (type !== input) trackUntil = 0;
      input = type;
    },
    pointer: (x, y, time) => track(x, y, time + timing.pointerHold),
    leave: () => { trackUntil = 0; },
    activate: time => react('greeting', time),
    hover(time) {
      if (input === 'touch' || time - lastHover < timing.hoverCooldown) return false;
      if (!react('hover', time)) return false;
      lastHover = time;
      return true;
    },
    scroll(delta, elapsed, time) {
      if (input !== 'touch' || Math.abs(delta) < 2) return false;
      const speed = Math.abs(delta) / Math.max(16, elapsed);
      track(0, Math.sign(delta) * Math.min(.8, .25 + speed * .29), time + timing.scrollHold);
      if (speed > timing.fastScroll && time - lastSurprise > timing.surpriseCooldown && react('surprise', time)) {
        lastSurprise = time;
      }
      return true;
    },
    step(time, dt) {
      if (reaction && time >= reaction.until) reaction = null;
      if (time >= blinkAt) {
        blinkUntil = time + timing.blink;
        blinkAt = time + timing.blinkMin + timing.blinkRange * random();
      }
      const tracking = time < trackUntil;
      if (time >= idleAt) {
        if (!tracking && !reaction) react(idleReactions[Math.min(4, Math.floor(random() * 5))], time);
        idleAt = time + timing.idleMin + timing.idleRange * random();
      }
      Object.assign(target, restPose);
      if (tracking) {
        target.gazeX = gx;
        target.gazeY = gy;
        target.yaw = .66 * gx;
        target.pitch = .72 * gy;
        target.roll = -.24 * gx;
      }
      if (reaction && (!tracking || reaction.priority > 1)) Object.assign(target, reaction.pose);
      if (time < blinkUntil) {
        const phase = 1 - (blinkUntil - time) / timing.blink;
        const open = 1 - Math.sin(phase * Math.PI) ** 1.25;
        target.leftEye = Math.min(target.leftEye, open);
        target.rightEye = Math.min(target.rightEye, open);
      }
      movement = false;
      for (const key of keys) {
        const dest = clampParameter(key, target[key]);
        const gap = dest - current[key];
        if (Math.abs(gap) < .002) { current[key] = dest; continue; }
        movement = true;
        const rate = key.includes('Eye') ? 31 : key.startsWith('gaze') ? (tracking ? 19 : 11) : 8.5;
        current[key] += gap * (1 - Math.exp(-rate * dt));
      }
      return movement || time < blinkUntil;
    },
    next(time) {
      return Math.min(blinkAt, idleAt, trackUntil > time ? trackUntil : Infinity, reaction?.until ?? Infinity);
    },
  };
}
