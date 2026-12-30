/** A browser with the real sound engine in it, rendering to memory instead of to a sound card. Used by tools/audio-render.mjs and tools/audio-clicks.mjs. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { closeServer, openServer } from '../server.mjs';
const { chromium } = createRequire('/')('playwright');
export async function openAudio() {
  const base = await openServer(), browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), page = await browser.newPage(); page.setDefaultTimeout(0);
  page.on('console', (m) => { if (m.type() !== 'debug') console.log('  [page]', m.text().slice(0, 600)); }); page.on('pageerror', (e) => console.log('  [pageerror]', e.stack ?? e));
  await page.route('**/__audio', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' })); await page.goto(base + '__audio');
  return {
    page,
    /** One job of tools/audio/offline.ts: `{ ch: Float32Array[], sr, log, trace, … }` */
    async render(job) { const r = await page.evaluate(async (j) => { const m = await import('/tools/audio/offline.ts'); return m.renderB64(j); }, job); const ch = r.pcm.map((s) => { const parts = []; for (let i = 0; i < s.length; i += 43688) parts.push(Buffer.from(s.slice(i, i + 43688), 'base64')); const b = Buffer.concat(parts); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }); return { ...r, pcm: undefined, ch }; },
    async close() { await browser.close(); await closeServer(); },
  };
}
export function writeWav(file, ch, sr) {
  const C = ch.length, n = ch[0].length, w = Buffer.alloc(44 + n * 4 * C); w.write('RIFF', 0); w.writeUInt32LE(36 + n * 4 * C, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(3, 20); w.writeUInt16LE(C, 22); w.writeUInt32LE(sr, 24); w.writeUInt32LE(sr * 4 * C, 28); w.writeUInt16LE(4 * C, 32); w.writeUInt16LE(32, 34); w.write('data', 36); w.writeUInt32LE(n * 4 * C, 40);
  const f = new Float32Array(n * C); for (let c = 0; c < C; c++) for (let i = 0; i < n; i++) f[i * C + c] = ch[c][i]; Buffer.from(f.buffer).copy(w, 44); fs.writeFileSync(file, w);
}
