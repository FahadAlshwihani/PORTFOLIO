import { clampParameter, limit, restPose } from './faceRig';
import { expressions } from './expressions';

export const timing = Object.freeze({
  blinkMin: 3400, blinkRange: 3400, blink: 168,
  idleMin: 14000, idleRange: 11000, pointerHold: 1450, scrollHold: 260,
  hoverCooldown: 8500, surpriseCooldown: 19000, fastScroll: 1.7,
  relaxed: 15000, drowsy: 36000, yawnAt: 47000, sleep: 67000, waking: 730,
  selectionCooldown: 950, acknowledgment: 1200, scrollBurst: 200,
});

const reactions = {
  greeting: { priority: 4, duration: 920, pose: { ...expressions.happy, leftBrow: .33, rightBrow: .23, pitch: .10 } },
  hover: { priority: 3, duration: 740, pose: expressions.happy },
  surprise: { priority: 3, duration: 710, pose: expressions.surprised },
  focus: { priority: 2, duration: 1150, pose: expressions.focused },
  acknowledgment: { priority: 3, duration: 570, pose: { smile: .39, leftBrow: .24, rightBrow: .12 } },
  palette: { priority: 3, duration: 880, pose: { leftBrow: .50, rightBrow: .12, asymmetry: -.16 } },
  yawn: { priority: 1, duration: 2050, pose: expressions.yawning },
  smile: { priority: 1, duration: 950, pose: expressions.happy },
  laugh: { priority: 1, duration: 750, pose: expressions.laughing },
  wink: { priority: 1, duration: 375, pose: expressions.wink },
  glance: { priority: 1, duration: 850, pose: expressions.thinking },
};
const idleReactions = ['smile', 'glance', 'wink', 'smile', 'laugh'];
const keys = Object.keys(restPose);
const mouthKeys = ['smile', 'mouth', 'round', 'cheek', 'lowerJaw'];
const closedRelease = 105;
const ease = value => {
  const t = limit(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const ramp = (time, from, to) => ease((time - from) / (to - from));
const beat = (t, start, open, release, end) => ramp(t, start, open) * (1 - ramp(t, release, end));

function applyYawn(target, pose, t) {
  for (const key in pose) {
    // Lids grow heavy before the breath. Jaw and head settle before eyes
    // fully recover, so it does not read as a single enlarged surprised face.
    const amount = key.includes('Eye') ? beat(t, 0, .32, .64, 1)
      : mouthKeys.includes(key) ? beat(t, .12, .48, .63, .94)
      : beat(t, .08, .47, .64, 1);
    target[key] += (pose[key] - target[key]) * amount;
  }
}

export function getPointerGaze(px, py, rect, viewportWidth, viewportHeight) {
  const cy = rect.top + rect.height / 2;
  const dy = py - cy;
  const zone = (value, dead) => Math.abs(value) <= dead ? 0 : Math.sign(value) * (Math.abs(value) - dead);
  return [limit(zone(px - (rect.left + rect.width / 2), 6) / Math.max(105, viewportWidth * .35)),
    limit(zone(dy, 5) / (dy < 0 ? Math.max(18, cy - 5) : Math.max(100, viewportHeight * .48)))];
}

export function createAvatarBehavior(now, coarse = false, random = Math.random) {
  const current = { ...restPose };
  const target = { ...restPose };
  let input = coarse ? 'touch' : 'mouse';
  let reaction = null;
  let blinkAt = now + timing.blinkMin + timing.blinkRange * random();
  let blinkStart = 0, blinkUntil = 0;
  let idleAt = now + timing.idleMin + timing.idleRange * random();
  let trackUntil = 0;
  let gx = 0;
  let gy = 0;
  let lastHover = -Infinity;
  let lastSurprise = -Infinity;
  let lastActive = now, wakeUntil = 0, yawned = false;
  let lastAck = -Infinity, lastFocus = -Infinity, lastScroll = -Infinity, speed = 0, fast = false;
  let mood = 'attentive';
  let mouthReleaseUntil = 0;

  const activity = time => {
    if (mood === 'sleeping' || mood === 'drowsy') {
      wakeUntil = time + timing.waking;
      blinkAt = wakeUntil + timing.blinkMin;
      blinkUntil = 0;
    }
    if (reaction?.name === 'yawn') { reaction = null; mouthReleaseUntil = time + closedRelease; }
    mood = wakeUntil > time ? 'waking' : 'attentive';
    lastActive = time;
    yawned = false;
  };

  const react = (name, time) => {
    const config = reactions[name];
    if (reaction && reaction.until > time && reaction.priority >= config.priority) return false;
    const start = Math.max(time, wakeUntil);
    // Greeting cannot blend directly into an open round cavity. Close the
    // current aperture before moving the corners into the next configuration.
    if (current.mouth > .18 && (current.round > .4) !== ((config.pose.round || 0) > .4)) {
      mouthReleaseUntil = time + closedRelease;
    }
    reaction = { ...config, name, start, until: start + config.duration };
    return true;
  };
  const track = (x, y, until) => { gx = limit(x); gy = limit(y); trackUntil = until; };
  return {
    current,
    get input() { return input; },
    get mood() { return mood; },
    get expression() { return reaction?.name || ''; },
    activity,
    setInput(type) {
      if (type !== 'mouse' && type !== 'touch' && type !== 'pen') return;
      if (type !== input) trackUntil = 0;
      input = type;
    },
    pointer(x, y, time) { activity(time); track(x, y, time + timing.pointerHold); },
    leave: () => { trackUntil = 0; },
    activate(time) { activity(time); return react('greeting', time); },
    notice(kind, x, y, time) {
      activity(time);
      if (kind === 'focus') {
        if (time - lastFocus < timing.selectionCooldown) return false;
        lastFocus = time;
      } else {
        if (kind !== 'palette' && time - lastAck < timing.acknowledgment) return false;
        lastAck = time;
      }
      track(x, y, time + 660);
      react(kind, time);
      return true;
    },
    clearFocus() {
      if (reaction?.name !== 'focus') return;
      reaction = null;
      trackUntil = 0;
    },
    hover(time) {
      if (input === 'touch' || time - lastHover < timing.hoverCooldown) return false;
      activity(time);
      if (!react('hover', time)) return false;
      lastHover = time;
      return true;
    },
    scroll(delta, elapsed, time) {
      if (Math.abs(delta) < 2) return false;
      activity(time);
      if (input === 'mouse') return false;
      if (time - lastScroll > timing.scrollBurst) { speed = 0; fast = false; }
      lastScroll = time;
      const sample = Math.min(6, Math.abs(delta) / Math.max(16, Math.min(80, elapsed)));
      speed = speed * .53 + sample * .47;
      track(0, Math.sign(delta) * Math.min(.77, .36 + speed * .19), time + timing.scrollHold);
      if (!fast && speed > timing.fastScroll && time - lastSurprise > timing.surpriseCooldown && react('surprise', time)) {
        lastSurprise = time;
      }
      if (speed > timing.fastScroll) fast = true;
      return true;
    },
    step(time, dt) {
      const elapsed = time - lastActive;
      mood = time < wakeUntil ? 'waking' : elapsed >= timing.sleep ? 'sleeping'
        : elapsed >= timing.drowsy ? 'drowsy' : elapsed >= timing.relaxed ? 'relaxed' : 'attentive';
      if (reaction && time >= reaction.until) reaction = null;
      if (time >= blinkAt) {
        blinkAt = time + timing.blinkMin + timing.blinkRange * random();
        if (mood !== 'sleeping' && mood !== 'waking' && reaction?.name !== 'yawn') {
          blinkStart = time;
          blinkUntil = time + (mood === 'drowsy' ? 395 : mood === 'relaxed' ? 260 : timing.blink);
        }
      }
      const tracking = time < trackUntil;
      if (mood === 'drowsy' && !yawned && elapsed >= timing.yawnAt) {
        yawned = true;
        react('yawn', time);
      }
      if ((mood === 'attentive' || mood === 'relaxed') && time >= idleAt) {
        if (!tracking && !reaction) react(idleReactions[Math.min(4, Math.floor(random() * 5))], time);
        idleAt = time + timing.idleMin + timing.idleRange * random();
      }
      Object.assign(target, restPose);
      if (mood === 'relaxed') Object.assign(target, expressions.bored);
      if (mood === 'drowsy') Object.assign(target, expressions.drowsy);
      if (mood === 'sleeping') Object.assign(target, expressions.sleeping);
      if (mood === 'waking') {
        const remaining = 1 - ramp(time, wakeUntil - timing.waking, wakeUntil);
        for (const key in expressions.waking) target[key] += (expressions.waking[key] - target[key]) * remaining;
      }
      if (tracking && mood !== 'sleeping') {
        target.gazeX = gx;
        target.gazeY = gy;
        target.yaw = .96 * gx;
        target.pitch = (mood === 'waking' ? .45 : .97) * gy;
        target.roll = -.30 * gx;
      }
      if (mood !== 'waking' && mood !== 'sleeping' && reaction && time >= reaction.start && (!tracking || reaction.priority > 1)) {
        if (reaction.name === 'yawn') {
          applyYawn(target, reaction.pose, (time - reaction.start) / reaction.duration);
        } else if (reaction.name === 'surprise') {
          const pitch = target.pitch;
          Object.assign(target, reaction.pose);
          // A little recoil during the attack, never a sign change or a
          // fixed pitch for the entire burst regardless of scroll direction.
          const recoil = 1 - ramp(time, reaction.start + 95, reaction.start + 350);
          const offset = (reaction.pose.pitch ?? 0) * recoil;
          target.pitch = tracking ? pitch + Math.max(-Math.abs(pitch) * .23, Math.min(.08, offset)) : offset;
        } else Object.assign(target, reaction.pose);
      }
      if (time < mouthReleaseUntil) {
        for (const key of mouthKeys) if (key in target) target[key] = restPose[key];
      }
      const blinking = mood !== 'sleeping' && mood !== 'waking' && reaction?.name !== 'yawn' && time < blinkUntil;
      if (blinking) {
        const phase = (time - blinkStart) / (blinkUntil - blinkStart);
        const open = 1 - beat(phase, 0, .35, .47, 1);
        target.leftEye *= open;
        target.rightEye *= open;
      }
      let movement = false;
      for (const key of keys) {
        const dest = clampParameter(key, target[key]);
        const gap = dest - current[key];
        if (Math.abs(gap) < .002) { current[key] = dest; continue; }
        movement = true;
        const mouthChannel = mouthKeys.includes(key);
        let rate = reaction?.name === 'yawn' && mouthChannel ? 12 : 8.5;
        if (key.includes('Eye')) {
          rate = mood === 'waking' || mood === 'sleeping' ? 5
            : blinking ? (gap < 0 ? 62 : 32) : 25;
        } else if (key.startsWith('gaze')) {
          rate = tracking ? 23 : 12;
        } else if (time < mouthReleaseUntil && mouthChannel) {
          rate = 24;
        } else if (reaction?.name === 'surprise' && time < reaction.start + 200 &&
          (mouthChannel || key === 'leftBrow' || key === 'rightBrow')) {
          rate = 14;
        }
        current[key] += gap * (1 - Math.exp(-rate * dt));
      }
      return movement || blinking || reaction?.name === 'yawn';
    },
    next(time) {
      if (mood === 'sleeping') return Infinity;
      const elapsed = time - lastActive;
      const boundary = [timing.relaxed, timing.drowsy, timing.yawnAt, timing.sleep].find(t => t > elapsed);
      return Math.min(blinkAt, mood === 'drowsy' ? Infinity : idleAt,
        trackUntil > time ? trackUntil : Infinity, reaction?.until ?? Infinity,
        mouthReleaseUntil > time ? mouthReleaseUntil : Infinity,
        wakeUntil > time ? wakeUntil : Infinity, boundary === undefined ? Infinity : lastActive + boundary);
    },
  };
}
