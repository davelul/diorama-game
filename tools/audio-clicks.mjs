#!/usr/bin/env node
/**
 * Does anything crackle? Three questions, and exit code 1 if one of the answers is bad:
 *   1. does the detector find clicks that were planted in real music (and nothing where none were)?
 *   2. is there a click in any baked sound (every variant, start, end and loop point included)?
 *   3. is there one in long mixes made by the real engine: a busy wave, a lagging clock, a main thread that stalls, pauses, new scenes, a boss, a victory, at 44.1, 48 and 96 kHz?
 *   node tools/audio-clicks.mjs [detector] [sounds] [mixes] [--only=busy,boss] [--keep=dir]      (default: all three; about two minutes)
 */
import fs from 'node:fs'; import path from 'node:path'; import { openAudio, writeWav } from './audio/session.mjs'; import { clicks } from './audio/clicks.ts';
const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), what = args.filter((a) => !a.startsWith('--')), on = (k) => !what.length || what.includes(k), keep = opt('keep'), only = opt('only')?.split(',');
const sim = { level: 'cove', wave: 10, gold: 6000, heroes: ['linnea', 'tinn'], skip: 40, cheats: [['start'], ['spawn:beetle', 40], ['spawn:ant', 40]] }, busy = { scene: 'cove', secs: 30, taps: true, sim };
const boss = { scene: 'cove', secs: 44, taps: true, boss: 'spider', vol: { sfx: 0 }, sits: [[0, { mode: 'build', intensity: 0.2, night: 0 }], [4, { mode: 'wave', intensity: 0.8, night: 1 }], [12, { mode: 'boss', intensity: 0.8, night: 1 }, 0], [28, { mode: 'wave', intensity: 0.8, night: 1 }]], calls: [[12, 'entrance', ['spider', 4.5]], [27, 'entrance', ['mouse', 4.5]], [34, 'victory']] };
const night = { scene: 'night-meadow', secs: 40, taps: true, pauses: [[6, 7.5]], swarm: { stage: 'meadow', heroes: ['saga', 'rune', 'linnea', 'tinn'], skip: 560, crowd: 400, cheats: [['god', 1], ['evolve', null, 'globe'], ['evolve', null, 'musicbox'], ['give', 8, 'scissors']], at: [[14, 'chest', 1], [20, 'ult'], [24, 'boss', 1], [34, 'kill', 1]] } };
const MIXES = { busy, 'busy at 44.1': { ...busy, sr: 44100 }, 'busy at 96': { ...busy, sr: 96000 }, 'clock 12 ms late': { ...busy, lag: 0.012 }, 'clock 30 ms late': { ...busy, lag: 0.03 }, stalls: { ...busy, stalls: [[4, 0.3], [8, 0.7], [13, 1.6], [20, 0.25], [24, 3]] }, pauses: { ...busy, pauses: [[3, 4], [6, 6.3], [9, 12], [15, 15.1], [18, 20]] }, moves: { ...busy, move: [[7, 'mill'], [14, 'menu'], [21, 'cove']] }, boss, 'entrance cut short': { ...boss, secs: 14, calls: [[4, 'entrance', ['spider', 5]]], move: [[7.8, 'mill']] }, night, 'night, clock 12 ms late': { ...night, lag: 0.012 }, dawn: { ...night, scene: 'night-pines', pauses: [], swarm: { stage: 'pines', heroes: ['rune'], skip: 700, cheats: [['god', 1], ['time', 895]], at: [[4, 'boss', 2], [9, 'kill', 1]] } } };
/** Heard as a click: sticks out ten times over the loudest thing next to it, and is more than half a per cent of full scale. */
const LOUD = { floor: 0.005, ratio: 10 }; let bad = 0; const verdict = (ok, s) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', s); }; const au = await openAudio();
const find = (ch, sr, o) => { const all = ch.flatMap((x) => clicks(x, sr, o).map((q) => ({ ...q, t: q.at / sr }))).sort((a, b) => a.t - b.t); return all.filter((q, i) => !i || q.t - all[i - 1].t > 0.001); };
if (on('detector')) {
  const r = await au.render({ ...boss, name: 'x', secs: 24, calls: [] }), x = r.ch[2], clean = clicks(x, r.sr, LOUD).length; verdict(clean <= 1, `music alone: ${clean} clicks`);
  for (const size of [0.01, 0.02, 0.05]) for (const [kind, plant] of [['spikes', (y, i) => { y[i] += size; }], ['steps', (y, i) => { for (let j = i; j < i + 960; j++) y[j] += size * (1 - (j - i) / 960); }], ['gaps', (y, i) => { if (Math.abs(y[i]) < size) return false; y.fill(0, i, i + 480); }]]) {
    let n = 0, hit = 0; for (let t = 2; t < 23; t += 0.37) { const y = x.slice(), i = Math.round(t * r.sr); if (plant(y, i) === false) continue; n++; if (clicks(y.subarray(i - 4800, i + 4800), r.sr, LOUD).some((q) => Math.abs(q.at - 4800) < 485)) hit++; }
    const want = size >= 0.05 ? 0.85 : size >= 0.02 ? 0.6 : 0; verdict(hit >= want * n, `planted ${kind} of ${size}: found ${hit} of ${n}`); }
}
if (on('sounds')) {
  const r = await au.page.evaluate(async (o) => {
    const [{ renderKey }, { clicks }, { INST }, { PERC }, { SFX }, { BED_IDS, SHOT_IDS, shotVariants }] = await Promise.all(['/src/audio/dsp/render.ts', '/tools/audio/clicks.ts', '/src/audio/dsp/instruments.ts', '/src/audio/dsp/perc.ts', '/src/audio/dsp/sfx.ts', '/src/audio/dsp/ambience.ts'].map((f) => import(f))); const keys = [], times = (n, f) => { for (let v = 0; v < n; v++) keys.push(f(v)); };
    for (const [id, I] of Object.entries(INST)) for (let m = I.lo; m <= I.hi; m += I.step) keys.push(`n:${id}:${m}`); for (const [id, P] of Object.entries(PERC)) times(P.n, (v) => `p:${id}:${v}`); for (const [id, S] of Object.entries(SFX)) times(S.n, (v) => `s:${id}:${v}`); for (const id of BED_IDS) keys.push(`b:${id}`); for (const id of SHOT_IDS) times(shotVariants(id), (v) => `a:${id}:${v}`);
    const out = []; for (const k of keys) { const s = renderKey(k, 48000), held = s.loop && s.loop[0] > 0; for (const c of s.ch) { const x = held ? c.subarray(0, Math.round(s.loop[1] * s.sr)) : c, end = held ? x.length - 8 : Infinity; for (const q of clicks(x, s.sr, { ...o, loop: !!s.loop && !held })) if (q.at < end) out.push([k, q.at / s.sr, q.size, q.ratio]); } } return { n: keys.length, out };
  }, LOUD); const by = new Map(); for (const q of r.out) (by.get(q[0]) ?? by.set(q[0], []).get(q[0])).push(q);
  // something struck may start with a tap; nothing may start with a bang, and nothing may do it over and over
  const worst = [...by].filter(([, l]) => l.some((q) => q[1] > 0.001 ? q[2] > 0.012 : q[2] > 0.03) || l.filter((q) => q[2] > 0.008).length > 12).sort((a, b) => Math.max(...b[1].map((q) => q[2])) - Math.max(...a[1].map((q) => q[2]))); verdict(!worst.length, `${r.n} baked sounds, ${worst.length} of them click`); for (const [k, l] of worst.slice(0, 20)) console.log('      ', k, l.slice(0, 4).map((q) => `${(q[1] * 1000).toFixed(1)} ms ${q[2].toFixed(3)} x${q[3].toFixed(0)}`).join(' | '));
}
if (on('mixes')) for (const [name, job] of Object.entries(MIXES)) { if (only && !only.includes(name.split(/\W/)[0])) continue; const r = await au.render({ ...job, name }), secs = job.secs, l = find(r.ch.slice(2, 4), r.sr, LOUD).filter((q) => q.t < secs - 0.01), top = Math.max(0, ...l.map((q) => q.size)); let pk = 0; for (const c of r.ch.slice(0, 2)) for (const v of c) pk = Math.max(pk, Math.abs(v));
  verdict(l.length / secs <= 0.2 && top < 0.04 && pk < 0.72, `${name}: ${l.length} clicks in ${secs} s, the largest ${top.toFixed(3)}; peak at the loudspeaker ${pk.toFixed(2)}; at most ${r.voices} voices`); if (keep) { fs.mkdirSync(keep, { recursive: true }); writeWav(path.join(keep, name.replace(/\W+/g, '-') + '.wav'), r.ch.slice(0, 2), r.sr); } }
await au.close(); process.exit(bad ? 1 : 0);
