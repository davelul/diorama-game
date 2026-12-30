/**
 * Turns the browser's frame times into the lengths the pictures are really shown for.
 * Screens show a picture for whole periods, but the times we are given are rounded (1 ms in some browsers) and shaken by a busy page. Moving things by the raw
 * number makes them tremble; this hands out whole periods instead and lets the small remainder in so slowly that nobody sees it.
 * On screens without a fixed period (variable refresh) the raw time is the truth and passes through.
 */
const N = 48;
export class FramePacer {
  private raw = new Float64Array(N).fill(-1); private sorted = new Float64Array(N); private n = 0; private last = -1; private owed = 0;
  /** length of one screen period in ms as measured, 0 while unknown or not fixed */
  period = 0;
  /** `t`: the time given to requestAnimationFrame (ms). Returns the seconds to move the world by. */
  step(t: number): number {
    if (this.last < 0 || t <= this.last) { const first = this.last < 0; this.last = Math.max(this.last, t); return first ? 1 / 60 : 0; }
    const d = t - this.last; this.last = t;
    if (d > 250) { this.owed = 0; return d / 1000; }   // was in the background
    this.raw[this.n++ % N] = d; if (this.n % 8 === 0 || this.n === 6) this.measure();
    const p = this.period; let out = d;
    if (p) { const k = Math.max(1, Math.round(d / p)); if (Math.abs(d - k * p) <= tolerance(p) * 1.5) out = k * p; }
    this.owed += d - out; const back = Math.abs(this.owed) > Math.max(12, p * 1.5) ? this.owed : this.owed * 0.03; this.owed -= back;
    return Math.max(0, out + back) / 1000;
  }
  private measure(): void {
    const n = Math.min(this.n, N), s = this.sorted; for (let i = 0; i < n; i++) s[i] = this.raw[i]; const a = s.subarray(0, n).sort();
    // the shortest frames took one period; the others whole multiples of it
    const seed = a[Math.floor(n * 0.15)]; let sum = 0, m = 0; for (let i = 0; i < n; i++) if (Math.abs(a[i] - seed) <= Math.max(1.6, seed * 0.2)) { sum += a[i]; m++; }
    const p = sum / m, tol = tolerance(p); let fit = 0; for (let i = 0; i < n; i++) { const k = Math.max(1, Math.round(a[i] / p)); if (Math.abs(a[i] - k * p) <= tol) fit++; }
    this.period = p > 2 && fit >= n * 0.7 ? (this.period && Math.abs(this.period - p) < p * 0.03 ? this.period + (p - this.period) * 0.25 : p) : 0;
  }
}
const tolerance = (p: number): number => Math.max(1.05, p * 0.12);
