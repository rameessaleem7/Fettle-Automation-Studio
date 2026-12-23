// render.mjs: draws the film frame by frame in headless Chromium and encodes it with ffmpeg.
//   node render.mjs --at 0,4.5,10            stills (PNG) into out/stills
//   node render.mjs --from 0 --to 35         silent film into out/picture.mp4
//   node render.mjs --layer beauty --raw out/beauty     save the 3-D frames;  --under out/beauty  re-use them (new words/logo in minutes)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import zlib from 'node:zlib';
let chromium; for (const r of [import.meta.url, '/']) { try { ({ chromium } = createRequire(r === '/' ? '/' : r)('playwright')); break; } catch {} } if (!chromium) throw new Error('Playwright is needed: npm i -D playwright');
const ROOT = path.dirname(new URL(import.meta.url).pathname), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const scale = +arg('scale', 1), samples = +arg('samples', 20), layer = arg('layer', 'all'), at = arg('at', null), out = path.resolve(arg('out', at ? 'out/stills' : 'out/picture.mp4')), raw = arg('raw', null), under = arg('under', null), FPS = 30;
const W = Math.round(1080 * scale), H = Math.round(1920 * scale), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain' };
let sink = null;
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', (d) => b.push(d)); q.on('end', async () => { await sink(+u.searchParams.get('i'), Buffer.concat(b)); r.end('ok'); }); return; }
  if (u.pathname.startsWith('/under/')) { const f = path.join(under, u.pathname.slice(7)); return fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.end(zlib.inflateSync(b)); }); }
  const f = path.join(ROOT, decodeURIComponent(u.pathname)); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
}).listen(0, '127.0.0.1'); await new Promise((k) => srv.once('listening', k));
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }), pg = await br.newPage({ viewport: { width: 600, height: 800 } });
pg.on('pageerror', (e) => { console.error('page error:', e.message, e.stack?.split('\n')[1] || ''); process.exit(1); }); pg.on('console', (m) => { if (m.type() === 'error' || m.text().includes('THREE')) console.error('console:', m.text().slice(0, 600)); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/film/index.html?render=1&scale=${scale}`); await pg.waitForFunction(() => window.READY, null, { timeout: 120000 });
const T0 = Date.now(), name = (i) => String(i).padStart(5, '0') + '.z';
if (at) {
  fs.mkdirSync(out, { recursive: true }); for (const t of at.split(',').map(Number)) { const d = await pg.evaluate(async ([t, o]) => { await window.draw(t, o); return window.png(); }, [t, { samples, layer }]); fs.writeFileSync(path.join(out, `t${t.toFixed(2).padStart(5, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')); }
  console.log(`${at.split(',').length} stills in ${((Date.now() - T0) / 1000).toFixed(1)} s -> ${out}`);
} else {
  const a = Math.round(+arg('from', 0) * FPS), b = Math.round(+arg('to', 35) * FPS), step = +arg('step', 1); let ff = null; if (raw) fs.mkdirSync(raw, { recursive: true });
  if (!raw) { fs.mkdirSync(path.dirname(out), { recursive: true }); ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS / step), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', arg('preset', 'slow'), '-crf', arg('crf', '15'), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] }); }
  sink = async (i, buf) => { if (raw) fs.writeFileSync(path.join(raw, name(i)), zlib.deflateSync(buf, { level: 1 })); else if (!ff.stdin.write(buf)) await new Promise((k) => ff.stdin.once('drain', k)); };
  for (let i = a; i < b; i += step) { if (raw && fs.existsSync(path.join(raw, name(i)))) continue; await pg.evaluate(async ([t, i, o]) => { await window.draw(t, o); await window.send('/frame?i=' + i); }, [i / FPS, i, { samples, layer, under: under ? '/under/' + name(i) : null }]); if ((i - a) % 60 === 59) console.log(`${i - a + 1}/${b - a} frames, ${((Date.now() - T0) / 1000 / (i - a + 1)).toFixed(2)} s each`); }
  if (ff) { ff.stdin.end(); await new Promise((k) => ff.once('close', k)); } console.log(`done in ${((Date.now() - T0) / 60000).toFixed(1)} min -> ${raw || out}`);
}
await br.close(); srv.close();
