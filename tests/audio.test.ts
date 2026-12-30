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
import { Effects, EVO, GATE, mechCue } from '@/audio/effects';
import { Mix } from '@/audio/mix';
import { Music } from '@/audio/music';
import type { Bank } from '@/audio/bank';
import { planFor } from '@/audio/plan';
import { AFTER, BOSSES, bossScore, DEFEAT, SCORES, scoreById, scoreFor, VICTORY, type BossId } from '@/audio/scores';
import { AIR_STYLES, GROUND_STYLES } from '@/kit/gates/plan';
import { CHARMS } from '@/content/charms';
import { ENEMY_IDS, type HeroId, type SimEvent } from '@/sim/types';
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
  it('stings add up', () => { expect(() => parseSection(VICTORY, { bar: 6, key: 'd', scale: 'major' })).not.toThrow(); for (const q of [DEFEAT, AFTER]) expect(() => parseSection(q, { bar: 6, key: 'd', scale: 'harmonic' })).not.toThrow(); });
  it.each(all.map((s) => [s.id, s] as const))('%s: strong notes of the tune sit in the harmony', (_id, s) => {
    let good = 0, n = 0; for (const [k, sec] of Object.entries(s.sections)) { const p = parseSection(sec, s, k); p.mel?.forEach((bar, i) => { for (const m of bar) { if (s.accents[Math.floor(m.t)] < 0.8 || m.dur < 2) continue; let c = p.ch[i][0]; for (const q of p.ch[i]) if (q.t <= m.t + 0.01) c = q; n++; if (c.pcs.includes(((m.midi % 12) + 12) % 12)) good++; } }); } expect(good / Math.max(1, n)).toBeGreaterThan(0.7);
  });
});

describe('bosses', () => {
  const kinds = Object.keys(BOSSES) as BossId[];
  it('each has a tune, and it can break into every diorama in that diorama\'s key', () => {
    expect(kinds.sort()).toEqual(ENEMY_IDS.filter((t) => t in BOSSES).sort()); for (const k of kinds) for (const host of all) {
      if (host.id === 'menu') continue; const s = scoreById(`${k}@${host.id}`); expect(pcOf(s.key), s.id).toBe(pcOf(host.key)); const total = (g: number): number => { const a = new Arranger(s, 2); let t = 0; for (let i = 0; i < 48; i++) { const b = a.next(S('wave', g)), n = b.notes.length + b.hits.length; t += n; expect(n, `${s.id} bar ${i}`).toBeGreaterThan(0); for (const q of b.notes) { expect(q.midi, `${s.id} ${q.bus} ${q.inst}`).toBeGreaterThanOrEqual(INST[q.inst].lo - 5); expect(q.midi, `${s.id} ${q.bus} ${q.inst}`).toBeLessThanOrEqual(INST[q.inst].hi + 7); } } return t; };
      expect(total(1), `${s.id} grows`).toBeGreaterThan(total(0.35));
    }
  }, 60000); // forty-eight scores of forty-eight bars: slow on a busy machine, not wrong
  it('four different tunes', () => { const tune = (k: BossId): string => { const p = parseSection(BOSSES[k].sections.A, BOSSES[k], 'A'); return p.mel!.flat().slice(0, 9).map((n) => n.midi).join(); }; expect(new Set(kinds.map(tune)).size).toBe(kinds.length); });
});

describe('arranger', () => {
  it('nothing comes round in less than a minute', () => {
    const long = (s: (typeof all)[number] | ReturnType<typeof bossScore>, m: Situation['mode']): number => parseForm(s.form[m]).reduce((t, st) => t + parseSection(s.sections[st.sec], s, st.sec).bars, 0) * s.bar * 30 / (s.bpm * (s.tempo?.[m as 'wave'] ?? 1));
    for (const s of all) for (const m of s.id === 'menu' ? ['build' as const] : ['build' as const, 'wave' as const, 'boss' as const]) { expect(long(s, m), `${s.id} ${m}`).toBeGreaterThan(60); } for (const k of Object.keys(BOSSES) as BossId[]) expect(long(BOSSES[k] as never, 'wave'), k).toBeGreaterThan(60);
  });
  it('a won fight is followed by the refrain', () => { const a = new Arranger(SCORES.cove, 1); a.next(S('wave')); a.next(S('wave')); a.refrain('wave'); expect(a.next(S('wave')).section[0]).toBe('H'); });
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
    const E: [SimEvent, string][] = [[{ e: 'steal', id: 5, x: 0, z: 0, value: 9 }, 'thief_grab'], [{ e: 'escaped', id: 5, x: 0, z: 0, value: 9 }, 'thief_gone'], [{ e: 'free', tower: 1, by: 0 }, 'unjam'], [{ e: 'lampup', level: 3, by: 0 }, 'lamp_up'], [{ e: 'flare', x: 0, z: 0, r: 9 }, 'lamp_flare'], [{ e: 'pickup', kind: 'oil', x: 0, z: 0, value: 1, by: 0 }, 'oil_drop'], [{ e: 'pour', plot: -1, by: 0 }, 'coin_slot'], [{ e: 'boss', id: 7, type: 'mouse' }, 'boss_mouse'], [{ e: 'entrance', id: 7, type: 'mouse', gate: 0, x: 0, z: 0, dir: 0, dur: 4 }, 'boss_stir'], [{ e: 'r', by: 0, hero: 'naal', x: 0, z: 0, dir: 0 }, 'cutin'], ...(['glue', 'web', 'sting', 'dust', 'knock'] as const).map((kind) => [{ e: 'jam', tower: 1, dur: 4, kind }, `jam_${kind}`] as [SimEvent, string])];
    for (const [e, want] of E) { const d = desk(); d.fx.onEvents([e], state(), [0]); expect(sfx(d.heard), e.e).toContain(want); }
  });
  it('a thief that is felled with the loot rains coins; one without does not', () => { const d = desk(), die = (id: number): SimEvent => ({ e: 'die', id, type: 'ant', x: 0, z: 0, scale: 1 }) as SimEvent; d.fx.onEvents([die(3)], state(), [0]); expect(sfx(d.heard)).not.toContain('coin_rain'); d.fx.onEvents([{ e: 'steal', id: 4, x: 0, z: 0, value: 9 }, die(4)], state(), [0]); expect(sfx(d.heard)).toContain('coin_rain'); });
  it('gates open in their own material and in time', async () => { const d = desk(); d.fx.prepare('aurora'); await new Promise((r) => setTimeout(r, 300)); d.fx.onEvents([{ e: 'gate', gate: 0, type: 'beetle', n: 5, dur: 2 }], state({ gates: [{ boss: false }] }), [0]); expect(sfx(d.heard)).toContain('gate_ice'); for (const s of [...GROUND_STYLES, ...AIR_STYLES]) expect(SFX[GATE[s][0]], s).toBeDefined(); });
  it('every evolution of an ability adds something to it', () => { for (const [id, c] of Object.entries(CHARMS)) if (c.evo) { expect(EVO[id], id).toBeDefined(); for (const [k] of EVO[id]) expect(SFX[k], k).toBeDefined(); const d = desk(); d.fx.onEvents([{ e: c.evo, by: 0, hero: c.heroes![0] as HeroId, x: 0, z: 0, dir: 0 }], state({ heroes: [{ id: 0, charms: [id] }] }), [0]); expect(sfx(d.heard), id).toContain(EVO[id][0][0]); } });
  it('nobody hurts a hero, so nothing sounds like it', () => { for (const k of ['hero_hit', 'hero_down', 'revive']) expect(SFX[k]).toBeUndefined(); });
  it('a boss takes over the music with its first step and gives it back', async () => {
    const d = desk(); d.music.setScene('cove'); await new Promise((r) => setTimeout(r, 10)); const go = (secs: number, mode: Situation['mode'], gone: number): string[] => { d.heard.length = 0; for (let i = 0; i < secs * 20; i++) { d.clock.currentTime += 0.05; d.music.update(S(mode, 0.5), gone); } return d.heard; };
    expect(go(6, 'wave', -1).some((k) => k.startsWith('n:'))).toBe(true); d.music.entrance('spider', 4); await new Promise((r) => setTimeout(r, 10)); const hush = new Set(go(2.6, 'boss', 0).filter((k) => k.startsWith('n:'))); for (const k of hush) expect(['n:bowbass', 'n:strings', 'n:horn'], 'only the breath').toContain(k); expect(go(9, 'boss', 0.4).some((k) => k === 'n:pizz' || k === 'n:shami')).toBe(true); expect(go(8, 'wave', -1).length).toBeGreaterThan(10); d.music.victory(); expect(go(4, 'wave', -1)).toContain('n:ens'); d.music.setScene('mill'); expect(d.heard.length).toBeGreaterThan(0); expect(go(3, 'build', -1).filter((k) => k === 'n:mbox')).toEqual([]);
  });
});

describe('engine', () => {
  it('does nothing, quietly, without a sound card', async () => {
    const e = new AudioEngine(); e.setVolumes({ master: 0.5 }); e.setScene('cove'); e.setListener(1, 2, 40, 0); e.ui('press'); e.ui('nonsense'); e.onEvents([{ e: 'wave', wave: 1, boss: null }], {} as GameState, [0]); e.update(null, 0.016); e.muted = true; await expect(e.init()).resolves.toBeUndefined(); expect(e.mix).toBeNull(); expect(audio).toBeInstanceOf(AudioEngine);
  });
  it('every mechanism in the cabinet has a voice of its own', async () => { for (const id of LEVEL_ORDER) { const d = await loadDef(id); for (const m of d.mechs) expect(mechCue(m.id, id), `${id}: ${m.id}`).toBe(m.id.replace(/\d+$/, '')); } }, 60000);
  it('knows day from night', () => { expect(nightAt(0.2)).toBe(0); expect(nightAt(0.85)).toBeGreaterThan(0.95); expect(nightAt(1)).toBe(0); });
});
