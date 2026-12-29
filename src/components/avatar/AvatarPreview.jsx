import { useEffect, useRef, useState } from 'react';
import { clampParameter, paintFace, restPose } from './faceRig';
import { loadAvatar } from './loadAvatar';

const presets = {
  Neutral: {},
  'Left gaze': { gazeX: -.9 }, 'Right gaze': { gazeX: .9 },
  'Upward gaze': { gazeY: -.9 }, 'Downward gaze': { gazeY: .9 },
  Blink: { leftEye: 0, rightEye: 0 }, Wink: { rightEye: 0, leftBrow: .5 },
  Smile: { smile: .8, mouth: .42 }, Laugh: { smile: 1, mouth: .96, leftEye: .5, rightEye: .48 },
  Surprise: { leftBrow: 1, rightBrow: 1, leftEye: 1.1, rightEye: 1.1, mouth: .9 },
  'Head turn': { yaw: .85, pitch: -.55, roll: .55, gazeX: .65 },
};

export default function AvatarPreview() {
  const display = useRef(null);
  const face = useRef({ ...restPose });
  const target = useRef({ ...restPose });
  const [image, setImage] = useState(null);
  const [pose, setPose] = useState(restPose);
  const [cycle, setCycle] = useState(false);
  useEffect(() => {
    let active = true;
    loadAvatar().then(img => { if (active) setImage(img); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!image || !display.current) return undefined;
    const samples = [...display.current.querySelectorAll('canvas')].map(c => [c.getContext('2d'), c.width]);
    let frame, index = 0, next = 0;
    target.current = pose;
    function draw(now) {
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
  }, [pose, image, cycle]);
  return <main style={{ minHeight: '100vh', background: '#17121d', color: 'white', padding: '1.5rem', direction: 'ltr' }}>
    <h1>Local avatar rig lab</h1>
    <div ref={display} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <canvas width="320" height="320" style={{ background: '#241c2e' }} aria-label="Enlarged dark-background preview" />
      <canvas width="320" height="320" style={{ background: '#e7dfd7' }} aria-label="Enlarged light-background preview" />
      <canvas width="112" height="112" style={{ width: 56, height: 56 }} aria-label="Desktop avatar size" />
      <canvas width="88" height="88" style={{ width: 44, height: 44 }} aria-label="Mobile avatar size" />
    </div>
    <button type="button" aria-pressed={cycle} onClick={() => setCycle(!cycle)}>Cycle expressions</button>
    {Object.entries(presets).map(([name, values]) => <button type="button" key={name} onClick={() => { setCycle(false); setPose({ ...restPose, ...values }); }}>{name}</button>)}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', marginTop: '1rem' }}>
      {Object.entries(pose).map(([key, value]) => <label key={key}>{key} <input type="range" min={clampParameter(key, -1)} max={clampParameter(key, 1.1)}
        step=".01" value={value} onChange={event => { setCycle(false); setPose({ ...pose, [key]: Number(event.target.value) }); }} /></label>)}
    </div>
  </main>;
}
