#!/usr/bin/env node
/**
 * The game in motion, rendered frame by frame: a film for looking at movement (water, animation, camera) and for showing around.
 *   node tools/film.mjs script.json out.mp4 [--size 960x540] [--fps 30]
 * script: [{ "url": "level=cove&bot&cheat=gold:900,wave:4&q=high", "warm": 6, "secs": 5, "set": "yaw=0", "tween": { "day": [0.2, 0.9], "cam": [[0,40,30],[25,40,24]] }, "still": "sim keeps running, camera does not" }]
 *   `set` and `tween` go to __v.set as in shot.mjs --views, for levels (day, yaw, zoom) and labs (lab=level: day, cam, beauty, mech). Every 15th frame also lands in out.png as a contact sheet.
 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync, spawn } from 'node:child_process';
import { releaseSlot, takeSlot } from './slot.mjs'; import { closeServer, openServer } from './server.mjs';
const { chromium } = createRequire('/')('playwright'); const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const script = JSON.parse(fs.readFileSync(a[0], 'utf8')), out = path.resolve(a[1]), fps = +opt('fps', 30), [width, height] = opt('size', '960x540').split('x').map(Number); const tmp = out + '.frames'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
await takeSlot(); const base = await openServer(), t0 = Date.now(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const lerp = (x, y, k) => Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)).join(',') : x + (y - x) * k; let n = 0, bad = 0; const keep = [], ease = (k) => k * k * (3 - 2 * k);
for (const s of script) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); p.setDefaultTimeout(300000); p.on('pageerror', (e) => { bad++; console.log('pageerror ' + String(e.stack ?? e).slice(0, 400)); });
  try {
    await p.goto(`${base}?shot=1&${s.url}`); await p.waitForFunction(() => !!window.__v); const err = await p.evaluate(() => window.__v.ready.then(() => null, (e) => String(e?.stack ?? e))); if (err) throw new Error(err);
    if (!s.ui) await p.addStyleTag({ content: '#ui{display:none!important}' }); const at = (k) => [s.set ?? '', ...Object.entries(s.tween ?? {}).map(([q, [x, y]]) => `${q}=${lerp(x, y, ease(k))}`)].filter(Boolean).join('&');
    await p.evaluate(async ([q, w]) => { if (q) window.__v.set?.(q); await window.__v.step(w, 2); }, [at(0), s.warm ?? 2]); const N = Math.round(s.secs * fps);
    for (let i = 0; i < N; i++) { await p.evaluate(async ([q, d]) => { if (q) window.__v.set?.(q); await window.__v.step(d, 1); }, [s.tween ? at(i / Math.max(1, N - 1)) : '', 1 / 30]); const j = await p.screenshot({ type: 'jpeg', quality: 95, timeout: 120000 }); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); if (n++ % 15 === 0) { const f = path.join(tmp, `${String(n).padStart(5, '0')}.jpg`); fs.writeFileSync(f, j); keep.push(f); } }
    console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s  ${s.url}  ${N} frames`);
  } catch (e) { bad++; console.log(`FAIL ${s.url} ${String(e).slice(0, 700)}`); } await p.close();
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); if (keep.length) execFileSync('montage', [...keep, '-tile', '4x', '-geometry', '480x+3+3', '-background', '#111', '-depth', '8', 'PNG24:' + out.replace(/\.\w+$/, '.png')]);
fs.rmSync(tmp, { recursive: true, force: true }); await b.close(); await closeServer(); releaseSlot(); console.log(bad ? `${bad} problem(s)` : `done ${out}`); process.exit(bad ? 1 : 0);
