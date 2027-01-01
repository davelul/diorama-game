/**
 * The arranger: turns a written score plus the state of play into one bar of performed music at a time.
 * Pure and deterministic (seeded), so it can be printed, plotted and tested without a sound card.
 */
import { Rand, clamp } from './dsp/core';
import { INST, type InstId } from './dsp/instruments';
import { RISE, type PercId } from './dsp/perc';
import type { Lead, Mode, Part, Score, Section, When } from './scores/types';
import { above, harmonize, midi, parseChords, parseLine, pcOf, scaleSet, step, voice, type Chord, type Note } from './theory';

export interface Situation { mode: Mode; intensity: number /* 0..1 */; night: number /* 0..1 */; air?: number /* 0..1: how much is flying about, or about to */ }
export interface NoteEvent { t: number /* s from bar start */; dur: number /* s */; inst: InstId; midi: number; vel: number; bus: string }
export interface HitEvent { t: number; perc: PercId; vel: number; bus: string }
export interface Bar { dur: number; notes: NoteEvent[]; hits: HitEvent[]; gains: Record<string, number>; chords: Chord[]; section: string; barInSection: number; sectionStart: boolean; unit: number; tr: number /* semitones away from the written key */ }
export interface Step { sec: string; tr: number; voices: { lead: string; harm: boolean; line: string }[] }

interface Parsed { early: { under: number; mel: Note[][] } | null; bars: number; ch: Chord[][]; mel: Note[][] | null; pu: Note[] | null; puLen: number; lines: Record<string, Note[][]>; scale: Set<number>; dyn: number }
export function parseSection(s: Section, score: Pick<Score, 'bar' | 'key' | 'scale'>, name = ''): Parsed {
  const ch = parseChords(s.ch, score.bar, name), mel = s.mel ? parseLine(s.mel, score.bar, name + '.mel') : null; let pu: Note[] | null = null, puLen = 0;
  if (s.pu) { puLen = s.pu.trim().split(/\s+/).reduce((a, t) => a + (t.includes(':') ? parseFloat(t.split(':')[1]) : 1), 0); pu = parseLine(s.pu, puLen, name + '.pu')[0]; }
  const lines: Record<string, Note[][]> = {}; for (const [k, v] of Object.entries(s.lines ?? {})) { lines[k] = parseLine(v, score.bar, `${name}.${k}`); if (lines[k].length !== ch.length) throw new Error(`${name}.${k}: ${lines[k].length} bars, chords have ${ch.length}`); }
  if (mel && mel.length !== ch.length) throw new Error(`${name}: melody has ${mel.length} bars, chords have ${ch.length}`);
  const early = s.early ? { under: s.early.under, mel: parseLine(s.early.mel, score.bar, name + '.early') } : null; if (early && early.mel.length !== ch.length) throw new Error(`${name}.early: ${early.mel.length} bars, chords have ${ch.length}`);
  return { early, bars: ch.length, ch, mel, pu, puLen, lines, scale: s.scale ? scaleSet(pcOf(s.scale[0]), s.scale[1]) : scaleSet(pcOf(score.key), score.scale), dyn: s.dyn ?? 1 };
}
/** `A2:fiddle,reed/h,horn=cnt H^2:violin B:-` */
export function parseForm(src: string): Step[] {
  return src.trim().split(/\s+/).map((tok) => { const [name, v = '-'] = tok.split(':'), [sec, up = '0'] = name.split('^'); return { sec, tr: Number(up), voices: v === '-' ? [] : v.split(',').map((x) => { const [a, line = ''] = x.split('='); const [lead, h] = a.split('/'); return { lead, harm: h === 'h', line }; }) }; });
}
/** Is this part playing now, and how loudly? */
export function partGain(w: When, s: Situation, pass: number, sec = ''): number {
  if ((w.in && !w.in.split(' ').includes(sec)) || (w.out && w.out.split(' ').includes(sec))) return 0;
  if (w.air) return s.mode === 'draft' ? 0 : w.air * (s.air ?? 0);
  let g = (s.mode === 'build' ? w.b : s.mode === 'wave' ? w.w : s.mode === 'boss' ? (w.x ?? 0) * 0.87 : w.d) ?? 0; if (!g) return 0;
  if (s.mode === 'wave') { const lo = w.min ?? 0, hi = w.max ?? 1.01; if (s.intensity < lo || s.intensity > hi) return 0; g *= 0.8 + 0.2 * clamp((s.intensity - lo) / 0.3, 0, 1); }
  if (w.turn && !w.turn.slice(1).includes(pass % w.turn[0])) return 0;
  return g * (1 + ((w.night ?? 1) - 1) * s.night) * (1 + ((w.day ?? 1) - 1) * (1 - s.night));
}
/** The tune steps forward as the band fills up behind it. */
const LIFT: Record<Mode, number> = { build: 1, wave: 1.2, boss: 1.42, draft: 1 };
/** down and up, loud and soft: what a right hand does to a guitar */
const STRUM: Record<string, { up: boolean; v: number }> = { D: { up: false, v: 0.95 }, U: { up: true, v: 0.8 }, d: { up: false, v: 0.6 }, u: { up: true, v: 0.5 } };
const shift = (c: Chord, n: number): Chord => { const f = (x: number): number => (((x + n) % 12) + 12) % 12; return n ? { ...c, root: f(c.root), bass: f(c.bass), pcs: c.pcs.map(f), must: c.must.map(f) } : c; };
const VEL: Record<string, number> = { X: 1, x: 0.74, o: 0.48, ',': 0.27 };

export class Arranger {
  readonly sections: Record<string, Parsed> = {}; private forms: Record<Mode, Step[]>; private pos: Record<Mode, { i: number; bar: number; pass: number; cycle: number }>;
  private mode: Mode = 'build'; private r: Rand; private voicing: Record<string, number[] | null> = {}; private harm: Record<string, number | null> = {}; private barNo = 0; private drift = 0; private lastDrone: Record<string, number> = {}; private tempo = 1; private lastTr = 0;
  readonly transpose: number;
  constructor(readonly score: Score, seed = 1, transpose = 0) {
    this.transpose = transpose + (score.up ?? 0);
    this.r = new Rand(seed); for (const [k, s] of Object.entries(score.sections)) this.sections[k] = parseSection(s, score, `${score.id}.${k}`);
    this.forms = { build: parseForm(score.form.build), wave: parseForm(score.form.wave), boss: parseForm(score.form.boss), draft: parseForm(score.form.draft) };
    const p = (): { i: number; bar: number; pass: number; cycle: number } => ({ i: 0, bar: 0, pass: 0, cycle: 0 }); this.pos = { build: p(), wave: p(), boss: p(), draft: p() };
    this.tempo = score.tempo?.build ?? 1;
  }
  /** The chord sounding `sec` into a bar, for tuned sound effects. */
  chordAt(bar: Bar, sec: number): Chord { const u = sec / bar.unit; let c = bar.chords[0]; for (const k of bar.chords) if (k.t <= u + 0.01) c = k; return c; }
  get unitSec(): number { return 30 / (this.score.bpm * this.tempo); }
  get barSec(): number { return this.unitSec * this.score.bar; }
  /** Jump to the start of a phrase, e.g. when a wave begins mid-way through a tacit bar. */
  private stepNow(m: Mode): Step { const f = this.forms[m], p = this.pos[m]; const s = f[p.i % f.length]; return p.cycle === 0 || !s.voices.length ? s : { sec: s.sec, tr: s.tr, voices: f[(p.i + p.cycle * 3) % f.length].voices.some((v) => !v.line) ? f[(p.i + p.cycle * 3) % f.length].voices.filter((v) => !v.line || this.sections[s.sec].lines[v.line]) : s.voices }; }
  private advance(m: Mode): void { const p = this.pos[m], f = this.forms[m]; p.bar++; if (p.bar >= this.sections[f[p.i % f.length].sec].bars) { p.bar = 0; p.i++; p.pass++; if (p.i >= f.length) { p.i = 0; p.cycle++; } } }

  /** Something has just been won: whatever the form says, the next thing is the refrain. */
  refrain(m: Mode): void { const f = this.forms[m], p = this.pos[m]; for (let k = 0; k < f.length; k++) { const i = (p.i + k) % f.length; if (f[i].sec[0] !== 'H') continue; if (k || p.bar) p.pass++; p.i = i; p.bar = 0; this.mode = m; this.lastDrone = {}; return; } }
  next(sit: Situation): Bar {
    const sc = this.score, r = this.r;
    if (sit.mode !== this.mode) { this.mode = sit.mode; const p = this.pos[sit.mode]; if (p.bar > 0) { p.bar = 0; p.i = (p.i + 1) % this.forms[sit.mode].length; p.pass++; } this.lastDrone = {}; }
    const want = sc.tempo?.[sit.mode] ?? 1; this.tempo += (want - this.tempo) * 0.7; if (Math.abs(want - this.tempo) < 0.01) this.tempo = want;
    const p = this.pos[sit.mode], st = this.stepNow(sit.mode), sec = this.sections[st.sec], bi = p.bar, pass = p.pass, last = bi === sec.bars - 1;
    // breathing tempo: a hair of push and pull, a small lean at the end of quiet phrases
    this.drift = clamp(this.drift * 0.8 + r.bi() * 0.004, -0.012, 0.012); const calm = sit.mode === 'build' || sit.mode === 'draft'; const unit = this.unitSec * (1 + this.drift + (calm && last ? 0.035 : 0));
    const tr = this.transpose + st.tr, after = last ? this.peek(sit.mode) : st;
    const bar: Bar = { dur: unit * sc.bar, notes: [], hits: [], gains: {}, chords: tr ? sec.ch[bi].map((c) => shift(c, tr)) : sec.ch[bi], section: st.sec, barInSection: bi, sectionStart: bi === 0, unit, tr };
    const chordAt = (u: number): Chord => { let c = sec.ch[bi][0]; for (const k of sec.ch[bi]) if (k.t <= u + 0.01) c = k; return c; };
    const nextChord = last ? shift(this.sections[after.sec].ch[0][0], after.tr - st.tr) : sec.ch[bi + 1][0];
    const time = (u: number): number => { const sw = sc.swing ?? 0.5; const b = Math.floor(u / 2) * 2, f = (u - b) / 2; return (b + 2 * (f < 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw))) * unit; };
    const accent = (u: number): number => { const i = Math.floor(u + 1e-6) % sc.bar; return Math.abs(u - Math.round(u)) < 0.01 ? sc.accents[i] : 0.5; };
    const arch = 0.88 + 0.14 * Math.sin(Math.PI * ((bi % 4) + 0.5) / 4) + (bi % 8 >= 4 ? 0.03 : 0);
    const push = sec.dyn * (sit.mode === 'boss' ? 1.08 : sit.mode === 'wave' ? 0.92 + 0.14 * sit.intensity : 0.86);
    const human = (ms: number): number => r.gauss() * ms * 0.0005;
    let up = tr; if (tr !== this.lastTr) { this.lastTr = tr; this.lastDrone = {}; }
    const put = (n: Omit<NoteEvent, 't'> & { t: number }): void => { bar.notes.push({ ...n, midi: n.midi + up, t: Math.max(0, n.t), vel: clamp(n.vel, 0.06, 1) }); };

    // ---- the tune
    const nextStep = last ? after : null, np = nextStep?.voices.length ? this.sections[nextStep.sec] : null;
    st.voices.forEach((v, vi) => {
      const L = sc.leads[v.lead]; if (!L) throw new Error(`${sc.id}: no lead "${v.lead}"`); const src = v.line ? sec.lines[v.line] : sec.early && sit.mode === 'wave' && sit.intensity < sec.early.under ? sec.early.mel : sec.mel; bar.gains['L:' + v.lead] = L.g * LIFT[sit.mode]; if (!src) return;
      let notes = src[bi]; if (!v.line && np?.pu) notes = cut(notes, sc.bar - np.puLen);
      if (v.harm) { const k = v.lead; notes = harmonize(notes, chordAt, sec.scale, this.harm[k] ?? null); this.harm[k] = notes.length ? notes[notes.length - 1].midi : null; }
      this.play(bar, notes, L, v, sec, { time, accent, arch, push, unit, human, put, soft: v.line ? 0.62 : v.harm ? 0.66 : vi > 0 ? 0.8 : 1, pass, sec: st.sec, tr });
    });
    if (np?.pu) { up = this.transpose + nextStep!.tr; const at = sc.bar - np.puLen; nextStep!.voices.forEach((v, vi) => { if (v.line) return; const L = sc.leads[v.lead]; bar.gains['L:' + v.lead] = L.g * LIFT[sit.mode]; let ns = np.pu!.map((n) => ({ ...n, t: n.t + at })); if (v.harm) ns = harmonize(ns, chordAt, np.scale, null); this.play(bar, ns, L, v, np, { time, accent, arch: 0.92, push, unit, human, put, soft: v.harm ? 0.66 : vi > 0 ? 0.8 : 1, pass, sec: nextStep!.sec, tr: up }); }); up = tr; }

    // ---- everybody else
    for (const part of sc.parts) {
      const g = partGain(part.when, sit, pass, st.sec); if (g <= 0) { if (part.role === 'drone') delete this.lastDrone[part.id]; continue; } bar.gains[part.id] = g; this.part(part, bar, sec, bi, { time, accent, arch, push, unit, human, put, chordAt, nextChord, last, next: after.sec, now: st.sec });
    }
    bar.notes.sort((a, b) => a.t - b.t); bar.hits.sort((a, b) => a.t - b.t);
    this.advance(sit.mode); this.barNo++; return bar;
  }
  private folds = new Map<string, number>();
  /** An instrument that would have to leave its range takes the whole phrase in another octave. */
  private fold(sec: string, line: string, L: Lead, tr: number): number {
    const k = `${sec}/${line}/${L.inst}/${L.oct ?? 0}/${tr}`; let f = this.folds.get(k); if (f !== undefined) return f; const P = this.sections[sec], ns = [...((line ? P.lines[line] : P.mel) ?? []).flat(), ...(line ? [] : P.pu ?? [])].map((n) => n.midi + (L.oct ?? 0) + tr), hi = Math.max(...ns), lo = Math.min(...ns), I = INST[L.inst];
    f = hi > I.hi + 2 && lo - 12 >= I.lo - 5 ? -12 : lo < I.lo - 3 && hi + 12 <= I.hi + 2 ? 12 : 0; this.folds.set(k, f); return f;
  }
  private peek(m: Mode): Step { const keep = { ...this.pos[m] }; this.advance(m); const s = this.stepNow(m); this.pos[m] = keep; return s; }

  private play(bar: Bar, notes: Note[], L: Lead, v: Step['voices'][number], sec: Parsed, k: { time(u: number): number; accent(u: number): number; arch: number; push: number; unit: number; human(ms: number): number; put(n: NoteEvent): void; soft: number; pass: number; sec: string; tr: number }): void {
    const mate = L.with, solo = k.put; if (mate) k = { ...k, put: (n) => { solo(n); solo({ ...n, inst: mate.inst, midi: n.midi + mate.oct, vel: n.vel * mate.g ** 0.8 /* a note's strength is its velocity to the power of 1.25 */ }); } };
    const r = this.r, bus = 'L:' + v.lead, oct = (L.oct ?? 0) + this.fold(k.sec, v.line, L, k.tr), late = (L.late ?? 0) + (v.harm ? 0.006 : 0), orn = v.line || v.harm ? 0 : (L.orn ?? 0) * (0.6 + 0.4 * Math.min(1, k.pass / 6));
    notes.forEach((n, i) => {
      const t0 = k.time(n.t) + late + k.human(9), end = k.time(n.t + n.dur) + late; const m = n.midi + oct; const next = notes[i + 1]; const leap = i > 0 ? Math.abs(n.midi - notes[i - 1].midi) : 0;
      let vel = (0.52 + 0.3 * k.accent(n.t) + (n.acc ? 0.12 : 0) + Math.min(0.08, leap * 0.01) + (n.midi - 74) * 0.004) * k.arch * k.push * k.soft * (1 + r.gauss() * 0.035); vel = Math.min(1, vel);
      const dur = Math.max(0.06, (end - t0) * (n.stac ? 0.45 : (L.legato ?? 0.94)) + (next && !n.stac && next.midi !== n.midi ? 0.02 : 0)); const base = { inst: L.inst, bus };
      const kind = n.orn || (n.dur >= 1.5 && orn > 0 && r.next() < orn * 0.42 ? (L.inst === 'koto' || L.inst === 'harp' ? 'g' : n.dur >= 3 && (L.inst === 'oud' || L.inst === 'dulcimer' || L.inst === 'marimba') && r.chance(0.5) ? 't' : r.chance(0.55) ? 'm' : 'g') : '');
      if (kind === 'g') { const up = r.chance(0.7) ? 1 : -1, g = Math.min(0.075, k.unit * 0.3), gm = step(m, sec.scale, up as 1 | -1); k.put({ ...base, t: t0 - g * 0.35, dur: g, midi: gm, vel: vel * 0.6 }); k.put({ ...base, t: t0 + g * 0.65, dur: dur - g * 0.65, midi: m, vel }); }
      else if (kind === 'm') { const g = Math.min(0.07, k.unit * 0.28), u = step(m, sec.scale, 1); k.put({ ...base, t: t0, dur: g, midi: m, vel: vel * 0.85 }); k.put({ ...base, t: t0 + g, dur: g, midi: u, vel: vel * 0.7 }); k.put({ ...base, t: t0 + 2 * g, dur: Math.max(0.05, dur - 2 * g), midi: m, vel: vel * 0.95 }); }
      else if (kind === 't') { const q = clamp(k.unit / 2, 0.075, 0.12), cnt = Math.max(2, Math.floor(dur / q)); for (let j = 0; j < cnt; j++) k.put({ ...base, t: t0 + j * q + k.human(4), dur: q, midi: m, vel: vel * (j === 0 ? 1 : 0.5 + 0.28 * Math.sin(Math.PI * j / cnt)) }); }
      else k.put({ ...base, t: t0, dur, midi: m, vel });
    });
  }

  private part(p: Part, bar: Bar, sec: Parsed, bi: number, k: { time(u: number): number; accent(u: number): number; arch: number; push: number; unit: number; human(ms: number): number; put(n: NoteEvent): void; chordAt(u: number): Chord; nextChord: Chord; last: boolean; next: string; now: string }): void {
    const sc = this.score, r = this.r, late = p.late ?? 0, N = sc.bar;
    if (p.role === 'perc') {
      const every = p.fillEvery ?? 4, on = p.fill && (bi % every === every - 1 || k.last), choice = p.fills?.length ?? 0, j = on && choice ? Math.floor(r.next() * (choice + 1)) : 0, fill = on ? (j ? p.fills![j - 1] : p.fill) : null;
      if (p.into) { const into = p.into.split(' '); if (k.last && into.includes(k.next) && bar.dur > RISE + 0.05) bar.hits.push({ t: bar.dur - RISE, perc: 'rise', vel: 0.7 * k.push, bus: p.id }); if (bi === 0 && into.includes(k.now)) bar.hits.push({ t: 0, perc: 'crash', vel: 0.8 * k.push, bus: p.id }); }
      for (const [id, pat] of Object.entries(p.hits) as [PercId, string][]) {
        const src = fill?.[id] ?? pat, cells = Math.round(N / p.cell), all = src.replace(/[| ]/g, ''), nb = Math.max(1, Math.round(all.length / cells)), row = all.slice((bi % nb) * cells, (bi % nb + 1) * cells);
        for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === '.' || c === '-') continue; let v = VEL[c] ?? (c === '?' && r.chance(0.5) ? 0.4 : 0); if (!v) continue; if (c === 'o' && r.chance(0.06)) continue; v *= (0.86 + 0.14 * k.accent(i * p.cell)) * k.push * (1 + r.gauss() * 0.06); bar.hits.push({ t: Math.max(0, k.time(i * p.cell) + late + k.human(6)), perc: id, vel: clamp(v, 0.05, 1), bus: p.id }); }
      }
      return;
    }
    if (p.role === 'drone') {
      const at = this.lastDrone[p.id]; if (at !== undefined && this.barNo - at < p.every) return; this.lastDrone[p.id] = this.barNo;
      for (const [i, n] of p.notes.split(/\s+/).entries()) k.put({ t: i * 0.09, dur: bar.dur * p.every + 0.35, inst: p.inst, midi: midi(n), vel: 0.8, bus: p.id }); return;
    }
    if (p.role === 'line') { const src = sec.lines[p.line] ?? (p.pat ? parseLine(p.pat, N) : null); if (!src) return; for (const n of src[bi % src.length]) k.put({ t: k.time(n.t) + late + k.human(8), dur: n.dur * k.unit * 0.95, inst: p.inst, midi: n.midi + (p.oct ?? 0), vel: (0.45 + 0.3 * k.accent(n.t)) * k.arch * k.push, bus: p.id }); return; }
    if (p.role === 'pad') {
      for (const c of sec.ch[bi]) { const v = voice(c, p.n, p.lo, p.hi, this.voicing[p.id] ?? null); this.voicing[p.id] = v; for (const m of v) k.put({ t: k.time(c.t) + r.next() * 0.03, dur: c.dur * k.unit + 0.25, inst: p.inst, midi: m, vel: 0.62 * k.arch * k.push, bus: p.id }); } return;
    }
    const cells = p.pat.split('|').map((b) => b.trim().split(/\s+/)), row = p.alts && bi % 2 === 1 && r.chance(0.34) ? p.alts[Math.floor(r.next() * p.alts.length)].trim().split(/\s+/) : cells[bi % cells.length];
    if (p.role === 'bass') {
      let prev: { t: number; m: number; vel: number; end: number } | null = null; const flush = (): void => { if (prev) k.put({ t: prev.t + late + k.human(6), dur: Math.max(0.08, (prev.end - prev.t) * (p.stac ? 0.55 : 0.96)), inst: p.inst, midi: prev.m, vel: prev.vel, bus: p.id }); prev = null; };
      let lastU = -1; row.forEach((tok, i) => {
        const u = i * p.cell; if (u >= N) return; if (tok === '_') { if (prev) (prev as { end: number }).end = k.time(u + p.cell); return; } flush(); if (tok === '-') return;
        const c = k.chordAt(u), root = above(c.bass, p.lo), tr = above(c.root, p.lo); let m = root;
        const fifth = c.pcs[c.pcs.length > 2 && (c.pcs[1] - c.root + 12) % 12 < 6 ? 2 : c.pcs.length === 2 ? 1 : 2] ?? c.root;
        if (tok === '3') m = nearestAbove(c.pcs[1], root); else if (tok === '5') { m = nearestAbove(fifth, root); if (m === root) m = nearestAbove(c.root, root); } else if (tok === '8') m = root + 12; else if (tok === 'u') m = step(root, sec.scale, 1); else if (tok === 'l') m = step(root, sec.scale, -1);
        else if (tok === 'a') { const to = nearestTo(k.nextChord.bass, root, p.lo); const d = to - root; m = d === 0 ? nearestAbove(fifth, root) : d > 0 ? step(to, sec.scale, -1) : step(to, sec.scale, 1); if (m === root) m = to + (d > 0 ? -1 : 1); }
        void tr; // the first bass note of a chord change is always its bass
        if (lastU >= 0 && k.chordAt(lastU) !== c && tok !== 'R') m = root; lastU = u;
        prev = { t: k.time(u), m, vel: (0.5 + 0.34 * k.accent(u)) * k.arch * k.push * (1 + r.gauss() * 0.04), end: k.time(u + p.cell) };
      }); flush(); return;
    }
    // arpeggio
    const vs = new Map<Chord, number[]>(); const get = (c: Chord): number[] => { let v = vs.get(c); if (!v) { v = voice(c, p.n, p.lo, p.hi, this.voicing[p.id] ?? null); this.voicing[p.id] = v; vs.set(c, v); } return v; };
    row.forEach((tok, i) => {
      if (tok === '-' || tok === '_') return; const u = i * p.cell; if (u >= N) return; const c = k.chordAt(u), v = get(c);
      const st = STRUM[tok]; if (st) { const row = st.up ? v.slice(-Math.max(2, p.n - 2)).reverse() : v; row.forEach((m, j) => k.put({ t: k.time(u) + late + k.human(6) + j * (st.up ? 0.007 : 0.0095), dur: (p.ring ?? 1) * k.unit, inst: p.inst, midi: m + (p.oct ?? 0), vel: (p.vel ?? 0.5) * st.v * (0.74 + 0.36 * k.accent(u)) * k.arch * k.push * (1 + r.gauss() * 0.07) * (1 - 0.07 * j), bus: p.id })); return; }
      const tones = tok.split('+');
      tones.forEach((q, j) => {
        let m: number; if (q === 'R') { m = above(c.bass, p.lo - 7); if (m >= v[0]) m -= 12; } else if (q === '5') m = p.n < 5 && p.n > 1 ? at(v, 5) : nearestAbove(c.pcs[Math.min(2, c.pcs.length - 1)], above(c.bass, p.lo - 7)); else if (q === '8') m = above(c.bass, p.lo - 7) + 12; else m = at(v, Number(q));
        if (!Number.isFinite(m)) return;
        k.put({ t: k.time(u) + late + k.human(7) + (tones.length > 1 ? j * 0.011 : 0), dur: (p.ring ?? 1) * k.unit, inst: p.inst, midi: m + (p.oct ?? 0), vel: (p.vel ?? 0.5) * (0.72 + 0.4 * k.accent(u)) * k.arch * k.push * (1 + r.gauss() * 0.06) * (tones.length > 1 ? 0.8 : 1), bus: p.id });
      });
    });
  }
}
/** i-th tone of a voicing; past its top the chord simply goes on climbing */
const at = (v: number[], i: number): number => { if (i < v.length) return v[i]; const pcs = v.map((m) => m % 12); let m = v[v.length - 1]; for (let j = v.length; j <= i; j++) do m++; while (!pcs.includes(m % 12)); return m; };
const nearestAbove = (pc: number, m: number): number => m + ((((pc - m) % 12) + 12) % 12);
const nearestTo = (pc: number, m: number, lo: number): number => { const a = above(pc, Math.max(lo, m - 6)); return a; };
/** Shorten a bar so a pickup can take over at `u`. */
function cut(n: Note[], u: number): Note[] { return n.filter((x) => x.t < u - 1e-6).map((x) => (x.t + x.dur > u ? { ...x, dur: u - x.t } : x)); }
