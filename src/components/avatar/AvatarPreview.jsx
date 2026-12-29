import { useEffect, useRef, useState } from 'react';
import { clampParameter, paintFace, restPose } from './faceRig';
import { loadAvatar } from './loadAvatar';
import { createAvatarBehavior, timing } from './avatarBehavior';
import { expressions } from './expressions';

const presets = {
  Neutral: {},
  'Left gaze': { gazeX: -.9 }, 'Right gaze': { gazeX: .9 },
  'Upward gaze': { gazeY: -.9 }, 'Downward gaze': { gazeY: .9 },
  Blink: { leftEye: 0, rightEye: 0 },
  Happy: expressions.happy, Laughing: expressions.laughing, Angry: expressions.angry,
  Thinking: expressions.thinking, Focused: expressions.focused, Surprised: expressions.surprised,
  Bored: expressions.bored, Drowsy: expressions.drowsy, Yawning: expressions.yawning,
  Sleeping: expressions.sleeping, Waking: expressions.waking, Wink: expressions.wink,
  'Head turn': { yaw: .85, pitch: -.55, roll: .55, gazeX: .65 },
};

export default function AvatarPreview() {
  const display = useRef(null);
  const face = useRef({ ...restPose });
  const target = useRef({ ...restPose });
  const [image, setImage] = useState(null);
  const [pose, setPose] = useState(restPose);
  const [cycle, setCycle] = useState(false);
  const [scenario, setScenario] = useState(null);
  const status = useRef(null);
  useEffect(() => {
    let active = true;
    loadAvatar().then(img => { if (active) setImage(img); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!image || !display.current) return undefined;
    const samples = [...display.current.querySelectorAll('canvas')].map(c => [c.getContext('2d'), c.width]);
    let frame, index = 0, next = 0;
    const model = scenario && createAvatarBehavior(0, scenario.name.includes('Scroll'), () => .24);
    let start = 0, previous = 0, stage = -1;
    target.current = pose;
    function draw(now) {
      if (model) {
        if (!start) start = previous = now;
        const elapsed = now - start;
        const idle = scenario.name === 'Accelerated idle';
        const t = idle ? elapsed * 8 : elapsed;
        const step = Math.floor(elapsed / 1000);
        if (step !== stage) {
          stage = step;
          const poses = [[-1, 0], [1, 0], [0, -1], [0, 1], [-.85,.85], [.85,.85]];
          if (scenario.name === 'Tracking axes') model.pointer(...poses[step % poses.length], t);
          if (scenario.name === 'Click and selection') {
            if (step % 3 === 0) model.notice('focus', -.7, .8, t);
            if (step % 3 === 1) model.clearFocus();
            if (step % 3 === 2) model.notice('acknowledgment', .7, .58, t);
          }
          if (scenario.name === 'Scroll directions') model.scroll(step % 3 === 0 ? 30 : step % 3 === 1 ? -35 : 135, 30, t);
          if (idle && t > timing.sleep + 13000 && t < timing.sleep + 22000) model.pointer(.42, -.6, t);
        }
        if (scenario.name === 'Scroll directions') {
          const mod = elapsed % 1000;
          if (mod < 280 && now - previous > 10) model.scroll(step % 3 === 1 ? -24 : 22, 22, t);
        }
        model.step(t, Math.min(.05, (now - previous) / 1000));
        previous = now;
        for (const [ctx, size] of samples) paintFace(ctx, image, model.current, size);
        if (status.current) status.current.textContent = `${Math.round(t / 1000)}s · ${model.mood}${model.expression ? ' · ' + model.expression : ''}`;
        if (elapsed < 12000) frame = requestAnimationFrame(draw);
        return;
      }
      if (cycle && now > next) {
        target.current = { ...restPose, ...Object.values(presets)[index++ % Object.keys(presets).length] };
        next = now + 1000;
      }
      let moving = false;
      for (const key in face.current) {
        const gap = target.current[key] - face.current[key];
        if (Math.abs(gap) > .002) moving = true;
        face.current[key] += gap * .18;
      }
      for (const [ctx, size] of samples) paintFace(ctx, image, face.current, size);
      if (cycle || moving) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [pose, image, cycle, scenario]);
  return <main style={{ minHeight: '100vh', background: '#17121d', color: 'white', padding: '1.5rem', direction: 'ltr' }}>
    <h1>Local avatar rig lab</h1>
    <div ref={display} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <canvas width="320" height="320" style={{ background: '#241c2e' }} aria-label="Enlarged dark-background preview" />
      <canvas width="320" height="320" style={{ background: '#e7dfd7' }} aria-label="Enlarged light-background preview" />
      <canvas width="120" height="120" style={{ width: 60, height: 60 }} aria-label="Desktop avatar size" />
      <canvas width="96" height="96" style={{ width: 48, height: 48 }} aria-label="Mobile avatar size" />
    </div>
    <button type="button" aria-pressed={cycle} onClick={() => {setScenario(null); setCycle(!cycle);}}>Cycle expressions</button>
    {Object.entries(presets).map(([name, values]) => <button type="button" key={name} onClick={() => { setScenario(null); setCycle(false); setPose({ ...restPose, ...values }); }}>{name}</button>)}
    <div>
      {['Tracking axes', 'Click and selection', 'Scroll directions', 'Accelerated idle'].map(name =>
        <button type="button" key={name} onClick={() => { setCycle(false); setScenario({ name }); }}>{name}</button>)}
      {scenario && <output ref={status} aria-live="off" />}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', marginTop: '1rem' }}>
      {Object.entries(pose).map(([key, value]) => <label key={key}>{key} <input type="range" min={clampParameter(key, -1)} max={clampParameter(key, 1.1)}
        step=".01" value={value} onChange={event => { setScenario(null); setCycle(false); setPose({ ...pose, [key]: Number(event.target.value) }); }} /></label>)}
    </div>
  </main>;
}
