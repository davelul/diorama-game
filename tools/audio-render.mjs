#!/usr/bin/env node
/**
 * Render the sound engine to WAV files and print what a pair of ears would complain about.
 *   node tools/audio-render.mjs jobs.json outdir        (jobs: see Job in tools/audio/offline.ts)
 * Starts its own short-lived dev server.
 */
import { createRequire } from 'node:module'; import { closeServer, openServer } from './server.mjs'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/')('playwright'); const [, , jf, out = '.'] = process.argv; const jobs = JSON.parse(fs.readFileSync(jf, 'utf8')); fs.mkdirSync(out, { recursive: true });
const base = await openServer(); const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); const page = await browser.newPage(); page.setDefaultTimeout(0);
page.on('console', (m) => { if (m.type() !== 'debug') console.log('  [page]', m.text().slice(0, 600)); }); page.on('pageerror', (e) => console.log('  [pageerror]', e.stack ?? e));
await page.route('**/__audio', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' })); await page.goto(base + '__audio');
/** CPU seconds used so far by every thread of our browser, by thread name (Linux only). */
const cpu = () => { const o = {}; try { const kids = {}, all = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)); for (const p of all) try { const st = fs.readFileSync(`/proc/${p}/stat`, 'utf8'); const pp = st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; (kids[pp] ??= []).push(p); } catch {} const walk = (p) => { for (const k of kids[p] ?? []) { try { const q = fs.readFileSync(`/proc/${k}/stat`, 'utf8'), g = q.slice(q.lastIndexOf(')') + 2).split(' '); o['ALL'] = (o['ALL'] ?? 0) + (+g[11] + +g[12]) / 100; for (const t of fs.readdirSync(`/proc/${k}/task`)) { const st = fs.readFileSync(`/proc/${k}/task/${t}/stat`, 'utf8'), n = st.slice(st.indexOf('(') + 1, st.lastIndexOf(')')), f = st.slice(st.lastIndexOf(')') + 2).split(' '); o[n] = (o[n] ?? 0) + (+f[11] + +f[12]) / 100; } } catch {} walk(k); } }; walk(process.pid); } catch {} return o; };
for (const j of jobs) {
  try {
    const c0 = cpu(); const r = await page.evaluate(async (job) => { const m = await import('/tools/audio/offline.ts'); return m.renderB64(job); }, j); const ch = r.pcm.map((s) => { const parts = []; for (let i = 0; i < s.length; i += 43688) parts.push(Buffer.from(s.slice(i, i + 43688), 'base64')); const b = Buffer.concat(parts); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); });
    const n = ch[0].length, w = Buffer.alloc(44 + n * 8); w.write('RIFF', 0); w.writeUInt32LE(36 + n * 8, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(3, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(r.sr, 24); w.writeUInt32LE(r.sr * 8, 28); w.writeUInt16LE(8, 32); w.writeUInt16LE(32, 34); w.write('data', 36); w.writeUInt32LE(n * 8, 40); for (let i = 0; i < n; i++) { w.writeFloatLE(ch[0][i], 44 + i * 8); w.writeFloatLE(ch[1][i], 48 + i * 8); }
    fs.writeFileSync(path.join(out, j.name + '.wav'), w); console.log(`${j.name}: ${(n / r.sr).toFixed(1)}s rendered in ${(r.wall / 1000).toFixed(1)}s (js ${(r.steps / 1000).toFixed(2)}s) glue ${r.reduction[0].toFixed(1)} dB, limiter ${r.reduction[1].toFixed(1)} dB, voices ${r.voices}, bank ${(r.bytes / 1e6).toFixed(0)} MB`); const c1 = cpu(), top = Object.entries(c1).map(([k, v]) => [k, v - (c0[k] ?? 0)]).filter(([, v]) => v > 0.2).sort((a, b) => b[1] - a[1]).slice(0, 5); console.log('    cpu s:', top.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); for (const l of r.log) console.log('   ', l);
  } catch (e) { console.log(j.name, 'FAILED', String(e).slice(0, 900)); }
}
await browser.close(); await closeServer(); process.exit(0);
