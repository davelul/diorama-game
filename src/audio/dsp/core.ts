/**
 * DSP toolbox: pure TypeScript, no WebAudio, no DOM. Runs in a worker (or in Node for tests).
 * Everything the game plays is built from these few physical ideas: ringing modes, plucked strings, bowed tables, shaped noise.
 */
export type Buf = Float32Array;
/** A finished sample. `loop` in seconds (sustained instruments, ambience beds). */
export interface Sound { sr: number; ch: Buf[]; loop?: [number, number] }

export const TAU = Math.PI * 2;
export const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12);
export const db = (d: number): number => 10 ** (d / 20);
export const cents = (c: number): number => 2 ** (c / 1200);
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth01 = (x: number): number => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** Small deterministic generator so that every render of a sound is identical on every machine. */
export class Rand {
  private s: number;
  constructor(seed: number) { this.s = (seed * 2654435761 + 0x9e3779b9) >>> 0 || 1; for (let i = 0; i < 4; i++) this.next(); }
  next(): number { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  bi(): number { return this.next() * 2 - 1; }
  range(a: number, b: number): number { return a + (b - a) * this.next(); }
  int(a: number, b: number): number { return Math.floor(this.range(a, b + 1)); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  gauss(): number { return (this.next() + this.next() + this.next() + this.next() + this.next() + this.next() - 3) / 0.7071; }
  chance(p: number): boolean { return this.next() < p; }
}

export const buf = (sec: number, sr: number): Buf => new Float32Array(Math.max(1, Math.ceil(sec * sr)));

/* ---------------------------------------------------------------- noise */
export function white(n: number, r: Rand): Buf { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r.next() * 2 - 1; return o; }
/** Paul Kellet's economy pink filter. */
export function pink(n: number, r: Rand): Buf {
  const o = new Float32Array(n); let a = 0, b = 0, c = 0;
  for (let i = -4000; i < n; i++) { const w = r.next() * 2 - 1; a = 0.99765 * a + w * 0.0990460; b = 0.96300 * b + w * 0.2965164; c = 0.57000 * c + w * 1.0526913; if (i >= 0) o[i] = (a + b + c + w * 0.1848) * 0.22; }
  return o;
}

/* ---------------------------------------------------------------- filters */
export type BiquadKind = 'lp' | 'hp' | 'bp' | 'peak' | 'ls' | 'hs';
/** RBJ biquad, in place. */
export function biquad(x: Buf, sr: number, kind: BiquadKind, f: number, q = 0.7071, gainDb = 0): Buf {
  const w = TAU * clamp(f, 5, sr * 0.49) / sr, cw = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (gainDb / 40), sA = 2 * Math.sqrt(A) * al;
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (kind === 'peak') { b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
  else if (kind === 'ls') { b0 = A * (A + 1 - (A - 1) * cw + sA); b1 = 2 * A * (A - 1 - (A + 1) * cw); b2 = A * (A + 1 - (A - 1) * cw - sA); a0 = A + 1 + (A - 1) * cw + sA; a1 = -2 * (A - 1 + (A + 1) * cw); a2 = A + 1 + (A - 1) * cw - sA; }
  else { b0 = A * (A + 1 + (A - 1) * cw + sA); b1 = -2 * A * (A - 1 + (A + 1) * cw); b2 = A * (A + 1 + (A - 1) * cw - sA); a0 = A + 1 - (A - 1) * cw + sA; a1 = 2 * (A - 1 - (A + 1) * cw); a2 = A + 1 - (A - 1) * cw - sA; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + s1; s1 = b1 * v - a1 * y + s2; s2 = b2 * v - a2 * y; x[i] = y; }
  return x;
}
/** State-variable filter with per-sample cutoff: whooshes, sweeps, formants that move. */
export function svf(x: Buf, sr: number, kind: 'lp' | 'bp' | 'hp', cutoff: (t: number) => number, q = 0.8): Buf {
  let a = 0, b = 0, g = 0; const k = 1 / q; const lp = kind === 'lp', bp = kind === 'bp';
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) g = Math.tan(Math.PI * clamp(cutoff(i / sr), 10, sr * 0.45) / sr);
    const h = 1 / (1 + g * (g + k)), v0 = x[i], v3 = v0 - b, v1 = h * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b;
    x[i] = lp ? v2 : bp ? v1 * k : v0 - k * v1 - v2;
  }
  return x;
}
/** One-pole lowpass, in place (6 dB/oct, very natural for felt, distance, breath). */
export function lp1(x: Buf, sr: number, f: number): Buf { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += (x[i] - y) * k; x[i] = y; } return x; }
export function hp1(x: Buf, sr: number, f: number): Buf { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += (x[i] - y) * k; x[i] -= y; } return x; }

/* ---------------------------------------------------------------- shaping & mixing */
export function env(x: Buf, sr: number, f: (t: number) => number): Buf { let v = f(0); for (let i = 0; i < x.length; i += 16) { const w = f((i + 16) / sr), n = Math.min(16, x.length - i), d = (w - v) / 16; for (let j = 0; j < n; j++) x[i + j] *= v + d * j; v = w; } return x; }
/** attack / exponential decay (t60) */
export const ad = (a: number, t60: number, t0 = 0) => (t: number): number => { const u = t - t0; return u < 0 ? 0 : (u < a ? u / a : 1) * Math.exp(-6.91 * Math.max(0, u - a) / t60); };
/** Raised-cosine swell from 0 up at `a` and back to 0 at `a+h+r` */
export const swell = (a: number, h: number, r: number, t0 = 0) => (t: number): number => { const u = t - t0; return u < 0 ? 0 : u < a ? smooth01(u / a) : u < a + h ? 1 : smooth01(1 - (u - a - h) / r); };
export function gain(x: Buf, g: number): Buf { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
export function add(out: Buf, x: Buf, g = 1, at = 0): Buf { const n = Math.min(x.length, out.length - at); for (let i = Math.max(0, -at); i < n; i++) out[at + i] += x[i] * g; return out; }
export function shape(x: Buf, drive: number): Buf { const n = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * n; return x; }
export const peak = (x: Buf): number => { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } return p; };
export function fadeEdges(x: Buf, sr: number, tin: number, tout: number): Buf { const a = Math.min(x.length, Math.round(tin * sr)), b = Math.min(x.length, Math.round(tout * sr)); for (let i = 0; i < a; i++) x[i] *= i / a; for (let i = 0; i < b; i++) { const t = i / b; x[x.length - 1 - i] *= t * t * (3 - 2 * t); } return x; }
/** Cut the inaudible tail of one-shots; keeps memory small. */
export function trim(ch: Buf[], sr: number, floorDb = -66): Buf[] {
  const p = Math.max(...ch.map(peak)) * db(floorDb); let end = 0;
  for (const c of ch) for (let i = c.length - 1; i > end; i--) if (Math.abs(c[i]) > p) { end = i; break; }
  const n = Math.min(ch[0].length, end + Math.round(0.03 * sr));
  return ch.map((c) => fadeEdges(c.slice(0, n), sr, 0, Math.min(0.08, n / sr * 0.25)));
}

/* ---------------------------------------------------------------- loudness (ITU-R BS.1770 K-weighting) */
export function kweight(x: Buf, sr: number): Buf { const y = x.slice(); biquad(y, sr, 'hs', 1500, 0.7071, 4); return biquad(y, sr, 'hp', 38, 0.5); }
/** Loudest `win` seconds, in LUFS (stereo channels are summed in energy, as BS.1770 does). */
export function loudness(ch: Buf[], sr: number, win = 0.4): number {
  const n = ch[0].length, w = Math.min(n, Math.round(win * sr)); const e = new Float64Array(n + 1);
  for (const c of ch) { const k = kweight(c, sr); for (let i = 0; i < n; i++) e[i + 1] += k[i] * k[i]; }
  let run = 0; for (let i = 1; i <= n; i++) { run += e[i]; e[i] = run; }
  let best = 0; const hop = Math.max(1, w >> 3); for (let i = 0; i + w <= n; i += hop) best = Math.max(best, e[i + w] - e[i]);
  return -0.691 + 10 * Math.log10(best / Math.round(win * sr) * (ch.length === 1 ? 2 : 1) + 1e-12);
}
/** Bring a sound to a target loudness without letting its peak pass `ceil`. */
export function level(ch: Buf[], sr: number, lufs: number, win = 0.4, ceil = 0.95): Buf[] {
  let g = db(lufs - loudness(ch, sr, win)); const p = Math.max(...ch.map(peak)); if (p * g > ceil) g = ceil / p; for (const c of ch) gain(c, g); return ch;
}

/* ---------------------------------------------------------------- modal synthesis: struck things */
/** [frequency Hz, amplitude, t60 seconds, phase?] */
export type Mode = [number, number, number, number?];
/** Rings a set of modes. `soft` = contact time in seconds: a longer contact excites fewer highs, exactly like a softer mallet. */
export function ring(out: Buf, sr: number, t0: number, modes: Mode[], g = 1, soft = 0.0004): Buf {
  const at = Math.round(t0 * sr);
  for (const [f, a, t60, ph = 0] of modes) {
    if (f >= sr * 0.47 || f < 10 || t60 <= 0) continue;
    const fc = f * soft, amp = a * g / Math.sqrt(1 + (fc * 2.2) ** 4); if (Math.abs(amp) < 1e-6) continue;
    const w = TAU * f / sr, r = Math.exp(-6.91 / (t60 * sr)), c = 2 * r * Math.cos(w), r2 = r * r;
    let y1 = Math.sin(ph - w) / r, y2 = Math.sin(ph - 2 * w) / r2; const n = Math.min(out.length - at, Math.ceil(t60 * 1.15 * sr));
    const k = 1 - Math.exp(-1 / (Math.max(soft, 1.5 / f * 0.12) * sr)); let on = 0;
    for (let i = 0; i < n; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; on += (1 - on) * k; if (at + i >= 0) out[at + i] += y * amp * on; }
  }
  return out;
}
/** Random dense modes of a thin shell/plate between lo and hi. */
export function plate(r: Rand, n: number, lo: number, hi: number, t60: number, tilt = 0.6): Mode[] {
  const m: Mode[] = []; for (let i = 0; i < n; i++) { const u = (i + r.next()) / n, f = lo * (hi / lo) ** u; m.push([f, (r.next() * 0.7 + 0.3) * (lo / f) ** tilt * (r.chance(0.5) ? 1 : -1), t60 * (lo / f) ** 0.5 * r.range(0.6, 1.4)]); } return m;
}
/** Contact noise: a very short, band-limited burst. */
export function tick(out: Buf, sr: number, t0: number, r: Rand, dur: number, lo: number, hi: number, g: number): Buf {
  const x = white(Math.ceil((dur * 4 + 0.004) * sr), r); biquad(x, sr, 'hp', lo, 0.7); biquad(x, sr, 'lp', hi, 0.7); env(x, sr, (t) => Math.min(1, t / 0.0004) * Math.exp(-t / dur * 3)); return add(out, x, g, Math.round(t0 * sr));
}

/* ---------------------------------------------------------------- plucked string (extended Karplus-Strong) */
export interface Pluck { f: number; t60: number; /** t60 at 4 kHz: brightness of the sustain */ hf: number; /** plectrum position along the string 0..0.5 */ pick: number; /** excitation lowpass Hz: finger 1500 … plectrum 8000 */ exc: number; /** initial sharpness in cents (hard plucks stretch the string) */ bend?: number; bendT?: number; gain?: number; vib?: [number, number, number] /* rate, depth cents, delay */ }
export function pluck(out: Buf, sr: number, t0: number, p: Pluck, r: Rand): Buf {
  const at = Math.round(t0 * sr), n = Math.min(out.length - at, Math.ceil(p.t60 * 1.2 * sr)); if (n <= 0) return out;
  const g0 = 10 ** (-3 / (p.f * p.t60)), gh = 10 ** (-3 / (p.f * Math.min(p.hf, p.t60 * 0.999))) / g0, wh = TAU * 4000 / sr;
  // |1-s+s z^-1|^2 = 1-2s(1-s)(1-cos w) → solve for s so 4 kHz decays with t60 = hf
  const q = (1 - gh * gh) / (2 * (1 - Math.cos(wh))), s = q >= 0.25 ? 0.5 : 0.5 - Math.sqrt(0.25 - q);
  const period = sr / p.f, bent = period / cents(p.bend ?? 0) /* the first swing already has the bent length, or the second would not fit onto it */, L = Math.ceil(Math.max(period, bent) * 1.08) + 8, line = new Float32Array(L);
  // excitation: one period of band-limited noise+pulse, combed by the pick position
  const N = Math.max(4, Math.round(bent)), ex = new Float32Array(N); for (let i = 0; i < N; i++) ex[i] = r.bi() * 0.55 + (i < N * p.pick ? 1 - p.pick : -p.pick) * 1.1;
  const kk = 1 - Math.exp(-TAU * p.exc / sr); for (let pass = 0; pass < 2; pass++) { let y = 0; for (let w = 0; w < 2; w++) for (let i = 0; i < N; i++) { y += (ex[i] - y) * kk; if (w) ex[i] = y; } }
  let m = 0; for (let i = 0; i < N; i++) m += ex[i]; m /= N; let e = 0; for (let i = 0; i < N; i++) { ex[i] -= m; e += ex[i] * ex[i]; } e = 0.35 / Math.sqrt(e / N + 1e-9);
  const d = Math.max(1, Math.round(N * p.pick)); for (let i = 0; i < N; i++) line[i] = (ex[i] - 0.8 * ex[(i + N - d) % N]) * e;
  // the string was already swinging in this shape before we came: without its past the first sample, and one more every period, would be a kink
  for (let j = 1; j <= 6; j++) line[L - j] = line[N - j];
  const read = (rp: number): number => { const i1 = Math.floor(rp), fr = rp - i1, a = line[(i1 + 2 * L - 1) % L], b = line[(i1 + L) % L], c = line[(i1 + L + 1) % L], dd = line[(i1 + L + 2) % L]; return b + 0.5 * fr * (c - a + fr * (2 * a - 5 * b + 4 * c - dd + fr * (3 * (b - c) + dd - a))); };
  // a finger lets go in about the time its softness allows: never from nothing to everything between two samples
  const rise = Math.max(6, Math.round(1.1 / p.exc * sr));
  let wp = N, z = read(N - (bent - s) - 1); const g = p.gain ?? 1, bend = p.bend ?? 0, bt = p.bendT ?? 0.05; let del = period - s; const fadeN = Math.round(0.02 * sr);
  for (let i = 0; i < n; i++) {
    if ((i & 15) === 0) { const t = i / sr; let c = bend * Math.exp(-t / bt); if (p.vib && t > p.vib[2]) c += p.vib[1] * Math.min(1, (t - p.vib[2]) * 4) * Math.sin(TAU * p.vib[0] * t); del = period / cents(c) - s; }
    // 4-point Lagrange read keeps the high strings in tune and bright
    const v = read(wp - del);
    const y = g0 * ((1 - s) * v + s * z); z = v; line[wp] = y; if (++wp >= L) wp = 0;
    out[at + i] += v * g * (i < rise ? smooth01((i + 0.5) / rise) : 1) * (i > n - fadeN ? (n - i) / fadeN : 1);
  }
  return out;
}
/** Adds a resonating body: parallel band-passes on top of the dry string. */
export function body(x: Buf, sr: number, peaks: [number, number, number][], dry = 1): Buf { const src = x.slice(); gain(x, dry); for (const [f, q, g] of peaks) add(x, biquad(src.slice(), sr, 'bp', f, q), g); return x; }

/* ---------------------------------------------------------------- FFT & PADsynth */
export function fft(re: Float64Array, im: Float64Array, inv = false): void {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = (inv ? TAU : -TAU) / len, wr = Math.cos(a), wi = Math.sin(a);
    // twiddles by table for precision
    const cr = new Float64Array(h), ci = new Float64Array(h); let r = 1, m = 0; for (let k = 0; k < h; k++) { if ((k & 63) === 0) { r = Math.cos(a * k); m = Math.sin(a * k); } cr[k] = r; ci[k] = m; const t = r * wr - m * wi; m = r * wi + m * wr; r = t; }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cr[k] - im[q] * ci[k], xi = re[q] * ci[k] + im[q] * cr[k]; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
/** Spectrum → perfectly looping ensemble sound (after Nasca's PADsynth). partials: [freq, amp, bandwidth Hz]. */
export function pad(N: number, sr: number, partials: [number, number, number][], r: Rand): Buf {
  const amp = new Float64Array(N >> 1), hz = sr / N;
  for (const [f, a, bw] of partials) { if (f > sr * 0.47) continue; const b = Math.max(bw / hz, 0.7), c = f / hz, w = Math.ceil(b * 3); for (let k = Math.max(1, Math.floor(c - w)); k <= Math.min((N >> 1) - 1, c + w); k++) { const x = (k - c) / b; amp[k] += a * Math.exp(-x * x) / Math.sqrt(b); } }
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let k = 1; k < N >> 1; k++) if (amp[k] > 1e-9) { const p = r.next() * TAU; re[k] = amp[k] * Math.cos(p); im[k] = amp[k] * Math.sin(p); re[N - k] = re[k]; im[N - k] = -im[k]; }
  fft(re, im, true); const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = re[i]; const pk = peak(o) || 1; return gain(o, 0.8 / pk);
}
/** Seamlessly looping noise with an arbitrary magnitude spectrum: the raw material of wind, surf and rain. */
export function loopNoise(N: number, sr: number, mag: (f: number) => number, r: Rand): Buf {
  const re = new Float64Array(N), im = new Float64Array(N), hz = sr / N;
  for (let k = 1; k < N >> 1; k++) { const a = mag(k * hz) * (0.6 + 0.4 * Math.abs(r.gauss())); const p = r.next() * TAU; re[k] = a * Math.cos(p); im[k] = a * Math.sin(p); re[N - k] = re[k]; im[N - k] = -im[k]; }
  fft(re, im, true); const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = re[i]; let e = 0; for (const v of o) e += v * v; return gain(o, 0.18 / Math.sqrt(e / N + 1e-20));
}
/** Smooth random curve that repeats after `period` seconds; 0..1. */
export function loopLfo(period: number, r: Rand, harmonics = 5, first = 1): (t: number) => number {
  const h: [number, number, number][] = []; let s = 0; for (let k = first; k < first + harmonics; k++) { const a = r.range(0.4, 1) / Math.sqrt(k); s += a; h.push([k, a, r.next() * TAU]); }
  return (t) => { let v = 0; for (const [k, a, p] of h) v += a * Math.sin(TAU * k * t / period + p); return clamp(0.5 + 0.75 * v / s, 0, 1); };
}
/** Replace the end of a loop with a crossfade into its beginning so [a, b) repeats without a seam. `x` must contain b + xf seconds. */
export function sealLoop(x: Buf, sr: number, a: number, b: number, xf: number): void {
  const ia = Math.round(a * sr), ib = Math.round(b * sr), n = Math.min(Math.round(xf * sr), ia); for (let i = 0; i < n; i++) { const t = (i + 1) / n; x[ib - n + i] = x[ib - n + i] * (1 - t) + x[ia - n + i] * t; }
}

/* ---------------------------------------------------------------- textures */
/** One tiny knock. A single sample of anything is a click, the sound of a broken loudspeaker; twigs, sparks and claws take a fraction of a millisecond. */
function knock(sr: number, f: number): Buf { const m = Math.max(6, Math.ceil(1.5 * sr / f)), w = new Float32Array(m), k = TAU * f / sr; let re = 0, im = 0; for (let j = 0; j < m; j++) { w[j] = Math.sin(k * (j - m / 2)) * (0.5 - 0.5 * Math.cos(TAU * (j + 0.5) / m)); re += w[j] * Math.cos(k * j); im += w[j] * Math.sin(k * j); } return gain(w, Math.hypot(1 - 0.5 * Math.cos(k), 0.5 * Math.sin(k)) / Math.hypot(re, im)); }
/** Poisson-distributed tiny knocks, e.g. fire crackle, static, grit. rate(t) per second, `f` how small they are: the pitch where they carry most. */
export function crackle(n: number, sr: number, r: Rand, rate: (t: number) => number, amp: (u: number) => number = (u) => u ** 3, f = 2600): Buf { const o = new Float32Array(n), w = knock(sr, f); for (let i = 0; i < n; i++) if (r.next() < rate(i / sr) / sr) { const a = amp(r.next()) * (r.chance(0.5) ? 1 : -1); if (i + w.length <= n) for (let j = 0; j < w.length; j++) o[i + j] += a * w[j]; } return o; }
/** Rows of small pushes following a rate curve (stick-slip creaks, ratchets, zips). `jitter` 0..1, `soft` how long one push takes */
export function pulses(n: number, sr: number, r: Rand, rate: (t: number) => number, jitter = 0.1, ampJ = 0.3, soft = 0.0005): Buf {
  const o = new Float32Array(n), m = Math.max(6, Math.round(soft * sr)), w = new Float32Array(m); for (let j = 0; j < m; j++) w[j] = 1.24 / m * (0.5 - 0.5 * Math.cos(TAU * (j + 0.5) / m));
  let ph = r.next(); for (let i = 0; i < n; i++) { ph += rate(i / sr) / sr; if (ph >= 1) { ph -= 1 + r.bi() * jitter; const a = 1 - r.next() * ampJ; if (i + m <= n) for (let j = 0; j < m; j++) o[i + j] += a * w[j]; } } return o;
}
export function normalize(x: Buf, p = 0.9): Buf { const k = peak(x); return k > 0 ? gain(x, p / k) : x; }
/** Glide helper: exponential interpolation between breakpoints [t, value]. */
export const line = (...pts: [number, number][]) => (t: number): number => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; const u = (t - a) / (b - a); return x > 0 && y > 0 ? x * (y / x) ** u : x + (y - x) * u; } return pts[pts.length - 1][1]; };
/** Sine whose frequency follows a curve (Hz). Whatever is left of it when its time is up goes in the last few milliseconds, not in one step. */
export function sweep(out: Buf, sr: number, t0: number, dur: number, f: (t: number) => number, a: (t: number) => number): Buf { let ph = 0; const at = Math.round(t0 * sr), n = Math.min(out.length - at, Math.round(dur * sr)), end = Math.min(n >> 2, Math.round(0.005 * sr)); for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * f(t) / sr; out[at + i] += Math.sin(ph) * a(t) * (i > n - end ? smooth01((n - i) / end) : 1); } return out; }
