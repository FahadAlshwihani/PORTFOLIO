// Local Chromium review harness. Node 22+, an already-running FYAA dev server,
// and CHROME_PATH (defaults to the standard Windows Chrome install).
const { spawn } = require('node:child_process');
const { mkdtemp, readFile, mkdir, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const origin = process.env.FYAA_REVIEW_ORIGIN || 'http://localhost:3000';
let navigation = 0;

async function connect(browser, port) {
  for (let i = 0; i < 100 && browser.exitCode === null; i++) {
    try {
      const [target] = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter(t => t.type === 'page');
      const socket = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      const pending = new Map(), events = [];
      let id = 0;
      socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        const op = pending.get(message.id);
        if (op) { pending.delete(message.id); message.error ? op.reject(message.error) : op.resolve(message.result); }
        if (message.method === 'Runtime.exceptionThrown') events.push(message.params.exceptionDetails.exception?.description);
      };
      return { socket, events, send: (method, params = {}) => new Promise((resolve, reject) => {
        pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
      }) };
    } catch { await delay(100); }
  }
  throw Error('Could not connect to Chromium');
}

async function main() {
  const out = process.argv[2] || join(tmpdir(), 'fyaa-dioramas');
  const mode = process.argv[3] || 'after';
  const profile = await mkdtemp(join(tmpdir(), 'fyaa-chromium-'));
  await mkdir(out, { recursive: true });
  const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--enable-unsafe-swiftshader', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: 'ignore' });
  let client;
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) {
      try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); }
      catch { await delay(100); }
    }
    client = await connect(chrome, port);
    const { send } = client;
    const js = async expression => {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || expression);
      return response.result.value;
    };
    const wait = async expression => {
      for (let i = 0; i < 90; i++) { if (await js(expression)) return; await delay(150); }
      throw Error(`Timed out: ${expression}\n${await js('document.body.innerText.slice(0,650)')}\n${client.events.join('\n')}`);
    };
    const go = async path => { const [pathname, hash] = path.split('#'); await send('Page.navigate', { url: origin + pathname + `${pathname.includes('?') ? '&' : '?'}_review=${++navigation}` + (hash ? '#'+hash : '') }); await delay(900); };
    const view = async (width, height, mobile = false) => {
      await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: mobile ? 2 : 1 });
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    };
    const shot = async (name, rect) => {
      const result = await send('Page.captureScreenshot', { format: 'png', ...(rect && { clip: { ...rect, scale: 1 }, captureBeyondViewport: true }) });
      await writeFile(join(out, `${name}.png`), Buffer.from(result.data, 'base64'));
    };
    const rect = selector => js(`(()=>{let r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return {x:Math.floor(r.x),y:Math.floor(r.y+scrollY),width:Math.ceil(r.width),height:Math.ceil(r.height)}})()`);
    await send('Page.enable');
    await send('Runtime.enable');
    await view(1440, 1040);
    if (mode === 'release') {
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await go('/');
      for (const lang of ['en','ar']) {
        await js(`localStorage.setItem('language','${lang}')`);
        await go('/');
        await wait(`document.documentElement.lang==='${lang}' && document.documentElement.dir==='${lang==='ar'?'rtl':'ltr'}' && !!document.querySelector('.lang-switch')`);
        await js('document.querySelector(".lang-switch").click()');
        await wait(`document.documentElement.lang!=='${lang}'`);
        await js(`localStorage.setItem('language','${lang}')`);
        for (const slug of ['aarc','shahm-law','kneeguide','tripsplit','dorina-pro','student-results','terhal','oqol','codeduo','social']) {
          await go('/projects/'+slug);
          await wait(`!!document.querySelector('.project-case-title') && document.documentElement.lang==='${lang}' && document.querySelector('link[rel=canonical]').href==='https://fyaa.io/projects/${slug}'`);
        }
      }
      await go('/projects?project=aarc');
      await wait(`location.pathname==='/projects/aarc'`);
      for(const path of ['/__expertise','/__avatar','/missing-release-check']) {
        await go(path);
        await wait(`document.querySelector('meta[name=robots]').content.startsWith('noindex') && !document.querySelector('.diorama-lab')`);
      }
      if (client.events.length) throw Error(client.events.join('\n'));
      console.log('Production Chromium: all ten project routes in both locales, language toggle, legacy alias, and three not-found routes.');
      return;
    }
    if (mode === 'projects') {
      await captureProjects({ send, js, wait, go, view, shot, out, events: client.events });
      return;
    }
    if (mode === 'project-motion') {
      await recordProjects({ send, js, wait, go, view, shot, out, events: client.events });
      return;
    }
    if (mode === 'project-touch') {
      await checkProjectTouch({send, js, wait, go, view, shot});
      return;
    }
    if (mode === 'before') {
      await go('/');
      await wait('!!document.querySelector(".skills-section")');
      await js('document.querySelector(".skills-section").scrollIntoView()');
      await wait('document.querySelectorAll("[data-miniature-ready]").length === 4');
      await delay(650);
      await shot('before-desktop');
      console.log('Baseline:', await js('({ ...document.querySelector(".expertise-surface").dataset })'));
      const card = await js('(()=>{const r=document.querySelector(\'[data-miniature="deployment"]\').closest("li").getBoundingClientRect(); return [r.right-3,r.bottom-3]})()');
      await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:card[0], y:card[1] });
      await delay(650);
      await shot('before-rack-corner');
      return;
    }
    await review({ send, js, wait, go, view, shot, rect, out, mode });
  } finally {
    try { if (client) await Promise.race([client.send('Browser.close'), delay(1200)]); } catch { /* disconnected */ }
    client?.socket.close();
    if (chrome.exitCode === null) await Promise.race([new Promise(resolve => chrome.once('exit', resolve)), delay(1500)]);
    if (chrome.exitCode === null) chrome.kill();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

async function captureProjects({send,js,wait,go,view,shot,out,events}) {
  const items = ['aarc','shahm-law','kneeguide','tripsplit','dorina-pro','student-results','terhal','oqol','codeduo','social'];
  const selectors = ['.liquid-project-title:not(.showcase-title-sizer)', '.showcase-summary:not([aria-hidden])', '#showcase-explore', '.showcase-arrow--previous', '.showcase-arrow--next', '.showcase-art-frame', '.liquid-artwork', '.liquid-showcase'];
  const measure = `(()=>{const result={};for(const s of ${JSON.stringify(selectors)}){const el=document.querySelector(s),r=el.getBoundingClientRect();result[s]=[r.x,r.y+scrollY,r.width,r.height].map(n=>+n.toFixed(2));}const title=document.createRange();title.selectNodeContents(document.querySelector(${JSON.stringify(selectors[0])}));result.titleTextY=+(title.getBoundingClientRect().top+scrollY).toFixed(2);result.height=document.documentElement.scrollHeight;result.overflow=document.documentElement.scrollWidth>innerWidth;return result})()`;
  const rows = [];
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await go('/');
  for (const lang of ['en','ar']) for (const [w,h] of [[1440,1000],[390,844],[320,568],[375,667],[430,932],[768,1024],[1024,768],[1920,1080]]) {
    await view(w,h,w<500);
    await js(`localStorage.setItem('language','${lang}'); sessionStorage.setItem('portfolio.project-selection','aarc')`);
    await go('/#projects');
    await wait(`document.documentElement.lang==='${lang}'&&!!document.querySelector('.showcase-arrow--next')`);
    await js(`document.fonts.ready.then(()=>document.querySelector('.projects-section').scrollIntoView({behavior:'instant',block:'start'}))`);
    for (const slug of items) {
      await wait(`document.querySelector('#showcase-explore').getAttribute('href')==='/projects/${slug}' && document.querySelector('.liquid-artwork')?.naturalWidth>0`);
      const metric = await js(measure);
      if(metric.overflow) throw Error(`Overflow: ${lang} ${w} ${slug}`);
      rows.push({lang,w,h,slug,...metric});
      if(w===1440||w===390) {
        await js(`document.querySelector('.projects-section').scrollIntoView({behavior:'instant',block:'start'})`);
        await shot(`${lang}-${w}-${slug}`);
      }
      await js(`document.querySelector('.showcase-arrow--next').click()`);
    }
  }
  await writeFile(join(out,'project-layout.json'),JSON.stringify(rows,null,2));
  console.log('Measured project states:',rows.length,'browser exceptions:',events);
}

async function recordProjects({send,js,wait,go,view,shot,out,events}) {
  const stage = '.liquid-showcase';
  const next = '.showcase-arrow--next', prev = '.showcase-arrow--previous';
  const counter = 'document.querySelector(".showcase-count").textContent.trim()';
  const advance = selector => js(`document.querySelector('${selector}').click()`);
  const canvas = 'document.querySelector(".liquid-showcase-canvas")';
  const visible = `!${canvas}.hidden`;
  let number = 0, active = 0;
  const capture = async (name) => {
    active += +(await js(visible));
    await shot(`${name}-${String(number++).padStart(3,'0')}`);
  };
  await view(1024,760);
  await go('/#projects');
  await wait(`!!document.querySelector('.projects-section.is-visible')`);
  await js('document.fonts.ready.then(()=>true)');
  await delay(700);
  for(let i=1;i<=10;i++){
    await advance(next);
    for(let f=0;f<4;f++){await delay(75);await capture('project-cycle');}
    await wait(`${counter}.startsWith('${String(i%10+1).padStart(2,'0')}') && !(${visible})`);
    await capture('project-cycle');
  }
  number=0;
  await js(`(()=>{const n=document.querySelector('${next}');n.click();n.click();n.click();})()`);
  for(let i=0;i<12;i++) {await delay(65);await capture('project-rapid');}
  await wait(`${counter}.startsWith('04') && !(${visible})`);
  for(let i=0;i<3;i++) {
    await advance(prev);
    for(let f=0;f<5;f++) {await delay(85);await capture('project-rapid');}
    await wait(`${counter}.startsWith('${String(3-i).padStart(2,'0')}') && !(${visible})`);
  }
  console.log('WebGL visible frame samples', active);
  await js(`document.querySelector('${stage}').focus()`);
  for(const type of ['rawKeyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
  await wait(`${counter}.startsWith('02')`);
  await js('document.querySelector("#showcase-explore").click()');
  await wait(`location.pathname==='/projects/shahm-law'`);
  await js('history.back()');
  await wait(`${counter}.startsWith('02')`);
  await js('history.forward()');
  await wait(`location.pathname==='/projects/shahm-law'`);
  await go('/#projects');
  const top=await js(`Math.round(document.querySelector('.projects-section').getBoundingClientRect().top+scrollY)`);
  number=0;
  for(const offset of [-1000,-850,-760,-730,-650,-500,-300,-100,0,100,370,650,1000,1300,1000,760,400,100,0]) {
    await js(`window.scrollTo({top:${top+offset},behavior:'instant'})`);
    await delay(85);
    await capture('project-reveal');
  }
  await go('/projects/aarc');
  await wait(`document.querySelector('link[rel="canonical"]').getAttribute('href')==='https://fyaa.io/projects/aarc'`);
  await go('/phase14-unknown-route');
  await wait(`document.querySelector('meta[name="robots"]').content.startsWith('noindex')`);
  console.log('Keyboard, Back/Forward, deep link, unknown route; browser exceptions:',events);
}

async function checkProjectTouch({send,js,wait,go,view,shot}) {
  await view(390,844,true);
  await go('/#projects');
  const stage='.liquid-showcase', count='document.querySelector(".showcase-count").textContent.trim()';
  await wait(`!!document.querySelector('.projects-section.is-visible')`);
  await js(`document.querySelector('${stage}').scrollIntoView({behavior:'instant',block:'start'})`);
  await delay(1400);
  const y = await js(`(()=>{const r=document.querySelector('.showcase-art-frame').getBoundingClientRect();return Math.round(r.top+r.height/2);})()`);
  const old = await js(count);
  const touch = (type,x) => send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
  await touch('touchStart',310);
  for(const x of [282,255,220,185,151,120,90]) {await touch('touchMove',x);await delay(24);}
  await touch('touchEnd');
  await wait(`${count}!==${JSON.stringify(old)}`);
  await shot('project-touch');
  console.log('Touch swipe:',old,'→',await js(count));
}

async function review({ send, js, wait, go, view, shot, rect, out, mode }) {
  const ids = ['web', 'backend', 'deployment', 'business'];
  const ready = 'document.querySelectorAll("[data-miniature-ready]").length';
  const stats = '({...document.querySelector(".expertise-surface").dataset})';
  const controls = (values) => js(`(()=>{for(const [key,value] of Object.entries(${JSON.stringify(values)})){
    const input=document.querySelector('[name="'+key+'"]');
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    set.call(input,value); input.dispatchEvent(new Event('input',{bubbles:true}));
  }})()`);
  const show = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'})`);
  const key = async (name, code, number, modifiers = 0) => {
    for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: name, code, modifiers, windowsVirtualKeyCode: number });
  };
  await go('/__expertise');
  await wait(`${ready}===4`);
  await shot('lab-rest');
  await controls({ x: 1, y: 1, strength: 1, time: 2.7 });
  await delay(300);
  await shot('lab-expanded');
  console.log('Lab:', await js(stats));
  if (mode === 'proof') return;

  for (const dir of ['record', 'regression'].includes(mode) ? [] : ['en', 'ar']) {
    await view(1440, 1150);
    await js(`localStorage.setItem('language', '${dir}')`);
    await go('/');
    await wait(`document.documentElement.lang==='${dir}' && !!document.querySelector('.skills-section')`);
    await js('document.querySelector(".skills-section").scrollIntoView()');
    await wait(`${ready}===4`);
    await delay(500);
    await shot(`desktop-${dir}`);
    const active = await js(stats);
    await delay(450);
    if (active.frames !== (await js(stats)).frames) throw Error('Desktop resting surface did not settle');
    if ((mode === 'phase13' || mode === 'motion') && dir === 'en') {
      const before = await js(stats);
      const center = await js(`(()=>{const r=document.querySelector('[data-miniature="deployment"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:center[0],y:center[1]});
      await delay(900);
      const active = await js(stats);
      if (+active.frames <= +before.frames) throw Error('No pointer-driven frames');
      console.log('Expertise desktop:',{before,active});
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:12,y:120});
    }
    for (const [width, height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,768],[1920,1080]]) {
      const mobile = width < 850;
      await view(width, height, mobile);
      await js('document.querySelector(".skills-section").scrollIntoView()');
      await wait(`${ready}>0`);
      const layout = await js(`(() => ({width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, valid: [...document.querySelectorAll('[data-miniature]')].every(s=>s.getBoundingClientRect().height>0 && s.getBoundingClientRect().bottom < s.nextElementSibling.getBoundingClientRect().top), lang: document.documentElement.lang}))()`);
      if (layout.overflow || !layout.valid || layout.lang !== dir) throw Error(JSON.stringify(layout));
      console.log(`${dir} ${width}×${height}`, layout);
      if (width === 390) {
        await delay(340);
        await shot(`mobile-${dir}-top`);
        const start = await js('scrollY');
        const touch = (type, y) => send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 170, y }] : [] });
        await touch('touchStart', 662);
        for (let y = 630; y >= 180; y -= 30) { await touch('touchMove', y); await delay(17); }
        await touch('touchEnd');
        await wait(`scrollY > ${start + 200}`);
        const first = await js(stats);
        await delay(350);
        const second = await js(stats);
        if (+second.frames <= +first.frames) throw Error('Touch emulation did not activate automatic motion');
        console.log(`${dir} touch scroll`, await js(`scrollY - ${start}`), first.frames, second.frames);
        const crops = [];
        for (const [index, id] of ids.entries()) {
          const slot = `[data-miniature="${id}"]`;
          await show(`${slot} ~ h3`);
          await delay(240);
          await wait(`document.querySelector('${slot}').hasAttribute('data-miniature-ready') && getComputedStyle(document.querySelector('${slot} svg')).visibility === 'hidden'`);
          const card = await js(`(()=>{const r=document.querySelector('${slot}').closest('li').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map((v,i)=>i<2?Math.floor(v*devicePixelRatio):Math.ceil(v*devicePixelRatio))})()`);
          await shot(`mobile-${dir}-card-${index + 1}`);
          crops.push(card);
        }
        await writeFile(join(out, `mobile-${dir}-crops.json`), JSON.stringify(crops));
      }
      if (width === 768) { await delay(280); await shot(`tablet-${dir}`); }
    }
  }

  await view(1440, 1040);
  if (mode === 'after' || mode === 'regression') {
    await go('/');
    await wait('!!document.querySelector(".command-trigger")');
    await js('document.querySelector(".command-trigger").focus()');
    await key('k', 'KeyK', 75, 2);
    await wait('!!document.querySelector("dialog[open]")');
    await key('Escape', 'Escape', 27);
    await wait('!document.querySelector("dialog[open]") && document.activeElement.matches(".command-trigger")');
    const lanyard = '.lanyard-wrapper[role=button]';
    await wait(`!!document.querySelector('${lanyard}[data-rendered] canvas')`);
    await delay(500);
    const before = await js(`document.querySelector('${lanyard}').getAttribute('aria-pressed')`);
    const mouse = (type, x, y, button = 'none', buttons = 0) => send('Input.dispatchMouseEvent', { type, x, y, button, buttons });
    const cardX = Math.floor(await js('innerWidth / 2'));
    let cardY;
    for (let y = 160; y < 560; y += 24) {
      await mouse('mouseMoved', cardX, y);
      if (await js('!!document.querySelector(\'[data-lanyard-cursor="grab"]\')')) { cardY = y; break; }
    }
    if (!cardY) throw Error('Pointer did not pick the lanyard card');
    await mouse('mousePressed', cardX, cardY, 'left', 1);
    await wait('!!document.querySelector(\'[data-lanyard-cursor="grabbing"]\')');
    const [linkX, linkY] = await js('(()=>{const r=document.querySelector(".hero-paths a").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
    await mouse('mouseMoved', Math.round(linkX), Math.round(linkY), 'none', 1);
    await mouse('mouseReleased', Math.round(linkX), Math.round(linkY), 'left');
    await wait(`!document.querySelector('[data-lanyard-cursor="grabbing"]') && location.pathname==='/' && !location.hash && document.querySelector('${lanyard}').getAttribute('aria-pressed')===${JSON.stringify(before)}`);
    await js(`document.querySelector('${lanyard}').focus()`);
    await key('Enter', 'Enter', 13);
    await wait(`document.querySelector('${lanyard}').getAttribute('aria-pressed')!==${JSON.stringify(before)}`);
    await show('.capability-action');
    await js('document.querySelector(".capability-action").focus()');
    await key('Enter', 'Enter', 13);
    await wait('location.pathname==="/projects/aarc"');
    await js('history.back()');
    await wait(`location.pathname==='/' && !!document.querySelector('.avatar-home[href="/#home"]')`);
    await show('.liquid-showcase');
    await wait('!!document.querySelector(".liquid-showcase canvas")');
    const title = await js('document.querySelector(".liquid-showcase h3").textContent');
    await js('document.querySelector(".liquid-showcase").focus()');
    await key('ArrowRight', 'ArrowRight', 39);
    await wait(`document.querySelector('.liquid-showcase h3').textContent!==${JSON.stringify(title)}`);
    await show('.skills-section');
    await wait(`${ready}>0`);
    await wait('document.querySelector(".skills-section").classList.contains("is-visible")');
    const host = await js('(()=>{const r=document.querySelector(".capability-visual").closest("li").getBoundingClientRect();return [r.x+r.width*.9,r.y+r.height*.4]})()');
    await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:Math.round(host[0]), y:Math.round(host[1]) });
    const start = await js(stats);
    const [, performance] = await Promise.all([delay(850), js(`new Promise(resolve=>{let t;const samples=[];let begin=performance.now();function loop(now){if(t)samples.push(now-t);t=now;if(now-begin<750)requestAnimationFrame(loop);else resolve(samples.sort((a,b)=>a-b));}requestAnimationFrame(loop);})`)]);
    const end = await js(stats);
    console.log('Hovered portfolio frame sample', start, end, { count:performance.length, median:performance[Math.floor(performance.length / 2)], p95:performance[Math.floor(performance.length * .95)] });
    if (+end.frames <= +start.frames) throw Error('Mouse hover did not start rendering');
    await js(`Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));`);
    const hidden = await js(stats);
    await delay(280);
    if (hidden.frames !== (await js(stats)).frames) throw Error('Surface drew with hidden flag set');
    await js(`delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));`);
    await wait(`Number(document.querySelector('.expertise-surface').dataset.frames) > ${hidden.frames}`);
    await js('window.scrollTo({top:0,behavior:"instant"})');
    await wait(`${ready}===0 && !document.querySelector('.skills-section').classList.contains('is-visible')`);
    await show('.skills-section');
    await wait(`${ready}>0 && document.querySelector('.skills-section').classList.contains('is-visible')`);
    console.log('Keyboard palette + focus, Hero drag-over-link and flip, case-study + Back, avatar Home, LiquidDrag navigation, reversible Reveal and hidden visibility gate passed.');
  }
  await go('/__expertise');
  await wait(`${ready}===4`);
  for (const [x, y] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]) {
    await controls({ x, y, strength: 1, time: 3.2 });
    await delay(80);
    await shot(`extreme-${x}-${y}`);
  }
  await controls({ x: 0, y: 0, strength: 1, time: 2.85 });
  await delay(150);
  for (const id of ids) await shot(`${id}-detail`, await rect(`[data-miniature="${id}"]`));

  if (mode === 'motion' || mode === 'record') {
    for (const id of ids) {
      await js(`(()=>{const s=document.querySelectorAll('.diorama-controls select')[1];s.value='${id}';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await wait(`${ready}===1`);
      const area = await rect(`[data-miniature="${id}"]`);
      const times = [];
      for (let i = 0; i < 52; i++) {
        const phase = i / 51;
        const mechanical = Math.min(1, phase * 7, (1 - phase) * 7);
        const duration = id === 'business' ? 10.4 : 5.5;
        await controls({ strength: mechanical, x: .66 * Math.sin(phase * Math.PI * 2), y: -.6 * Math.sin(phase * Math.PI), time: phase * duration });
        await delay(48);
        await shot(`${id}-motion-${String(i).padStart(3, '0')}`, area);
        times.push(Math.round(phase * duration * 1000));
      }
      await writeFile(join(out, `${id}-motion-times.json`), JSON.stringify(times));
    }
  }
  if (mode === 'phase13' || mode === 'motion') {
    await view(1024, 720);
    await go('/');
    await wait('!!document.querySelector(".expertise-reveal")');
    const reference = await js(`(() => {
      const a=getComputedStyle(document.querySelector('.experience-company'));
      const b=getComputedStyle(document.querySelector('.expertise-reveal .reveal-content'));
      const hero=document.querySelector('#home');
      return { reference:[a.transitionProperty,a.transitionDuration,a.transitionTimingFunction], reuse:[b.transitionProperty,b.transitionDuration,b.transitionTimingFunction], hero:!!hero.querySelector('.reveal-chapter') };
    })()`);
    if (JSON.stringify(reference.reference)!==JSON.stringify(reference.reuse) || reference.hero) throw Error(JSON.stringify(reference));
    console.log('Motion parity:',reference);
    async function sweep(name, steps, reverse = false, delayMs = 65) {
      const max = await js('document.documentElement.scrollHeight - innerHeight');
      for (let i=0;i<=steps;i++) {
        const p=reverse?1-i/steps:i/steps;
        await js(`window.scrollTo({top:${Math.round(max*p)},behavior:'instant'})`);
        await delay(delayMs);
        await shot(`${name}-${String(i).padStart(3,'0')}`);
      }
    }
    await sweep('scroll-down', 27);
    await sweep('scroll-up', 27, true);
    await sweep('scroll-fast', 12, false, 32);
    // Keep unchanged Hero boundaries in the first/last viewport captures.
    const contact='.contact-section', experience='.experience-chapter', expertise='.expertise-reveal';
    for (const selector of [experience, expertise, contact]) {
      await js('window.scrollTo({top:0,behavior:"instant"})');
      await wait(`!document.querySelector('${selector}').classList.contains('is-visible')`);
      await show(selector);
      await wait(`document.querySelector('${selector}').classList.contains('is-visible')`);
      const key=selector.slice(1);
      for (let i=0;i<7;i++) { await delay(85); await shot(`${key}-${String(i).padStart(3,'0')}`); }
    }
    await js('window.scrollTo({top:0,behavior:"instant"})');
    await wait('!document.querySelector(".contact-section").classList.contains("is-visible")');
    await js('document.querySelector("#contact-whatsapp").focus({preventScroll:true})');
    if (!(await js('Number(getComputedStyle(document.querySelector(".contact-terminal")).opacity) === 1'))) throw Error('Focus stayed invisible');
    await js('document.activeElement.blur()');
    await go('/projects/aarc');
    await wait('!!document.querySelector(".engineering-study summary")');
    await js('document.querySelector(".engineering-study summary").click()');
    await show('.engineering-lead');
    await wait('document.querySelector(".engineering-lead").parentNode.classList.contains("is-visible")');
    await delay(510);
    await shot('case-study');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await go('/');
    await wait('!!document.querySelector(".expertise-reveal")');
    const reduced = await js(`[...document.querySelectorAll('.reveal-content')].every(e=>{const s=getComputedStyle(e);return s.opacity==='1' && s.transform==='none';})`);
    if (!reduced) throw Error('Some shared content remains hidden in reduced motion');
    await sweep('scroll-reduced', 17);
    await view(1440,1040);
  }
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await go('/');
  await wait('!!document.querySelector(".skills-section")');
  await js('document.querySelector(".skills-section").scrollIntoView()');
  await wait(`${ready}===4`);
  const rest = await js(stats);
  await delay(280);
  if (rest.frames !== (await js(stats)).frames) throw Error('Reduced motion did not settle');
  await shot('reduced-motion');
  const lost = await js(`(()=>{const gl=document.querySelector('.expertise-surface').getContext('webgl2');window.reviewContext=gl.getExtension('WEBGL_lose_context');window.reviewContext?.loseContext();return !!window.reviewContext})()`);
  if (lost) {
    await wait(`${ready}===0`);
    await shot('context-loss-fallback');
    await js('window.reviewContext.restoreContext()');
    await wait(`${ready}===4`);
  }
  await js('window.scrollTo({top:0,behavior:"instant"})');
  await wait(`${ready}===0`);
  const offscreen = await js(stats);
  await delay(280);
  if (offscreen.frames !== (await js(stats)).frames) throw Error('Offscreen surface kept drawing');
  console.log('Reduced, renderer metrics:', rest, 'context restore:', lost, 'offscreen:', offscreen);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
