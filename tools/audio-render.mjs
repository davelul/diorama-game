#!/usr/bin/env node
/**
 * Render the sound engine to WAV files and print what a pair of ears would complain about.
 *   node tools/audio-render.mjs jobs.json outdir        (jobs: see Job in tools/audio/offline.ts)
 * Needs the shared dev server on :5173.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/')('playwright'); const [, , jf, out = '.'] = process.argv; const jobs = JSON.parse(fs.readFileSync(jf, 'utf8')); fs.mkdirSync(out, { recursive: true });
const base = process.env.VITRINE_URL ?? 'http://127.0.0.1:5173/'; const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); const page = await browser.newPage(); page.setDefaultTimeout(0);
page.on('console', (m) => { if (m.type() !== 'debug') console.log('  [page]', m.text().slice(0, 600)); }); page.on('pageerror', (e) => console.log('  [pageerror]', e.stack ?? e));
await page.route('**/__audio', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' })); await page.goto(base + '__audio');
for (const j of jobs) {
  try {
    const r = await page.evaluate(async (job) => { const m = await import('/tools/audio/offline.ts'); return m.renderB64(job); }, j); const ch = r.pcm.map((s) => { const parts = []; for (let i = 0; i < s.length; i += 43688) parts.push(Buffer.from(s.slice(i, i + 43688), 'base64')); const b = Buffer.concat(parts); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); });
    const n = ch[0].length, w = Buffer.alloc(44 + n * 8); w.write('RIFF', 0); w.writeUInt32LE(36 + n * 8, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(3, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(r.sr, 24); w.writeUInt32LE(r.sr * 8, 28); w.writeUInt16LE(8, 32); w.writeUInt16LE(32, 34); w.write('data', 36); w.writeUInt32LE(n * 8, 40); for (let i = 0; i < n; i++) { w.writeFloatLE(ch[0][i], 44 + i * 8); w.writeFloatLE(ch[1][i], 48 + i * 8); }
    fs.writeFileSync(path.join(out, j.name + '.wav'), w); console.log(`${j.name}: ${(n / r.sr).toFixed(1)}s rendered in ${(r.wall / 1000).toFixed(1)}s (js ${(r.steps / 1000).toFixed(2)}s) glue ${r.reduction[0].toFixed(1)} dB, limiter ${r.reduction[1].toFixed(1)} dB, voices ${r.voices}, bank ${(r.bytes / 1e6).toFixed(0)} MB`); for (const l of r.log) console.log('   ', l);
  } catch (e) { console.log(j.name, 'FAILED', String(e).slice(0, 900)); }
}
await browser.close();
