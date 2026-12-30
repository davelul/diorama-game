/** A guest's session: plays back the host's world, predicts its own heroes, and sends inputs and commands. */
import type { LevelDef } from '@/levels/types';
import { Sim } from '@/sim/sim';
import { TICK, type Command, type GameState, type Hero, type MoveInput, type Projectile, type RunSetup, type SimEvent } from '@/sim/types';
import { BitReader, BitWriter, WireError } from './bits';
import { realClock, type Clock } from './clock';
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
  readonly stats = { bytes: 0, snaps: 0, lost: 0, bad: 0, error: 0, starved: 0 };
  readonly predictors: Predictor[]; readonly run: number;
  private readonly clock: Clock; private link: Link | null = null; private frames = new Map<number, Frame>(); private newest = 0; private ack = 0; private live = false; private heard = 0; private last: number; private lastSent = 0;
  private acc = 0; private seq = 0; private used = 0; private low = 1; private lowAt = 0; private inputs: MoveInput[]; private pending: Pending[] = [];
  private cmdId = 0; private cmds: WireCmd[] = []; private dashNext: boolean[]; private readonly w = new BitWriter(256); private dead = false;
  /** effects shown ahead of the host's word: swallow the echo, and hold the cooldown dial until the host has caught up */
  private echo: { e: 'dash' | 'q' | 'r'; slot: number; at: number }[] = []; private cast = new Map<number, { q: number; r: number; cmd: number }>(); private shots = new Map<number, { gx: number; gz: number; gy: number; tick: number }>();

  constructor(setup: RunSetup, readonly def: LevelDef, readonly localSlots: number[], o: ClientOptions = {}) {
    this.clock = o.clock ?? realClock; this.run = o.run ?? 1; this.last = this.heard = this.clock.now();
    this.state = new Sim(setup, def).state; this.timeline = new Timeline(this.state); this.timeline.onTick = (k) => this.nudge(k);
    this.predictors = localSlots.map((s, i) => new Predictor(s, i, def)); this.inputs = localSlots.map(() => IDLE); this.dashNext = localSlots.map(() => false);
  }
  get alpha(): number { return this.timeline.alpha; }
  setInput(slot: number, i: MoveInput): void { const k = this.localSlots.indexOf(slot); if (k >= 0) this.inputs[k] = quantInput(i); }
  send(slot: number, cmd: Command): void {
    const k = this.localSlots.indexOf(slot); if (k < 0 || cmd.t === 'speed' || cmd.t === 'cheat' || this.cmds.length >= 48) return;
    this.cmds.push({ id: ++this.cmdId, seq: this.seq + 1, slot: k, cmd });
    if (cmd.t === 'dash') this.dashNext[k] = true;
    if (cmd.t === 'q' || cmd.t === 'r') this.foresee(slot, cmd);
  }
  /** Show our own ability at once if the last word from the host says it is ready. */
  private foresee(slot: number, cmd: Command & { t: 'q' | 'r' }): void {
    const h = this.state.heroes[slot], n = this.hostHero(slot); if (!h || !n || h.state !== 'alive' || !this.live) return; const c = this.cast.get(slot) ?? { q: -1, r: -1, cmd: 0 };
    if (cmd.t === 'q' ? n.qCd > 0 || c.q >= 0 : n.rCharge < 1 || c.r >= 0) return;
    c[cmd.t] = this.clock.now(); c.cmd = this.cmdId; this.cast.set(slot, c);
    const x = cmd.x ?? h.px + (h.x - h.px) * this.alpha, z = cmd.z ?? h.pz + (h.z - h.pz) * this.alpha, dir = cmd.x !== undefined ? Math.atan2(x - h.x, z - h.z) : h.targetId ? h.aim : h.dir;
    this.show({ e: cmd.t, by: slot, hero: h.hero, x, z, dir });
  }
  private show(ev: SimEvent & { e: 'dash' | 'q' | 'r' }): void { this.mine.add(ev); this.timeline.emit(ev); this.echo.push({ e: ev.e, slot: ev.by, at: this.clock.now() }); }
  private hostHero(slot: number): { qCd: number; rCharge: number } | null {
    const r = this.timeline.latest?.tabs[HEROES]?.recs.get(slot), l = TABLES[HEROES]; return r ? { qCd: value(l.fields[l.ix.qCd], r.q[l.ix.qCd]) as number, rCharge: value(l.fields[l.ix.rCharge], r.q[l.ix.rCharge]) as number } : null;
  }
  drainEvents(): SimEvent[] {
    const now = this.clock.now(); this.echo = this.echo.filter((e) => now - e.at < 2500);
    return this.timeline.drain().filter((e) => {
      if ((e.e === 'dash' || e.e === 'q' || e.e === 'r') && !this.mine.has(e)) { const i = this.echo.findIndex((x) => x.e === e.e && x.slot === e.by); if (i >= 0) { this.echo.splice(i, 1); return false; } }
      const by = e.e === 'shot' ? e.owner : e.e === 'pickup' || e.e === 'herohit' || e.e === 'herodown' || e.e === 'herorevive' ? e.by : -1, p = by >= 0 && by < 4 ? this.predictors.find((q) => q.slot === by) : undefined;
      if (p?.ready && 'x' in e) { e.x += p.gapX; e.z += p.gapZ; }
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
        if (this.newest && h.seq > this.newest + 1) this.stats.lost += h.seq - this.newest - 1; this.newest = this.ack = h.seq; this.live = h.live; this.used = h.used; this.cmds = this.cmds.filter((c) => c.id > h.cmdAck);
        for (const [s, c] of this.cast) if (h.cmdAck >= c.cmd) this.cast.delete(s);
        if (h.low === 0) this.stats.starved++; this.low += (h.low - this.low) * 0.1; this.lowAt = now;
        this.pending = this.pending.filter((p) => p.seq > h.used); for (const p of this.predictors) { p.reconcile(f, this.pending, this.state.towers); this.stats.error = Math.max(this.stats.error * 0.98, p.error); }
        this.net.set({ hostPaused: h.paused });
      }
    } catch (e) { if (e instanceof WireError || e instanceof RangeError) { this.stats.bad++; return false; } throw e; }
    if (now - this.last > 200) { this.last = Math.max(this.last, now - 200); if (now - this.lastSent > 80) this.transmit(now); } // hidden tab: no frames are drawn, but keep acknowledging
    return true;
  }

  // ---------- every frame ----------
  update(_dt?: number): void {
    if (this.dead) return; const now = this.clock.now(), ms = Math.min(250, now - this.last); this.last = now;
    const linked = !!this.link?.open, quiet = now - this.heard; this.net.set({ phase: !linked ? 'reconnecting' : quiet > 1200 ? 'lagging' : this.live ? 'ok' : 'waiting' });
    const sp = this.timeline.latest?.root.speed, run = linked && this.live && !this.net.hostPaused && quiet < 1500 ? Math.min(4, typeof sp === 'number' ? Math.max(0, sp) : 1) : 0;
    // keep about one input waiting at the host: a hair faster when it runs dry, a hair slower when they pile up
    const trim = now - this.lowAt < 500 ? Math.max(-0.04, Math.min(0.05, (1.2 - this.low) * 0.03)) : 0; this.acc += ms / 1000 * run * (1 + trim);
    let n = 0; while (this.acc >= TICK) { this.acc -= TICK; this.tick(); n++; }
    if (n || now - this.lastSent > 100) this.transmit(now);
    this.timeline.advance(now);
    for (const p of this.predictors) {
      const h = this.state.heroes[p.slot]; if (!h) continue; const n = this.hostHero(p.slot), c = this.cast.get(p.slot); if (n) { h.qCd = n.qCd; h.rCharge = n.rCharge; }
      if (c) { if (c.q >= 0) h.qCd = Math.max(0.01, h.qCdMax - (now - c.q) / 1000); if (c.r >= 0) h.rCharge = 0; if (now - Math.max(c.q, c.r) > 2500) this.cast.delete(p.slot); }
      this.restore(p.slot, h); p.show(h, this.acc / TICK, this.alpha, ms / 1000, this.state);
    }
  }
  /** `show` overwrites the hero in place, so put the host's delayed position back first; the gap is measured against it. */
  private truth = new Map<number, { x: number; z: number }>();
  private restore(slot: number, h: Hero): void { const t = this.truth.get(slot); if (t) { h.x = t.x; h.z = t.z; } }
  private tick(): void {
    const e: Pending = { seq: ++this.seq, in: this.inputs.map((i) => (this.paused ? IDLE : i)), dash: this.dashNext }; this.dashNext = this.localSlots.map(() => false); this.pending.push(e); if (this.pending.length > 90) this.pending.shift();
    for (const p of this.predictors) { const d = p.step(e.in[p.index], e.dash[p.index], this.state.towers); if (d) this.show({ e: 'dash', by: p.slot, ...d }); }
  }
  private transmit(now: number): void {
    this.lastSent = now; const l = this.link; if (!l?.open) return; const from = Math.max(0, this.pending.length - REDUNDANCY);
    l.send('fast', writeInput(this.w, { run: this.run, ack: this.ack, ms: Math.max(1, Math.round(now)) >>> 0, rtt: this.net.rtt, slots: this.localSlots.length, entries: this.pending.slice(from).reverse(), cmds: this.cmds }));
  }
  /**
   * Our hero is drawn ahead of the host's picture of it. Arrows it fires must leave the bow we see and still land where the host says,
   * and coins must fly to the hero we see: shift them by the gap, fading with distance travelled.
   */
  private nudge(k: number): void {
    for (const p of this.predictors) {
      const h = this.state.heroes[p.slot]; if (!h) continue; this.truth.set(p.slot, { x: h.x, z: h.z }); if (!p.ready) continue; const { gapX, gapZ } = p; if (Math.abs(gapX) + Math.abs(gapZ) < 0.02) continue;
      for (const c of this.state.pickups) if (c.to === p.slot) { const w = Math.max(0, 1 - Math.hypot(c.x - h.x, c.z - h.z) / 3); c.x += gapX * w; c.z += gapZ * w; }
    }
    for (const q of this.state.projectiles as Projectile[]) {
      let s = this.shots.get(q.id); const own = q.owner >= 0 && q.owner < 4 ? this.predictors.find((p) => p.slot === q.owner) : undefined; if (!own?.ready) continue;
      if (!s) { const x = q.px, z = q.pz; s = { gx: own.gapX, gz: own.gapZ, gy: this.def.height(x + own.gapX, z + own.gapZ) - this.def.height(x, z), tick: k }; this.shots.set(q.id, s); q.px += s.gx; q.pz += s.gz; q.py += s.gy; }
      const w = Math.max(0, 1 - (k - s.tick + 1) / 8); q.x += s.gx * w; q.z += s.gz * w; q.y += s.gy * w;
    }
    if (this.shots.size > 80) for (const [id, s] of this.shots) if (s.tick < k - 60) this.shots.delete(id);
  }
  end(error?: LobbyError): void { if (this.net.phase === 'ended') return; this.dead = true; this.link = null; this.net.error = error; this.net.set({ phase: 'ended' }); }
  dispose(): void { this.end(); }
}
