// Loopback-only approximation of public/.htaccess. Does not modify Apache.
const { createServer } = require('node:http');
const { statSync, createReadStream, readFileSync } = require('node:fs');
const { resolve, extname, sep } = require('node:path');
const assert = require('node:assert/strict');
const root = resolve('build');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.pdf':'application/pdf', '.woff2':'font/woff2', '.mp4':'video/mp4' };
const server = createServer((req,res) => {
  let name;
  try { name = resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname)); }
  catch { res.writeHead(400).end(); return; }
  if (!name.startsWith(root+sep) || !statSync(name,{throwIfNoEntry:false})?.isFile()) name = resolve(root,'index.html');
  res.writeHead(200,{'Content-Type':types[extname(name)] || 'application/octet-stream',
    'X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'strict-origin-when-cross-origin'});
  createReadStream(name).pipe(res);
});
server.listen(0,'127.0.0.1',async () => {
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const shell = readFileSync(resolve(root,'index.html'),'utf8');
    const sitemap = readFileSync(resolve(root,'sitemap.xml'),'utf8');
    const paths = [...sitemap.matchAll(/<loc>https:\/\/fyaa\.io([^<]*)<\/loc>/g)].map(m=>m[1]);
    for(const path of [...paths,'/projects?project=aarc','/__expertise','/__avatar','/missing-release-check']) {
      const r = await fetch(new URL(path,origin));
      assert.equal(r.status,200); assert.equal(await r.text(),shell);
    }
    const manifest = JSON.parse(readFileSync(resolve(root,'asset-manifest.json')));
    for(const path of Object.values(manifest.files)) {
      const r = await fetch(new URL(path,origin));
      assert.equal(r.status,200);
      if (!path.endsWith('index.html')) assert.notEqual(r.headers.get('content-type'),'text/html',path);
      await r.body.cancel();
    }
    console.log('Static paths:', paths.length, 'manifest assets:', Object.keys(manifest.files).length);
    if(process.argv.includes('--browser')) {
      const p = require('node:child_process').spawn(process.execPath,['scripts/expertise-review.cjs',require('node:path').join(require('node:os').tmpdir(),'fyaa-release'),'release'],{
        env:{...process.env,FYAA_REVIEW_ORIGIN:origin},stdio:'inherit'
      });
      process.exitCode = await new Promise((ok,reject)=>{p.on('error',reject);p.on('exit',code=>ok(code ?? 1));});
    }
  } catch(e) { console.error(e); process.exitCode=1; } finally { server.close(); }
});
