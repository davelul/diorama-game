import { describe, expect, it } from 'vitest';
import { audio, AudioEngine, nightAt } from '@/audio';
import { airOf, Ambience } from '@/audio/ambience';
import { Arranger, parseForm, parseSection, type Situation } from '@/audio/arranger';
import { fft, loudness, mtof, peak } from '@/audio/dsp/core';
import { BED_IDS, SHOT_IDS, shotVariants } from '@/audio/dsp/ambience';
import { INST, nameOf, renderNote, type InstId } from '@/audio/dsp/instruments';
import { PERC, renderPerc, type PercId } from '@/audio/dsp/perc';
import { renderKey } from '@/audio/dsp/render';
import { renderSfx, SFX } from '@/audio/dsp/sfx';
import { Effects, EVO, GATE, mechCue } from '@/audio/effects';
import { Mix } from '@/audio/mix';
import { BOOM, FIRE, Night, NIGHT_VOICES } from '@/audio/swarm';
import { WEAPON_IDS, type SwarmEvent, type SwarmState } from '@/swarm/types';
import { Music } from '@/audio/music';
import type { Bank } from '@/audio/bank';
import { planFor } from '@/audio/plan';
import { AFTER, BOSSES, bossScore, DAWN, DEFEAT, NIGHTS, SCORES, scoreById, scoreFor, VICTORY, type BossId } from '@/audio/scores';
import { AIR_STYLES, GROUND_STYLES } from '@/kit/gates/plan';
import { CHARMS } from '@/content/charms';
import { EF, type HeroId, type SimEvent } from '@/sim/types';
import { pcOf, scaleSet } from '@/audio/theory';
import { clicks } from '../tools/audio/clicks';
import { LEVEL_ORDER, loadDef } from '@/levels';
import type { GameState } from '@/sim/types';

const SR = 24000; const all = Object.values(SCORES), nights = Object.values(NIGHTS), every = [...all, ...nights]; const S = (mode: Situation['mode'], intensity = 0.5, night = 0): Situation => ({ mode, intensity, night });
/** strongest partial near `f`, by parabolic interpolation of the spectrum */
function pitch(x: Float32Array, sr: number, f: number): number { const N = 1 << 16, re = new Float64Array(N), im = new Float64Array(N); const n = Math.min(N, x.length); for (let i = 0; i < n; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); fft(re, im); const P = (k: number): number => Math.log(re[k] ** 2 + im[k] ** 2 + 1e-20); let b = 0, v = -1e9; for (let k = Math.floor((f * 0.95 * N) / sr); k <= Math.ceil((f * 1.05 * N) / sr); k++) if (P(k) > v) { v = P(k); b = k; } const a = P(b - 1), c = P(b + 1); return ((b + (0.5 * (a - c)) / (a - 2 * v + c)) * sr) / N; }

describe('scores', () => {
  it('has a score for every island and the menu', () => { expect(all.map((s) => s.id).sort()).toEqual(['aquarium', 'aurora', 'clouds', 'cove', 'forge', 'garden', 'menu', 'mill', 'oasis', 'raincity', 'stave', 'temple', 'workshop']); expect(scoreFor('testbed').id).toBe('cove'); expect(nights.map((s) => s.id).sort()).toEqual(['night-attic', 'night-cinders', 'night-dunes', 'night-fells', 'night-meadow', 'night-pines']); expect(scoreFor('night-fells')).toBe(NIGHTS.fells); });
  it.each(every.map((s) => [s.id, s] as const))('%s: every bar adds up and every form can be played', (_id, s) => {
    for (const [k, sec] of Object.entries(s.sections)) expect(() => parseSection(sec, s, k)).not.toThrow(); expect(s.accents).toHaveLength(s.bar);
    for (const f of Object.values(s.form)) for (const st of parseForm(f)) { expect(s.sections[st.sec], st.sec).toBeDefined(); for (const v of st.voices) { expect(s.leads[v.lead], v.lead).toBeDefined(); if (v.line) expect(s.sections[st.sec].lines?.[v.line], `${st.sec}=${v.line}`).toBeDefined(); } }
    const scale = scaleSet(pcOf(s.key), s.scale); for (const p of s.safe.split(' ')) expect(scale.has(pcOf(p)), `safe ${p}`).toBe(true);
  });
  it.each(every.map((s) => [s.id, s] as const))('%s: names nothing nobody plays, and plays nothing nobody has made', (_id, s) => {
    const used = new Set(Object.values(s.form).flatMap((f) => parseForm(f).flatMap((st) => st.voices.map((v) => v.lead)))); expect(Object.keys(s.leads).filter((k) => !used.has(k))).toEqual([]); const ids = s.parts.map((q) => q.id); expect(ids.filter((k, i) => ids.indexOf(k) !== i), 'two layers of one name would share one fader').toEqual([]);
    const insts = [...Object.values(s.leads).flatMap((l) => [l, ...(l.with ? [l.with] : [])]), ...s.parts, ...(s.sig ? [s.sig] : [])].flatMap((q) => ('inst' in q && q.inst ? [q.inst] : [])); for (const i of insts) expect(Object.keys(INST)).toContain(i);
  });
  it('a musical box is no longer among the instruments; who still asks for it hears crystal', () => {
    expect(Object.keys(INST)).not.toContain('mbox'); expect(Object.keys(INST)).not.toContain('toypiano'); expect(nameOf('mbox' as InstId)).toBe('crystal'); expect(INST['mbox' as InstId]).toBe(INST.crystal);
    for (const s of every) { const p = planFor(s), k = [...p.first, ...p.calm, ...p.rest]; expect(k.filter((x) => /mbox|toypiano|:tick:|:tock:|cabinet/.test(x)), s.id).toEqual([]); }
  });
  it('before every dawn the Hearth is remembered, at half the pace', () => { for (const s of nights) { expect(s.form.boss, s.id).toMatch(/\bZ:/); const z = parseSection(s.sections.Z, s, 'Z'), long = z.mel!.flat().filter((n) => n.dur >= s.bar * 0.5); expect(long.length, s.id).toBeGreaterThan(3); } });
  it('stings add up', () => { expect(() => parseSection(VICTORY, { bar: 6, key: 'd', scale: 'major' })).not.toThrow(); expect(() => parseSection(DAWN, { bar: 8, key: 'd', scale: 'major' })).not.toThrow(); for (const q of [DEFEAT, AFTER]) expect(() => parseSection(q, { bar: 6, key: 'd', scale: 'harmonic' })).not.toThrow(); });
  it.each(every.map((s) => [s.id, s] as const))('%s: strong notes of the tune sit in the harmony', (_id, s) => {
    let good = 0, n = 0; for (const [k, sec] of Object.entries(s.sections)) { const p = parseSection(sec, s, k); p.mel?.forEach((bar, i) => { for (const m of bar) { if (s.accents[Math.floor(m.t)] < 0.8 || m.dur < 2) continue; let c = p.ch[i][0]; for (const q of p.ch[i]) if (q.t <= m.t + 0.01) c = q; n++; if (c.pcs.includes(((m.midi % 12) + 12) % 12)) good++; } }); } expect(good / Math.max(1, n)).toBeGreaterThan(0.7);
  });
});

describe('bosses', () => {
  const kinds = Object.keys(BOSSES) as BossId[];
  it('each has a tune, and it can break into every island in that island\'s key', () => {
    expect([...kinds].sort()).toEqual(['centipede', 'dragon', 'hawkmoth', 'mouse', 'spider']); for (const k of kinds) for (const host of every) {
      if (host.id === 'menu') continue; const s = scoreById(`${k}@${host.id}`); expect(pcOf(s.key), s.id).toBe(pcOf(host.key)); const total = (g: number): number => { const a = new Arranger(s, 2); let t = 0; for (let i = 0; i < 48; i++) { const b = a.next(S('wave', g)), n = b.notes.length + b.hits.length; t += n; expect(n, `${s.id} bar ${i}`).toBeGreaterThan(0); for (const q of b.notes) { expect(q.midi, `${s.id} ${q.bus} ${q.inst}`).toBeGreaterThanOrEqual(INST[q.inst].lo - 5); expect(q.midi, `${s.id} ${q.bus} ${q.inst}`).toBeLessThanOrEqual(INST[q.inst].hi + 7); } } return t; };
      expect(total(1), `${s.id} grows`).toBeGreaterThan(total(0.35));
    }
  }, 90000); // some eighty scores of forty-eight bars: slow on a busy machine, not wrong
  it('five different tunes', () => { const tune = (k: BossId): string => { const p = parseSection(BOSSES[k].sections.A, BOSSES[k], 'A'); return p.mel!.flat().slice(0, 9).map((n) => n.midi).join(); }; expect(new Set(kinds.map(tune)).size).toBe(kinds.length); });
  it('the dragon only tries its tune before it is awake', () => {
    const s = scoreById('dragon@cove'), horn = (g: number): number => { const a = new Arranger(s, 3); let n = 0; for (let i = 0; i < 40; i++) n += a.next(S('wave', g)).notes.filter((q) => q.inst === 'horn').length; return n; }; const asleep = horn(0.4), awake = horn(0.9); expect(asleep).toBeGreaterThan(4); expect(awake).toBeGreaterThan(asleep * 1.3);
  });
});

describe('arranger', () => {
  it('a night plays in its own arena\'s key, and what is laid on top of it does too', async () => {
    for (const s of nights) { const a = new Arranger(s, 5), scale = scaleSet(pcOf(s.key), s.scale); let n = 0, out = 0; for (let i = 0; i < 48; i++) { const b = a.next(S('wave', 0.7)); if (b.tr !== a.transpose) continue; for (const q of b.notes) { n++; if (!scale.has(((q.midi % 12) + 12) % 12)) out++; } } expect(n, s.id).toBeGreaterThan(500); expect(out / n, `${s.id} strays`).toBeLessThan(0.08); }
    const d = desk(); d.music.setScene('night-pines'); await new Promise((r) => setTimeout(r, 10)); for (let i = 0; i < 40; i++) { d.clock.currentTime += 0.05; d.music.update(S('wave'), -1); } expect(d.music.tonic(60) % 12).toBe(pcOf('b')); const own = scaleSet(pcOf('b'), 'aeolian'); for (const m of d.music.safe(60, 9)) expect(own.has(m % 12)).toBe(true);
  });
  it('nothing comes round in less than a minute', () => {
    const long = (s: (typeof every)[number] | ReturnType<typeof bossScore>, m: Situation['mode']): number => parseForm(s.form[m]).reduce((t, st) => t + parseSection(s.sections[st.sec], s, st.sec).bars, 0) * s.bar * 30 / (s.bpm * (s.tempo?.[m as 'wave'] ?? 1));
    for (const s of every) for (const m of s.id === 'menu' ? ['build' as const] : ['build' as const, 'wave' as const, 'boss' as const]) { expect(long(s, m), `${s.id} ${m}`).toBeGreaterThan(60); } for (const k of Object.keys(BOSSES) as BossId[]) expect(long(BOSSES[k] as never, 'wave'), k).toBeGreaterThan(60);
  });
  it('a won fight is followed by the refrain', () => { const a = new Arranger(SCORES.cove, 1); a.next(S('wave')); a.next(S('wave')); a.refrain('wave'); expect(a.next(S('wave')).section[0]).toBe('H'); });
  it('is deterministic for a seed', () => { const run = (seed: number): string => { const a = new Arranger(SCORES.cove, seed); return JSON.stringify(Array.from({ length: 20 }, (_, i) => a.next(S(i < 8 ? 'build' : 'wave', 0.8)))); }; expect(run(4)).toBe(run(4)); expect(run(4)).not.toBe(run(5)); });
  it.each(every.map((s) => [s.id, s] as const))('%s: performs for minutes without a wrong note or an empty stretch', (_id, s) => {
    const a = new Arranger(s, 3); const modes: Situation[] = [...Array(40).fill(S('build', 0.2)), ...Array(60).fill(S('wave', 0.3)), ...Array(60).fill(S('wave', 1, 1)), ...Array(40).fill(S(s.id === 'menu' ? 'build' : 'boss', 1, 1)), ...Array(s.id === 'menu' ? 0 : 12).fill(S('draft'))]; let quiet = 0;
    for (const m of modes) {
      const b = a.next(m); expect(b.dur).toBeGreaterThan(0.6); expect(b.dur).toBeLessThan(6); quiet = b.notes.length ? 0 : quiet + 1; expect(quiet).toBeLessThan(6);
      for (const n of b.notes) { expect(Number.isFinite(n.t + n.dur + n.vel)).toBe(true); expect(n.t).toBeLessThan(b.dur + 0.35); expect(n.midi).toBeGreaterThanOrEqual(INST[n.inst].lo - 5); expect(n.midi).toBeLessThanOrEqual(INST[n.inst].hi + 5); expect(b.gains[n.bus]).toBeGreaterThan(0); }
      for (const h of b.hits) expect(PERC[h.perc]).toBeDefined();
    }
  });
  it('gets busier with the fight', () => { for (const s of every) { if (s.id === 'menu') continue; const count = (i: number): number => { const a = new Arranger(s, 1); let n = 0; for (let k = 0; k < 32; k++) { const b = a.next(S('wave', i)); n += b.notes.length + b.hits.length; } return n; }; expect(count(1), s.id).toBeGreaterThan(count(0.15) * 1.25); } });
  it('wings in the air put a layer on top, and only then', () => {
    const play = (s: (typeof every)[number], air: number, mode: Situation['mode'] = 'wave'): Set<string> => { const a = new Arranger(s, 7), got = new Set<string>(); for (let i = 0; i < 24; i++) { const b = a.next({ ...S(mode, 0.5), air }); for (const n of b.notes) if (n.bus === 'wings') { got.add(`n:${n.inst}:${n.midi}`); expect(n.midi, s.id).toBeGreaterThanOrEqual(72); } } return got; };
    for (const s of all) { const on = play(s, 1); if (s.id === 'menu') { expect(on.size).toBe(0); continue; } expect(play(s, 0).size, `${s.id} without`).toBe(0); expect(on.size, `${s.id} with`).toBeGreaterThan(3); expect(play(s, 0.5, 'draft').size).toBe(0); expect(play(s, 0.45, 'build').size, `${s.id} a rumour`).toBeGreaterThan(3); }
  });
  it('the temple\'s call has a tongue drum under it', () => { const s = SCORES.temple; expect(s.sig).toMatchObject({ with: { inst: 'tongue', oct: -12 } }); });
  it('plans what it will play', () => { const p = planFor(SCORES.mill); expect(p.first.length).toBeGreaterThan(4); expect(p.first.length).toBeLessThan(48); expect(new Set([...p.first, ...p.calm, ...p.rest]).size).toBe(p.first.length + p.calm.length + p.rest.length); expect([...p.first, ...p.calm, ...p.rest].filter((k) => k.startsWith('n:flute:')).length, 'what flyers bring is baked too').toBeGreaterThan(2); });
});

describe('sounds', () => {
  it.each(Object.keys(INST) as InstId[])('%s is in tune, at its level, and loops cleanly', (id) => {
    const m = INST[id], n = Math.round((m.lo + m.hi) / 2), s = renderNote(id, n, 48000); for (const c of s.ch) { expect(c.every(Number.isFinite)).toBe(true); expect(peak(c)).toBeLessThan(0.93); } expect(Math.abs(loudness(s.ch, s.sr, 0.3) - m.lufs)).toBeLessThan(2.5);
    if (id !== 'bubble') { const cents = 1200 * Math.log2(pitch(s.ch[0], s.sr, mtof(n)) / mtof(n)); expect(Math.abs(cents), `${cents.toFixed(1)} cents`).toBeLessThan(22); }
    if (m.hold) { expect(s.loop).toBeDefined(); const [a, b] = s.loop!.map((t) => Math.round(t * s.sr)), x = s.ch[0]; let step = 0; for (let i = a + 1; i < Math.min(b, a + 6000); i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); expect(Math.abs(x[a] - x[Math.min(x.length, b) - 1])).toBeLessThan(step * 2 + 1e-4); }
  });
  it('every effect and drum is finite, bounded, centred and at its written level', () => {
    const check = (name: string, s: { sr: number; ch: Float32Array[] }, lufs: number, win: number): void => { for (const c of s.ch) { let dc = 0, bad = 0; for (const v of c) { dc += v; if (!Number.isFinite(v)) bad++; } expect(bad, name).toBe(0); expect(peak(c), name).toBeLessThan(0.97); expect(Math.abs(dc / c.length), name).toBeLessThan(0.02); } expect(Math.abs(loudness(s.ch, s.sr, win) - lufs), name).toBeLessThan(3.5); };
    for (const [id, s] of Object.entries(SFX)) check(id, renderSfx(id, 0, SR), s.lufs, s.loop ? 0.8 : s.win ?? 0.2); for (const id of Object.keys(PERC) as PercId[]) expect(peak(renderPerc(id, 0, SR).ch[0]), id).toBeLessThan(0.97);
  }, 120000);
  it('the same amount of room is as loud in every room, and beds close their loop', () => {
    // what comes back of pink noise between 100 Hz and 5 kHz, which is where the music is
    const back = ['i:sky', 'i:hall', 'i:outdoors'].map((k) => { const s = renderKey(k, SR), N = 1 << 16; let e = 0, w = 0; for (const c of s.ch) { const re = new Float64Array(N), im = new Float64Array(N); re.set(c.subarray(0, N)); fft(re, im); for (let i = Math.ceil(100 * N / SR); i < 5000 * N / SR; i++) { e += (re[i] ** 2 + im[i] ** 2) / i; w += 1 / i; } } return 10 * Math.log10(e / w); });
    expect(Math.max(...back) - Math.min(...back), back.map((v) => v.toFixed(1)).join()).toBeLessThan(1.2); const b = renderKey('b:crickets', SR); expect(b.loop).toBeDefined();
  }, 60000);
  it('crystal: level in the middle, nothing that whistles, gone within a second and a half, and it does not vanish on one loudspeaker', () => {
    const lufs: number[] = []; for (const m of [74, 77, 81, 96]) {
      const s = renderNote('crystal', m, 48000), [a, b] = s.ch; expect(a.length / s.sr).toBeLessThan(1.5); if (m < 90) lufs.push(loudness(s.ch, s.sr, 0.3)); const N = 1 << 15, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < Math.min(N, a.length); i++) re[i] = a[i]; fft(re, im); let hi = 0, sum = 0; for (let k = 1; k < N / 2; k++) { const p = re[k] ** 2 + im[k] ** 2; sum += p; if (k * s.sr / N > 9000) hi += p; } expect(10 * Math.log10(hi / sum + 1e-12), `${m} over 9 kHz`).toBeLessThan(-36);
      for (let t = 0.02; t < 0.6; t += 0.02) { const i = Math.round(t * s.sr); let mono = 0, both = 0; for (let j = i; j < i + 600; j++) { mono += (a[j] + b[j]) ** 2 / 4; both += (a[j] ** 2 + b[j] ** 2) / 2; } expect(mono / both, `${m} at ${t.toFixed(2)} s`).toBeGreaterThan(0.6); }
    } expect(Math.max(...lufs) - Math.min(...lufs)).toBeLessThan(1.5);
  });
  it('a scene fits into the memory the old one had, and one megabyte more', () => {
    for (const [id, was] of [['menu', 46.9], ['forge', 49.8], ['night-attic', 37.9]] as const) { const s = every.find((q) => q.id === id)!, p = planFor(s), a = airOf(s.id), keys = new Set([...p.first, ...p.calm, ...p.rest, `i:${s.room}`, ...a.beds.map((b) => `b:${b.id}`), ...a.shots.flatMap((q) => Array.from({ length: shotVariants(q.id) }, (_, v) => `a:${q.id}:${v}`))]); let bytes = 0; for (const k of keys) for (const c of renderKey(k, 48000).ch) bytes += c.length * 4; expect(bytes / 1e6, id).toBeLessThan(was + 1); }
  }, 120000);
  it('there is no room with a floor and a clock in it any more', () => { for (const k of ['room', 'floorboard', 'clock_strike', 'scratch']) expect([...BED_IDS, ...SHOT_IDS]).not.toContain(k); for (const k of ['falls']) expect(BED_IDS).toContain(k); for (const k of ['crystal_hum', 'drake_far']) expect(shotVariants(k)).toBeGreaterThan(1); });
  it('every island breathes', () => { for (const s of every) { const a = airOf(s.id); expect(a.beds.length).toBeGreaterThan(0); for (const b of a.beds) expect(BED_IDS).toContain(b.id); for (const x of a.shots) expect(SHOT_IDS).toContain(x.id); } });
});

/* A sound that begins or ends in the middle of its wave is a click, and a hundred of them an hour is a broken loudspeaker. tools/audio-clicks.mjs asks the same of whole mixes. */
describe('clicks', () => {
  const LOUD = { floor: 0.005, ratio: 10 };
  it('the detector finds a jump, a spike and a gap in music, and nothing in music alone', () => {
    const n = 96000, x = new Float32Array(n); [['strings', 62, 0], ['steel', 57, 0.2], ['flute', 74, 0.5]].forEach(([i, m, t]) => { const s = renderNote(i as InstId, m as number, 48000), at = (t as number) * 48000; const len = s.ch[0].length, up = 48000 / s.sr; for (let k = 0; at + k < n; k++) { const p = k / up, i = Math.floor(p), v = (j: number): number => (s.loop ? s.ch[0][j < len - 1 ? j : Math.round(s.loop[0] * s.sr) + (j - len + 1) % (len - 1 - Math.round(s.loop[0] * s.sr))] : s.ch[0][j] ?? 0); x[at + k] += (v(i) + (v(i + 1) - v(i)) * (p - i)) * 0.6 * Math.min(1, k / 2400, (n - at - k) / 2400); } }); const ground = clicks(x, 48000, LOUD).length; expect(ground).toBe(0);
    for (let t = 0.6; t < 1.7; t += 0.09) { const i = Math.round(t * 48000); for (const plant of [(y: Float32Array): void => { y[i] += 0.05; }, (y: Float32Array): void => { for (let k = 0; k < 900; k++) y[i + k] += 0.05 * (1 - k / 900); }]) { const y = x.slice(); plant(y); expect(clicks(y, 48000, LOUD).some((q) => Math.abs(q.at - i) < 4), `${t}`).toBe(true); } }
    const y = x.slice(), g = y.findIndex((v, i) => i > 60000 && Math.abs(v) > 0.05); y.fill(0, g, g + 500); expect(clicks(y, 48000, LOUD).length).toBeGreaterThan(0);
  });
  it('no baked sound has one', () => {
    const keys = [...(Object.keys(INST) as InstId[]).flatMap((id) => [INST[id].lo, INST[id].hi].map((m) => `n:${id}:${m}`)), ...Object.keys(PERC).map((id) => `p:${id}:0`), ...Object.keys(SFX).map((id) => `s:${id}:0`), ...BED_IDS.map((id) => `b:${id}`), ...SHOT_IDS.map((id) => `a:${id}:0`)];
    for (const k of keys) { const s = renderKey(k, 32000), held = !!s.loop && s.loop[0] > 0; for (const c of s.ch) { const x = held ? c.subarray(0, Math.round(s.loop![1] * s.sr)) : c, found = clicks(x, s.sr, { ...LOUD, loop: !!s.loop && !held }).filter((q) => !held || q.at < x.length - 8); expect(found.filter((q) => (q.at > 0.001 * s.sr ? q.size > 0.015 : q.size > 0.03)).map((q) => `${(q.at / s.sr * 1000).toFixed(1)} ms ${q.size.toFixed(3)}`), k).toEqual([]); expect(found.length, k).toBeLessThan(13); } }
  }, 240000);
  it('no note is let go of while it still rings', () => {
    // the real envelope, followed by hand
    type Ev = [string, number, number, number]; const seen: { gain: Ev[]; stop: number; start: number; loop: boolean }[] = []; const at = (ev: Ev[], t: number): number => { let v = 1, t0 = 0, target = 0, tau = 0, from: [number, number] | null = null; const go = (u: number): number => (tau ? target + (v - target) * Math.exp(-(u - t0) / tau) : v); const E = [...ev].sort((a, b) => a[2] - b[2]); for (let i = 0; i < E.length; i++) { const [k, a, b, c] = E[i]; if (k === 'ramp') { if (t < b && from) return from[1] + (a - from[1]) * (t - from[0]) / (b - from[0]); if (t >= b) { v = a; t0 = b; tau = 0; from = [b, a]; } continue; } if (b > t) break; if (k === 'set') { v = a; t0 = b; tau = 0; from = [b, a]; } else { v = go(b); t0 = b; target = a; tau = c; } } return go(t); };
    const make = (): BaseAudioContext => { let cur: { gain: Ev[]; stop: number; start: number; loop: boolean } | null = null; const dull = (): Record<string, unknown> => { const p = { value: 1, setValueAtTime: () => undefined, linearRampToValueAtTime: () => undefined, setTargetAtTime: () => undefined, cancelScheduledValues: () => undefined }; return { gain: p, pan: { ...p }, frequency: { ...p }, Q: { ...p }, playbackRate: { ...p }, threshold: { ...p }, knee: { ...p }, ratio: { ...p }, attack: { ...p }, release: { ...p }, connect: (n: unknown) => n, disconnect: () => undefined }; };
      return new Proxy({}, { get: (_, k) => k === 'currentTime' ? 1 : k === 'sampleRate' ? 48000 : k === 'destination' ? dull() : k === 'createBufferSource' ? () => { cur = { gain: [], stop: Infinity, start: 0, loop: false }; const c = cur; seen.push(c); return { ...dull(), set loop(v: boolean) { c.loop = v; }, start: (t: number) => { c.start = t; }, stop: (t: number) => { c.stop = t; } }; } : k === 'createGain' ? () => { const c = cur; cur = null; return !c ? dull() : { ...dull(), gain: { set value(v: number) { c.gain.push(['set', v, 0, 0]); }, setValueAtTime: (v: number, t: number) => c.gain.push(['set', v, t, 0]), linearRampToValueAtTime: (v: number, t: number) => c.gain.push(['ramp', v, t, 0]), setTargetAtTime: (v: number, t: number, tau: number) => c.gain.push(['to', v, t, tau]) } }; } : dull }) as unknown as BaseAudioContext; };
    const D = 2.2, b = { buf: { duration: D, sampleRate: 48000 }, loop: [0.6, 2.1] }, mix = new Mix(make(), { note: () => ({ b, rate: 1 }), get: () => null, want: () => undefined, ready: () => Promise.resolve() } as unknown as Bank); let n = 0;
    for (const id of Object.keys(INST) as InstId[]) for (let dur = 0.05; dur < 2.4; dur += 0.0371) for (const [vel, loud] of [[0.9, 0.8], [0.35, 0.5], [0.12, 0.2]]) { seen.length = 0; mix.note({} as AudioNode, id, 60, 2, dur, vel, 0, loud); const s = seen[0]; if (!s || s.stop - s.start >= D && !s.loop) continue; n++; expect(at(s.gain, s.stop), `${id} ${dur.toFixed(3)} s, ${vel}`).toBeLessThan(0.012); } expect(n).toBeGreaterThan(500);
  });
});

/** just enough of a sound card to notice when somebody plays into thin air */
function desk(): { mix: Mix; music: Music; fx: Effects; heard: string[]; clock: { currentTime: number } } {
  const heard: string[] = []; const param = (): object => ({ value: 1, setValueAtTime: num, linearRampToValueAtTime: num, setTargetAtTime: num, cancelScheduledValues: num }); const num = (...a: number[]): void => { for (const v of a) if (!Number.isFinite(v)) throw new Error('not a number on the desk'); };
  const node = (): object => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (n: unknown) => n, disconnect: () => undefined, start: num, stop: num }); const clock = { currentTime: 1 };
  const ctx = new Proxy(clock, { get: (t, k) => (k === 'currentTime' ? t.currentTime : k === 'sampleRate' ? 48000 : k === 'destination' ? node() : () => node()) }) as unknown as BaseAudioContext; const b = { buf: { duration: 1, sampleRate: 48000 } };
  const bank = { get: (k: string) => { heard.push(k); return b; }, want: () => undefined, note: (i: string, m: number) => { num(m); heard.push(`n:${i}`); return { b, rate: 1 }; }, plan: () => Promise.resolve({ first: [], calm: [], rest: [] }), ready: () => Promise.resolve(), cancel: () => undefined, prune: () => undefined } as unknown as Bank; const mix = new Mix(ctx, bank), music = new Music(mix, bank); return { mix, music, fx: new Effects(mix, bank, music), heard, clock };
}

describe('events', () => {
  const state = (over: object = {}): GameState => ({ towers: [{ id: 1, plot: 0, x: 1, z: 1, type: 'watch', level: 2, branch: '', jam: '', beams: [] }], enemies: [], heroes: [{ id: 0, hero: 'linnea', x: 0, z: 0, charms: [] as string[] }], soldiers: [], zones: [], plots: [{ poured: 1, cost: 4 }], gates: [], mechs: [], speed: 1, lampHp: 50, lampMaxHp: 100, wave: 2, waves: 12, phase: 'wave', stats: {}, ...over }) as unknown as GameState;
  const sfx = (heard: string[]): string[] => heard.filter((k) => k.startsWith('s:')).map((k) => k.split(':')[1]);
  it('every new thing that can happen has a voice', () => {
    const E: [SimEvent, string][] = [[{ e: 'steal', id: 5, x: 0, z: 0, value: 9 }, 'thief_grab'], [{ e: 'escaped', id: 5, x: 0, z: 0, value: 9 }, 'thief_gone'], [{ e: 'free', tower: 1, by: 0 }, 'unjam'], [{ e: 'lampup', level: 3, by: 0 }, 'lamp_up'], [{ e: 'flare', x: 0, z: 0, r: 9 }, 'lamp_flare'], [{ e: 'ember', x: 0, z: 0 }, 'lamp_ember'], [{ e: 'pickup', kind: 'oil', x: 0, z: 0, value: 1, by: 0 }, 'oil_drop'], [{ e: 'pour', plot: -1, by: 0 }, 'coin_slot'], [{ e: 'boss', id: 7, type: 'mouse' }, 'boss_mouse'], [{ e: 'entrance', id: 7, type: 'mouse', gate: 0, x: 0, z: 0, dir: 0, dur: 4 }, 'boss_stir'], [{ e: 'cast', by: 0, hero: 'naal', slot: 'r', rank: 2, form: 0, x: 0, z: 0, tx: 0, tz: 0, dir: 0, again: false }, 'cutin'], ...(['glue', 'web', 'sting', 'dust', 'knock'] as const).map((kind) => [{ e: 'jam', tower: 1, dur: 4, kind }, `jam_${kind}`] as [SimEvent, string])];
    for (const [e, want] of E) { const d = desk(); d.fx.onEvents([e], state(), [0]); expect(sfx(d.heard), e.e).toContain(want); }
  });
  it('a thief that is felled with the loot rains coins; one without does not', () => { const d = desk(), die = (id: number): SimEvent => ({ e: 'die', id, type: 'ant', x: 0, z: 0, scale: 1 }) as SimEvent; d.fx.onEvents([die(3)], state(), [0]); expect(sfx(d.heard)).not.toContain('coin_rain'); d.fx.onEvents([{ e: 'steal', id: 4, x: 0, z: 0, value: 9 }, die(4)], state(), [0]); expect(sfx(d.heard)).toContain('coin_rain'); });
  it('gates open in their own material and in time', async () => { const d = desk(); d.fx.prepare('aurora'); for (let i = 0; i < 40 && !sfx(d.heard).includes('gate_ice'); i++) /* the island is being fetched, and the machine may be busy */ { await new Promise((r) => setTimeout(r, 100)); d.clock.currentTime += 5; d.fx.onEvents([{ e: 'gate', gate: 0, type: 'beetle', n: 5, dur: 2 }], state({ gates: [{ boss: false }] }), [0]); } expect(sfx(d.heard)).toContain('gate_ice'); for (const s of [...GROUND_STYLES, ...AIR_STYLES]) expect(SFX[GATE[s][0]], s).toBeDefined(); });
  it('every evolution of an ability adds something to it', () => { for (const [id, c] of Object.entries(CHARMS)) if (c.evo) { expect(EVO[id], id).toBeDefined(); for (const [k] of EVO[id]) expect(SFX[k], k).toBeDefined(); const d = desk(); d.fx.onEvents([{ e: 'cast', by: 0, hero: c.heroes![0] as HeroId, slot: c.evo === 'r' ? 'r' : 'a', rank: 2, form: 0, x: 0, z: 0, tx: 0, tz: 0, dir: 0, again: false }], state({ heroes: [{ id: 0, charms: [id] }] }), [0]); expect(sfx(d.heard), id).toContain(EVO[id][0][0]); } });
  it('nobody hurts a hero, so nothing sounds like it', () => { for (const k of ['hero_hit', 'hero_down', 'revive']) expect(SFX[k]).toBeUndefined(); });
  it('a boss takes over the music with its first step and gives it back', async () => {
    const d = desk(); d.music.setScene('cove'); await new Promise((r) => setTimeout(r, 10)); const go = (secs: number, mode: Situation['mode'], gone: number): string[] => { d.heard.length = 0; for (let i = 0; i < secs * 20; i++) { d.clock.currentTime += 0.05; d.music.update(S(mode, 0.5), gone); } return d.heard; };
    expect(go(6, 'wave', -1).some((k) => k.startsWith('n:'))).toBe(true); d.music.entrance('spider', 4); await new Promise((r) => setTimeout(r, 10)); const hush = new Set(go(2.6, 'boss', 0).filter((k) => k.startsWith('n:'))); for (const k of hush) expect(['n:bowbass', 'n:strings', 'n:horn'], 'only the breath').toContain(k); expect(go(9, 'boss', 0.4).some((k) => k === 'n:pizz' || k === 'n:shami')).toBe(true); expect(go(8, 'wave', -1).length).toBeGreaterThan(10); d.music.victory(); expect(go(4, 'wave', -1)).toContain('n:ens'); d.music.setScene('mill'); expect(d.heard.length).toBeGreaterThan(0); expect(go(3, 'build', -1).filter((k) => k === 'n:crystal')).toEqual([]);
  });
});

describe('a night', () => {
  const foe = (i: number, over: object = {}): object => ({ id: i, type: 'beetle', x: (i % 20) - 10, z: Math.floor(i / 20) - 10, dir: 0, alt: 0, hp: 10, maxHp: 10, scale: 1, flags: 0, speed: 2, act: '', ...over }), hero = { id: 0, hero: 'saga', x: 0, z: 0, hp: 80, maxHp: 100, state: 'alive', dashT: 0 };
  const night = (over: object = {}): SwarmState => ({ stage: 'dunes', time: 400, dawn: 900, day: 0.45, phase: 'play', mode: 'night', event: '', eventT: 0, bosses: [], foes: Array.from({ length: 400 }, (_, i) => foe(i)), heroes: [hero, { ...hero, id: 1, hero: 'rune', x: 6 }], areas: [], shots: [], helpers: [], chest: null, ...over }) as unknown as SwarmState;
  const table = (): ReturnType<typeof desk> & { night: Night } => { const d = desk(); d.fx.cap = NIGHT_VOICES; const n = new Night(d.mix, { want: () => undefined } as unknown as Bank, d.music, d.fx); n.prepare('dunes'); d.heard.length = 0; return { ...d, night: n }; }, sfx = (h: string[]): string[] => h.filter((k) => !k.startsWith('s:loop'));
  const E = [...WEAPON_IDS.map((weapon): SwarmEvent => ({ e: 'fire', by: 0, weapon, evolved: false, x: 0, z: 0, dir: 0, r: 2, arc: 0, step: 0 })), { e: 'fire', by: 0, weapon: 'opener', evolved: true, x: 0, z: 0, dir: 0, r: 2, arc: 0, step: 3 }, { e: 'boom', by: 0, src: 'mortar', evolved: true, x: 0, z: 0, r: 2 }, { e: 'chain', by: 0, pts: [[0, 0], [1, 1]], evolved: false }, { e: 'drop', id: 1, kind: 'chest', x: 0, z: 0 }, ...(['glim1', 'glim3', 'coin', 'purse', 'jam', 'magnet', 'firework', 'bell', 'sugar'] as const).map((kind): SwarmEvent => ({ e: 'pickup', kind, x: 0, z: 0, value: 1, by: 0 })), { e: 'level', level: 5 }, { e: 'draft', seq: 1 }, { e: 'pick', by: 0, choice: { kind: 'weapon', id: 'globe', level: 1, rarity: 0 } }, { e: 'evolve', by: 0, weapon: 'globe' }, { e: 'evolve', by: 1, weapon: 'globe' }, { e: 'chest', by: 0, n: 5, x: 0, z: 0 }, { e: 'hurt', by: 0, dmg: 9, x: 0, z: 0, from: 1 }, { e: 'heal', by: 0, v: 9 }, { e: 'shieldhit', by: 0 }, { e: 'down', by: 0, x: 0, z: 0 }, { e: 'up', by: 0, who: 1, x: 0, z: 0 }, { e: 'out', by: 1 }, { e: 'dash', by: 0, x: 0, z: 0, dir: 0 }, ...(['linnea', 'tinn', 'flint', 'naal', 'saga', 'rune'] as const).map((h): SwarmEvent => ({ e: 'ult', by: 0, hero: h, x: 0, z: 0, dir: 0 })), { e: 'relicfx', by: 0, id: 'x', x: 0, z: 0, r: 1 }, { e: 'buff', by: 0, id: 'giant', dur: 9 }, { e: 'crate', id: 1, kind: 'urn', x: 0, z: 0 }, ...(['start', 'lit', 'lost', 'used'] as const).map((what): SwarmEvent => ({ e: 'shrine', id: 1, kind: 'lamp', what }) as SwarmEvent), ...(['rush', 'ring', 'thief', 'cloud', 'eclipse', 'hunt', 'rain', 'siege', 'calm'] as const).map((id): SwarmEvent => ({ e: 'event', id, dur: 9, x: 0, z: 0, dir: 0 })), { e: 'eventend', id: 'siege', won: true }, { e: 'eventend', id: 'siege', won: false }, ...(['boss', 'elite', 'dawn', 'dark'] as const).map((what): SwarmEvent => ({ e: 'warn', what, type: what === 'boss' ? 'mouse' : '', dur: 4 })), { e: 'boss', id: 3, type: 'mouse', x: 0, z: 0 }, { e: 'bossdown', id: 3, type: 'mouse', x: 0, z: 0 }, { e: 'act', id: 3, act: 'charge', x: 0, z: 0, dur: 1 }, { e: 'tell', id: 3, x: 0, z: 0, r: 2, dir: 0, len: 0, dur: 1 }, { e: 'burst', what: 'foe', x: 0, z: 0, r: 2 }, ...([['opener', 3], ['musket', 1], ['globe', 2], ['cuckoo', 9], ['buttons', 1]] as const).map(([weapon, step]) => ({ e: 'fire', by: 0, weapon, evolved: false, x: 0, z: 0, dir: 0, r: 2, arc: 0, step })), ...['hay', 'bell', 'gust', 'sandwall', 'train', 'geyser'].map((what): SwarmEvent => ({ e: 'arena', what, x: 0, z: 0, r: 2, dur: 3 })), { e: 'phase', phase: 'victory' }, { e: 'phase', phase: 'defeat' }, { e: 'ping', by: 0, x: 0, z: 0, kind: 1 }, { e: 'denied', by: 0, why: 'gold' }] as SwarmEvent[];
  it('every weapon and every thing that happens has a voice, and what is played has been baked', () => {
    const all = new Set(['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'].flatMap((s) => Night.needs(s as never))); for (const s of [...Object.values(FIRE), ...Object.values(BOOM)]) if (s) expect(SFX[s[0]], s[0]).toBeDefined();
    for (const e of E) { const d = table(); d.night.events([e], night(), 0); d.clock.currentTime += 1; d.night.events([], night(), 0); d.night.update(night(), 0.02, 0); const h = sfx(d.heard); expect(h.length, JSON.stringify(e)).toBeGreaterThan(0); for (const k of h) if (k.startsWith('s:')) expect(all.has(k.split(':')[1]), `${k} is baked for a night`).toBe(true); }
  });
  it('four hundred pests, four figures and a sky full of shots stay within their voices, and one hears one\'s own', () => {
    const d = table(), s = night({ bosses: [3], areas: [{ kind: 'fire', x: 1, z: 1 }] }), was = d.fx.play.bind(d.fx); let most = 0, mine = 0, n = 0; d.fx.play = (id, o) => { const ok = was(id, o); if (ok) n++; if (ok && id === 'sw_hurt') mine++; return ok; }; const r = (): number => Math.random() * 24 - 12; for (let f = 0; f < 600; f++) {
      d.clock.currentTime += 1 / 60; const ev: SwarmEvent[] = []; for (let i = 0; i < 24; i++) ev.push({ e: 'hit', id: i, x: r(), z: r(), dmg: 5, crit: i % 5 === 0, src: WEAPON_IDS[(f + i) % 22], n: 1 }); for (let i = 0; i < 6; i++) ev.push({ e: 'die', id: i, type: i % 2 ? 'ant' : 'dustbunny', x: r(), z: r(), dir: 0, scale: 1, flags: 0, by: 0, src: 'longbow' }, { e: 'pickup', kind: 'glim1', x: 0, z: 0, value: 1, by: 0 }, { e: 'fire', by: i % 4, weapon: WEAPON_IDS[(f + i) % 22], evolved: false, x: r(), z: r(), dir: 0, r: 2, arc: 1, step: i }); if (f % 60 === 0) ev.push({ e: 'hurt', by: 0, dmg: 9, x: 0, z: 0, from: 1 });
      d.night.events(ev, s, 0); d.night.update(s, 1 / 60, 0); most = Math.max(most, d.fx.busy);
    } expect(most).toBeGreaterThan(12); expect(most).toBeLessThanOrEqual(NIGHT_VOICES); expect(mine, 'every blow that lands on me is heard').toBe(10); expect(n / 10, 'new sounds a second').toBeLessThan(60);
  });
  it('glimmers climb, and begin again after a pause', () => {
    const d = table(), up: number[] = [], was = d.fx.tone.bind(d.fx); d.fx.tone = (inst, m, ...rest) => { if (inst === 'button') up.push(m); was(inst, m, ...rest); }; const s = night(), one = (): void => { d.night.events([{ e: 'pickup', kind: 'glim1', x: 0, z: 0, value: 1, by: 0 }], s, 0); }; for (let i = 0; i < 8; i++) { one(); d.clock.currentTime += 0.12; } expect(up).toHaveLength(8); for (let i = 1; i < 8; i++) expect(up[i]).toBeGreaterThan(up[i - 1]); d.clock.currentTime += 1.5; one(); expect(up[8]).toBe(up[0]);
    const n = up.length; for (let i = 0; i < 60; i++) { for (let k = 0; k < 5; k++) one(); d.clock.currentTime += 1 / 60; } expect(up.length - n).toBeLessThan(18);
  });
  it('the band grows with the minutes and the crowd, runs before dawn and rests when it is calm', () => {
    const at = (over: object): { mode: string; intensity: number } => { const d = table(), s = night(over); for (let i = 0; i < 900; i++) d.night.update(s, 0.05, 0); return d.night.sit; }, few = Array.from({ length: 12 }, (_, i) => foe(i)); const dusk = at({ time: 10, foes: few }), early = at({ time: 90, foes: few }), deep = at({ time: 500 }), late = at({ time: 840 }), calm = at({ time: 500, event: 'calm', eventT: 9, foes: few });
    expect(dusk.mode).toBe('build'); expect(early.mode).toBe('wave'); expect(early.intensity).toBeGreaterThan(dusk.intensity); expect(deep.intensity).toBeGreaterThan(early.intensity + 0.25); expect(late.mode).toBe('boss'); expect(late.intensity).toBeGreaterThan(deep.intensity); expect(calm.intensity).toBeLessThan(deep.intensity - 0.2);
  });
});

describe('engine', () => {
  it('does nothing, quietly, without a sound card', async () => {
    const e = new AudioEngine(); e.setVolumes({ master: 0.5 }); e.setScene('cove'); e.setListener(1, 2, 40, 0); e.ui('press'); e.ui('nonsense'); e.onEvents([{ e: 'wave', wave: 1, boss: null }], {} as GameState, [0]); e.update(null, 0.016); e.muted = true; await expect(e.init()).resolves.toBeUndefined(); expect(e.mix).toBeNull(); expect(audio).toBeInstanceOf(AudioEngine);
  });
  it('every mechanism on every island has a voice of its own', async () => { for (const id of LEVEL_ORDER) { const d = await loadDef(id); for (const m of d.mechs) expect(mechCue(m.id, id), `${id}: ${m.id}`).toBe(m.id.replace(/\d+$/, '')); } }, 60000);
  const foe = (type: string, over: object = {}): object => ({ id: 1, type, flags: 0, hp: 10, maxHp: 10, ...over }), game = (over: object = {}): GameState => ({ towers: [], enemies: [], heroes: [], soldiers: [], zones: [], plots: [], gates: [], mechs: [], nextWave: [], speed: 1, time: 100, day: 0.3, lampHp: 20, lampMaxHp: 20, wave: 2, waves: 16, phase: 'wave', bossId: 0, draft: null, stats: {}, ...over }) as unknown as GameState;
  const hear = (...steps: [GameState, number][]): { s: Situation; e: AudioEngine; falls: boolean[] } => { const d = desk(), e = new AudioEngine(), falls: boolean[] = []; Object.assign(e, { ctx: {}, mix: d.mix, music: d.music, fx: d.fx, air: { update: () => undefined, brace: () => undefined, setScene: () => undefined, fall: (on: boolean) => { falls.push(on); } }, scene: 'cove' }); for (const [s, secs] of steps) for (let i = 0; i < secs * 30; i++) { d.clock.currentTime += 1 / 30; e.update(s, 1 / 30); } return { s: e.situation, e, falls }; };
  it('hears wings: one is enough, six are all, and the next wave is a rumour', () => {
    const on = (g: GameState, secs = 6): number => hear([g, secs]).s.air ?? 0, moth = foe('moth'); expect(on(game({ enemies: [foe('beetle')] }))).toBe(0); const one = on(game({ enemies: [moth] })); expect(one).toBeGreaterThan(0.6); expect(on(game({ enemies: Array(8).fill(moth) }))).toBeGreaterThan(one + 0.2); expect(on(game({ enemies: [foe('moth', { flags: EF.INSIDE })] })), 'still behind its gate').toBe(0);
    expect(on(game({ phase: 'build', nextWave: [{ enemy: 'moth', count: 5 }] }))).toBeCloseTo(0.45, 1); expect(on(game({ phase: 'build', nextWave: [{ enemy: 'ant', count: 5 }] }))).toBe(0); expect(hear([game({ enemies: [moth] }), 6], [game(), 12]).s.air).toBe(0);
  });
  it('crowned ones and the last wave are worth more than their number', () => {
    const at = (over: object): number => hear([game(over), 12]).s.intensity, plain = at({ enemies: [foe('ant')] }); expect(at({ enemies: [foe('ant', { flags: EF.ELITE })] })).toBeGreaterThan(plain + 0.05); expect(at({ enemies: [foe('ant')], wave: 16 })).toBeGreaterThanOrEqual(0.54); expect(at({ enemies: [foe('ant')], wave: 4, waves: 4 })).toBeGreaterThanOrEqual(0.54); expect(at({ enemies: [], phase: 'build' })).toBeLessThan(0.2);
  });
  it('when the Hearth is out the island falls, once; a new scene stands again', () => { const q = hear([game(), 1], [game({ phase: 'defeat', lampHp: 0 }), 2]); expect(q.falls).toEqual([true]); q.e.setScene('mill'); expect(q.falls.at(-1)).toBe(false); });
  it('falling: the wind comes up, everything else steps back; and a whale that swims past sings when it does', async () => {
    const live: { key: string; to: number }[] = [], played: string[] = [], num = (): void => undefined, clock = { currentTime: 1 }; let key = '';
    const node = (own?: { key: string; to: number }): object => ({ gain: { value: 0, setValueAtTime: num, linearRampToValueAtTime: num, cancelScheduledValues: num, setTargetAtTime: (v: number) => { if (own) own.to = v; } }, pan: { value: 0 }, connect: (n: unknown) => n, disconnect: num, start: num, stop: num });
    const ctx = new Proxy(clock, { get: (t, k) => (k === 'currentTime' ? t.currentTime : () => { const own = { key, to: 0 }; if (k === 'createGain' && key.startsWith('b:')) live.push(own); return node(own); }) }), mix = { ctx, get now() { return clock.currentTime; }, amb: node(), ambSend: node(), variant: () => 0, shot: () => { played.push(key); return {}; } } as unknown as Mix;
    const a = new Ambience(mix, { want: num, cancel: num, ready: () => Promise.resolve(), get: (k: string) => { key = k; return { buf: { duration: 4 } }; } } as unknown as Bank); const run = (from: number, to: number): void => { for (let t = from; t < to; t += 0.1) { clock.currentTime += 0.1; a.update(0, 46, 0.1, t); } }, at = (k: string): number => live.find((l) => l.key === k)!.to;
    a.setScene('mill'); await new Promise((r) => setTimeout(r, 5)); run(0, 2); const wind = at('b:wind'), falls = at('b:falls'); expect(falls).toBeCloseTo(0.2, 2); a.fall(true); run(2, 3); expect(20 * Math.log10(at('b:wind') / wind)).toBeGreaterThan(5.9); expect(20 * Math.log10(at('b:falls') / falls)).toBeCloseTo(-12, 0); played.length = 0; run(3, 300); expect(played, 'nothing calls while it falls').toEqual([]); a.fall(false); run(300, 301); expect(at('b:falls')).toBeCloseTo(falls, 3);
    live.length = 0; a.setScene('garden'); await new Promise((r) => setTimeout(r, 5)); run(0, 1); expect(live.some((l) => l.key === 'b:wind' && l.to > 0.2)).toBe(false); a.fall(true); await new Promise((r) => setTimeout(r, 5)); run(1, 2); expect(at('b:wind'), 'an island without wind gets one to fall through').toBeGreaterThan(0.4); a.setScene('aquarium'); await new Promise((r) => setTimeout(r, 5)); played.length = 0; const sung = (from: number, to: number): number => { const n = played.filter((k) => k.startsWith('a:whale')).length; run(from, to); return played.filter((k) => k.startsWith('a:whale')).length - n; };
    expect(sung(500, 585)).toBe(1); expect(sung(585, 700)).toBe(1); expect(sung(700, 790)).toBe(0);
  });
  it('knows day from night', () => { expect(nightAt(0.2)).toBe(0); expect(nightAt(0.85)).toBeGreaterThan(0.95); expect(nightAt(1)).toBe(0); });
});
