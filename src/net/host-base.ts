/** What the host's session has in common in both games: keeping time, everybody's inputs and commands, and people who come and go. The world itself and how it is told to the guests belong to the game. */
import { TICK, type HeroId } from '@/sim/types';
import type { MoveInput } from '@/sim/types';
import { backgroundTicker, glide, realClock, type Clock } from './clock';
import { readInput, type InputEntry, type InputPacket } from './protocol';
import { Bucket, type Link } from './transport';
import { NetStatus } from './view';

/** Inputs kept waiting before the first one is used; more than HIGH waiting means a burst arrived, and the surplus is walked off at once. */
const PRIME = 2, HIGH = 6;
/** What a peer's inputs do to the world. `walk`: one more step for this figure within the same tick. `bound`: this command has to run in the very tick of its input. `flies`: this figure is being carried and moves on in this tick whatever anybody says. */
export interface Drive<Cmd> { walk(slot: number, i: MoveInput): void; bound(c: Cmd): boolean; flies?(slot: number): boolean }

/** One remote player. Survives a change of Link. */
export class HostPeer<Cmd = unknown> {
  link: Link | null; readonly waiting = new Map<number, InputEntry>(); used = 0; private primed = false; private starved = 0; private last: MoveInput | null = null; /** ticks on which this peer's hero had to stand still for want of input */ dry = 0; private tokens = 30; private lows: number[] = [];
  readonly cmds = new Map<number, { seq: number; cmd: Cmd | null }>(); cmdNext = 1; private cmdWait = 0; readonly cmdRate: Bucket;
  acked = 0; ackEv: number; heard: number; rtt = 0; echo = 0; echoAt = 0; /** ticks since the last snapshot */ since = 99; fullAt = -1e9; size = 400; interval = 1; bytes = 0; gone = false; stop: (() => void) | null = null;
  constructor(readonly id: string, link: Link, readonly slot: number, now: number, ev: number) { this.link = link; this.heard = now; this.ackEv = ev; this.cmdRate = new Bucket(12, 30, now); }
  /** fewest inputs left over during the last second */
  get low(): number { return this.lows.length ? Math.min(...this.lows) : 0; }
  relink(link: Link, now: number): void { this.link = link; this.heard = now; this.acked = 0; this.fullAt = -1e9; this.primed = false; }
  /** Choose what this peer's hero does in the coming tick. Never repeats or skips a step, so the guest's own prediction stays exact. */
  consume(d: Drive<Cmd>, inputs: (MoveInput | undefined)[], cmds: { slot: number; cmd: Cmd }[]): void {
    this.tokens = Math.min(45, this.tokens + 1.06);
    if (!this.primed && this.waiting.size >= PRIME) this.primed = true;
    let e: InputEntry | null = null;
    if (this.primed && this.tokens >= 1) {
      e = this.shift();
      for (let n = 0; e && n < 3 && this.waiting.size >= HIGH - n && this.tokens > 1 && !this.boundAt(e.seq, d); n++) { d.walk(this.slot, e.in); this.tokens--; this.used = e.seq; e = this.shift(); }
    }
    if (e) { this.tokens--; this.used = e.seq; this.starved = 0; inputs[this.slot] = this.last = e.in; }
    else if (this.primed) { this.dry++; if (d.flies?.(this.slot)) this.used++;   // in the middle of a dash the step is taken all the same: so the input that should have said so is used up, or the guest would count it twice
      if (++this.starved > 12) this.primed = false; else if (this.last) { const { focus, aim, dist, atk } = this.last; inputs[this.slot] = { mx: 0, mz: 0, pour: false, focus, aim, dist, atk, hold: 0 }; } }   // a hole in the line: stands still, but goes on looking and shooting where it was told to
    this.lows.push(this.waiting.size); if (this.lows.length > 30) this.lows.shift();
    for (let c = this.cmds.get(this.cmdNext); c; c = this.cmds.get(this.cmdNext)) {
      if (c.cmd && d.bound(c.cmd) && c.seq > this.used && ++this.cmdWait < 12) break;
      this.cmdWait = 0; this.cmds.delete(this.cmdNext++); if (c.cmd) cmds.push({ slot: this.slot, cmd: c.cmd });
    }
  }
  private boundAt(seq: number, d: Drive<Cmd>): boolean { for (const c of this.cmds.values()) if (c.seq === seq && c.cmd && d.bound(c.cmd)) return true; return false; }
  private shift(): InputEntry | null { let b = Infinity; for (const s of this.waiting.keys()) if (s < b) b = s; const e = this.waiting.get(b); if (!e) return null; this.waiting.delete(b); return e; }
}

/** Who sits down at the table, whatever is played. */
export interface Seat { playerId: string; name: string; hero: HeroId; color: number }
interface Figure { hero: HeroId; state: string; playerId: string; name: string; color: number }
export interface BaseOptions { clock?: Clock; run?: number; /** how far a run that is already going is into the coming tick */ alpha?: number; /** keep simulating in hidden tabs; default true in browsers */ background?: boolean }
export abstract class HostBase<Cmd, P extends Seat> {
  readonly isHost = true; readonly net = new NetStatus(); alpha = 1; readonly peers = new Map<string, HostPeer<Cmd>>();
  /** outgoing payload bytes, for the net graph and tests */
  sent = 0; readonly run: number;
  protected readonly clock: Clock; protected acc = 0; /** the time up to which the world has been played: frame time, not the wall clock */ protected last: number; private framed = -1e9; protected live = false;
  protected lastSend = -1e9; private stopTicker: (() => void) | null = null; protected _paused = false; private settle = 0; private dead = false;
  /** @param linger ms a hero stands and waits for a lost player before stepping off the stage */
  constructor(readonly slot: number, o: BaseOptions, private readonly linger: number) {
    if (o.alpha !== undefined) { this.alpha = o.alpha; this.acc = o.alpha * TICK; } this.clock = o.clock ?? realClock; this.run = o.run ?? 1; this.last = this.clock.now();
    if (o.background ?? (typeof document !== 'undefined' && !o.clock)) this.stopTicker = backgroundTicker(33, () => { const now = this.clock.now(); if (now - this.framed > 150) this.pump(now); });
  }
  // ---------- the game's part
  abstract readonly state: { heroes: Figure[]; speed: number };
  /** one tick of the world, everybody's inputs taken in */ protected abstract step(): void;
  /** tell the guests who are due how the world looks at host time `ms` */ protected abstract offer(ms: number): void;
  /** a harmless copy of a guest's command, or null */ protected abstract clean(c: unknown): Cmd | null;
  protected abstract acknowledge(p: HostPeer<Cmd>, m: InputPacket, now: number): void;
  /** number of the next event, for a guest who starts to listen now */ protected abstract get events(): number;
  /** a guest's page is ready to be told everything */ protected joined(_p: HostPeer<Cmd>, _again: boolean): void {}
  /** a figure steps off the stage, and on again */ protected abstract leaves(slot: number): void; protected abstract returns(slot: number): void;
  /** A newcomer in the middle of a run. Returns their slot, or null when all four places have been given away. */ abstract addPlayer(p: P): number | null;
  /** the line is down, the figure still waits */ protected lost(_slot: number): void {}

  get paused(): boolean { return this._paused; }
  set paused(p: boolean) { if (p === this._paused) return; this._paused = p; this.lastSend = -1e9; this.settle = 6; /* say it a few times, quickly */ this.net.set({ hostPaused: p }); }
  /** The loading barrier has lifted. Until then the world is shown but stands still. */
  begin(): void { this.live = true; this.last = this.clock.now(); this.net.set({ phase: 'ok' }); }
  /** `dt`: length of this picture in seconds. The world follows it, tied to the real clock: guests depend on the host keeping time even when its frame rate does not. */
  update(dt?: number): void { const now = this.framed = this.clock.now(); this.pump(dt === undefined ? now : glide(this.last, dt * 1000, now)); }
  private pump(now: number): void {
    if (this.dead) return; const dt = Math.min(1000, now - this.last); this.last = now;
    if (this.live && !this._paused) {
      const sp = Math.max(1, this.state.speed); this.acc += dt / 1000 * sp; const t0 = this.clock.now(); let left = Math.floor(this.acc / TICK + 1e-9);
      while (left > 0) {
        this.acc -= TICK; left--; this.step(); for (const p of this.peers.values()) p.since++;
        if (left <= 3) this.offer(now - this.acc / sp * 1000); // catching up after a stall: only the end of it is worth sending
        if (left && this.clock.now() - t0 > 120) { this.acc = Math.min(this.acc, TICK); break; } // this machine cannot keep up: slow down rather than spiral
      }
      this.alpha = Math.min(1, Math.max(0, this.acc / TICK));
    }
    if (now - this.lastSend > (this.settle > 0 ? 30 : 180)) { if (this.settle > 0) this.settle--; for (const p of this.peers.values()) p.since = 99; this.offer(now); } // heartbeat while paused or waiting
  }

  // ---------- peers ----------
  /** Start streaming to a guest whose diorama is loaded. `resume` keeps the input and command counters of a page that never went away. */
  attach(id: string, link: Link, slot: number, resume = false): HostPeer<Cmd> {
    const now = this.clock.now(), old = this.peers.get(id); old?.stop?.(); const same = !!old && resume;
    let p: HostPeer<Cmd>; if (same) { p = old!; p.relink(link, now); } else { p = new HostPeer(id, link, slot, now, this.events); this.peers.set(id, p); }
    p.stop = null; p.gone = false; this.returns(slot); this.joined(p, same);
    this.lastSend = -1e9; return p;
  }
  /** The connection broke. The hero waits a moment, then leaves the stage; the place stays reserved. */
  detach(id: string, atOnce = false): void {
    const p = this.peers.get(id); if (!p) return; p.link = null; p.stop?.();
    const go = (): void => { if (!p.link && !p.gone) { p.gone = true; this.leaves(p.slot); } };
    if (atOnce) go(); else { this.lost(p.slot); p.stop = this.clock.after(this.linger, go); }
  }
  /** The newcomer carries on with the figure of somebody who has left, charms and all. */
  takeOver(id: string, slot: number, p: P): number | null {
    const h = this.state.heroes[slot]; if (!h) return null; this.detach(id, true); this.peers.delete(id); h.playerId = p.playerId; h.name = p.name; h.color = p.color; this.returns(slot); return slot;
  }
  /** Somebody whose place is kept but who is not here (yet). */
  away(slot: number): void { this.leaves(slot); }
  /** Returns false when the packet was malformed. */
  receive(id: string, d: Uint8Array): boolean {
    const p = this.peers.get(id); if (!p) return true; const now = this.clock.now(); let m; try { m = readInput(d); } catch { return false; }
    if (m.run !== this.run) return true;
    p.heard = now; p.rtt = m.rtt; if (m.ms !== p.echo) { p.echo = m.ms; p.echoAt = now; }
    this.acknowledge(p, m, now);
    for (const e of m.entries) if (e.seq > p.used && e.seq <= p.used + 300 + (p.used ? 0 : 1e9) && !p.waiting.has(e.seq) && p.waiting.size < 60) p.waiting.set(e.seq, e);
    for (const c of m.cmds) {
      if (c.id < p.cmdNext || c.id >= p.cmdNext + 64 || p.cmds.has(c.id)) continue;
      const cmd = p.cmdRate.take(now) ? this.clean(c.cmd) : null; p.cmds.set(c.id, { seq: c.seq, cmd }); // refused commands still count, or the queue would jam
    }
    return true;
  }
  /** set by the room: an app that throws the session away mid-run must not strand the guests */
  onDispose: () => void = () => {};
  dispose(): void { if (this.dead) return; this.dead = true; this.stopTicker?.(); for (const p of this.peers.values()) p.stop?.(); this.peers.clear(); this.net.set({ phase: 'ended' }); this.onDispose(); }
}
