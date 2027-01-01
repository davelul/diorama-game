/** A guest's session: plays back the host's world, predicts its own hero, and sends inputs and commands. */
import { abilityOf, DASH } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import type { LevelDef } from '@/levels/types';
import { autoAim } from '@/sim/aim';
import { foesOf, groundOf, towersOf } from '@/sim/foes';
import { landing, type Ground } from '@/sim/landing';
import { Sim } from '@/sim/sim';
import { SLOTS, TICK, type AbilitySlot, type Command, type Form, type GameState, type Hero, type MoveInput, type Projectile, type RunSetup, type SimEvent } from '@/sim/types';
import type { BitReader } from './bits';
import { ClientBase, IDLE, type ClientOptions } from './client-base';
import { entity, readEvents, readFrame, type Frame } from './codec';
import { Predictor, type Pending } from './predict';
import { quantInput, type SnapHead } from './protocol';
import { HEROES, TABLES } from './schema';
import { Timeline } from './timeline';
import type { NetSession } from './view';

/** The point of a cast, so fine that both sides reckon from the very same number. */
const fine = (v: number): number => Math.round(v * 64) / 64;
/** what an event of our own is known by when the host's word for it comes */
const sign = (e: SimEvent & { e: 'dash' | 'cast' }): string => (e.e === 'dash' ? 'dash' : e.slot + (e.again ? '!' : ''));
export class NetClientSession extends ClientBase<Pending> implements NetSession {
  readonly online = true as const; readonly state: GameState; readonly timeline: Timeline; readonly predictor: Predictor; readonly localSlots: number[];
  private frames = new Map<number, Frame>(); private dashNext = false; private moveNext: Pick<Pending, 'leap' | 'ride'> = {}; private readonly ground: Ground;
  /** effects shown ahead of the host's word: swallow the echo, and hold the cooldown dial until the host has caught up */
  private echo: { e: string; at: number }[] = []; private cast: Record<AbilitySlot, number> & { cmd: number } | null = null; private shots = new Map<number, { gx: number; gz: number; gy: number; tick: number }>();

  constructor(setup: RunSetup, readonly def: LevelDef, slot: number, o: ClientOptions = {}) {
    super(slot, o); this.localSlots = [slot];
    this.state = new Sim(setup, def).state; this.timeline = new Timeline(this.state); this.timeline.onTick = (k) => this.nudge(k);
    this.predictor = new Predictor(slot, def); this.ground = groundOf(def, []);
  }
  get alpha(): number { return this.timeline.alpha; }
  setInput(slot: number, i: MoveInput): void { if (slot === this.slot) this.input = quantInput(i); }
  send(slot: number, cmd: Command): void {
    if (slot !== this.slot || cmd.t === 'speed' || cmd.t === 'cheat' || this.cmds.length >= 48) return;
    if (cmd.t === 'cast') { const p = cmd.x === undefined || cmd.z === undefined ? this.aim(cmd.slot) : { x: cmd.x, z: cmd.z }; cmd = { ...cmd, x: fine(p.x), z: fine(p.z) }; }
    this.command(cmd);
    if (cmd.t === 'dash') this.dashNext = true;
    if (cmd.t === 'cast') this.foresee(cmd);
  }
  /** Where an ability without a given point goes: the same rule as the host's, but judged by what this player sees, and leading by the age of the picture. Deciding here lets the effect appear in the right place at once. */
  private aim(slot: AbilitySlot): { x: number; z: number } {
    const o = this.state.heroes[this.slot], h = this.predictor.at; if (!o) return { x: 0, z: 0 };
    return autoAim(foesOf(this.state, this.def, 0.5 + (this.timeline.delay + this.net.rtt / 2) / 1000), towersOf(this.state), this.ground, h ? { ...o, x: h.x, z: h.z, dir: h.dir } : o, slot);
  }
  /** Show our own ability at once if the last word from the host says it is ready. */
  private foresee(cmd: Command & { t: 'cast' }): void {
    const by = this.slot, slot = cmd.slot, h = this.state.heroes[by], n = this.hostHero(by); if (!h || !n || h.state !== 'alive' || !this.live) return; const c = this.cast ?? { a: -1, b: -1, c: -1, r: -1, cmd: 0 }, rank = n[`${slot}R`], form = n[`${slot}F`] as Form;
    if (rank <= 0 || c[slot] >= 0 || (slot === 'r' ? n.rCharge < 1 : n[`${slot}Cd`] > 0 && n[`${slot}N`] <= 0)) return;
    c[slot] = this.clock.now(); c.cmd = this.cmdId; this.cast = c;
    const me = this.predictor.at ?? h, ab = abilityOf(h.hero, slot), S = shapeOf(ab.id, form, rank), l = landing(this.ground, me, slot, form, rank, { x: cmd.x!, z: cmd.z! }, null);
    if (ab.id === 'ride') this.moveNext = { ride: true }; else if (l.pl > 0) this.moveNext = { leap: { dir: l.pd, len: l.pl, time: S.time ?? DASH.time, over: !!S.over } };
    this.show({ e: 'cast', by, hero: h.hero, slot, rank, form, x: h.px + (h.x - h.px) * this.alpha, z: h.pz + (h.z - h.pz) * this.alpha, tx: l.x, tz: l.z, dir: l.dir, again: false });
  }
  private show(ev: SimEvent & { e: 'dash' | 'cast' }): void { this.mine.add(ev); this.timeline.emit(ev); this.echo.push({ e: sign(ev), at: this.clock.now() }); }
  /** our own hero as the newest picture from the host has it, not the delayed one that is drawn */
  private hostHero(slot: number): Hero | null { const r = this.timeline.latest?.tabs[HEROES]?.recs.get(slot); return r ? (entity(TABLES[HEROES], slot, r) as unknown as Hero) : null; }
  drainEvents(): SimEvent[] {
    const now = this.clock.now(); this.echo = this.echo.filter((e) => now - e.at < 2500);
    return this.timeline.drain().filter((e) => {
      if ((e.e === 'dash' || e.e === 'cast') && e.by === this.slot && !this.mine.has(e)) { const k = sign(e), i = this.echo.findIndex((x) => x.e === k); if (i >= 0) { this.echo.splice(i, 1); return false; } }
      const by = e.e === 'shot' ? e.owner : e.e === 'pickup' ? e.by : -1, p = this.predictor;
      if (by === this.slot && p.ready && 'x' in e) { e.x += p.gapX; e.z += p.gapZ; }
      return true;
    });
  }
  private mine = new WeakSet<SimEvent>();

  // ---------- receiving ----------
  protected restart(): void { this.frames.clear(); this.timeline.restart(); }
  protected take(r: BitReader, h: SnapHead, now: number): boolean {
    if (this.frames.has(h.seq)) return false;
    const base = h.base ? this.frames.get(h.base) : null; if (base === undefined) { if (h.seq > this.newest + 60) this.ack = 0; return false; } // we no longer hold that baseline; the next ack repairs it
    const f = readFrame(r, base, h.seq, h.tick, h.ms, h.ev, this.timeline.lives), ev = readEvents(r, h.tick);
    this.frames.set(h.seq, f); if (this.frames.size > 120) for (const k of this.frames.keys()) if (k < h.seq - 100) this.frames.delete(k);
    this.timeline.push(f, now, h.paused || !h.live); this.timeline.addEvents(ev); return true;
  }
  protected fresh(h: SnapHead): void {
    this.ack = h.seq; if (this.cast && h.cmdAck >= this.cast.cmd) this.cast = null;
    this.predictor.reconcile(this.frames.get(h.seq)!, this.pending, this.state.towers); this.stats.error = Math.max(this.stats.error * 0.98, this.predictor.error);
  }

  // ---------- every frame ----------
  protected get speed(): number { const sp = this.timeline.latest?.root.speed; return typeof sp === 'number' ? sp : 1; }
  protected draw(ms: number, real: number, now: number): void {
    this.timeline.advance(now);
    const p = this.predictor, h = this.state.heroes[this.slot]; if (!h) return; const o = this.hostHero(this.slot), c = this.cast; if (o) { h.aCd = o.aCd; h.bCd = o.bCd; h.cCd = o.cCd; h.aN = o.aN; h.bN = o.bN; h.cN = o.cN; h.rCharge = o.rCharge; }
    if (c) { for (const k of SLOTS) if (c[k] >= 0) { if (k === 'r') h.rCharge = Math.max(0, h.rCharge - 1); else if (h[`${k}N`] > 1) h[`${k}N`]--; else { h[`${k}N`] = 0; h[`${k}Cd`] = Math.max(0.01, h[`${k}CdMax`] - (real - c[k]) / 1000); } } if (real - Math.max(c.a, c.b, c.c, c.r) > 2500) this.cast = null; }
    if (this.truth) { h.x = this.truth.x; h.z = this.truth.z; } p.show(h, this.acc / TICK, this.alpha, ms / 1000, this.state);
  }
  /** `show` overwrites the hero in place, so put the host's delayed position back first; the gap is measured against it. */
  private truth: { x: number; z: number } | null = null;
  protected tick(): void {
    const e: Pending = { seq: ++this.seq, in: this.paused ? IDLE : this.input, dash: this.dashNext, ...this.moveNext }; this.dashNext = false; this.moveNext = {}; this.pending.push(e); if (this.pending.length > 90) this.pending.shift();
    const d = this.predictor.step(e, this.state.towers); if (d) this.show({ e: 'dash', by: this.slot, ...d });
  }
  /**
   * Our hero is drawn ahead of the host's picture of it. Arrows it fires must leave the bow we see and still land where the host says,
   * and coins must fly to the hero we see: shift them by the gap, fading with distance travelled.
   */
  private nudge(k: number): void {
    const p = this.predictor, h = this.state.heroes[this.slot]; if (h) this.truth = { x: h.x, z: h.z };
    if (h && p.ready && Math.abs(p.gapX) + Math.abs(p.gapZ) >= 0.02) for (const c of this.state.pickups) if (c.to === this.slot) { const w = Math.max(0, 1 - Math.hypot(c.x - h.x, c.z - h.z) / 3); c.x += p.gapX * w; c.z += p.gapZ * w; }
    if (p.ready) for (const q of this.state.projectiles as Projectile[]) {
      if (q.owner !== this.slot) continue; let s = this.shots.get(q.id);
      if (!s) { const x = q.px, z = q.pz; s = { gx: p.gapX, gz: p.gapZ, gy: this.def.height(x + p.gapX, z + p.gapZ) - this.def.height(x, z), tick: k }; this.shots.set(q.id, s); q.px += s.gx; q.pz += s.gz; q.py += s.gy; }
      const w = Math.max(0, 1 - (k - s.tick + 1) / 8); q.x += s.gx * w; q.z += s.gz * w; q.y += s.gy * w;
    }
    if (this.shots.size > 80) for (const [id, s] of this.shots) if (s.tick < k - 60) this.shots.delete(id);
  }
}
