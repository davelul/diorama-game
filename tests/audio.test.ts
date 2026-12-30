import { describe, expect, it } from 'vitest';
import { audio, AudioEngine, nightAt } from '@/audio';
import { airOf } from '@/audio/ambience';
import { Arranger, parseForm, parseSection, type Situation } from '@/audio/arranger';
import { fft, loudness, mtof, peak } from '@/audio/dsp/core';
import { BED_IDS, SHOT_IDS } from '@/audio/dsp/ambience';
import { INST, renderNote, type InstId } from '@/audio/dsp/instruments';
import { PERC, renderPerc, type PercId } from '@/audio/dsp/perc';
import { renderKey } from '@/audio/dsp/render';
import { renderSfx, SFX } from '@/audio/dsp/sfx';
import { mechCue } from '@/audio/effects';
import { planFor } from '@/audio/plan';
import { DEFEAT, SCORES, scoreFor, VICTORY } from '@/audio/scores';
import { pcOf, scaleSet } from '@/audio/theory';
import { LEVEL_ORDER, loadDef } from '@/levels';
import type { GameState } from '@/sim/types';

const SR = 24000; const all = Object.values(SCORES); const S = (mode: Situation['mode'], intensity = 0.5, night = 0): Situation => ({ mode, intensity, night });
/** strongest partial near `f`, by parabolic interpolation of the spectrum */
function pitch(x: Float32Array, sr: number, f: number): number { const N = 1 << 16, re = new Float64Array(N), im = new Float64Array(N); const n = Math.min(N, x.length); for (let i = 0; i < n; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); fft(re, im); const P = (k: number): number => Math.log(re[k] ** 2 + im[k] ** 2 + 1e-20); let b = 0, v = -1e9; for (let k = Math.floor((f * 0.95 * N) / sr); k <= Math.ceil((f * 1.05 * N) / sr); k++) if (P(k) > v) { v = P(k); b = k; } const a = P(b - 1), c = P(b + 1); return ((b + (0.5 * (a - c)) / (a - 2 * v + c)) * sr) / N; }

describe('scores', () => {
  it('has a score for every diorama and the menu', () => { expect(all.map((s) => s.id).sort()).toEqual(['aquarium', 'aurora', 'clouds', 'cove', 'forge', 'garden', 'menu', 'mill', 'oasis', 'raincity', 'stave', 'temple', 'workshop']); expect(scoreFor('testbed').id).toBe('cove'); });
  it.each(all.map((s) => [s.id, s] as const))('%s: every bar adds up and every form can be played', (_id, s) => {
    for (const [k, sec] of Object.entries(s.sections)) expect(() => parseSection(sec, s, k)).not.toThrow(); expect(s.accents).toHaveLength(s.bar);
    for (const f of Object.values(s.form)) for (const st of parseForm(f)) { expect(s.sections[st.sec], st.sec).toBeDefined(); for (const v of st.voices) { expect(s.leads[v.lead], v.lead).toBeDefined(); if (v.line) expect(s.sections[st.sec].lines?.[v.line], `${st.sec}=${v.line}`).toBeDefined(); } }
    const scale = scaleSet(pcOf(s.key), s.scale); for (const p of s.safe.split(' ')) expect(scale.has(pcOf(p)), `safe ${p}`).toBe(true);
  });
  it('stings add up', () => { expect(() => parseSection(VICTORY, { bar: 6, key: 'd', scale: 'major' })).not.toThrow(); expect(() => parseSection(DEFEAT, { bar: 6, key: 'd', scale: 'harmonic' })).not.toThrow(); });
  it.each(all.map((s) => [s.id, s] as const))('%s: strong notes of the tune sit in the harmony', (_id, s) => {
    let good = 0, n = 0; for (const [k, sec] of Object.entries(s.sections)) { const p = parseSection(sec, s, k); p.mel?.forEach((bar, i) => { for (const m of bar) { if (s.accents[Math.floor(m.t)] < 0.8 || m.dur < 2) continue; let c = p.ch[i][0]; for (const q of p.ch[i]) if (q.t <= m.t + 0.01) c = q; n++; if (c.pcs.includes(((m.midi % 12) + 12) % 12)) good++; } }); } expect(good / Math.max(1, n)).toBeGreaterThan(0.7);
  });
});

describe('arranger', () => {
  it('is deterministic for a seed', () => { const run = (seed: number): string => { const a = new Arranger(SCORES.cove, seed); return JSON.stringify(Array.from({ length: 20 }, (_, i) => a.next(S(i < 8 ? 'build' : 'wave', 0.8)))); }; expect(run(4)).toBe(run(4)); expect(run(4)).not.toBe(run(5)); });
  it.each(all.map((s) => [s.id, s] as const))('%s: performs for minutes without a wrong note or an empty stretch', (_id, s) => {
    const a = new Arranger(s, 3); const modes: Situation[] = [...Array(40).fill(S('build', 0.2)), ...Array(60).fill(S('wave', 0.3)), ...Array(60).fill(S('wave', 1, 1)), ...Array(40).fill(S(s.id === 'menu' ? 'build' : 'boss', 1, 1)), ...Array(s.id === 'menu' ? 0 : 12).fill(S('draft'))]; let quiet = 0;
    for (const m of modes) {
      const b = a.next(m); expect(b.dur).toBeGreaterThan(0.6); expect(b.dur).toBeLessThan(6); quiet = b.notes.length ? 0 : quiet + 1; expect(quiet).toBeLessThan(6);
      for (const n of b.notes) { expect(Number.isFinite(n.t + n.dur + n.vel)).toBe(true); expect(n.t).toBeLessThan(b.dur + 0.35); expect(n.midi).toBeGreaterThanOrEqual(INST[n.inst].lo - 5); expect(n.midi).toBeLessThanOrEqual(INST[n.inst].hi + 5); expect(b.gains[n.bus]).toBeGreaterThan(0); }
      for (const h of b.hits) expect(PERC[h.perc]).toBeDefined();
    }
  });
  it('gets busier with the fight', () => { for (const s of all) { if (s.id === 'menu') continue; const count = (i: number): number => { const a = new Arranger(s, 1); let n = 0; for (let k = 0; k < 32; k++) { const b = a.next(S('wave', i)); n += b.notes.length + b.hits.length; } return n; }; expect(count(1), s.id).toBeGreaterThan(count(0.15) * 1.25); } });
  it('plans what it will play', () => { const p = planFor(SCORES.mill); expect(p.first.length).toBeGreaterThan(4); expect(p.first.length).toBeLessThan(48); expect(new Set([...p.first, ...p.calm, ...p.rest]).size).toBe(p.first.length + p.calm.length + p.rest.length); });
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
  it('rooms keep their energy and beds close their loop', () => { for (const k of ['i:cabinet', 'i:hall', 'i:outdoors']) { const s = renderKey(k, SR); let e = 0; for (const c of s.ch) for (const v of c) e += v * v; expect(e / 2).toBeCloseTo(1, 1); } const b = renderKey('b:crickets', SR); expect(b.loop).toBeDefined(); }, 60000);
  it('every diorama breathes', () => { for (const s of all) { const a = airOf(s.id); expect(a.beds.length).toBeGreaterThan(0); for (const b of a.beds) expect(BED_IDS).toContain(b.id); for (const x of a.shots) expect(SHOT_IDS).toContain(x.id); } });
});

describe('engine', () => {
  it('does nothing, quietly, without a sound card', async () => {
    const e = new AudioEngine(); e.setVolumes({ master: 0.5 }); e.setScene('cove'); e.setListener(1, 2, 40, 0); e.ui('press'); e.ui('nonsense'); e.onEvents([{ e: 'wave', wave: 1, boss: null }], {} as GameState, [0]); e.update(null, 0.016); e.muted = true; await expect(e.init()).resolves.toBeUndefined(); expect(e.mix).toBeNull(); expect(audio).toBeInstanceOf(AudioEngine);
  });
  it('every mechanism in the cabinet has a voice of its own', async () => { for (const id of LEVEL_ORDER) { const d = await loadDef(id); for (const m of d.mechs) expect(mechCue(m.id, id), `${id}: ${m.id}`).toBe(m.id.replace(/\d+$/, '')); } }, 60000);
  it('knows day from night', () => { expect(nightAt(0.2)).toBe(0); expect(nightAt(0.85)).toBeGreaterThan(0.95); expect(nightAt(1)).toBe(0); });
});
