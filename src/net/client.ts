/** A guest's session: plays back the host's world, predicts its own hero, and sends inputs and commands. */
import { ENEMIES } from '@/content/enemies';
import { ABILITY } from '@/content/heroes';
import type { LevelDef } from '@/levels/types';
import { Sim } from '@/sim/sim';
import { lunges } from '@/sim/move';
import { EF, TICK, type Command, type GameState, type MoveInput, type Projectile, type RunSetup, type SimEvent } from '@/sim/types';
import { BitReader, BitWriter, WireError } from './bits';
import { glide, realClock, type Clock } from './clock';
import { readEvents, readFrame, type Frame } from './codec';
import type { LobbyError } from './errors';
import { Predictor, type Pending } from './predict';
import { REDUNDANCY, quantInput, readHead, writeInput, type WireCmd } from './protocol';
import { HEROES, TABLES, value } from './schema';
import { Timeline } from './timeline';
import type { Link } from './transport';
import { NetStatus, type NetSession } from './view';

const IDLE: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0 };
export interface ClientOptions { clock?: Clock; run?: number }
export class NetClientSession implements NetSession {
  readonly isHost = false; readonly online = true as const; readonly net = new NetStatus(); readonly state: GameState; readonly timeline: Timeline;
  /** Opening a menu does not stop the others: a guest's `paused` only makes their own hero stand still. */
  paused = false;
  /** incoming payload bytes, corrections etc. for the net graph and tests */
  readonly stats = { bytes: 0, snaps: 0, bad: 0, error: 0 };
  readonly predictor: Predictor; readonly localSlots: number[]; readonly run: number;
  private readonly clock: Clock; private link: Link | null = null; private frames = new Map<number, Frame>(); private newest = 0; private ack = 0; private live = false; private heard = 0; private last: number; private lastSent = 0;
  private acc = 0; private seq = 0; private used = 0; private low = 1; private lowAt = 0; private input = IDLE; private pending: Pending[] = [];
  private cmdId = 0; private cmds: WireCmd[] = []; private dashNext = false; private lungeNext: Pending['lunge'] = null; private readonly w = new BitWriter(256); private dead = false;
  /** effects shown ahead of the host's word: swallow the echo, and hold the cooldown dial until the host has caught up */
  private echo: { e: 'dash' | 'q' | 'r'; at: number }[] = []; private cast: { q: number; r: number; cmd: number } | null = null; private shots = new Map<number, { gx: number; gz: number; gy: number; tick: number }>();

  constructor(setup: RunSetup, readonly def: LevelDef, readonly slot: number, o: ClientOptions = {}) {
    this.localSlots = [slot]; this.clock = o.clock ?? realClock; this.run = o.run ?? 1; this.last = this.heard = this.clock.now();
    this.state = new Sim(setup, def).state; this.timeline = new Timeline(this.state); this.timeline.onTick = (k) => this.nudge(k);
    this.predictor = new Predictor(slot, def);
  }
  get alpha(): number { return this.timeline.alpha; }
  setInput(slot: number, i: MoveInput): void { if (slot === this.slot) this.input = quantInput(i); }
  send(slot: number, cmd: Command): void {
    if (slot !== this.slot || cmd.t === 'speed' || cmd.t === 'cheat' || this.cmds.length >= 48) return;
    if ((cmd.t === 'q' || cmd.t === 'r') && (cmd.x === undefined || cmd.z === undefined)) cmd = { ...cmd, ...this.aim() };
    this.cmds.push({ id: ++this.cmdId, seq: this.seq + 1, cmd });
    if (cmd.t === 'dash') this.dashNext = true;
    if (cmd.t === 'q' || cmd.t === 'r') this.foresee(cmd);
  }
  /** Where an ability without a given point goes: the sim's `aimAt`, but judged by what this player sees, and leading by the age of the picture. Deciding here lets the effect appear in the right place at once. */
  private aim(): { x?: number; z?: number } {
    const o = this.state.heroes[this.slot], h = this.predictor.at ?? o; if (!h) return {}; const near = this.state.enemies.filter((e) => !(e.flags & EF.BURROWED) && Math.hypot(e.x - h.x, e.z - h.z) < ABILITY.arrowRain.reach + ENEMIES[e.type].radius); let b: (typeof near)[0] | null = null, best = -1;
    for (const e of near) { let v = ENEMIES[e.type].boss ? 5 : e.flags & EF.ELITE ? 2 : 1; for (const q of near) if (q !== e && (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 10) v++; if (e.id === o.targetId) v += 0.5; if (v > best) { best = v; b = e; } }
    if (!b) return { x: Math.fround(h.x + Math.sin(h.dir) * 6), z: Math.fround(h.z + Math.cos(h.dir) * 6) };
    const lead = Math.min(1, 0.5 + (this.timeline.delay + this.net.rtt / 2) / 1000) / TICK; return { x: Math.fround(b.x + (b.x - b.px) * lead), z: Math.fround(b.z + (b.z - b.pz) * lead) };
  }
  /** Show our own ability at once if the last word from the host says it is ready. */
  private foresee(cmd: Command & { t: 'q' | 'r' }): void {
    const slot = this.slot, h = this.state.heroes[slot], n = this.hostHero(slot); if (!h || !n || h.state !== 'alive' || !this.live) return; const c = this.cast ?? { q: -1, r: -1, cmd: 0 };
    if (cmd.t === 'q' ? n.qCd > 0 || c.q >= 0 : n.rCharge < 1 || c.r >= 0) return;
    c[cmd.t] = this.clock.now(); c.cmd = this.cmdId; this.cast = c;
    const me = this.predictor.at ?? h, tx = cmd.x ?? me.x, tz = cmd.z ?? me.z, dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz), dir = d > 1e-3 ? Math.atan2(dx, dz) : me.dir; let x = h.px + (h.x - h.px) * this.alpha, z = h.pz + (h.z - h.pz) * this.alpha;
    if (cmd.t === 'q') { if (h.hero === 'linnea') { const r = Math.min(1, ABILITY.arrowRain.reach / (d || 1)); x = me.x + dx * r; z = me.z + dz * r; } else if (h.hero === 'naal') { x = tx; z = tz; } else if (h.hero === 'rune') { const r = Math.min(1, ABILITY.blot.reach / (d || 1)); x = me.x + dx * r; z = me.z + dz * r; } else if (lunges(h)) this.lungeNext = { x: tx, z: tz }; }
    this.show({ e: cmd.t, by: slot, hero: h.hero, x, z, dir });
  }
  private show(ev: SimEvent & { e: 'dash' | 'q' | 'r' }): void { this.mine.add(ev); this.timeline.emit(ev); this.echo.push({ e: ev.e, at: this.clock.now() }); }
  private hostHero(slot: number): { qCd: number; rCharge: number } | null {
    const r = this.timeline.latest?.tabs[HEROES]?.recs.get(slot), l = TABLES[HEROES]; return r ? { qCd: value(l.fields[l.ix.qCd], r.q[l.ix.qCd]) as number, rCharge: value(l.fields[l.ix.rCharge], r.q[l.ix.rCharge]) as number } : null;
  }
  drainEvents(): SimEvent[] {
    const now = this.clock.now(); this.echo = this.echo.filter((e) => now - e.at < 2500);
    return this.timeline.drain().filter((e) => {
      if ((e.e === 'dash' || e.e === 'q' || e.e === 'r') && e.by === this.slot && !this.mine.has(e)) { const i = this.echo.findIndex((x) => x.e === e.e); if (i >= 0) { this.echo.splice(i, 1); return false; } }
      const by = e.e === 'shot' ? e.owner : e.e === 'pickup' ? e.by : -1, p = this.predictor;
      if (by === this.slot && p.ready && 'x' in e) { e.x += p.gapX; e.z += p.gapZ; }
      return true;
    });
  }
  private mine = new WeakSet<SimEvent>();

  // ---------- receiving ----------
  setLink(l: Link | null): void { this.link = l; this.heard = this.clock.now(); if (l) { this.ack = 0; this.newest = 0; this.frames.clear(); this.timeline.restart(); } else this.pending.length = 0; }
  /** Returns false when the packet was malformed. */
  receive(d: Uint8Array): boolean {
    if (this.dead) return true; const now = this.clock.now(); let f: Frame;
    try {
      const r = new BitReader(d), h = readHead(r); if (h.run !== this.run) return true;
      this.heard = now; this.stats.bytes += d.length; this.stats.snaps++; if (h.echo) { const rtt = Math.max(0, now - h.echo - h.hold); if (rtt < 10000) this.net.rtt += (rtt - this.net.rtt) * (this.net.rtt ? 0.1 : 1); }
      if (this.frames.has(h.seq)) return true;
      const base = h.base ? this.frames.get(h.base) : null; if (base === undefined) { if (h.seq > this.newest + 60) this.ack = 0; return true; } // we no longer hold that baseline; the next ack repairs it
      f = readFrame(r, base, h.seq, h.tick, h.ms, h.ev, this.timeline.lives); const ev = readEvents(r, h.tick);
      this.frames.set(h.seq, f); if (this.frames.size > 120) for (const k of this.frames.keys()) if (k < h.seq - 100) this.frames.delete(k);
      this.timeline.push(f, now, h.paused || !h.live); this.timeline.addEvents(ev);
      if (h.seq > this.newest) {
        this.newest = this.ack = h.seq; this.live = h.live; this.used = h.used; this.cmds = this.cmds.filter((c) => c.id > h.cmdAck);
        if (this.cast && h.cmdAck >= this.cast.cmd) this.cast = null;
        this.low += (h.low - this.low) * 0.1; this.lowAt = now;
        this.pending = this.pending.filter((p) => p.seq > h.used); this.predictor.reconcile(f, this.pending, this.state.towers); this.stats.error = Math.max(this.stats.error * 0.98, this.predictor.error);
        this.net.set({ hostPaused: h.paused });
      }
    } catch (e) { if (e instanceof WireError || e instanceof RangeError) { this.stats.bad++; return false; } throw e; }
    if (now - this.last > 200) { this.last = Math.max(this.last, now - 200); if (now - this.lastSent > 80) this.transmit(now); } // hidden tab: no frames are drawn, but keep acknowledging
    return true;
  }

  // ---------- every frame ----------
  /** `dt`: length of this picture in seconds, see `glide`. */
  update(dt?: number): void {
    if (this.dead) return; const real = this.clock.now(), now = dt === undefined ? real : glide(this.last, dt * 1000, real), ms = Math.min(250, now - this.last); this.last = now;
    const linked = !!this.link?.open, quiet = real - this.heard; this.net.set({ phase: !linked ? 'reconnecting' : quiet > 1200 ? 'lagging' : this.live ? 'ok' : 'waiting' });
    const sp = this.timeline.latest?.root.speed, run = linked && this.live && !this.net.hostPaused && quiet < 1500 ? Math.min(4, typeof sp === 'number' ? Math.max(0, sp) : 1) : 0;
    // keep about one input waiting at the host: a hair faster when it runs dry, a hair slower when they pile up
    const trim = real - this.lowAt < 500 ? Math.max(-0.04, Math.min(0.05, (1.2 - this.low) * 0.03)) : 0; this.acc += ms / 1000 * run * (1 + trim);
    let n = 0; while (this.acc >= TICK) { this.acc -= TICK; this.tick(); n++; }
    if (n || real - this.lastSent > 100) this.transmit(real);
    this.timeline.advance(now);
    const p = this.predictor, h = this.state.heroes[this.slot]; if (!h) return; const o = this.hostHero(this.slot), c = this.cast; if (o) { h.qCd = o.qCd; h.rCharge = o.rCharge; }
    if (c) { if (c.q >= 0) h.qCd = Math.max(0.01, h.qCdMax - (real - c.q) / 1000); if (c.r >= 0) h.rCharge = 0; if (real - Math.max(c.q, c.r) > 2500) this.cast = null; }
    if (this.truth) { h.x = this.truth.x; h.z = this.truth.z; } p.show(h, this.acc / TICK, this.alpha, ms / 1000, this.state);
  }
  /** `show` overwrites the hero in place, so put the host's delayed position back first; the gap is measured against it. */
  private truth: { x: number; z: number } | null = null;
  private tick(): void {
    const e: Pending = { seq: ++this.seq, in: this.paused ? IDLE : this.input, dash: this.dashNext, lunge: this.lungeNext }; this.dashNext = false; this.lungeNext = null; this.pending.push(e); if (this.pending.length > 90) this.pending.shift();
    const d = this.predictor.step(e, this.state.towers); if (d) this.show({ e: 'dash', by: this.slot, ...d });
  }
  private transmit(now: number): void {
    this.lastSent = now; const l = this.link; if (!l?.open) return; const from = Math.max(0, this.pending.length - REDUNDANCY);
    l.send('fast', writeInput(this.w, { run: this.run, ack: this.ack, ms: Math.max(1, Math.round(now)) >>> 0, rtt: this.net.rtt, entries: this.pending.slice(from).reverse(), cmds: this.cmds }));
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
  end(error?: LobbyError): void { if (this.net.phase === 'ended') return; this.dead = true; this.link = null; this.net.error = error; this.net.set({ phase: 'ended' }); }
  dispose(): void { this.end(); }
}
