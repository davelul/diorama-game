/** Time source, injectable so that tests run whole matches in virtual time. */
export interface Clock { now(): number; after(ms: number, fn: () => void): () => void }
export const realClock: Clock = {
  now: () => performance.now(),
  after: (ms, fn) => { const h = setTimeout(fn, ms); return () => clearTimeout(h); },
};
/**
 * Frame time. Moves on by the length of each picture (`step`, ms) and is drawn toward the real clock so gently that nobody sees it: the moment our code runs
 * within a frame wanders by several milliseconds, and everything that moves would tremble with it. After a stall or a stay in the background it jumps.
 */
export function glide(last: number, step: number, now: number): number { const t = last + step, e = now - t, a = Math.abs(e); return a > 90 ? Math.max(last, now) : Math.max(last, t + e * Math.min(1, 0.008 + (a / 60) ** 2)); }
export function every(c: Clock, ms: number, fn: () => void): () => void {
  let stop = (): void => {}, dead = false;
  const loop = (): void => { if (dead) return; stop = c.after(ms, () => { fn(); loop(); }); };
  loop(); return () => { dead = true; stop(); };
}
/**
 * Like `after`, but time during which the page was frozen (building a diorama, compiling shaders) hardly counts, and it never fires straight
 * after a freeze: whatever we were waiting for may have arrived meanwhile and be queued behind us. Gives up after ten times `ms` at the latest.
 */
export function patient(c: Clock, ms: number, fn: () => void): () => void {
  const STEP = 500, t0 = c.now(); let awake = 0, last = t0, held = 0, stop = (): void => {}, dead = false;
  const loop = (): void => {
    stop = c.after(Math.min(STEP, Math.max(50, ms - awake)), () => {
      if (dead) return; const n = c.now(), froze = n - last > STEP * 3; awake += Math.min(n - last, STEP * 1.5); last = n;
      if ((awake >= ms || n - t0 >= ms * 10) && (!froze || ++held > 3)) { dead = true; fn(); } else loop(); // `held`: timers of a hidden tab always look frozen
    });
  };
  loop(); return () => { dead = true; stop(); };
}
export class ManualClock implements Clock {
  private t = 0; private q: { at: number; n: number; fn: () => void }[] = []; private n = 0;
  now(): number { return this.t; }
  after(ms: number, fn: () => void): () => void { const j = { at: this.t + Math.max(0, ms), n: this.n++, fn }; this.q.push(j); return () => { const i = this.q.indexOf(j); if (i >= 0) this.q.splice(i, 1); }; }
  /** Runs everything due within the next `ms`, in order. */
  advance(ms: number): void {
    const end = this.t + ms;
    for (;;) {
      let b = -1; for (let i = 0; i < this.q.length; i++) { const j = this.q[i]; if (j.at <= end && (b < 0 || j.at < this.q[b].at || (j.at === this.q[b].at && j.n < this.q[b].n))) b = i; }
      if (b < 0) break; const j = this.q.splice(b, 1)[0]; this.t = Math.max(this.t, j.at); j.fn();
    }
    this.t = end;
  }
}
/**
 * Calls `fn` about every `ms` even when the tab is hidden: page timers are throttled to 1 Hz (or worse) in the background, worker timers are not,
 * and a posted message always wakes the page. Falls back to setInterval where workers are unavailable.
 */
export function backgroundTicker(ms: number, fn: () => void): () => void {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms | 0})`], { type: 'text/javascript' }));
    const w = new Worker(url); let live = false, fallback: ReturnType<typeof setInterval> | undefined;
    w.onmessage = () => { live = true; if (fallback) { clearInterval(fallback); fallback = undefined; } fn(); };
    // a strict CSP may block blob workers without throwing
    const t = setTimeout(() => { if (!live) fallback = setInterval(fn, ms); }, 1500);
    return () => { clearTimeout(t); if (fallback) clearInterval(fallback); w.terminate(); URL.revokeObjectURL(url); };
  } catch { const h = setInterval(fn, ms); return () => clearInterval(h); }
}
