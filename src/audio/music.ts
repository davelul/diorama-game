/** Plays the scores: one deck per scene, bar by bar, listening to the state of play. Also owns the stings and everything tuned. */
import { Arranger, parseSection, type Bar, type Situation } from './arranger';
import type { Bank } from './bank';
import { clamp, Rand } from './dsp/core';
import { INST, type InstId } from './dsp/instruments';
import { PERC, type PercId } from './dsp/perc';
import { noteKey } from './dsp/render';
import type { Channel, Mix } from './mix';
import type { Plan } from './plan';
import { DEFEAT, scoreFor, VICTORY, type SceneScore, type Score } from './scores';
import { above, pcOf, voice, type Chord } from './theory';
import type { LevelId } from '@/sim/types';

export type SceneId = 'menu' | LevelId;
const HORIZON = 0.75;   // seconds of music handed to the audio clock in advance: survives a dropped frame or thirty

/* ---------------------------------------------------------------- one score, playing */
class Deck {
  readonly arr: Arranger; readonly out: GainNode; readonly send: GainNode; private ch = new Map<string, Channel>(); private level = new Map<string, number>(); private queue: { t: number; f: (t: number) => void }[] = []; private qi = 0; private bars: { t: number; bar: Bar }[] = []; private nextAt = -1; running = false; onBar: ((bar: Bar, t: number) => void) | null = null;
  constructor(readonly score: Score, private readonly mix: Mix, seed: number) {
    this.arr = new Arranger(score, seed); this.out = mix.ctx.createGain(); this.send = mix.ctx.createGain(); this.out.gain.value = 0; this.send.gain.value = 0; this.out.connect(mix.music); this.send.connect(mix.musicSend);
    for (const [k, L] of Object.entries(score.leads)) this.ch.set('L:' + k, mix.channel(this.out, this.send, L.pan ?? 0, L.send ?? 0.25)); for (const p of score.parts) this.ch.set(p.id, mix.channel(this.out, this.send, p.pan ?? 0, p.send ?? 0.25)); for (const c of this.ch.values()) c.in.gain.value = 0;
  }
  fade(to: number, secs: number): void { const t = this.mix.now; for (const g of [this.out.gain, this.send.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(to * this.score.g, t, secs / 3); } }
  start(at: number): void { this.running = true; this.nextAt = at; }
  /** Stop writing new bars; what is already sounding rings out. */
  halt(): void { this.running = false; this.queue = []; this.qi = 0; }
  dispose(): void { this.halt(); this.out.disconnect(); this.send.disconnect(); }
  /** Leave the bar early: whatever was planned from `at` on is torn up and a new phrase begins there. */
  cut(at: number): void { if (!this.running || at >= this.nextAt) return; this.queue = this.queue.slice(this.qi).filter((e) => e.t < at - 0.03); this.qi = 0; this.bars = this.bars.filter((b) => b.t < at - 0.03); const b = this.bars[this.bars.length - 1]; if (b) b.bar.dur = Math.min(b.bar.dur, at - b.t); this.nextAt = at; }
  pump(sit: Situation): void {
    if (!this.running) return; const now = this.mix.now; if (this.nextAt < now - 0.3) { this.nextAt = now + 0.05; }  // woke up late: pick up the beat again rather than chase it
    while (this.nextAt < now + HORIZON) {
      const bar = this.arr.next(sit), t0 = this.nextAt; this.bars.push({ t: t0, bar }); if (this.bars.length > 6) this.bars.shift(); this.onBar?.(bar, t0);
      for (const [id, c] of this.ch) { const g = bar.gains[id] ?? 0, old = this.level.get(id) ?? 0; if (Math.abs(g - old) < 1e-4) continue; this.level.set(id, g); if (g > 0 && old === 0) { c.in.gain.cancelScheduledValues(Math.max(now, t0 - 0.02)); c.in.gain.setTargetAtTime(g, Math.max(now, t0 - 0.02), id[0] === 'L' ? 0.01 : 0.03); } else c.in.gain.setTargetAtTime(g, t0 + (g ? 0 : 0.15), g ? 0.3 : 0.7); }
      for (const n of bar.notes) { const c = this.ch.get(n.bus)!; this.queue.push({ t: t0 + n.t, f: (t) => { this.mix.note(c.in, n.inst, n.midi, t, n.dur, n.vel, (Math.random() - 0.5) * 5, bar.gains[n.bus] ?? 0.5); } }); }
      for (const h of bar.hits) { const c = this.ch.get(h.bus)!; this.queue.push({ t: t0 + h.t, f: (t) => { this.mix.hit(c.in, h.perc, t, h.vel); } }); }
      this.queue = this.queue.slice(this.qi); this.qi = 0; this.queue.sort((a, b) => a.t - b.t); this.nextAt += bar.dur;
    }
    while (this.qi < this.queue.length && this.queue[this.qi].t < now + HORIZON * 0.6) { const e = this.queue[this.qi++]; e.f(e.t); }
  }
  private at(t: number): { t: number; bar: Bar } | null { let r: { t: number; bar: Bar } | null = null; for (const b of this.bars) if (b.t <= t + 0.02) r = b; return r ?? this.bars[0] ?? null; }
  chord(t: number): Chord | null { const b = this.at(t); return b ? this.arr.chordAt(b.bar, t - b.t) : null; }
  /** The next place on the grid at least `wait` seconds away. */
  grid(units: number, wait = 0.02): number { const now = this.mix.now + wait; if (!this.running) return now; for (const b of this.bars) { if (b.t + b.bar.dur < now) continue; const g = b.bar.unit * units, k = Math.ceil((now - b.t) / g - 1e-4); const t = b.t + Math.max(0, k) * g; if (t < b.t + b.bar.dur - 1e-3) return t; } return this.nextAt > now ? this.nextAt : now; }
  get unit(): number { return this.bars.length ? this.bars[this.bars.length - 1].bar.unit : this.arr.unitSec; }
  downbeat(): number { return this.running && this.nextAt > 0 ? this.nextAt : this.mix.now; }
}

/* ---------------------------------------------------------------- the conductor */
export class Music {
  scene: SceneId | null = null; private deck: Deck | null = null; private old: { d: Deck; until: number }[] = []; private stingBus!: Channel; private wide!: Channel; private resumeAt = 0; private seed = 1; private quiet = false; private over: '' | 'victory' | 'defeat' = ''; private mode: Situation['mode'] = 'build'; private landing = 0; private token = 0;
  constructor(private readonly mix: Mix, private readonly bank: Bank) { this.freshStings(); }
  /** Whatever fanfare is still sounding belongs to the scene we are leaving. */
  private freshStings(): void { const now = this.mix.now, m = this.mix; for (const c of [this.stingBus, this.wide]) if (c) { c.in.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => { c.pan.disconnect(); c.send.disconnect(); }, 2500); } this.stingBus = m.channel(m.sting, m.musicSend, 0, 0.35); this.wide = m.channel(m.sting, m.musicSend, 0.3, 0.4); this.stingBus.in.gain.value = this.wide.in.gain.value = 0.84; }
  get score(): SceneScore { return scoreFor(this.scene ?? 'menu'); }
  /** semitones from D to this level's tonic, the short way round */
  private get shift(): number { const d = (pcOf(this.score.key) - 2 + 12) % 12; return d > 6 ? d - 12 : d; }

  setScene(id: SceneId): void {
    const same = this.scene === id && this.deck?.running && !this.over; this.scene = id; this.over = ''; if (same) return; if (this.quiet) this.freshStings(); this.quiet = false; this.resumeAt = 0; this.landing = 0; this.mode = 'build'; const token = ++this.token; if (this.deck) this.retire(this.deck, 1.4); this.deck = null; const sc = this.score; void this.mix.room(sc.room, sc.wet); void this.load(sc, id === 'menu', () => token === this.token);
  }
  private async load(sc: SceneScore, menu: boolean, current: () => boolean): Promise<void> {
    const k: Plan = await this.bank.plan(sc.id); if (!current()) return; const sting = this.stingKeys(); this.bank.cancel(2); this.bank.cancel(4); this.bank.cancel(5); this.bank.want(k.first, 2); this.bank.want(k.calm, 4); this.bank.want(sting, menu ? 5 : 4); this.bank.want(k.rest, 5);
    const keep = new Set([...k.first, ...k.calm, ...k.rest, ...sting]); this.bank.prune(140e6, (q) => keep.has(q) || q[0] === 's' || q[0] === 'i'); await this.bank.ready(k.first, 12000); if (!current()) return;
    const d = new Deck(sc, this.mix, 7 + this.seed++ * 13); this.deck = d; d.fade(1, menu ? 2.4 : 1.6); d.start(Math.max(this.mix.now + 0.12, this.resumeAt));
  }
  private retire(d: Deck, secs: number): void { d.halt(); d.fade(0, secs); this.old.push({ d, until: this.mix.now + secs * 2.2 }); }
  update(sit: Situation): void {
    const now = this.mix.now; for (let i = this.old.length - 1; i >= 0; i--) if (now > this.old[i].until) { this.old[i].d.dispose(); this.old.splice(i, 1); }
    if (this.quiet && now > this.resumeAt) { this.quiet = false; const d = this.deck; if (d) { d.fade(this.over === 'defeat' ? 0.55 : 0.85, 3); d.start(now + 0.1); } }
    // a new situation does not wait for the end of a slow bar, only for the next beat that makes sense
    if (sit.mode !== this.mode) { const was = this.mode; this.mode = sit.mode; const d = this.deck; if (d && !this.over) { if (sit.mode === 'wave' && was !== 'boss') d.cut(d.grid(2, 0.95)); else if (sit.mode === 'boss') d.cut(d.grid(2, 1.9)); else if (this.landing > now + 0.1) d.cut(this.landing); } }
    this.deck?.pump(this.over ? { mode: 'build', intensity: 0, night: sit.night } : sit);
  }
  private rest(secs: number, fade = 0.4): void { this.quiet = true; this.resumeAt = this.mix.now + secs; if (this.deck) { this.deck.halt(); this.deck.fade(0, fade); } }

  /* ---- tuned helpers: every melodic effect asks here, so nothing is ever out of key */
  private stingKeys(): string[] {
    const out: string[] = [], S = this.shift; const add = (i: InstId, lo: number, hi: number): void => { for (let m = lo; m <= hi; m++) { const k = noteKey(i, m); if (!out.includes(k)) out.push(k); } };
    add('mbox', 72 + S, 90 + S); add('glock', 79, 98); add('button', 74, 98); add('harp', 50 + S, 86 + S); if (this.scene !== 'menu') { add('horn', 52 + S, 70 + S); add('felt', 38 + S, 66 + S); add('violin', 62 + S, 76 + S); add('strings', 50 + S, 69 + S); add('bell', 60, 74); } add('kalimba', 67, 86); for (const p of ['boom', 'triangle', 'tock', 'tick', 'taiko'] as PercId[]) for (let v = 0; v < PERC[p].n; v++) out.push(`p:${p}:${v}`); return out;
  }
  /** Scale degrees that fit any chord of this score, ascending from `lo`. */
  safe(lo: number, n: number): number[] { const pcs = this.score.safe.split(/\s+/).map(pcOf), r: number[] = []; for (let m = lo; r.length < n && m < lo + 60; m++) if (pcs.includes(((m % 12) + 12) % 12)) r.push(m); return r; }
  tonic(lo: number): number { return above(pcOf(this.score.key), lo); }
  play(inst: InstId, midi: number, t: number, dur: number, vel: number, out: AudioNode = this.stingBus.in, det = 0): void { this.mix.note(out, inst, midi, t, dur, vel, det); }
  grid(units: number, wait?: number): number { return this.deck?.grid(units, wait) ?? this.mix.now + (wait ?? 0); }
  get unit(): number { return this.deck?.unit ?? 0.25; }
  chordTones(t: number, lo: number, n: number): number[] { const c = this.deck?.chord(t); if (!c) return this.safe(lo, n); const r: number[] = []; for (let m = lo; r.length < n && m < lo + 60; m++) if (c.pcs.includes(((m % 12) + 12) % 12)) r.push(m); return r; }

  /* ---- stings */
  /** A toy horn on the windowsill: fifth to tonic. */
  waveHorn(boss: boolean): void {
    const t = this.mix.now + 0.03, k = this.tonic(58), f = k - 5; const s = this.stingBus.in; this.mix.duck(-7, 1.1, 1); this.play('horn', f, t, 0.2, 0.85); this.play('horn', f, t + 0.25, 0.13, 0.7); this.play('horn', k, t + 0.42, boss ? 1.5 : 1.0, 1); this.play('horn', boss ? k + 6 - (this.safeHas(k + 6) ? 0 : 1) : k + 7, t + 0.46, boss ? 1.45 : 0.95, 0.5, this.wide.in); this.play('glock', k + 24, t + 0.42, 0.5, 0.35, this.wide.in); this.mix.hit(s, 'taiko', t + 0.42, 0.8); this.mix.hit(s, 'boom', t + 0.42, boss ? 0.9 : 0.5);
  }
  private safeHas(m: number): boolean { return this.score.safe.split(/\s+/).map(pcOf).includes(((m % 12) + 12) % 12); }
  /** Lid closed, all accounted for. */
  waveClear(perfect: boolean): void {
    const t = this.grid(1, 0.06), u = clamp(this.unit * 0.5, 0.075, 0.13), up = this.safe(this.tonic(60) - 12, 10); this.mix.duck(-5, 1.6, 1.6); up.slice(0, 9).forEach((m, i) => this.play('harp', m, t + i * u, 1.2, 0.5 + i * 0.035)); const end = t + 9 * u, k = this.tonic(74); this.landing = end; const s = this.safe(this.tonic(72), 5);
    for (const m of s.slice(0, 3)) this.play('mbox', m, end + (m % 3) * 0.008, 1, 0.85); this.play('horn', k - 24 + 12, end, 0.7, 0.45, this.wide.in); this.play('felt', this.tonic(38), end, 1.4, 0.7); if (perfect) { s.forEach((m, i) => this.play('glock', Math.min(98, m + 12), end + 0.16 + i * 0.09, 0.4, 0.5 + 0.06 * i, this.wide.in)); this.mix.hit(this.wide.in, 'triangle', end + 0.16 + 5 * 0.09, 0.7); }
  }
  /** Cards are laid on the table: a chord that leans forward. */
  draft(): void { const t = this.grid(1, 0.04); this.safe(this.tonic(67), 6).forEach((m, i) => this.play(i % 2 ? 'glock' : 'mbox', m, t + i * 0.085, 0.6, 0.6 - i * 0.03, i % 2 ? this.wide.in : this.stingBus.in)); }
  /** Up the ladder by `level`: tower upgrades, stars, charms. */
  chime(n: number, delay = 0, vel = 0.6, inst: InstId = 'glock', out?: AudioNode): void { const t = this.mix.now + delay; const c = this.chordTones(t, 79, 7); for (let i = 0; i < n; i++) this.play(inst, Math.min(INST[inst].hi, c[i % c.length]), t + i * 0.07, 0.5, vel * (0.8 + 0.2 * i / n), out); }
  /** What a music box tower says, in tempo and in the harmony of the bar it lands in. */
  phrase(kind: '' | 'a' | 'b', out: AudioNode): void {
    const u = this.unit, t = this.grid(2, 0.03), c = this.chordTones(t, 74, 8); const P: [number, number, number][] = kind === 'a' ? [[0, 0, 0.8], [2, 2, 0.5], [2, 4, 0.5], [1, 6, 0.75], [3, 8, 0.5], [3, 10, 0.5]] : kind === 'b' ? [[4, 0, 0.6], [3, 2, 0.5], [2, 3, 0.45], [1, 4, 0.5], [0, 7, 0.4]] : [[1, 0, 0.7], [2, 1, 0.55], [4, 2, 0.75], [3, 4, 0.55]];
    const jump = Math.random() < 0.4 ? 1 : 0; for (const [i, at, v] of P) { const tt = t + at * u; const cc = at >= 5 ? this.chordTones(tt, 74, 8) : c; this.play('mbox', cc[Math.min(cc.length - 1, i + jump)], tt, 0.8, v, out); }
  }

  victory(): void {
    if (this.over) return; this.over = 'victory'; const S = this.shift; const P = parseSection(VICTORY, { bar: 6, key: 'd', scale: 'major' }, 'victory'); const u = 30 / 106, t0 = this.mix.now + 0.35; this.rest(0.35 + 58 * u, 0.5); const s = this.stingBus.in, w = this.wide.in; let v: number[] | null = null;
    P.pu!.forEach((n) => this.play('mbox', n.midi + S, t0 + n.t * u, n.dur * u, 0.7)); const T = t0 + 4 * u; const bar = (i: number): number => T + i * 6 * u;
    P.mel!.forEach((b, i) => b.forEach((n) => { const t = bar(i) + n.t * u; this.play('mbox', n.midi + S, t, n.dur * u, n.acc ? 1 : 0.82); this.play('violin', n.midi + S - 12, t, n.dur * u, i < 4 ? 0.5 : 0.75, w); if (n.dur >= 2 && i >= 4) this.play('glock', Math.min(100, n.midi + S + 12), t, 0.4, 0.4, w); }));
    P.lines.cnt.forEach((b, i) => b.forEach((n) => { this.play('horn', n.midi + S, bar(i) + n.t * u, n.dur * u, i < 4 ? 0.45 : 0.7); }));
    P.ch.forEach((b, i) => b.forEach((c) => { const t = bar(i) + c.t * u; if (i > 7) return; v = voice(c, 4, 54, 76, v); const bass = above(c.bass, 38); this.play('felt', bass + S, t, c.dur * u, 0.75); v.forEach((m, k) => { this.play('strings', m + S, t, c.dur * u + 0.2, i < 4 ? 0.4 : 0.62, w); this.play('harp', m + S, t + k * 0.03, 2, 0.6); if (c.dur >= 4) this.play('harp', m + S + (k < 2 ? 12 : 0), t + (2 + k) * u, 1.5, 0.45); }); }));
    for (const i of [0, 4, 7]) { this.mix.hit(s, 'taiko', bar(i), i === 7 ? 1 : 0.7); this.mix.hit(s, 'boom', bar(i), i === 7 ? 0.8 : 0.45); } const e = bar(7); [62, 69, 74].forEach((m, i) => this.play('bell', Math.max(48, m + S - 12 * (m + S > 78 ? 1 : 0)), e + i * 0.02, 3, 0.55, w)); this.mix.hit(w, 'triangle', e, 0.8); [74, 78, 81, 86, 90, 93].forEach((m, i) => this.play('glock', Math.min(104, m + S), e + 0.3 + i * 0.075, 0.6, 0.45, w));
  }
  /** The spring runs down. */
  defeat(): void {
    if (this.over) return; this.over = 'defeat'; const S = this.shift, P = parseSection(DEFEAT, { bar: 6, key: 'd', scale: 'harmonic' }, 'defeat'); this.rest(24, 0.35); const r = new Rand(3), t0 = this.mix.now + 0.9, U = 30 / 84, total = 24; const at = (u: number): number => t0 + U * (u + 0.028 * u * u), sag = (u: number): number => -190 * (u / total) ** 2.2, s = this.stingBus.in; this.mix.hit(this.wide.in, 'boom', this.mix.now + 0.05, 0.7);
    P.pu!.forEach((n) => this.play('mbox', n.midi + S, at(n.t), 1, 0.62)); P.mel!.forEach((b, i) => b.forEach((n) => { const u = 4 + i * 6 + n.t; this.play('mbox', n.midi + S, at(u), 1, 0.8 - 0.018 * u, s, sag(u) + r.bi() * 6); })); P.ch.forEach((b, i) => b.forEach((c) => { const u = 4 + i * 6 + c.t; const v = voice(c, 3, 60, 74, null); v.forEach((m, k) => this.play('mbox', m + S, at(u + k * 1.5), 1, 0.4 - 0.01 * u, this.wide.in, sag(u))); this.play('strings', above(c.root, 50) + S, at(u), at(u + 6) - at(u), 0.4, this.wide.in, sag(u) * 0.3); }));
    for (let u = 0; u < total + 4; u += 1) if (r.chance(0.8)) this.mix.hit(this.wide.in, u % 2 ? 'tock' : 'tick', at(u), 0.4); this.mix.hit(s, 'tock', at(29.5), 0.6); this.mix.hit(this.wide.in, 'boom', at(29.5), 0.35);
  }
}
