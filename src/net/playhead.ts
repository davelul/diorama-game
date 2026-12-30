/** When to show what: turns packets that arrive late, early or not at all into an even flow of ticks, a small, adaptive moment behind the newest news. */
import { TICK } from '@/sim/types';

const TICK_MS = TICK * 1000;
/** ticks ahead of the last word up to which we go on by ourselves */
const MAX_EXTRA = 5;
/** Something the host has said about its clock: at `ms` it stood at `tick`. */
export interface Mark { tick: number; ms: number; /** host time until which the world stood still on this tick */ end: number; speed: number }

export class Playhead {
  /** current playback delay behind the newest possible, ms */ delay = 100; /** share of packets that never arrive, 0..1 */ loss = 0;
  private mins: { at: number; v: number }[] = []; private late: number[] = []; private p95 = 0; private gap = TICK_MS; private play = -1; private lastNow = -1; private got = 0; private from = 0; private seq = 0; private ms = 0;
  /** the host is paused, so nothing moves after its last word */ still = false;
  /** A packet has come: offset of the two clocks (fastest delivery of the last seconds) and how late the others are. True when it is the newest so far. */
  heard(seq: number, ms: number, now: number, still: boolean): boolean {
    const s = now - ms, m = this.mins; const k = m[m.length - 1]; if (!k || now - k.at > 500) { m.push({ at: now, v: s }); if (m.length > 10) m.shift(); } else if (s < k.v) k.v = s;
    this.late.push(s - this.offset); if (this.late.length > 90) this.late.shift(); { const l = [...this.late].sort((a, b) => b - a); this.p95 = l[Math.min(l.length - 1, 4)]; }
    if (this.seq && seq > this.seq) { const d = (ms - this.ms) / (seq - this.seq); if (d > 0) this.gap += (Math.min(d, 100) - this.gap) * 0.1; }
    this.got++; const span = seq - this.from; if (span >= 40 || span < 0) { this.loss += (Math.max(0, 1 - this.got / Math.max(1, span)) - this.loss) * 0.5; this.got = 0; this.from = seq; }
    if (this.seq && seq <= this.seq) return false; this.seq = seq; this.ms = ms; this.still = still; return true;
  }
  private get offset(): number { let v = Infinity; for (const m of this.mins) if (m.v < v) v = m.v; return v; }
  /** Forget the clock (new connection). */
  restart(): void { this.got = 0; this.from = 0; this.loss = 0; this.mins = []; this.late = []; this.p95 = 0; this.play = -1; this.seq = 0; }
  /** Move on to local time `now`. Returns the tick to be shown, with its fraction, or null while nothing has been heard. `marks` in order of time. */
  advance(now: number, marks: readonly Mark[]): number | null {
    const dt = this.lastNow < 0 ? 0 : now - this.lastNow; this.lastNow = now; if (!marks.length || !this.mins.length) return null;
    const want = Math.min(400, this.gap * (this.loss > 0.08 ? 2 : 1) + this.p95 + 10); this.delay += want > this.delay ? Math.min(want - this.delay, dt * 0.25) : Math.max(want - this.delay, -dt * 0.02);
    const goal = now - this.offset - this.delay;
    if (this.play < 0 || Math.abs(goal - this.play) > 500) this.play = goal; else { const e = goal - this.play - dt; this.play += dt * (1 + Math.max(-0.1, Math.min(0.1, e / 300))); }
    return this.at(this.play, marks);
  }
  private at(ms: number, F: readonly Mark[]): number {
    if (ms <= F[0].ms) return F[0].tick;
    for (let i = F.length - 1; i >= 0; i--) {
      const a = F[i]; if (ms < a.ms) continue; if (ms <= a.end) return a.tick;
      const b = F[i + 1]; if (b) return a.tick + (b.tick - a.tick) * Math.min(1, (ms - a.end) / Math.max(1, b.ms - a.end));
      if (this.still || a.end > a.ms) return a.tick; // it was standing still when last heard of
      return a.tick + Math.min(MAX_EXTRA, (ms - a.ms) / TICK_MS * a.speed);
    }
    return F[0].tick;
  }
}
