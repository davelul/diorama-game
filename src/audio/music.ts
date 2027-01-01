/** Plays the scores: one deck per scene, bar by bar, listening to the state of play. Also owns the stings and everything tuned. */
import { Arranger, parseSection, type Bar, type Situation } from './arranger';
import type { Bank } from './bank';
import { clamp, Rand } from './dsp/core';
import { INST, type InstId } from './dsp/instruments';
import { PERC, RISE, type PercId } from './dsp/perc';
import { noteKey } from './dsp/render';
import { settle, type Channel, type Mix } from './mix';
import type { Plan } from './plan';
import { AFTER, DAWN, DEFEAT, scoreById, scoreFor, VICTORY, type BossId, type SceneId, type Score, isNight } from './scores';
import { above, pcOf, voice, type Chord } from './theory';

export type { SceneId } from './scores';
const HORIZON = 0.75;   // seconds of music handed to the audio clock in advance: survives a dropped frame or thirty

/* ---------------------------------------------------------------- one score, playing */
class Deck {
  readonly arr: Arranger; readonly out: GainNode; readonly send: GainNode; private ch = new Map<string, Channel>(); private level = new Map<string, number>(); private queue: { t: number; f: (t: number) => void }[] = []; private qi = 0; private bars: { t: number; bar: Bar }[] = []; private nextAt = -1; running = false; onBar: ((bar: Bar, t: number) => void) | null = null;
  constructor(readonly score: Score, private readonly mix: Mix, seed: number) {
    this.arr = new Arranger(score, seed); this.out = mix.ctx.createGain(); this.send = mix.ctx.createGain(); this.out.gain.value = 0; this.send.gain.value = 0; this.out.connect(mix.music); this.send.connect(mix.musicSend);
    for (const [k, L] of Object.entries(score.leads)) this.ch.set('L:' + k, mix.channel(this.out, this.send, L.pan ?? 0, L.send ?? 0.25)); for (const p of score.parts) this.ch.set(p.id, mix.channel(this.out, this.send, p.pan ?? 0, p.send ?? 0.25)); for (const c of this.ch.values()) c.in.gain.value = 0;
  }
  fade(to: number, secs: number): void { const t = this.mix.now; for (const g of [this.out.gain, this.send.gain]) { settle(g, t); g.setTargetAtTime(to * this.score.g, t, secs / 3); } }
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
  /** semitones the bar at `t` is lifted by, seen from the key it says on the score (a score that is written in one key and played in another says the latter) */
  lift(t: number): number { const b = this.at(t); return b ? b.bar.tr - this.arr.transpose : 0; }
  get unit(): number { return this.bars.length ? this.bars[this.bars.length - 1].bar.unit : this.arr.unitSec; }
  downbeat(): number { return this.running && this.nextAt > 0 ? this.nextAt : this.mix.now; }
}

/* ---------------------------------------------------------------- the conductor */
export class Music {
  scene: SceneId | null = null; private deck: Deck | null = null; private old: { d: Deck; until: number }[] = []; private stingBus!: Channel; private wide!: Channel; private resumeAt = 0; private seed = 1; private quiet = false; private over: '' | 'victory' | 'defeat' = ''; private mode: Situation['mode'] = 'build'; private landing = 0; private token = 0; private hold: Channel | null = null; private boss: { kind: BossId; deck: Deck | null; at: number; seen: boolean; late: boolean } | null = null; private wanted = ''; private next: BossId | null = null; private keep = new Set<string>(); private bossKeep = new Set<string>();
  constructor(private readonly mix: Mix, private readonly bank: Bank) { this.freshStings(); }
  /** Whatever fanfare is still sounding belongs to the scene we are leaving. */
  private freshStings(): void { this.line.length = 0; const now = this.mix.now, m = this.mix; for (const c of [this.stingBus, this.wide]) if (c) { c.in.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => { c.pan.disconnect(); c.send.disconnect(); }, 2500); } this.stingBus = m.channel(m.sting, m.musicSend, 0, 0.35); this.wide = m.channel(m.sting, m.musicSend, 0.3, 0.4); this.stingBus.in.gain.value = this.wide.in.gain.value = 0.84; }
  /** whoever has the floor */
  private get cur(): Deck | null { return this.boss?.deck?.running ? this.boss.deck : this.deck; }
  get score(): Score { return scoreFor(this.scene ?? 'menu'); }
  /** semitones from D to this level's tonic, the short way round */
  private get shift(): number { const d = (pcOf(this.score.key) - 2 + 12) % 12; return d > 6 ? d - 12 : d; }

  setScene(id: SceneId): void {
    const same = this.scene === id && this.deck?.running && !this.over && !this.boss, ended = !!this.over; this.dropBoss(0.8); this.scene = id; if (!same) this.line.length = 0; this.over = ''; if (same) return; if (this.quiet || ended) this.freshStings(); this.quiet = false; this.resumeAt = 0; this.landing = 0; this.mode = 'build'; this.wanted = ''; this.next = null; const token = ++this.token; if (this.deck) this.retire(this.deck, 1.4); this.deck = null; const sc = this.score; void this.mix.room(sc.room, sc.wet); void this.load(sc, id === 'menu', () => token === this.token);
  }
  private async load(sc: Score, menu: boolean, current: () => boolean): Promise<void> {
    const k: Plan = await this.bank.plan(sc.id); if (!current()) return; const sting = this.stingKeys(); this.bank.cancel(2); this.bank.cancel(4); this.bank.cancel(5); this.bank.want(k.first, 2); this.bank.want(k.calm, 4); this.bank.want(sting, menu ? 5 : 4); this.bank.want(k.rest, 5);
    this.keep = new Set([...k.first, ...k.calm, ...k.rest, ...sting]); this.bossKeep.clear(); this.tidy(); await this.bank.ready(k.first, 12000); if (!current()) return;
    const d = new Deck(sc, this.mix, 7 + this.seed++ * 13); this.deck = d; d.fade(1, menu ? 2.4 : 1.6); d.start(Math.max(this.mix.now + 0.12, this.resumeAt));
  }
  private tidy(): void { this.bank.prune(140e6, (q) => this.keep.has(q) || this.bossKeep.has(q) || q[0] === 's' || q[0] === 'i'); }
  private retire(d: Deck, secs: number): void { d.halt(); d.fade(0, secs); this.old.push({ d, until: this.mix.now + secs * 2.2 }); }
  /** `gone`: how much of the boss has been worn down, 0..1; -1 when there is none. */
  update(sit: Situation, gone = -1): void {
    const now = this.mix.now; if (this.line.length) this.read(now); for (let i = this.old.length - 1; i >= 0; i--) if (now > this.old[i].until) { this.old[i].d.dispose(); this.old.splice(i, 1); }
    if (this.quiet && now > this.resumeAt) { this.quiet = false; const d = this.deck; if (d) { d.fade(this.over === 'defeat' ? 0.55 : 0.85, 3); d.start(now + 0.1); } }
    const b = this.boss; if (b && !this.over) {
      if (gone >= 0) b.seen = true; else if (b.seen || now > b.at + 1) { this.afterBoss(sit); this.mode = sit.mode; }
      // its band never turned up (a very slow machine): the island's own dark section will do
      if (this.boss && !b.deck && !b.late && now > b.at + 3) { b.late = true; this.deck?.fade(1, 0.6); this.deck?.start(now + 0.1); }
      if (this.boss?.deck) { this.boss.deck.pump({ mode: 'wave', intensity: 0.35 + 0.65 * clamp(gone, 0, 1), night: sit.night }); return; }
    }
    // a new situation does not wait for the end of a slow bar, only for the next beat that makes sense
    if (sit.mode !== this.mode) { const was = this.mode; this.mode = sit.mode; const d = this.deck; if (d && !this.over) { if (sit.mode === 'wave' && was !== 'boss') d.cut(d.grid(2, 0.95)); else if (sit.mode === 'boss') d.cut(d.grid(2, 1.9)); else if (this.landing > now + 0.1) d.cut(this.landing); } }
    this.deck?.pump(this.over ? { mode: 'build', intensity: 0, night: sit.night } : sit);
  }

  /* ---- a boss */
  /** One is on the programme: have its band in the wings. */
  foresee(kind: BossId): void {
    if (!this.scene || this.scene === 'menu' || !this.deck || this.next === kind) return; const id = `${kind}@${this.score.id}`; this.next = kind; this.wanted = id;
    void this.bank.plan(id).then((p) => { if (this.wanted !== id) return; this.bossKeep = new Set([...p.first, ...p.calm, ...p.rest]); this.bank.want(p.first, 3); this.bank.want(p.calm, 4); this.bank.want(p.rest, 5); this.tidy(); });
  }
  /** Everything stops. Something low says the four notes, a breath is held, and with the leap it is there: `dur` seconds from now. */
  entrance(kind: BossId, dur: number): void {
    if (this.over || !this.scene) return; const now = this.mix.now, at = now + Math.max(1.4, dur); if (this.boss) { this.blow(at, 0.7); return; }
    this.foresee(kind); const b = (this.boss = { kind, deck: null as Deck | null, at, seen: false, late: false }), id = `${kind}@${this.score.id}`; if (this.deck) { this.deck.halt(); this.deck.fade(0, Math.min(1.4, (at - now) * 0.4)); } this.breath(now, at);
    void this.bank.plan(id).then((p) => { this.bank.want(p.first, 0); return this.bank.ready(p.first, Math.max(800, (at - this.mix.now) * 1000 + 2600)); }).then(() => { if (this.boss !== b || b.late || this.over) return; const d = new Deck(scoreById(id), this.mix, 5 + this.seed++ * 17); b.deck = d; d.fade(1, 0.04); d.start(Math.max(this.mix.now + 0.12, at)); });
  }
  private breath(now: number, at: number): void {
    const m = this.mix, h = (this.hold = m.channel(m.sting, m.musicSend, 0, 0.12)), g = h.in.gain, len = at - now, still = at - 0.42, k = this.tonic(38), hi = this.tonic(50) > 60 ? this.tonic(50) - 12 : this.tonic(50); g.setValueAtTime(0.32, now); g.setTargetAtTime(0.5, now, len * 0.16); g.setTargetAtTime(1.25, now + len * 0.45, Math.max(0.05, (still - now - len * 0.45) * 0.42)); /* curves, not ramps: a cancelled ramp jumps back to where it began */ g.setTargetAtTime(0, still, 0.022);
    const u = Math.min(0.72, (len - 0.7) / 4.4), first = still - 4 * u; this.strike(h.in, 'boom', now + 0.02, 0.6); this.play('bowbass', k, now + 0.05, Math.max(0.3, first - now - 0.05), 0.7, h.in); for (const q of [hi, hi + 7]) this.play('strings', q, now + 0.1, len - 0.45, 0.42, h.in); this.play('strings', hi + 1, first + 2 * u, 2 * u, 0.4, h.in);
    [0, 2, -1, 0].forEach((d, i) => { const t = first + i * u; this.play('bowbass', k + d, t, u * 0.98, 0.8, h.in); this.play('horn', hi + d + (hi + d < 50 ? 12 : 0), t, u * 0.95, 0.34 + 0.1 * i, h.in); this.strike(h.in, 'taiko', t, 0.42 + 0.1 * i); if (i > 1) this.strike(h.in, 'taiko', t + u / 2, 0.36 + 0.08 * i); }); if (still - RISE > now) this.strike(h.in, 'rise', still - RISE, 0.62);
    this.blow(at, 1); setTimeout(() => { h.pan.disconnect(); h.send.disconnect(); }, (len + 4) * 1000);
  }
  private blow(at: number, v: number): void { const m = this.mix, s = this.stingBus.in, k = this.tonic(50) - (this.tonic(50) > 57 ? 12 : 0); this.strike(s, 'boom', at, v); this.strike(s, 'taiko', at, v); this.strike(this.wide.in, 'crash', at, 0.75 * v); this.play('horn', k + 12, at, 1.1, 0.8 * v); this.play('horn', k + 7, at, 1.1, 0.6 * v, this.wide.in); }
  /** It is down. The island takes its music back, and starts with the part everybody knows. */
  private afterBoss(sit: Situation): void { const now = this.mix.now, d = this.deck; this.dropBoss(1); if (!d || this.quiet) return; if (!d.running) { d.fade(1, 0.8); d.start(Math.max(now + 0.9, this.landing)); } if (sit.mode === 'wave') d.arr.refrain('wave'); }
  private dropBoss(secs: number): void { const b = this.boss; this.boss = null; if (this.hold && b && this.mix.now < b.at + 0.1) { settle(this.hold.in.gain, this.mix.now); this.hold.in.gain.setTargetAtTime(0, this.mix.now, 0.15); } this.hold = null; if (b?.deck) this.retire(b.deck, secs); }
  private rest(secs: number, fade = 0.4): void { this.quiet = true; this.resumeAt = this.mix.now + secs; this.dropBoss(fade); if (this.deck) { this.deck.halt(); this.deck.fade(0, fade); } }

  /* ---- tuned helpers: every melodic effect asks here, so nothing is ever out of key */
  private stingKeys(): string[] {
    const out: string[] = [], S = this.shift; const add = (i: InstId, lo: number, hi: number): void => { for (let m = lo; m <= hi; m++) { const k = noteKey(i, m); if (!out.includes(k)) out.push(k); } };
    add('crystal', 72 + S, 91 + S); add('glock', 79, 98); add('button', 74, 98); add('harp', 50 + S, 86 + S); if (this.scene !== 'menu') { add('horn', 50 + S, 70 + S); add('bowbass', 36, 52); add('ens', 69 + S, 90 + S); add('ebass', 31 + S, 43 + S); add('felt', 38 + S, 66 + S); add('violin', 62 + S, 76 + S); add('strings', 50 + S, 69 + S); add('bell', 60, 74); } if (isNight(this.scene ?? '')) { add('strings', 50 + S, 81 + S); add('harp', 86 + S, 98); add('crystal', 62, 72); add('glock', 72, 79); } add('kalimba', 67, 86); for (const p of (this.scene === 'menu' ? ['triangle'] : ['boom', 'triangle', 'kick', 'taiko', 'crash', 'rise', 'bd', 'sn', 'tom_h', 'tom_l', 'hat']) as PercId[]) for (let v = 0; v < PERC[p].n; v++) out.push(`p:${p}:${v}`); return out;
  }
  /** Scale degrees that fit any chord of this score, ascending from `lo`. */
  safe(lo: number, n: number, home = false): number[] { const up = home ? 0 : this.lift, pcs = (home ? this.score : this.cur?.score ?? this.score).safe.split(/\s+/).map((p) => (pcOf(p) + up) % 12), r: number[] = []; for (let m = lo; r.length < n && m < lo + 60; m++) if (pcs.includes(((m % 12) + 12) % 12)) r.push(m); return r; }
  tonic(lo: number, home = false): number { return above((pcOf(this.score.key) + (home ? 0 : this.lift)) % 12, lo); }
  /** Refrains sometimes come back a tone higher; everything tuned goes along. */
  private get lift(): number { return (this.cur?.lift(this.mix.now) ?? 0) % 12; }
  play(inst: InstId, midi: number, t: number, dur: number, vel: number, out: AudioNode = this.stingBus.in, det = 0): void { if (t > this.mix.now + 1) this.line.push({ t, f: (at) => { this.mix.note(out, inst, midi, at, dur, vel, det); } }); else this.mix.note(out, inst, midi, t, dur, vel, det); }
  private strike(out: AudioNode, perc: PercId, t: number, vel: number): void { if (t > this.mix.now + 1) this.line.push({ t, f: (at) => { this.mix.hit(out, perc, at, vel); } }); else this.mix.hit(out, perc, t, vel); }
  /** Longer pieces wait here and are handed to the clock a second at a time: nothing piles up, and leaving the room ends them. */
  private line: { t: number; f: (t: number) => void }[] = [];
  private read(now: number): void { const L = this.line; for (let i = L.length - 1; i >= 0; i--) if (L[i].t < now + 0.8) { const e = L[i]; L[i] = L[L.length - 1]; L.pop(); e.f(e.t); } }
  grid(units: number, wait?: number): number { return this.cur?.grid(units, wait) ?? this.mix.now + (wait ?? 0); }
  get unit(): number { return this.cur?.unit ?? 0.25; }
  chordTones(t: number, lo: number, n: number): number[] { const c = this.cur?.chord(t); if (!c) return this.safe(lo, n); const r: number[] = []; for (let m = lo; r.length < n && m < lo + 60; m++) if (c.pcs.includes(((m % 12) + 12) % 12)) r.push(m); return r; }

  /* ---- stings */
  /** The horn by the Hearth: fifth to tonic. */
  waveHorn(boss: boolean): void {
    const t = this.mix.now + 0.03, k = this.tonic(58), f = k - 5; const s = this.stingBus.in; this.mix.duck(-7, 1.1, 1); this.play('horn', f, t, 0.2, 0.85); this.play('horn', f, t + 0.25, 0.13, 0.7); this.play('horn', k, t + 0.42, boss ? 1.5 : 1.0, 1); this.play('horn', boss ? k + 6 - (this.safeHas(k + 6) ? 0 : 1) : k + 7, t + 0.46, boss ? 1.45 : 0.95, 0.5, this.wide.in); this.play('glock', k + 24, t + 0.42, 0.5, 0.35, this.wide.in); this.strike(s, 'taiko', t + 0.42, 0.8); this.strike(s, 'boom', t + 0.42, boss ? 0.9 : 0.5);
  }
  private safeHas(m: number): boolean { return this.safe(m, 1)[0] === m; }
  /** Quiet again, all accounted for. */
  waveClear(perfect: boolean): void {
    const t = this.grid(1, 0.06), u = clamp(this.unit * 0.5, 0.075, 0.13), up = this.safe(this.tonic(60, true) - 12, 10, true); this.mix.duck(-5, 1.6, 1.6); up.slice(0, 9).forEach((m, i) => this.play('harp', m, t + i * u, 1.2, 0.5 + i * 0.035)); const end = t + 9 * u, k = this.tonic(74, true); this.landing = end; const s = this.safe(this.tonic(72, true), 5, true);
    for (const m of s.slice(0, 3)) this.play('crystal', m, end + (m % 3) * 0.008, 1, 0.85); this.play('horn', k - 24 + 12, end, 0.7, 0.45, this.wide.in); this.play('felt', this.tonic(38, true), end, 1.4, 0.7); if (perfect) { s.forEach((m, i) => this.play('glock', fit(m + 12, 98), end + 0.16 + i * 0.09, 0.4, 0.5 + 0.06 * i, this.wide.in)); this.strike(this.wide.in, 'triangle', end + 0.16 + 5 * 0.09, 0.7); }
  }
  /** Called in while the last ones are still walking: no time for a last chord. The horn doubles its pace and the band goes straight to the refrain. */
  early(): void {
    const t = this.grid(1, 0.04), k = this.tonic(58), s = this.stingBus.in, w = this.wide.in; this.mix.duck(-5, 0.9, 0.9); [[k - 5, 0, 0.8], [k, 0.13, 0.85], [k + 7, 0.26, 1]].forEach(([m, d, v]) => { this.play('horn', m, t + d, d > 0.2 ? 0.75 : 0.1, v); }); this.play('horn', k + 12, t + 0.26, 0.7, 0.55, w); this.safe(this.tonic(79), 5).forEach((m, i) => { this.play('glock', fit(m, 98), t + 0.26 + i * 0.055, 0.4, 0.5 + 0.05 * i, w); }); this.strike(s, 'taiko', t + 0.26, 0.8); this.strike(w, 'crash', t + 0.26, 0.5);
    const d = this.deck; if (d?.running && !this.boss) { d.cut(d.grid(2, 0.55)); d.arr.refrain('wave'); }
  }
  /** Cards are laid on the table: a chord that leans forward. */
  draft(): void { const t = this.grid(1, 0.04); this.safe(this.tonic(67), 6).forEach((m, i) => this.play(i % 2 ? 'glock' : 'crystal', m, t + i * 0.085, 0.6, 0.6 - i * 0.03, i % 2 ? this.wide.in : this.stingBus.in)); }
  /** Up the ladder by `level`: tower upgrades, stars, charms. */
  chime(n: number, delay = 0, vel = 0.6, inst: InstId = 'glock', out?: AudioNode): void { const t = this.mix.now + delay; const c = this.chordTones(t, 79, 7); for (let i = 0; i < n; i++) this.play(inst, Math.min(INST[inst].hi, c[i % c.length]), t + i * 0.07, 0.5, vel * (0.8 + 0.2 * i / n), out); }
  /** What a tower that sings says, in tempo and in the harmony of the bar it lands in. */
  phrase(kind: '' | 'a' | 'b', out: AudioNode): void {
    const u = this.unit, t = this.grid(2, 0.03), c = this.chordTones(t, 74, 8); const P: [number, number, number][] = kind === 'a' ? [[0, 0, 0.8], [2, 2, 0.5], [2, 4, 0.5], [1, 6, 0.75], [3, 8, 0.5], [3, 10, 0.5]] : kind === 'b' ? [[4, 0, 0.6], [3, 2, 0.5], [2, 3, 0.45], [1, 4, 0.5], [0, 7, 0.4]] : [[1, 0, 0.7], [2, 1, 0.55], [4, 2, 0.75], [3, 4, 0.55]];
    const jump = Math.random() < 0.4 ? 1 : 0; for (const [i, at, v] of P) { const tt = t + at * u; const cc = at >= 5 ? this.chordTones(tt, 74, 8) : c; this.play('crystal', cc[Math.min(cc.length - 1, i + jump)], tt, 0.8, v, out); }
  }

  /* ---- the Night Horde */
  /** The party climbs a step: four notes, never quite the same four, and every fifth time the horn stands up. */
  levelUp(level: number): void {
    const t = this.grid(1, 0.03), s = this.safe(this.tonic(69), 9), P = [[0, 2, 3, 5], [0, 1, 3, 5], [1, 2, 4, 5], [0, 3, 4, 7]][level & 3], w = this.wide.in; this.mix.duck(-3, 0.35, 0.7);
    P.forEach((k, i) => { this.play('crystal', s[k], t + i * 0.075, 0.8, 0.62 + 0.08 * i); if (i > 1) this.play('glock', fit(s[k] + 12, 98), t + i * 0.075, 0.5, 0.4, w); }); this.play('harp', s[0] - 12, t, 1, 0.5, w); if (level % 5 === 0) { const e = t + 0.225; this.play('horn', fit(s[0], 70), e, 0.7, 0.62); this.play('horn', fit(s[2], 70), e, 0.7, 0.45, w); this.strike(w, 'triangle', e, 0.6); }
  }
  /** One prize after the other comes out of the chest, each a step further up; `n` = 1, 3 or 5, `dur` = as long as it takes to open. */
  prizes(n: number, dur: number): void {
    const now = this.mix.now, s = this.safe(this.tonic(67), 12), w = this.wide.in; this.mix.duck(-6, dur * 0.8, 1.2);
    for (let i = 0; i < n; i++) { const t = now + dur * (0.24 + 0.6 * i / n), last = i === n - 1; [0, 2, 4].forEach((k, j) => { this.play('crystal', s[i + k], t + j * 0.045, 1, 0.7 + 0.06 * i); if (last) this.play('glock', fit(s[i + k] + 12, 98), t + 0.02 + j * 0.05, 0.6, 0.5, w); }); this.play('harp', s[i] - 12, t, 1.4, 0.6, w); this.strike(w, 'tom_h', t, 0.35 + 0.1 * i); if (last && n > 1) { this.play('horn', fit(s[i], 70), t, 0.9, 0.5 + 0.06 * n); this.play('horn', fit(s[i + 2], 70), t, 0.9, 0.42, w); } if (last && n > 3) { this.strike(w, 'crash', t, 0.6); this.strike(this.stingBus.in, 'taiko', t, 0.8); } }
  }
  /** A thing becomes what it always wanted to be. */
  evolve(): void {
    const t = this.grid(1, 0.05), s = this.safe(this.tonic(62) - 12, 14), at = t + 0.52, S = this.stingBus.in, w = this.wide.in; this.mix.duck(-9, 1.5, 1.8, 0.03); for (let i = 0; i < 9; i++) this.play('harp', s[i], t + i * 0.055, 1.2, 0.5 + 0.03 * i, w); this.strike(w, 'rise', Math.max(this.mix.now, at - RISE), 0.4);
    this.strike(w, 'crash', at, 0.6); this.strike(S, 'taiko', at, 0.85); this.strike(S, 'boom', at, 0.5); const k = s.filter((m) => m >= 50); [0, 2, 4].forEach((i) => { this.play('horn', fit(k[i], 70), at, 1.3, 0.62); this.play('ens', fit(k[i] + 24, 88), at, 1.2, 0.55, w); }); [4, 5, 6, 7, 8].forEach((i, n) => this.play('glock', fit(s[i] + 24, 98), at + 0.08 + n * 0.06, 0.6, 0.5, w)); this.play('crystal', s[7] + 12, at, 1, 0.9);
  }
  /** The night is over: nobody runs any more. The turn once again, in major, over a cup of something. */
  dawn(): void {
    if (this.over) return; this.over = 'victory'; const S = this.shift, P = parseSection(DAWN, { bar: 8, key: 'd', scale: 'major' }, 'dawn'), u = 30 / 92, m = this.mix, T = m.now + 0.5 + 4 * u, s = this.stingBus.in, w = this.wide.in, r = new Rand(23), bar = (i: number): number => T + i * 8 * u, H = (): number => r.bi() * 0.009; this.rest(T - m.now + 68 * u, 1.1); for (const g of [s.gain, w.gain]) g.setTargetAtTime(0.62, m.now, 0.1); let v: number[] | null = null;
    P.pu!.forEach((n, i) => this.play('crystal', n.midi + S, T + (i - 4) * u, u, 0.55 + 0.05 * i));
    P.mel!.forEach((b, i) => b.forEach((n) => { const t = bar(i) + n.t * u; this.play('violin', n.midi + S - 12, t + H(), n.dur * u, i < 3 ? 0.5 : 0.62, s); this.play('crystal', n.midi + S, t, n.dur * u, n.acc ? 0.8 : 0.62); if (i > 2) this.play('ens', n.midi + S, t - 0.03, n.dur * u + 0.06, 0.36 + 0.03 * i, w); }));
    P.lines.cnt.forEach((b, i) => { if (i > 1) b.forEach((n) => this.play('horn', n.midi + S, bar(i) + n.t * u, n.dur * u, 0.38 + 0.03 * i, w)); });
    P.ch.forEach((b, i) => b.forEach((c) => { const t = bar(i) + c.t * u, d = c.dur * u; v = voice(c, 4, 54, 76, v); const lo = above(c.bass, 38) + S; this.play('felt', lo, t, d, 0.6); if (i > 2) this.play('ebass', lo > 43 + S ? lo - 12 : lo, t, d * 0.9, 0.55); v.forEach((n, k) => { this.play('strings', n + S, t, d + 0.3, 0.42, w); for (let q = k; q < c.dur; q += v!.length) this.play('harp', n + S + (q > 3 ? 12 : 0), t + q * u + H(), 1.6, 0.42); }); }));
    const e = bar(8); [62, 69, 74].forEach((q, i) => { this.play('strings', q + S - (q > 70 ? 12 : 0) + (i === 2 ? 4 : 0), e, 6 * u, 0.45, w); this.play('bell', Math.max(48, q + S - 12 * (q + S > 74 ? 1 : 0)), e + i * 0.02, 3, 0.42, w); }); this.play('felt', 38 + S, e, 4 * u, 0.7); [74, 78, 81, 86, 90].forEach((q, i) => this.play('glock', fit(q + S, 98), e + u + i * 0.09, 0.6, 0.36, w)); this.strike(w, 'triangle', e, 0.6);
  }

  /** The refrain, in major, with everybody. A quarter of a minute. */
  victory(): void {
    if (this.over) return; this.over = 'victory'; const S = this.shift, P = parseSection(VICTORY, { bar: 6, key: 'd', scale: 'major' }, 'victory'), u = 30 / 104, t0 = this.mix.now + 0.4; this.rest(0.4 + 54 * u, 0.5); const s = this.stingBus.in, w = this.wide.in, m = this.mix, T = t0 + 4 * u, loose = new Rand(11), bar = (i: number): number => T + i * 6 * u, H = (): number => loose.bi() * 0.007; let v: number[] | null = null; for (const g of [s.gain, w.gain]) g.setTargetAtTime(0.54, m.now, 0.05);  // everybody at once: each a little less
    P.pu!.forEach((n, i) => { this.play('crystal', n.midi + S, t0 + n.t * u, n.dur * u, 0.7); this.play('horn', n.midi + S - 12, t0 + n.t * u, n.dur * u * 0.95, 0.4 + 0.08 * i, w); }); this.strike(w, 'rise', Math.max(m.now, T - RISE), 0.5);
    P.mel!.forEach((b, i) => b.forEach((n) => { const t = bar(i) + n.t * u; this.play('crystal', n.midi + S, t, n.dur * u, n.acc ? 1 : 0.8); this.play('ens', n.midi + S, t - 0.03, n.dur * u + 0.06, n.acc ? 0.8 : 0.68, s); this.play('violin', n.midi + S - 12, t + H(), n.dur * u, 0.62, w); if (n.dur >= 3) this.play('glock', fit(n.midi + S + 12, 98), t, 0.4, 0.36, w); }));
    P.lines.cnt.forEach((b, i) => b.forEach((n) => { this.play('horn', n.midi + S, bar(i) + n.t * u, n.dur * u, i < 3 ? 0.55 : 0.68); }));
    P.ch.forEach((b, i) => b.forEach((c) => { const t = bar(i) + c.t * u; if (i > 6) return; v = voice(c, 4, 54, 76, v); const lo = above(c.bass, 38) + S, low = lo > 43 + S ? lo - 12 : lo; this.play('felt', lo, t, c.dur * u, 0.7); for (let q = 0; q < c.dur; q += 3) this.play('ebass', q % 6 === 3 && c.dur === 6 && i < 6 ? low + 7 > 43 + S ? low : low + 7 : low, t + q * u + H(), 2.2 * u, 0.72); v.forEach((n, k) => { this.play('strings', n + S, t, c.dur * u + 0.2, 0.5, w); for (let q = k; q < c.dur; q += v!.length) this.play('harp', n + S + (q > 3 ? 12 : 0), t + q * u + H(), 1.6, 0.5); }); }));
    for (let i = 0; i < 6; i++) for (const [p, at, g] of [['bd', 0, 0.85], ['bd', i % 2 ? 2 : 5, 0.45], ['sn', 3, 0.7], ['hat', 1, 0.4], ['hat', 2, 0.5], ['hat', 4, 0.4], ['hat', 5, 0.5]] as const) if (i < 5 || at < 3) this.strike(s, p, bar(i) + at * u + H(), g);
    (['sn', 'sn', 'tom_h', 'tom_h', 'tom_l', 'tom_l'] as const).forEach((p, i) => { this.strike(s, p, bar(5) + (3 + i / 2) * u + H(), 0.5 + 0.07 * i); }); for (const [i, g] of [[0, 0.7], [3, 0.55], [6, 0.8]] as const) { this.strike(w, 'crash', bar(i), g); this.strike(s, 'taiko', bar(i), g); this.strike(s, 'boom', bar(i), g * 0.7); }
    const e = bar(6); [62, 69, 74].forEach((q, i) => { this.play('bell', Math.max(48, q + S - 12 * (q + S > 78 ? 1 : 0)), e + i * 0.02, 3, 0.5, w); this.play('strings', q + S - (q > 70 ? 12 : 0) + (i === 2 ? 4 : 0), e, 9 * u, 0.5, w); }); this.play('felt', 38 + S, e, 3, 0.8); this.play('ebass', 38 + S, e, 6 * u, 0.8); this.strike(w, 'triangle', e, 0.8); [74, 78, 81, 86, 90, 93].forEach((q, i) => this.play('glock', fit(q + S, 98), e + 2 * u + i * 0.075, 0.6, 0.45, w)); [50, 57, 62, 66, 69, 74].forEach((q, i) => this.play('harp', q + S, e + i * 0.045, 3, 0.6));
  }
  /** The star goes out before the turn is finished: slower and lower, over a heart that does the same. A second of nothing. Then the piano finishes it. */
  defeat(): void {
    if (this.over) return; this.over = 'defeat'; const S = this.shift, P = parseSection(DEFEAT, { bar: 6, key: 'd', scale: 'harmonic' }, 'defeat'), Q = parseSection(AFTER, { bar: 6, key: 'd', scale: 'harmonic' }, 'after'), r = new Rand(3), t0 = this.mix.now + 0.9, U = 30 / 92, s = this.stingBus.in, w = this.wide.in, end = 15, at = (u: number): number => t0 + U * (u + 0.045 * u * u), sag = (u: number): number => -130 * (u / end) ** 2.4;
    const c0 = at(end) + 1.5, V = 0.42, on = (i: number, t: number): number => c0 + (i * 6 + t) * V; this.rest(on(3, 0) - this.mix.now + 2.5, 0.35); this.strike(w, 'boom', this.mix.now + 0.05, 0.7);
    P.pu!.forEach((n) => this.play('crystal', n.midi + S, at(n.t), 1, 0.66)); P.mel!.forEach((b, i) => b.forEach((n) => { const u = 4 + i * 6 + n.t; this.play('crystal', n.midi + S, at(u), 1, 0.8 - 0.02 * u, s, sag(u) + r.bi() * 5); })); P.ch.forEach((b, i) => b.forEach((c) => { const u = 4 + i * 6 + c.t; voice(c, 3, 60, 74, null).forEach((m, k) => { if (u + k * 1.5 < end) this.play('crystal', m + S, at(u + k * 1.5), 1, 0.4 - 0.01 * u, w, sag(u)); }); this.play('strings', above(c.root, 50) + S, at(u), at(Math.min(end, u + 6)) - at(u), 0.36, w, sag(u) * 0.3); }));
    for (let u = 0; u < end; u += 3) { this.strike(s, 'kick', at(u), 0.5 - 0.018 * u); this.strike(s, 'kick', at(u) + 0.2 + 0.006 * u, 0.3 - 0.012 * u); }
    let v: number[] | null = null; Q.ch.forEach((b, i) => b.forEach((c) => { const t = on(i, c.t), last = i === 2, d = last ? 4.5 : c.dur * V; v = voice(c, 3, 52, 68, v); this.play('felt', above(c.bass, 38) + S, t, d, 0.62); v.forEach((m, k) => { this.play('strings', m + S, t, d + 0.25, last ? 0.5 : 0.42, w); this.play('felt', Math.min(m, 66) === m ? m + S : m - 12 + S, t + (k + 1) * V * (last ? 0.35 : 0.9), d, 0.42); }); }));
    Q.mel!.forEach((b, i) => b.forEach((n) => { this.play('violin', n.midi + S - 12, on(i, n.t), n.dur * V + (n.acc ? 1.8 : 0), n.acc ? 0.62 : 0.52, s); if (i) this.play('crystal', n.midi + S, on(i, n.t) + 0.012, 1, 0.42 + 0.05 * i, w); })); Q.lines.cnt.forEach((b, i) => b.forEach((n) => { this.play('horn', n.midi + S, on(i, n.t), n.dur * V + (i === 2 ? 1.6 : 0), 0.36, w); })); this.play('glock', fit(86 + S, 98), on(2, 4.2), 1, 0.34, w);
  }
}
/** down by octaves until the little bars reach */
const fit = (m: number, hi: number): number => { while (m > hi) m -= 12; return m; };
