/**
 * Measures every recording in the books of sounds, without a browser: how loud against what is written, the peak, the offset, clicks, how long, how much memory, and where in the spectrum it lives.
 *   node tools/run-ts.mjs tools/audio/measure.ts [name or /pattern/ …] [--all] [--sheet=file.png]
 *   --all      every row, not only the ones with something to say          --sheet    spectrograms of the chosen ones, one row of pixels = 1/3 of a third octave, one column = 8 ms
 * Exit code 1 if anything crackles, is off its level or is not a number. Whole mixes are asked by tools/audio-clicks.mjs.
 */
import fs from 'node:fs'; import zlib from 'node:zlib';
import { fft, loudness, peak } from '@/audio/dsp/core';
import { limitOf, renderSfx, SFX } from '@/audio/dsp/sfx';
import { clicks } from './clicks';

/** like tests/audio.test.ts: what one hears as a click */ const LOUD = { floor: 0.005, ratio: 10 };
const args = process.argv.slice(2), pick = args.filter((a) => !a.startsWith('--')), sheet = args.find((a) => a.startsWith('--sheet='))?.slice(8), all = args.includes('--all') || !!pick.length;
const ids = Object.keys(SFX).filter((k) => !pick.length || pick.some((p) => (p.startsWith('/') ? new RegExp(p.slice(1, -1)).test(k) : k === p)));
/** share of the power below 160 Hz, up to 800, up to 3000, up to 8000, above, and the middle of it all */
function bands(ch: Float32Array[], sr: number): { b: number[]; mid: number } {
  const N = 4096, b = [0, 0, 0, 0, 0], re = new Float64Array(N), im = new Float64Array(N); let sum = 0, lg = 0;
  for (const c of ch) for (let o = 0; o === 0 || o + N / 2 < c.length; o += N / 2) { im.fill(0); for (let i = 0; i < N; i++) re[i] = (c[o + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let k = 2; k < N / 2; k++) { const f = k * sr / N, p = re[k] ** 2 + im[k] ** 2; sum += p; lg += p * Math.log2(f); b[f < 160 ? 0 : f < 800 ? 1 : f < 3000 ? 2 : f < 8000 ? 3 : 4] += p; } }
  return { b: b.map((v) => Math.round(100 * v / (sum || 1))), mid: Math.round(2 ** (lg / (sum || 1))) };
}
const rows: { id: string; say: string; bad: string[] }[] = []; let bytes = 0; const tiles: { id: string; ch: Float32Array; sr: number }[] = [];
for (const id of ids) {
  const s = SFX[id], bad: string[] = []; let off = 0, pk = 0, dc = 0, sec = 0, size = 0, worst = 0, at = 0, many = 0; let first: { ch: Float32Array[]; sr: number } | null = null;
  for (const want of [48000, 32000]) for (let v = 0; v < s.n; v++) {
    const q = renderSfx(id, v, want); if (want === 48000) { size += q.ch.length * q.ch[0].length * 4; sec = Math.max(sec, q.ch[0].length / q.sr); if (!v) first = q; } const d = loudness(q.ch, q.sr, s.loop ? 0.8 : s.win ?? 0.2) - s.lufs; if (Math.abs(d) > Math.abs(off)) off = d;
    for (const c of q.ch) { let m = 0, nan = 0; for (const x of c) { m += x; if (!Number.isFinite(x)) nan++; } if (nan) bad.push('not a number'); dc = Math.max(dc, Math.abs(m / c.length)); pk = Math.max(pk, peak(c)); const f = clicks(c, q.sr, { ...LOUD, loop: !!s.loop }); many = Math.max(many, f.length); for (const k of f) if (k.at > 0.001 * q.sr ? k.size > 0.012 && k.size > worst : k.size > 0.03 && k.size > worst) { worst = k.size; at = k.at / q.sr; } }
  }
  if (worst) bad.push(`click ${worst.toFixed(3)} at ${(at * 1000).toFixed(0)} ms`); if (many > 12) bad.push(`${many} small clicks`); if (Math.abs(off) > 3) bad.push(`${off.toFixed(1)} LU off`); if (pk > 0.955) bad.push(`peak ${pk.toFixed(2)}`); if (dc > 0.015) bad.push(`dc ${dc.toFixed(3)}`); bytes += size;
  const { b, mid } = bands(first!.ch, first!.sr), [gap, most] = limitOf(id); tiles.push({ id, ch: first!.ch[0], sr: first!.sr }); rows.push({ id, bad, say: `${id.padEnd(18)}${String(s.n).padStart(2)} x ${sec.toFixed(2).padStart(5)} s ${String(Math.round(size / 1000)).padStart(5)} kB ${String(s.lufs).padStart(4)} LU ${(off >= 0 ? '+' : '') + off.toFixed(1)} peak ${pk.toFixed(2)}  ${b.map((v) => String(v).padStart(3)).join(' ')} %  ${String(mid).padStart(5)} Hz  ${Number.isFinite(gap) ? `${gap} s, ${most}` : 'free'}` });
}
if (all) { console.log('sound              n    length  memory  level  off      peak   <160 <800  <3k  <8k  air     mid  limit'); for (const r of rows) console.log(r.say, r.bad.length ? ' <-- ' + r.bad.join(', ') : ''); } else for (const r of rows) if (r.bad.length) console.log('BAD ', r.say, ' <-- ', r.bad.join(', '));
const bad = rows.filter((r) => r.bad.length).length; console.log(`${rows.length} sounds, ${(bytes / 1e6).toFixed(1)} MB if all of them were baked, ${bad} with something wrong`);
if (sheet) {
  const W = 200, H = 90, P = 6, cols = 7, L = Math.ceil(tiles.length / cols), w = cols * (W + P) + P, h = L * (H + P + 4) + P, px = new Uint8Array(w * h * 3).fill(18), set = (x: number, y: number, c: number[]): void => { const i = (y * w + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; }, heat = (u: number): number[] => { const t = Math.max(0, Math.min(1, u)); return [255 * Math.min(1, t * 1.9), 255 * Math.max(0, t * 1.7 - 0.5), 255 * (t < 0.5 ? t * 1.1 : Math.max(0.25, 1.1 - t) + Math.max(0, t - 0.85) * 4)].map((v) => Math.max(0, Math.min(255, v))); };
  tiles.forEach((t, n) => { const X = P + (n % cols) * (W + P), Y = P + Math.floor(n / cols) * (H + P + 4), N = 1024, re = new Float64Array(N), im = new Float64Array(N); for (let x = 0; x < W; x++) { const o = Math.round(x * 0.008 * t.sr) - N / 4, col = new Float64Array(H); if (o < t.ch.length) { im.fill(0); for (let i = 0; i < N; i++) re[i] = (t.ch[o + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let y = 0; y < H; y++) { const f0 = 40 * 2 ** (y / 9), a = Math.max(1, Math.floor(f0 * N / t.sr)), b = Math.max(a + 1, Math.ceil(f0 * 2 ** (1 / 9) * N / t.sr)); let p = 0; for (let k = a; k < b && k < N / 2; k++) p = Math.max(p, re[k] ** 2 + im[k] ** 2); col[y] = 10 * Math.log10(p + 1e-9); } } else col.fill(-90); for (let y = 0; y < H; y++) set(X + x, Y + H - 1 - y, heat((col[y] + 42) / 66)); } for (let x = 0; x < W; x += 25) set(X + x, Y + H + 1, [120, 120, 130]); });
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); const crc = (b: Buffer): number => zlib.crc32(b) >>> 0, chunk = (k: string, d: Buffer): Buffer => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(k, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(sheet, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); tiles.forEach((t, n) => { if (n % cols === 0) process.stdout.write(`\nrow ${n / cols + 1}: `); process.stdout.write(t.id + ' '); }); console.log();
}
process.exitCode = bad ? 1 : 0;
