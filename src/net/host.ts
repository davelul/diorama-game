/** The host's session: runs the one true Sim, feeds it everybody's inputs and streams snapshots. */
import type { LevelDef } from '@/levels/types';
import { Sim, type SlotCommand } from '@/sim/sim';
import { stepHeroMotion } from '@/sim/move';
import { TICK, type Command, type GameState, type MoveInput, type PlayerSetup, type RunSetup, type SimEvent } from '@/sim/types';
import { BitReader, BitWriter } from './bits';
import { backgroundTicker, glide, realClock, type Clock } from './clock';
import { buildFrame, diffState, frameToState, isCosmetic, newLives, readFrame, writeEvents, writeFrame, type Frame, type Lives, type LoggedEvent } from './codec';
import { cleanCommand, isBound, readInput, writeHead, type InputEntry } from './protocol';
import { TABLES } from './schema';
import { Bucket, type Link } from './transport';
import { NetStatus, type NetSession } from './view';

const RING = 90;
/** Seconds a hero stands and waits for a lost player before stepping off the stage. */
const LINGER = 4000;
/** Inputs kept waiting before the first one is used; more than HIGH waiting means a burst arrived, and the surplus is walked off at once. */
const PRIME = 2, HIGH = 6;

/** One remote player. Survives a change of Link. */
export class HostPeer {
  link: Link | null; readonly waiting = new Map<number, InputEntry>(); used = 0; private primed = false; private starved = 0; /** ticks on which this peer's hero had to stand still for want of input */ dry = 0; private tokens = 30; private lows: number[] = [];
  readonly cmds = new Map<number, { seq: number; cmd: Command | null }>(); cmdNext = 1; private cmdWait = 0; readonly cmdRate: Bucket;
  acked = 0; ackEv: number; heard: number; rtt = 0; echo = 0; echoAt = 0; /** ticks since the last snapshot */ since = 99; fullAt = -1e9; size = 400; interval = 1; bytes = 0; gone = false; stop: (() => void) | null = null;
  constructor(readonly id: string, link: Link, readonly slot: number, now: number, ev: number) { this.link = link; this.heard = now; this.ackEv = ev; this.cmdRate = new Bucket(12, 30, now); }
  /** fewest inputs left over during the last second */
  get low(): number { return this.lows.length ? Math.min(...this.lows) : 0; }
  relink(link: Link, now: number): void { this.link = link; this.heard = now; this.acked = 0; this.fullAt = -1e9; this.primed = false; }
  /** Choose what this peer's hero does in the coming tick. Never repeats or skips a step, so the guest's own prediction stays exact. */
  consume(sim: Sim, def: LevelDef, inputs: (MoveInput | undefined)[], cmds: SlotCommand[], fix: Map<number, { x: number; z: number }>): void {
    this.tokens = Math.min(45, this.tokens + 1.06);
    if (!this.primed && this.waiting.size >= PRIME) this.primed = true;
    let e: InputEntry | null = null;
    if (this.primed && this.tokens >= 1) {
      e = this.shift();
      for (let n = 0; e && n < 3 && this.waiting.size >= HIGH - n && this.tokens > 1 && !this.boundAt(e.seq); n++) {
        const h = sim.state.heroes[this.slot]; if (h) { if (!fix.has(this.slot)) fix.set(this.slot, { x: h.x, z: h.z }); stepHeroMotion(h, e.in, def, TICK, sim.state.towers); }
        this.tokens--; this.used = e.seq; e = this.shift();
      }
    }
    if (e) { this.tokens--; this.used = e.seq; this.starved = 0; inputs[this.slot] = e.in; }
    else if (this.primed) { this.dry++; if (++this.starved > 12) this.primed = false; }
    this.lows.push(this.waiting.size); if (this.lows.length > 30) this.lows.shift();
    for (let c = this.cmds.get(this.cmdNext); c; c = this.cmds.get(this.cmdNext)) {
      if (c.cmd && isBound(c.cmd) && c.seq > this.used && ++this.cmdWait < 12) break;
      this.cmdWait = 0; this.cmds.delete(this.cmdNext++); if (c.cmd) cmds.push({ slot: this.slot, cmd: c.cmd });
    }
  }
  private boundAt(seq: number): boolean { for (const c of this.cmds.values()) if (c.seq === seq && c.cmd && isBound(c.cmd)) return true; return false; }
  private shift(): InputEntry | null { let b = Infinity; for (const s of this.waiting.keys()) if (s < b) b = s; const e = this.waiting.get(b); if (!e) return null; this.waiting.delete(b); return e; }
}

export interface HostOptions { clock?: Clock; run?: number; /** a run that is already going, and how far it is into the coming tick */ sim?: Sim; alpha?: number; /** keep simulating in hidden tabs; default true in browsers */ background?: boolean; /** compare every Nth frame with its own encoding; default in dev builds */ selfCheck?: boolean }
export class NetHostSession implements NetSession {
  readonly sim: Sim; readonly isHost = true; readonly online = true as const; readonly net = new NetStatus(); alpha = 1;
  readonly peers = new Map<string, HostPeer>();
  /** outgoing payload bytes, for the net graph and tests */
  sent = 0;
  private readonly clock: Clock; readonly run: number;
  private acc = 0; /** the time up to which the world has been played: frame time, not the wall clock */ private last: number; private framed = -1e9; private live = false; private inputs: (MoveInput | undefined)[] = []; private cmds: SlotCommand[] = []; private ev: SimEvent[] = [];
  private frames = new Map<number, Frame>(); private seq = 0; private prev: Frame | null = null; private lives: Lives = newLives(); private seen: Map<number, number>[] = TABLES.map(() => new Map());
  private log: LoggedEvent[] = []; private evNext = 0; private marks: number[] = [0, 0, 0]; private lastSend = -1e9; private bodies = new Map<string, Uint8Array>();
  private readonly body = new BitWriter(8192); private readonly head = new BitWriter(64); private stopTicker: (() => void) | null = null; private _paused = false; private settle = 0; private warned = new Set<string>(); private dead = false; private readonly selfCheck: boolean;

  readonly localSlots: number[];
  constructor(setup: RunSetup, readonly def: LevelDef, readonly slot: number, o: HostOptions = {}) {
    this.localSlots = [slot]; this.sim = o.sim ?? new Sim(setup, def); if (o.alpha !== undefined) { this.alpha = o.alpha; this.acc = o.alpha * TICK; } this.clock = o.clock ?? realClock; this.run = o.run ?? 1; this.last = this.clock.now(); this.track();
    this.selfCheck = o.selfCheck ?? !!import.meta.env?.DEV;
    if (o.background ?? (typeof document !== 'undefined' && !o.clock)) this.stopTicker = backgroundTicker(33, () => { const now = this.clock.now(); if (now - this.framed > 150) this.pump(now); });
  }
  get state(): GameState { return this.sim.state; }
  get paused(): boolean { return this._paused; }
  set paused(p: boolean) { if (p === this._paused) return; this._paused = p; this.lastSend = -1e9; this.settle = 6; /* say it a few times, quickly */ this.net.set({ hostPaused: p }); }
  setInput(slot: number, i: MoveInput): void { this.inputs[slot] = i; }
  send(slot: number, cmd: Command): void { this.cmds.push({ slot, cmd }); }
  drainEvents(): SimEvent[] { const e = this.ev; this.ev = []; return e; }
  /** The loading barrier has lifted. Until then the world is shown but stands still. */
  begin(): void { this.live = true; this.last = this.clock.now(); this.net.set({ phase: 'ok' }); }
  /** `dt`: length of this picture in seconds. The world follows it, tied to the real clock: guests depend on the host keeping time even when its frame rate does not. */
  update(dt?: number): void { const now = this.framed = this.clock.now(); this.pump(dt === undefined ? now : glide(this.last, dt * 1000, now)); }

  private pump(now: number): void {
    if (this.dead) return; const dt = Math.min(1000, now - this.last); this.last = now;
    if (this.live && !this._paused) {
      const sp = Math.max(1, this.sim.state.speed); this.acc += dt / 1000 * sp; const t0 = this.clock.now(); let left = Math.floor(this.acc / TICK + 1e-9);
      while (left > 0) {
        this.acc -= TICK; left--; this.step(); for (const p of this.peers.values()) p.since++;
        if (left <= 3) this.offer(now - this.acc / sp * 1000); // catching up after a stall: only the end of it is worth sending
        if (left && this.clock.now() - t0 > 120) { this.acc = Math.min(this.acc, TICK); break; } // this machine cannot keep up: slow down rather than spiral
      }
      this.alpha = Math.min(1, Math.max(0, this.acc / TICK));
    }
    if (now - this.lastSend > (this.settle > 0 ? 30 : 180)) { if (this.settle > 0) this.settle--; for (const p of this.peers.values()) p.since = 99; this.offer(now); } // heartbeat while paused or waiting
  }
  private step(): void {
    const s = this.sim, inputs = this.inputs.slice(), cmds = this.cmds; this.cmds = []; const fix = new Map<number, { x: number; z: number }>();
    for (const i of Object.keys(inputs)) if (+i !== this.slot) delete inputs[+i];
    for (const p of this.peers.values()) p.consume(s, this.def, inputs, cmds, fix);
    let ev: SimEvent[]; try { ev = s.step(inputs, cmds); } catch (e) { console.error('sim.step', e); ev = []; }
    for (const [slot, p] of fix) { const h = s.state.heroes[slot]; if (h) { h.px = p.x; h.pz = p.z; } }
    for (const e of ev) { this.ev.push(e); this.log.push({ i: this.evNext++, tick: s.state.tick, ev: e }); }
    if (this.ev.length > 4000) this.ev = this.ev.filter((e) => !isCosmetic(e)).slice(-2000); // hidden tab: nobody is draining
    this.track();
  }
  /** Remember on which tick every entity appeared and vanished. */
  private track(): void {
    const st = this.sim.state as unknown as Record<string, unknown>, tick = this.sim.state.tick;
    for (let t = 0; t < TABLES.length; t++) {
      const seen = this.seen[t], arr = st[TABLES[t].key]; let n = 0; if (Array.isArray(arr)) for (const o of arr as { id: number }[]) { if (!seen.has(o.id)) this.lives.born[t].set(o.id, tick); seen.set(o.id, tick); n++; }
      if (seen.size > n) for (const [id, at] of seen) if (at !== tick) { seen.delete(id); this.lives.died[t].set(id, tick); this.lives.born[t].delete(id); }
      const d = this.lives.died[t]; if (d.size > 600) for (const [id, at] of d) if (at < tick - 300) d.delete(id);
    }
  }

  // ---------- sending ----------
  private offer(ms: number): void {
    const now = this.clock.now(), due: HostPeer[] = []; for (const p of this.peers.values()) if (p.link?.open && p.since >= p.interval) due.push(p);
    if (!due.length) { if (!this.peers.size) this.log.length = 0; return; }
    const f = buildFrame(this.sim.state, ++this.seq, ms, this.evNext, this.prev); this.prev = f; this.frames.set(f.seq, f); this.lastSend = now;
    for (const k of this.frames.keys()) { if (k >= f.seq - RING) break; this.frames.delete(k); }
    const floor = this.marks[0]; this.marks = [this.marks[1], this.marks[2], this.evNext]; this.bodies.clear();
    for (const p of due) { p.since = 0; this.sendTo(p, f, floor, now); }
    let keep = this.evNext; for (const p of this.peers.values()) keep = Math.min(keep, p.ackEv); keep = Math.max(keep, this.evNext - 6000);
    let n = 0; while (n < this.log.length && this.log[n].i < keep) n++; if (n) this.log.splice(0, n);
    if (this.selfCheck && f.seq % 151 === 0) this.verify(f);
  }
  private sendTo(p: HostPeer, f: Frame, floor: number, now: number): void {
    const link = p.link!; if (link.buffered > 48000) return; // congested: skip, the next one supersedes this anyway
    const base = this.frames.get(p.acked) ?? null;
    if (!base && now - p.fullAt < 900 + p.rtt * 2) return;   // a full picture is on its way on the reliable lane
    const key = (base?.seq ?? 0) + ':' + p.ackEv; let b = this.bodies.get(key);
    if (!b) {
      const w = this.body.reset(); writeFrame(w, base, f, this.lives); let list = this.log.filter((e) => e.i >= p.ackEv && (e.i >= floor || !isCosmetic(e.ev)));
      if (list.length > 160) { let over = list.length - 160; list = list.filter((e) => !(over > 0 && e.ev.e === 'hit' && !e.ev.crit && over--)); over = list.length - 220; if (over > 0) list = list.filter((e) => !(over > 0 && isCosmetic(e.ev) && over--)); }
      writeEvents(w, list, f.tick); b = w.finish(); this.bodies.set(key, b);
    }
    writeHead(this.head.reset(), { run: this.run, seq: f.seq, base: base?.seq ?? 0, tick: f.tick, ms: f.ms, ev: f.ev, paused: this._paused, live: this.live, used: p.used, low: p.low, cmdAck: p.cmdNext - 1, echo: p.echo, hold: now - p.echoAt });
    this.head.raw(b); const msg = this.head.finish(); p.bytes += msg.length; this.sent += msg.length;
    if (base) { p.size += (msg.length - p.size) * 0.05; if (p.interval < 3 && p.size > 1150 * p.interval) p.interval++; else if (p.interval > 1 && p.size < 800 * (p.interval - 1)) p.interval--; link.send('fast', msg); }
    else { p.fullAt = now; link.send('ctl', msg); }
  }
  private verify(f: Frame): void {
    try {
      const w = new BitWriter(8192); writeFrame(w, null, f, this.lives); const bad = diffState(this.sim.state, frameToState(readFrame(new BitReader(w.finish()), null, f.seq, f.tick, f.ms, f.ev, newLives())), false);
      for (const m of bad) { const k = m.replace(/\[\d+\]/g, '[]').split(' ')[0]; if (!this.warned.has(k) && this.warned.size < 20) { this.warned.add(k); console.warn('[net] codec does not carry', m); } }
    } catch (e) { if (!this.warned.has('x')) { this.warned.add('x'); console.warn('[net] codec self-check failed', e); } }
  }

  // ---------- peers ----------
  /** Start streaming to a guest whose diorama is loaded. `resume` keeps the input and command counters of a page that never went away. */
  attach(id: string, link: Link, slot: number, resume = false): HostPeer {
    const now = this.clock.now(), old = this.peers.get(id); old?.stop?.();
    let p: HostPeer; if (old && resume) { p = old; p.relink(link, now); } else { p = new HostPeer(id, link, slot, now, this.evNext); this.peers.set(id, p); }
    p.stop = null; p.gone = false; this.sim.restorePlayer(slot);
    this.lastSend = -1e9; return p;
  }
  /** The connection broke. The hero waits a moment, then leaves the stage; the place stays reserved. */
  detach(id: string, atOnce = false): void {
    const p = this.peers.get(id); if (!p) return; p.link = null; p.stop?.();
    const go = (): void => { if (!p.link && !p.gone) { p.gone = true; this.sim.removePlayer(p.slot); } };
    if (atOnce) go(); else p.stop = this.clock.after(LINGER, go);
  }
  /** A newcomer in the middle of a run. Returns their slot, or null when all four places have been given away. */
  addPlayer(p: PlayerSetup): number | null { if (this.sim.state.heroes.length >= 4) return null; const s = this.sim.addPlayer(p); this.track(); return s; }
  /** The newcomer carries on with the figure of somebody who has left, charms and all. */
  takeOver(id: string, slot: number, p: PlayerSetup): number | null {
    const h = this.sim.state.heroes[slot]; if (!h) return null; this.detach(id, true); this.peers.delete(id); h.playerId = p.playerId; h.name = p.name; h.color = p.color; this.sim.restorePlayer(slot); return slot;
  }
  /** Somebody whose place is kept but who is not here (yet). */
  away(slot: number): void { this.sim.removePlayer(slot); }
  /** Returns false when the packet was malformed. */
  receive(id: string, d: Uint8Array): boolean {
    const p = this.peers.get(id); if (!p) return true; const now = this.clock.now(); let m; try { m = readInput(d); } catch { return false; }
    if (m.run !== this.run) return true;
    p.heard = now; p.rtt = m.rtt; if (m.ms !== p.echo) { p.echo = m.ms; p.echoAt = now; }
    if (m.ack > p.acked && m.ack <= this.seq) { const f = this.frames.get(m.ack); if (f) { p.acked = m.ack; p.ackEv = Math.max(p.ackEv, f.ev); } } else if (m.ack === 0 && p.acked && now - p.fullAt > 500 + p.rtt * 2) { p.acked = 0; p.fullAt = -1e9; }
    for (const e of m.entries) if (e.seq > p.used && e.seq <= p.used + 300 + (p.used ? 0 : 1e9) && !p.waiting.has(e.seq) && p.waiting.size < 60) p.waiting.set(e.seq, e);
    for (const c of m.cmds) {
      if (c.id < p.cmdNext || c.id >= p.cmdNext + 64 || p.cmds.has(c.id)) continue;
      const cmd = p.cmdRate.take(now) ? cleanCommand(c.cmd, this.def) : null; p.cmds.set(c.id, { seq: c.seq, cmd }); // refused commands still count, or the queue would jam
    }
    return true;
  }
  /** set by the room: an app that throws the session away mid-run must not strand the guests */
  onDispose: () => void = () => {};
  dispose(): void { if (this.dead) return; this.dead = true; this.stopTicker?.(); for (const p of this.peers.values()) p.stop?.(); this.peers.clear(); this.net.set({ phase: 'ended' }); this.onDispose(); }
}
