#!/usr/bin/env node
/**
 * Does every diorama load and run? One picture of each in play, one contact sheet, every complaint from the console.
 *   node tools/smoke.mjs <outPrefix> [--dist dir (a built site, served here with a strict security policy)] [--levels cove,mill,night:meadow] [--q low] [--size 640x360] [--extra "bot&players=2&cheat=wave:5"] [--step 3] [--nights "bot&t=200" (for the arenas of Night Swarm, named night:<id>)]
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'); const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }; const out = a[0], dist = opt('dist', '') && path.resolve(opt('dist', ''));
const levels = opt('levels', 'cove,mill,stave,aurora,garden,temple,oasis,raincity,forge,aquarium,clouds,workshop').split(','), [width, height] = opt('size', '640x360').split('x').map(Number);
await takeSlot(); let srv = null, base;
if (dist) {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' }, csp = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:";
  srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(dist, p === '/' ? 'index.html' : p); if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', T[path.extname(f)] ?? 'application/octet-stream'); r.setHeader('content-security-policy', csp); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r)); base = `http://127.0.0.1:${srv.address().port}/`;
} else base = await openServer();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] }); let bad = 0; const shots = []; fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
for (const l of levels) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }), L = new Map(), t = Date.now(); p.setDefaultTimeout(240000); const note = (s) => L.set(s, (L.get(s) ?? 0) + 1);
  p.on('pageerror', (e) => note('pageerror: ' + String(e.stack ?? e).slice(0, 500))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|parallel_shader/.test(m.text())) note(m.type() + ': ' + m.text().slice(0, 300)); });
  try {
    const night = l.startsWith('night:') ? l.slice(6) : ''; await p.goto(`${base}?shot=1&${night ? `swarm=${night}` : `level=${l}`}&q=${opt('q', 'low')}&${night ? opt('nights', 'bot&t=200') : opt('extra', 'bot&cheat=gold:900,wave:4')}`); await p.waitForFunction(() => !!window.__v); const err = await p.evaluate(() => window.__v.ready.then(() => null, (e) => String(e?.stack ?? e))); if (err) throw new Error(err);
    await p.evaluate((s) => window.__v.step(s, 2), +opt('step', 3)); const i = await p.evaluate(() => { const r = window.__v.engine.renderer.info; return `${r.programs.length} programs, ${r.memory.geometries} geometries, ${r.memory.textures} textures`; }); await p.addStyleTag({ content: '#ui{display:none!important}' });
    const f = `${out}-${l.replace(':', '-')}.png`; await p.screenshot({ path: f }); shots.push(f); console.log(`ok   ${l}  ${((Date.now() - t) / 1000).toFixed(0)}s  ${i}`);
  } catch (e) { bad++; console.log(`FAIL ${l}  ${String(e).slice(0, 900)}`); }
  for (const [s, n] of L) { if (!s.startsWith('warning')) bad++; console.log(`     ×${n} ${s}`); } await p.close();
}
if (shots.length > 1) execFileSync('montage', [...shots, '-tile', '3x', '-geometry', `${width}x+4+4`, '-background', '#111', '-depth', '8', `PNG24:${out}.png`]);
await b.close(); srv?.close(); await closeServer(); releaseSlot(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
