import { useEffect, useRef, useState } from 'react';
import { mountExpertise } from './expertiseRenderer';
import './Skills.css';
import './ExpertiseLab.css';

const names = { web: 'Exploded web application', backend: 'Living backend architecture', deployment: 'Live data center', business: 'Automated processing machine' };
const defaults = { x: 0, y: 0, strength: 0, time: 0, play: false };

export default function ExpertiseLab() {
  const host = useRef(null), canvas = useRef(null), pose = useRef(defaults), redraw = useRef(null);
  const [controls, setControls] = useState(defaults);
  const [size, setSize] = useState('large');
  const [light, setLight] = useState(false);
  const [ids, setIds] = useState(Object.keys(names));
  useEffect(() => {
    let dispose;
    // Defer to the next frame so Strict Mode's effect rehearsal does not
    // dispose a context on the same canvas immediately before real setup.
    const frame = requestAnimationFrame(() => {
      dispose = mountExpertise(host.current, canvas.current, {
        pose: () => pose.current,
        bind: refresh => { redraw.current = refresh; },
      });
    });
    return () => { cancelAnimationFrame(frame); dispose?.(); redraw.current = null; };
  }, []);
  const set = (key, value) => {
    pose.current = { ...pose.current, [key]: value };
    setControls(pose.current);
    redraw.current?.();
  };
  return <main className="diorama-lab" dir="ltr">
    <h1>Engineering dioramas / local visual lab</h1>
    <div className="diorama-controls">
      {[['x', 'Yaw', -1, 1], ['y', 'Pitch', -1, 1], ['strength', 'Mechanical travel', 0, 1], ['time', 'Cycle seconds', 0, 12]].map(([key, label, min, max]) => <label key={key}>
        {label}<input aria-label={label} name={key} type="range" min={min} max={max} step=".01" value={controls[key]} onChange={e => set(key, +e.target.value)} />
      </label>)}
      <label><input type="checkbox" name="play" checked={controls.play} onChange={e => set('play', e.target.checked)} /> Automatic sequence</label>
      <label><input type="checkbox" checked={light} onChange={e => setLight(e.target.checked)} /> Light backdrop</label>
      <label>Framing <select value={size} onChange={e => setSize(e.target.value)}><option value="large">Enlarged</option><option value="desktop">Card / desktop</option><option value="mobile">Card / mobile</option></select></label>
      <label>Scene <select value={ids.length > 1 ? 'all' : ids[0]} onChange={e => setIds(e.target.value === 'all' ? Object.keys(names) : [e.target.value])}><option value="all">All</option>{Object.entries(names).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
    </div>
    <div ref={host} className={`diorama-grid-lab ${size} ${light ? 'light' : ''}`}>
      <ol>{Object.keys(names).map(id => <li key={id} hidden={!ids.includes(id)}>
        <div className="diorama-lab-slot" data-miniature={id} />
        <span>{names[id]}</span>
      </li>)}</ol>
      <canvas className="expertise-surface" ref={canvas} aria-hidden="true" />
    </div>
  </main>;
}
