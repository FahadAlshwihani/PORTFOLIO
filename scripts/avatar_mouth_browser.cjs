// Real browser captures from the existing dev-only /__avatar, not a renderer mock.
const { spawn } = require('node:child_process');
const { mkdtemp, mkdir, readFile, writeFile, rm } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const expressions = ['Neutral', 'Happy', 'Laughing', 'Angry', 'Thinking', 'Focused', 'Surprised', 'Bored', 'Drowsy', 'Yawning', 'Sleeping', 'Waking', 'Wink'];

async function run() {
  const folder = process.argv[2], mode = process.argv[3] || 'stills';
  if (!folder) throw Error('Specify a review folder outside the production build');
  await mkdir(folder, { recursive: true });
  const profile = await mkdtemp(join(tmpdir(), 'fyaa-mouth-chrome-'));
  const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--enable-unsafe-swiftshader', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: 'ignore' });
  let socket, send;
  try {
    const wait = async test => {
      for (let i = 0; i < 125; i++) { const value = await test(); if (value) return value; await delay(80); }
      throw Error('Timed out waiting for fixture');
    };
    const port = await wait(async () => {
      try { return +(await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch { return false; }
    });
    const target = await wait(async () => (await (await fetch(`http://localhost:${port}/json/list`)).json()).find(t => t.type === 'page'));
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    const pending = new Map(); let id = 0;
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data), reply = pending.get(m.id);
      if (reply) { pending.delete(m.id); m.error ? reply.reject(m.error) : reply.resolve(m.result); }
    };
    send = (method, params = {}) => new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
    });
    const js = async expression => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || expression);
      return result.result.value;
    };
    const page = path => send('Page.navigate', { url: `http://localhost:3000${path}` });
    const view = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: mobile ? 2 : 1 });
    const save = async (name, png) => writeFile(join(folder, `${name}.png`), Buffer.from(png.split(',').pop(), 'base64'));
    const select = name => js(`[...document.querySelectorAll('button')].find(el=>el.textContent===${JSON.stringify(name)}).click()`);
    const frame = () => js(`document.querySelector('canvas').toDataURL()`);
    await view(1240, 820);
    await page('/__avatar');
    await wait(() => js(`!!document.querySelector('canvas') && document.querySelector('canvas').getContext('2d').getImageData(160,65,1,1).data[3]>100`));
    for (const name of expressions) {
      await select(name);
      await delay(520);
      await save(name.toLowerCase(), await frame());
    }
    if (mode === 'full') {
      const series = [];
      for (const [name, duration] of [['Neutral',600],['Happy',670],['Laughing',780],['Neutral',720],['Surprised',780],['Neutral',620],['Drowsy',620],['Yawning',900],['Drowsy',620],['Sleeping',800],['Waking',620],['Neutral',680]]) {
        await select(name);
        // Sample actual successive RAF outputs, not interpolated GIF frames.
        const captured = await js(`new Promise(resolve=>{const entries=[];const c=document.querySelector('canvas');let t0=performance.now(), last=-Infinity;function capture(now){if(now-last>=51){entries.push([now-t0,c.toDataURL()]);last=now;}if(now-t0<${duration})requestAnimationFrame(capture);else resolve(entries);}requestAnimationFrame(capture);})`);
        for (const [ms,png] of captured) {
          await save(`motion-${String(series.length).padStart(3,'0')}`, png);
          series.push({ name, duration: Math.round(ms) });
        }
      }
      await writeFile(join(folder,'motion.json'),JSON.stringify(series));
      for (const [name, w, h, mobile, locale] of [['desktop',1366,768,false,'en'],['mobile',390,844,true,'ar']]) {
        await view(w,h,mobile);
        await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
        await js(`localStorage.setItem('language','${locale}')`);
        await page('/');
        await wait(() => js(`!!document.querySelector('.avatar-home[data-avatar-live]') && document.documentElement.lang==='${locale}'`));
        const stats = await js(`(()=>{const link=document.querySelector('.avatar-home');return [link.getBoundingClientRect().width,+link.dataset.avatarFrames||0]})()`);
        await delay(850);
        const idle = await js(`Number(document.querySelector('.avatar-home').dataset.avatarFrames)`);
        const snap = await send('Page.captureScreenshot',{ format:'png' });
        await save(`navbar-${name}`,snap.data);
        console.log(name, { cssSize: stats[0], initialFrames: stats[1], idleFrames: idle });
      }
    }
  } finally {
    if (send) { try { await Promise.race([send('Browser.close'), delay(1000)]); } catch { /* closed */ } }
    socket?.close();
    if (chrome.exitCode === null) await Promise.race([new Promise(resolve => chrome.once('exit',resolve)),delay(1200)]);
    if (chrome.exitCode === null) chrome.kill();
    await rm(profile, { recursive:true, force:true, maxRetries:5, retryDelay:200 });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
