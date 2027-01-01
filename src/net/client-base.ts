/** What a guest's session has in common in both games: the line to the host, its own inputs and commands on their way out, and keeping step with the host's clock. */
import { TICK, type MoveInput } from '@/sim/types';
import { BitReader, BitWriter, WireError } from './bits';
import { glide, realClock, type Clock } from './clock';
import type { LobbyError } from './errors';
import { REDUNDANCY, readHead, writeInput, type SnapHead, type WireCmd } from './protocol';
import type { Link } from './transport';
import { NetStatus } from './view';

/** A hand that rests, just as the host will read it: one without `atk` would be none at all (sim/move.ts). */
export const IDLE: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0, aim: 0, dist: 0, atk: 0, hold: 0 };
export interface ClientOptions { clock?: Clock; run?: number }
export abstract class ClientBase<P extends { seq: number; in: MoveInput }> {
  readonly isHost = false; readonly net = new NetStatus();
  /** Opening a menu does not stop the others: a guest's `paused` only makes their own hero stand still. */
  paused = false;
  /** incoming payload bytes, corrections etc. for the net graph and tests */
  readonly stats = { bytes: 0, sent: 0, snaps: 0, bad: 0, error: 0 }; readonly run: number;
  protected readonly clock: Clock; protected link: Link | null = null; protected newest = 0; protected ack = 0; /** which of the 32 packets before `ack` have come */ protected mask = 0; protected live = false; private heard = 0; private last: number; private lastSent = 0;
  protected acc = 0; protected seq = 0; protected used = 0; private low = 1; private lowAt = 0; protected input = IDLE; protected pending: P[] = [];
  protected cmdId = 0; protected cmds: WireCmd[] = []; private readonly w = new BitWriter(256); protected dead = false;
  constructor(readonly slot: number, o: ClientOptions) { this.clock = o.clock ?? realClock; this.run = o.run ?? 1; this.last = this.heard = this.clock.now(); }
  // ---------- the game's part
  /** how fast the host's world runs: 0 stands still, 1, 2 */ protected abstract get speed(): number;
  /** one tick of our own: note the input down and walk ahead with it */ protected abstract tick(): void;
  /** what the packet says after its head; false when it is of no use (twice, or too late) */ protected abstract take(r: BitReader, h: SnapHead, now: number): boolean;
  /** `take` was happy, and nothing newer has come so far */ protected abstract fresh(h: SnapHead, now: number): void;
  /** the picture for this frame. `real`: the clock, `now`: frame time */ protected abstract draw(ms: number, real: number, now: number): void;
  /** a new line: what was agreed on over the old one no longer holds */ protected abstract restart(): void;

  setLink(l: Link | null): void { this.link = l; this.heard = this.clock.now(); if (l) { this.ack = this.mask = 0; this.newest = 0; this.restart(); } else this.pending.length = 0; }
  protected command(cmd: unknown): void { this.cmds.push({ id: ++this.cmdId, seq: this.seq + 1, cmd }); }
  /** Returns false when the packet was malformed. */
  receive(d: Uint8Array): boolean {
    if (this.dead) return true; const now = this.clock.now();
    try {
      const r = new BitReader(d), h = readHead(r); if (h.run !== this.run) return true;
      this.heard = now; this.stats.bytes += d.length; this.stats.snaps++; if (h.echo) { const rtt = Math.max(0, now - h.echo - h.hold); if (rtt < 10000) this.net.rtt += (rtt - this.net.rtt) * (this.net.rtt ? 0.1 : 1); }
      if (!this.take(r, h, now)) return true;
      if (h.seq > this.newest) {
        this.newest = h.seq; this.live = h.live; this.used = h.used; this.cmds = this.cmds.filter((c) => c.id > h.cmdAck);
        this.low += (h.low - this.low) * 0.1; this.lowAt = now;
        this.pending = this.pending.filter((p) => p.seq > h.used); this.fresh(h, now);
        this.net.set({ hostPaused: h.paused });
      }
    } catch (e) { if (e instanceof WireError || e instanceof RangeError) { this.stats.bad++; return false; } throw e; }
    if (now - this.last > 200) { this.last = Math.max(this.last, now - 200); if (now - this.lastSent > 80) this.transmit(now); } // hidden tab: no frames are drawn, but keep acknowledging
    return true;
  }
  /** `dt`: length of this picture in seconds, see `glide`. */
  update(dt?: number): void {
    if (this.dead) return; const real = this.clock.now(), now = dt === undefined ? real : glide(this.last, dt * 1000, real), ms = Math.min(250, now - this.last); this.last = now;
    const linked = !!this.link?.open, quiet = real - this.heard; this.net.set({ phase: !linked ? 'reconnecting' : quiet > 1200 ? 'lagging' : this.live ? 'ok' : 'waiting' });
    const run = linked && this.live && !this.net.hostPaused && quiet < 1500 ? Math.min(4, Math.max(0, this.speed)) : 0;
    // keep about one input waiting at the host: a hair faster when it runs dry, a hair slower when they pile up
    const trim = real - this.lowAt < 500 ? Math.max(-0.04, Math.min(0.05, (1.2 - this.low) * 0.03)) : 0; this.acc += ms / 1000 * run * (1 + trim);
    let n = 0; while (this.acc >= TICK) { this.acc -= TICK; this.tick(); n++; }
    if (n || real - this.lastSent > 100) this.transmit(real);
    this.draw(ms, real, now);
  }
  private transmit(now: number): void {
    this.lastSent = now; const l = this.link; if (!l?.open) return; const from = Math.max(0, this.pending.length - REDUNDANCY);
    const b = writeInput(this.w, { run: this.run, ack: this.ack, mask: this.mask, ms: Math.max(1, Math.round(now)) >>> 0, rtt: this.net.rtt, entries: this.pending.slice(from).reverse(), cmds: this.cmds }); this.stats.sent += b.length; l.send('fast', b);
  }
  end(error?: LobbyError): void { if (this.net.phase === 'ended') return; this.dead = true; this.link = null; this.net.error = error; this.net.set({ phase: 'ended' }); }
  dispose(): void { this.end(); }
}
