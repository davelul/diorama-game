/**
 * The orchestra. Every instrument is a small object from the cabinet: comb tines, gourds, harp strings, wine glasses, a felted piano.
 * `renderNote` returns one sampled pitch; the bank bakes a note every few semitones and transposes in between.
 */
import { ad, add, biquad, body, buf, cents, clamp, db, env, fadeEdges, gain, hp1, level, loudness, lp1, mix, mtof, pad, peak, pink, pluck, Rand, ring, sealLoop, shape, smooth01, svf, sweep, TAU, tick, trim, white, type Buf, type Mode, type Sound } from './core';

export type InstId =
  | 'mbox' | 'celesta' | 'glock' | 'kalimba' | 'harp' | 'nylon' | 'koto' | 'oud' | 'felt' | 'rhodes' | 'bass' | 'marimba' | 'pizz' | 'toypiano' | 'bell' | 'tongue' | 'bubble' | 'button' | 'dulcimer'
  | 'glass' | 'strings' | 'fiddle' | 'violin' | 'flute' | 'ocarina' | 'whistle' | 'reed' | 'horn' | 'choir' | 'bowbass';

export interface InstMeta {
  lo: number; hi: number;         // useful midi range
  step: number;                   // semitones between baked zones
  hold: boolean;                  // sustained (looped) or struck
  a: number; r: number;           // runtime attack / release, seconds
  damp?: number;                  // struck strings/bars: release when the written note ends (else rings out)
  div?: number;                   // bake at sampleRate / div (dark instruments)
  touch: number;                  // how much velocity opens the tone, 0..1 (runtime lowpass)
  lufs: number;                   // momentary loudness of a full-velocity note
}
export const INST: Record<InstId, InstMeta> = {
  mbox: { lo: 60, hi: 103, step: 4, hold: false, a: 0, r: 0.5, touch: 0.5, lufs: -19 },
  celesta: { lo: 55, hi: 100, step: 4, hold: false, a: 0, r: 0.5, touch: 0.4, lufs: -19 },
  glock: { lo: 67, hi: 108, step: 5, hold: false, a: 0, r: 0.5, touch: 0.5, lufs: -21 },
  kalimba: { lo: 48, hi: 91, step: 4, hold: false, a: 0, r: 0.3, touch: 0.5, lufs: -18 },
  harp: { lo: 33, hi: 96, step: 4, hold: false, a: 0, r: 0.5, touch: 0.6, lufs: -18 },
  nylon: { lo: 40, hi: 88, step: 4, hold: false, a: 0, r: 0.18, damp: 1, touch: 0.6, lufs: -18 },
  koto: { lo: 43, hi: 91, step: 4, hold: false, a: 0, r: 0.4, touch: 0.6, lufs: -18 },
  oud: { lo: 38, hi: 81, step: 4, hold: false, a: 0, r: 0.15, touch: 0.6, lufs: -18 },
  dulcimer: { lo: 45, hi: 91, step: 4, hold: false, a: 0, r: 0.4, touch: 0.6, lufs: -19 },
  felt: { lo: 28, hi: 96, step: 4, hold: false, a: 0, r: 0.35, damp: 1, touch: 0.8, lufs: -18 },
  rhodes: { lo: 36, hi: 91, step: 4, hold: false, a: 0, r: 0.25, damp: 1, touch: 0.8, lufs: -18 },
  bass: { lo: 28, hi: 58, step: 4, hold: false, a: 0, r: 0.12, damp: 1, div: 2, touch: 0.4, lufs: -18 },
  marimba: { lo: 40, hi: 91, step: 4, hold: false, a: 0, r: 0.3, touch: 0.6, lufs: -18 },
  pizz: { lo: 36, hi: 88, step: 4, hold: false, a: 0, r: 0.2, touch: 0.6, lufs: -18 },
  toypiano: { lo: 60, hi: 96, step: 4, hold: false, a: 0, r: 0.4, touch: 0.5, lufs: -20 },
  bell: { lo: 48, hi: 84, step: 6, hold: false, a: 0, r: 1.5, touch: 0.5, lufs: -19 },
  tongue: { lo: 45, hi: 84, step: 4, hold: false, a: 0, r: 0.6, touch: 0.5, lufs: -18 },
  bubble: { lo: 60, hi: 96, step: 6, hold: false, a: 0, r: 0.1, touch: 0, lufs: -20 },
  button: { lo: 67, hi: 108, step: 4, hold: false, a: 0, r: 0.2, touch: 0, lufs: -19 },
  glass: { lo: 48, hi: 96, step: 5, hold: true, a: 0.45, r: 0.9, div: 2, touch: 0, lufs: -21 },
  strings: { lo: 36, hi: 88, step: 5, hold: true, a: 0.5, r: 0.7, div: 2, touch: 0, lufs: -21 },
  fiddle: { lo: 50, hi: 88, step: 4, hold: true, a: 0.03, r: 0.16, touch: 0.5, lufs: -20 },
  violin: { lo: 50, hi: 91, step: 4, hold: true, a: 0.06, r: 0.24, touch: 0.6, lufs: -20 },
  flute: { lo: 55, hi: 91, step: 4, hold: true, a: 0.03, r: 0.14, touch: 0.5, lufs: -20 },
  ocarina: { lo: 60, hi: 91, step: 4, hold: true, a: 0.02, r: 0.12, touch: 0.3, lufs: -20 },
  whistle: { lo: 67, hi: 96, step: 4, hold: true, a: 0.03, r: 0.12, touch: 0, lufs: -21 },
  reed: { lo: 43, hi: 88, step: 4, hold: true, a: 0.05, r: 0.12, touch: 0.4, lufs: -21 },
  horn: { lo: 34, hi: 74, step: 4, hold: true, a: 0.02, r: 0.22, div: 2, touch: 0.8, lufs: -19 },
  choir: { lo: 43, hi: 84, step: 5, hold: true, a: 0.6, r: 1.0, div: 2, touch: 0, lufs: -21 },
  bowbass: { lo: 26, hi: 55, step: 5, hold: true, a: 0.35, r: 0.6, div: 2, touch: 0, lufs: -21 },
};

type Maker = (f: number, sr: number, r: Rand, midi: number) => Sound;
const T = (base: number, ref: number, f: number, k: number): number => base * (ref / f) ** k;
const one = (x: Buf, sr: number): Sound => ({ sr, ch: [x] });

/* ---- bowed / blown voices share this: an attack, then a loop of whole periods with whole vibrato cycles */
interface Blow { harm: (n: number, t: number) => number; vib: [number, number, number]; am?: number; scoop: [number, number]; att: number; noise?: (x: Buf, f: number, sr: number, r: Rand) => Buf; noiseG?: (t: number) => number; post?: (x: Buf, sr: number) => void; jitter?: number }
function voiced(f: number, sr: number, r: Rand, o: Blow): Sound {
  const pre = 0.62, cyc = Math.max(1, Math.round(f * 2.2)), len = cyc / f, sec = pre + len, x = buf(sec + 0.01, sr), n = x.length;
  const nv = Math.round(o.vib[0] * len), wv = TAU * nv / len, H = Math.max(1, Math.min(28, Math.floor(sr * 0.42 / f)));
  // slow drift that repeats with the loop
  const j = o.jitter ?? 2, j1 = r.next() * TAU, j2 = r.next() * TAU, w1 = TAU * 2 / len, w2 = TAU * 5 / len; let ph = 0; const am = new Float64Array(H + 1), pc = new Float64Array(H + 1), ps = new Float64Array(H + 1); for (let h = 1; h <= H; h++) { const p = r.next() * 0.9; pc[h] = Math.cos(p); ps[h] = Math.sin(p); }
  let v = 0; const inc = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr; if ((i & 7) === 0) { const vd = o.vib[1] * smooth01((t - o.vib[2]) / 0.3); v = f * cents(o.scoop[0] * Math.exp(-t / o.scoop[1]) + vd * Math.sin(wv * (t - pre)) + j * (Math.sin(w1 * t + j1) + 0.6 * Math.sin(w2 * t + j2))); }
    inc[i] = TAU * v / sr;
  }
  // correct the mean pitch inside the loop so that it closes on a whole number of cycles
  const a = Math.round(pre * sr), b = Math.round(sec * sr); let sum = 0; for (let i = a; i < b; i++) sum += inc[i]; const fix = TAU * cyc / sum;
  for (let i = 0; i < n; i++) {
    ph += inc[i] * fix; if (ph > TAU) ph -= TAU; const t = i / sr; if ((i & 31) === 0) for (let h = 1; h <= H; h++) am[h] = o.harm(h, t);
    const s1 = Math.sin(ph), c1 = Math.cos(ph); let s = s1, c = c1, y = 0; for (let h = 1; h <= H; h++) { const A = am[h]; if (A > 1e-5) y += A * (s * pc[h] + c * ps[h]); const q = s * c1 + c * s1; c = c * c1 - s * s1; s = q; }
    const e = smooth01(t / o.att) * (1 + (o.am ?? 0) * smooth01((t - o.vib[2]) / 0.3) * Math.sin(wv * (t - pre) + 0.6)); x[i] = y * e;
  }
  if (o.noise) { const g = o.noiseG ?? (() => 1); const z = env(o.noise(white(n, r), f, sr, r), sr, g); add(x, z); }
  o.post?.(x, sr); sealLoop(x, sr, pre, sec, 0.12); return { sr, ch: [x.slice(0, b)], loop: [a / sr, b / sr] };
}
/* ---- ensemble tables */
function table(sr: number, secs: number, mk: () => [number, number, number][], r: Rand, post?: (x: Buf) => void): Sound {
  const N = 2 ** Math.round(Math.log2(secs * sr)); const ch = [0, 1].map(() => { const x = pad(N, sr, mk(), r); post?.(x); return x; }); return { sr, ch, loop: [0, N / sr] };
}
const formant = (f: number, peaks: [number, number, number][]): number => { let a = 0; for (const [c, w, g] of peaks) a += g / (1 + ((f - c) / w) ** 2); return a; };

const MAKE: Record<InstId, Maker> = {
  /** Steel comb over a walnut box. The fundamental sings, the overtones only sparkle for a moment, a twin tine beats slowly against it. */
  mbox(f, sr, r) {
    const t = clamp(T(3.4, 523, f, 0.5), 1.1, 4.6), x = buf(Math.min(4.2, t * 1.05), sr);
    ring(x, sr, 0.004, [[f, 1, t], [f * 1.0011, 0.32, t * 0.8, 0.4], [f * 2.003, 0.075, t * 0.3], [f * 3.01, 0.04, t * 0.18], [f * 6.267, 0.24, T(0.32, 523, f, 0.3)], [f * 10.1, 0.02, 0.08], [f * 17.55, 0.05, 0.05]], 0.5, 0.00006);
    tick(x, sr, 0, r, 0.0022, 2600, 9000, 0.16);                                                   // the pin lets go
    const w = buf(0.12, sr); ring(w, sr, 0.004, [[418, 0.5, 0.07], [705, 0.35, 0.05], [1180, 0.22, 0.035], [1910, 0.12, 0.022]], 0.075, 0.0002); add(x, w); return one(x, sr);
  },
  celesta(f, sr, r) {
    const t = clamp(T(2.1, 523, f, 0.55), 0.7, 3.4), x = buf(t * 1.05, sr);
    ring(x, sr, 0.002, [[f, 1, t], [f * 0.9993, 0.25, t * 0.7], [f * 2.0, 0.06, t * 0.35], [f * 2.76, 0.1, 0.22], [f * 4, 0.1, 0.35], [f * 5.4, 0.05, 0.09], [f * 8.93, 0.02, 0.04]], 0.5, 0.00022);
    ring(x, sr, 0, [[168, 0.6, 0.06], [310, 0.4, 0.045], [540, 0.2, 0.03]], 0.09, 0.001); tick(x, sr, 0, r, 0.003, 900, 4000, 0.03); return one(x, sr);
  },
  glock(f, sr, r) { const t = clamp(T(2.8, 1046, f, 0.5), 0.9, 3.6), x = buf(t * 1.05, sr); ring(x, sr, 0, [[f, 1, t], [f * 1.0006, 0.2, t], [f * 2.756, 0.32, t * 0.32], [f * 5.404, 0.18, t * 0.12], [f * 8.933, 0.08, 0.06]], 0.5, 0.00005); tick(x, sr, 0, r, 0.0012, 3500, 12000, 0.08); return one(x, sr); },
  /** Thumb on a flattened nail, calabash underneath. */
  kalimba(f, sr, r) {
    const t = clamp(T(1.35, 392, f, 0.5), 0.45, 2.3), x = buf(t * 1.1, sr);
    sweep(x, sr, 0.002, t, (u) => f * cents(14 * Math.exp(-u / 0.025)), (u) => 0.5 * Math.min(1, u / 0.0012) * Math.exp(-6.91 * u / t));
    ring(x, sr, 0.002, [[f * 1.997, 0.09, t * 0.45], [f * 3.02, 0.035, t * 0.25], [f * 5.95, 0.2, T(0.13, 392, f, 0.3)], [f * 9.2, 0.03, 0.05], [f * 15.9, 0.05, 0.03]], 0.5, 0.0001);
    ring(x, sr, 0, [[148, 0.8, 0.09], [232, 0.5, 0.07], [465, 0.3, 0.045], [980, 0.12, 0.02]], 0.12, 0.0008); tick(x, sr, 0, r, 0.0025, 1400, 6000, 0.07); return one(x, sr);
  },
  harp(f, sr, r) {
    const t = clamp(T(3.6, 262, f, 0.55), 0.8, 5), x = buf(Math.min(4.4, t), sr);
    pluck(x, sr, 0, { f, t60: t, hf: clamp(t * 0.16, 0.12, 0.6), pick: 0.37, exc: mix(1900, 3600, clamp((f - 80) / 900, 0, 1)), bend: 4, gain: 0.8 }, r); pluck(x, sr, 0.0007, { f: f * 1.0007, t60: t * 0.6, hf: 0.2, pick: 0.3, exc: 1500, gain: 0.35 }, r);
    body(x, sr, [[118, 2, 0.5], [236, 2.5, 0.45], [420, 2.5, 0.25], [860, 2, 0.15]]); ring(x, sr, 0, [[96, 0.7, 0.09], [190, 0.4, 0.06]], 0.05, 0.002); return one(x, sr);
  },
  nylon(f, sr, r) {
    const t = clamp(T(2.4, 220, f, 0.5), 0.6, 3.4), x = buf(Math.min(3.2, t), sr);
    pluck(x, sr, 0, { f, t60: t, hf: clamp(t * 0.12, 0.1, 0.32), pick: 0.2, exc: 3200, bend: 6, gain: 0.8 }, r); pluck(x, sr, 0.0004, { f: f * 0.9994, t60: t * 0.45, hf: 0.14, pick: 0.13, exc: 4200, gain: 0.35 }, r);
    body(x, sr, [[104, 5, 0.9], [205, 5, 0.6], [410, 4, 0.35], [760, 3, 0.2]]); ring(x, sr, 0, [[104, 0.6, 0.12], [205, 0.4, 0.08]], 0.05, 0.0015); tick(x, sr, 0, r, 0.003, 1500, 5200, 0.03); return one(x, sr);
  },
  /** Silk, ivory plectrum near the bridge, long paulownia board. */
  koto(f, sr, r) {
    const t = clamp(T(2.6, 262, f, 0.5), 0.7, 3.8), x = buf(Math.min(3.6, t), sr);
    pluck(x, sr, 0.001, { f, t60: t, hf: clamp(t * 0.22, 0.16, 0.6), pick: 0.085, exc: 7500, bend: 16, bendT: 0.045, gain: 0.8 }, r); pluck(x, sr, 0.0014, { f: f * 1.0004, t60: t * 0.4, hf: 0.2, pick: 0.16, exc: 5000, gain: 0.3 }, r);
    body(x, sr, [[186, 4, 0.55], [430, 4, 0.5], [910, 3, 0.4], [1750, 2.5, 0.22]]); tick(x, sr, 0, r, 0.0018, 2200, 9000, 0.12); return one(x, sr);
  },
  /** Double courses, a feather for a plectrum, a deep pear of a body. */
  oud(f, sr, r) {
    const t = clamp(T(1.5, 196, f, 0.5), 0.4, 2.2), x = buf(t * 1.05, sr);
    pluck(x, sr, 0.001, { f: f * cents(-2.5), t60: t, hf: 0.13, pick: 0.13, exc: 4200, bend: 14, bendT: 0.04, gain: 0.55 }, r); pluck(x, sr, 0.0042, { f: f * cents(3), t60: t * 0.9, hf: 0.12, pick: 0.13, exc: 3800, bend: 10, gain: 0.5 }, r);
    body(x, sr, [[96, 4, 1.0], [178, 4, 0.8], [350, 3.5, 0.5], [690, 3, 0.25]]); ring(x, sr, 0, [[96, 0.8, 0.1], [178, 0.5, 0.07]], 0.09, 0.0012); tick(x, sr, 0, r, 0.0035, 1200, 5000, 0.08); return one(x, sr);
  },
  /** Two light hammers on doubled wire. */
  dulcimer(f, sr, r) {
    const t = clamp(T(2.8, 294, f, 0.45), 0.9, 3.8), x = buf(Math.min(3.4, t), sr);
    pluck(x, sr, 0, { f: f * cents(-1.8), t60: t, hf: 0.5, pick: 0.11, exc: 5200, gain: 0.5 }, r); pluck(x, sr, 0.0003, { f: f * cents(2.1), t60: t * 0.85, hf: 0.42, pick: 0.11, exc: 5600, gain: 0.5 }, r);
    body(x, sr, [[210, 4, 0.4], [520, 3, 0.35], [1300, 2, 0.25]]); tick(x, sr, 0, r, 0.0022, 900, 5200, 0.09); return one(x, sr);
  },
  /** Upright piano with a strip of felt between hammer and string. You hear the action as much as the note. */
  felt(f, sr, r) {
    const t = clamp(T(6, 196, f, 0.65), 0.8, 8), len = Math.min(3.8, t), x = buf(len, sr), B = 0.00028 * (f / 262) ** 1.1, m: Mode[] = [];
    for (let n = 1; n <= 20; n++) { const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > 7000) break; const a = Math.exp(-fn / 1250) * n ** -0.55 * (0.25 + 0.75 * Math.abs(Math.sin(Math.PI * n * 0.121))) * r.range(0.85, 1.15); const tn = t / (1 + 0.28 * (n - 1) + fn / 2600); m.push([fn * cents(-0.5), a * 0.62, tn * 0.42, r.next() * 0.5], [fn * cents(0.7), a * 0.4, tn, r.next() * 0.5]); }
    ring(x, sr, 0.006, m, 0.6, 0.0016); const h = lp1(lp1(white(Math.round(0.09 * sr), r), sr, 210), sr, 420); env(h, sr, (u) => smooth01(u / 0.006) * Math.exp(-u / 0.018)); add(x, h, 0.55 * Math.min(1, 420 / f)); ring(x, sr, 0.002, [[82, 0.5, 0.11], [143, 0.35, 0.08], [390, 0.12, 0.03]], 0.1 * Math.min(1, 420 / f), 0.002); return one(x, sr);
  },
  rhodes(f, sr, r) {
    const t = clamp(T(4.2, 262, f, 0.5), 1.0, 5), x = buf(Math.min(3.4, t), sr), d = 0.12 / (f / 262) ** 0.6; let ph = 0;
    for (let i = 0; i < x.length; i++) { const u = i / sr; ph += TAU * f / sr; x[i] = 0.55 * Math.min(1, u / 0.0018) * Math.sin(ph + (0.85 * Math.exp(-u / 0.35) * Math.min(1.2, 300 / f + 0.3) + 0.12) * Math.sin(ph) + 0.12 * Math.sin(2 * ph) * Math.exp(-u / d)) * (0.55 * Math.exp(-6.91 * u / t) + 0.45 * Math.exp(-6.91 * u / (t * 0.35))); }
    ring(x, sr, 0, [[f * 6.93, 0.05, 0.12], [f * 12.9, 0.02, 0.05]], 0.5, 0.0001); lp1(x, sr, 3800); ring(x, sr, 0, [[120, 0.4, 0.05]], 0.05, 0.002); void r; return one(hp1(x, sr, 30), sr);
  },
  bass(f, sr, r) {
    const t = clamp(T(2.6, 55, f, 0.45), 0.9, 3), x = buf(Math.min(2.6, t), sr);
    pluck(x, sr, 0.002, { f, t60: t, hf: 0.14, pick: 0.3, exc: 1100, bend: 9, bendT: 0.06, gain: 0.85 }, r); pluck(x, sr, 0.003, { f: f * 1.0008, t60: t * 0.35, hf: 0.09, pick: 0.16, exc: 2200, gain: 0.3 }, r);
    body(x, sr, [[62, 3, 0.5], [108, 4, 0.7], [205, 4, 0.5], [390, 3, 0.25]]); const z = lp1(white(Math.round(0.07 * sr), r), sr, 700); env(z, sr, ad(0.004, 0.05)); add(x, z, 0.22); ring(x, sr, 0, [[74, 0.6, 0.1], [132, 0.4, 0.07]], 0.12, 0.003); return one(hp1(x, sr, 24), sr);
  },
  marimba(f, sr, r) {
    const t = clamp(T(1.25, 196, f, 0.62), 0.22, 2.4), x = buf(t * 1.1, sr);
    ring(x, sr, 0.001, [[f, 1, t], [f * 0.9988, 0.2, t * 0.7], [f * 3.94, 0.26, T(0.24, 196, f, 0.5)], [f * 9.24, 0.09, T(0.09, 196, f, 0.4)], [f * 16.3, 0.03, 0.03]], 0.5, 0.0003);
    const h = lp1(white(Math.round(0.04 * sr), r), sr, 900); env(h, sr, ad(0.001, 0.028)); add(x, h, 0.2); ring(x, sr, 0, [[205, 0.4, 0.035], [520, 0.25, 0.02]], 0.1, 0.0008); return one(x, sr);
  },
  /** Five players, not quite together. */
  pizz(f, sr, r) {
    const t = clamp(T(0.75, 220, f, 0.45), 0.24, 1.2), x = buf(t * 1.1, sr);
    for (let k = 0; k < 4; k++) pluck(x, sr, k ? r.range(0.001, 0.011) : 0, { f: f * cents(r.range(-7, 7)), t60: t * r.range(0.8, 1.1), hf: 0.09, pick: r.range(0.12, 0.24), exc: 3000, bend: 10, bendT: 0.03, gain: 0.34 }, r);
    body(x, sr, [[275, 4, 0.6], [460, 5, 0.5], [900, 3, 0.25], [2200, 2, 0.12]]); ring(x, sr, 0, [[190, 0.5, 0.05], [330, 0.3, 0.035]], 0.07, 0.001); return one(x, sr);
  },
  toypiano(f, sr, r) {
    const t = clamp(T(1.5, 523, f, 0.4), 0.6, 2.2), x = buf(t, sr);
    ring(x, sr, 0.001, [[f, 0.8, t], [f * 1.003, 0.35, t * 0.8], [f * 2.02, 0.12, t * 0.4], [f * 2.78, 0.3, 0.28], [f * 5.46, 0.24, 0.14], [f * 8.7, 0.08, 0.06]], 0.5, 0.0001);
    ring(x, sr, 0, [[340, 0.6, 0.03], [890, 0.5, 0.022], [1650, 0.3, 0.014]], 0.2, 0.0002); tick(x, sr, 0, r, 0.0015, 1500, 7000, 0.12); return one(x, sr);
  },
  /** A church bell heard from the next valley. `f` is the strike note. */
  bell(f, sr) {
    const t = T(8, 262, f, 0.4), x = buf(5.5, sr); const m: Mode[] = [];
    for (const [q, a, d] of [[0.5, 0.42, 1], [1, 0.5, 0.62], [1.184, 0.42, 0.5], [1.506, 0.1, 0.3], [2, 0.62, 0.36], [2.51, 0.12, 0.22], [2.66, 0.14, 0.2], [3.01, 0.2, 0.17], [4.17, 0.12, 0.1], [5.43, 0.07, 0.06], [6.8, 0.04, 0.04]]) m.push([f * q, a, t * d], [f * q * 1.0017, a * 0.45, t * d * 0.8, 0.7]);
    ring(x, sr, 0.001, m, 0.3, 0.0005); return one(x, sr);
  },
  tongue(f, sr, r) { const t = clamp(T(2.6, 220, f, 0.45), 1, 3.6), x = buf(Math.min(3.4, t), sr); ring(x, sr, 0.001, [[f, 1, t], [f * 1.0015, 0.25, t * 0.8], [f * 2, 0.22, t * 0.5], [f * 3.005, 0.07, t * 0.3], [f * 5.1, 0.03, 0.12]], 0.5, 0.0007); const h = lp1(white(Math.round(0.05 * sr), r), sr, 400); env(h, sr, ad(0.002, 0.04)); add(x, h, 0.25); return one(x, sr); },
  /** One air bubble: Minnaert's sine, rising as it nears the surface. */
  bubble(f, sr) { const x = buf(0.26, sr); sweep(x, sr, 0, 0.24, (u) => f * (1 + 0.28 * (u / 0.2) ** 1.6), (u) => 0.6 * Math.min(1, u / 0.004) * Math.exp(-u / 0.045)); sweep(x, sr, 0.03, 0.2, (u) => 1.5 * f * (1 + 0.3 * u / 0.2), (u) => 0.12 * Math.min(1, u / 0.003) * Math.exp(-u / 0.02)); return one(x, sr); },
  /** A brass button flicked with a fingernail: this is what money sounds like here. */
  button(f, sr, r) {
    const x = buf(0.75, sr); ring(x, sr, 0.0015, [[f, 1, 0.5], [f * 1.004, 0.4, 0.42], [f * 1.51, 0.34, 0.22], [f * 2.0, 0.22, 0.3], [f * 2.74, 0.3, 0.16], [f * 3.76, 0.16, 0.1], [f * 5.2, 0.1, 0.05]], 0.4, 0.00005);
    ring(x, sr, 0.028, [[f * 1.002, 0.22, 0.3], [f * 2.74, 0.12, 0.1]], 0.4, 0.00005); tick(x, sr, 0, r, 0.0012, 3000, 12000, 0.14); ring(x, sr, 0, [[620, 0.3, 0.02], [1240, 0.2, 0.012]], 0.12, 0.0003); return one(x, sr);
  },

  /** Wet finger on the rim of a wine glass; two glasses a hair apart. */
  glass(f, sr, r) {
    return table(sr, 5.46, () => [[f, 1, 0.5], [f * cents(3.5), 0.4, 0.4], [f * cents(-3), 0.35, 0.5], [f * 2, 0.085, 1.2], [f * 3, 0.03, 2], [f * 4.02, 0.008, 3], [f * 2.32, 0.012, 1.5]], r, (x) => { const z = pink(x.length, r); biquad(z, sr, 'bp', clamp(f * 4, 1800, 5200), 1.2); for (let i = 0; i < x.length; i++) x[i] += z[i] * 0.02 * Math.sin(Math.PI * i / x.length); });
  },
  /** Muted strings: harmonics thinned by the mute, softened by the room. */
  strings(f, sr, r) {
    const n = Math.min(26, Math.floor(6500 / f)); const p: [number, number, number][] = [];
    for (let k = 1; k <= n; k++) { const q = f * k; p.push([q, k ** -1.05 * (0.35 + formant(q, [[290, 130, 1], [480, 160, 0.9], [980, 380, 0.7], [2400, 900, 0.35]])) * Math.exp(-q / 2300), q * 0.0062 + 0.4]); }
    return table(sr, 5.46, () => p, r);
  },
  /** Hardanger colour: bright, nasal, pressed bow, sympathetic strings faintly awake underneath. */
  fiddle(f, sr, r) {
    const h = (n: number, t: number): number => n ** -0.92 * (n === 1 ? 0.75 : 1) * Math.exp(-(n * f) / mix(1500, 3400, smooth01(t / 0.12)));
    return voiced(f, sr, r, { harm: h, vib: [5.4, 5, 0.35], am: 0.03, scoop: [-22, 0.028], att: 0.055, jitter: 2.5, noise: (x) => { biquad(x, sr, 'bp', 2600, 0.6); return x; }, noiseG: (t) => 0.05 + 0.25 * Math.exp(-t / 0.035) * Math.min(1, t / 0.006),
      post: (x) => { body(x, sr, [[285, 6, 0.9], [455, 7, 1.0], [720, 5, 0.5], [1150, 4, 0.5], [2700, 1.6, 0.55]], 0.32); biquad(x, sr, 'lp', 6200, 0.7); biquad(x, sr, 'hp', 170, 0.7); } });
  },
  violin(f, sr, r) {
    const h = (n: number, t: number): number => n ** -1.05 * Math.exp(-(n * f) / mix(900, 2300, smooth01(t / 0.22)));
    return voiced(f, sr, r, { harm: h, vib: [5.3, 15, 0.22], am: 0.06, scoop: [-14, 0.04], att: 0.11, jitter: 2, noise: (x) => biquad(x, sr, 'bp', 2100, 0.6), noiseG: (t) => 0.03 + 0.1 * Math.exp(-t / 0.05) * Math.min(1, t / 0.01),
      post: (x) => { body(x, sr, [[280, 5, 0.8], [450, 6, 0.8], [980, 3, 0.45], [2300, 1.6, 0.35]], 0.42); biquad(x, sr, 'lp', 5200, 0.7); biquad(x, sr, 'hp', 160, 0.7); } });
  },
  /** Wooden transverse flute; you hear the player as well as the pipe. */
  flute(f, sr, r) {
    const A = [0, 1, 0.3, 0.17, 0.055, 0.03, 0.012], h = (n: number, t: number): number => (A[n] ?? 0) * (n === 1 ? 1 : smooth01((t + 0.02) / 0.09));
    return voiced(f, sr, r, { harm: h, vib: [4.9, 9, 0.3], am: 0.1, scoop: [-28, 0.03], att: 0.06, jitter: 2.5, noise: (x) => { const y = x.slice(); biquad(x, sr, 'bp', f * 1.02, 3.5); biquad(y, sr, 'bp', 2900, 0.7); add(x, y, 0.32); return x; }, noiseG: (t) => 0.16 + 0.5 * Math.exp(-t / 0.03) * Math.min(1, t / 0.004), post: (x) => { biquad(x, sr, 'hp', f * 0.6, 0.7); lp1(x, sr, 7500); } });
  },
  ocarina(f, sr, r) {
    const A = [0, 1, 0.035, 0.085, 0.008, 0.012], h = (n: number): number => A[n] ?? 0;
    return voiced(f, sr, r, { harm: h, vib: [5.1, 11, 0.28], am: 0.07, scoop: [-45, 0.026], att: 0.04, jitter: 3, noise: (x) => { const y = x.slice(); biquad(x, sr, 'bp', f, 6); biquad(y, sr, 'bp', 2200, 0.8); add(x, y, 0.2); return x; }, noiseG: (t) => 0.17 + 0.45 * Math.exp(-t / 0.028) * Math.min(1, t / 0.004), post: (x) => { biquad(x, sr, 'hp', f * 0.5, 0.7); } });
  },
  /** Someone whistling while they glue clouds together. */
  whistle(f, sr, r) {
    const h = (n: number): number => (n === 1 ? 1 : n === 2 ? 0.014 : 0);
    return voiced(f, sr, r, { harm: h, vib: [5.6, 18, 0.24], am: 0.05, scoop: [-70, 0.035], att: 0.05, jitter: 5, noise: (x) => { const y = x.slice(); biquad(x, sr, 'bp', f, 9); biquad(y, sr, 'bp', 3600, 0.5); add(x, y, 0.09); return x; }, noiseG: (t) => 0.2 + 0.25 * Math.exp(-t / 0.04) });
  },
  /** Concertina: two brass reeds a little apart, leather bellows. */
  reed(f, sr, r) {
    const h = (n: number, t: number): number => n ** -0.85 * (0.45 + formant(n * f, [[700, 300, 0.8], [1500, 600, 0.6]])) * Math.exp(-(n * f) / mix(1700, 2700, smooth01(t / 0.1)));
    const a = voiced(f * cents(-3.5), sr, r, { harm: h, vib: [4, 0, 1], scoop: [-6, 0.03], att: 0.07, jitter: 0.8, noise: (x) => biquad(x, sr, 'bp', 1800, 0.5), noiseG: (t) => 0.012 + 0.05 * Math.exp(-t / 0.03) }), b = voiced(f * cents(4.5), sr, r, { harm: h, vib: [4, 0, 1], scoop: [-6, 0.04], att: 0.09, jitter: 0.8 });
    const x = a.ch[0], y = b.ch[0], n = Math.min(x.length, y.length), len = Math.round((a.loop![1] - a.loop![0]) * sr); const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = x[i] + 0.75 * y[i];
    biquad(o, sr, 'lp', 5200, 0.7); biquad(o, sr, 'hp', 140, 0.7); const end = n / sr, st = end - len / sr; sealLoop(o, sr, st, end, 0.12); return { sr, ch: [o], loop: [st, end] };
  },
  /** Far-off brass: the louder partials arrive late, as they do in a real bell. */
  horn(f, sr, r) {
    const h = (n: number, t: number): number => { const b = mix(330, 1050, smooth01((t - 0.01) / 0.16)) * (1 - 0.25 * smooth01((t - 0.2) / 0.5)); return Math.exp(-(n * f) / b) * (n === 1 ? 0.8 : 1) * n ** 0.12; };
    return voiced(f, sr, r, { harm: h, vib: [4.6, 3, 0.5], am: 0.03, scoop: [-35, 0.022], att: 0.075, jitter: 1.6, noise: (x) => biquad(x, sr, 'bp', 900, 0.6), noiseG: (t) => 0.02 + 0.14 * Math.exp(-t / 0.03), post: (x) => { biquad(x, sr, 'hp', Math.max(40, f * 0.6), 0.7); } });
  },
  /** Eight people humming behind a door. */
  choir(f, sr, r) {
    const p: [number, number, number][] = []; for (let k = 1; k <= Math.min(24, Math.floor(4500 / f)); k++) { const q = f * k; p.push([q, k ** -0.6 * (0.05 + formant(q, [[380, 95, 1], [820, 130, 0.42], [2650, 260, 0.05]])), q * 0.0095 + 0.8]); }
    return table(sr, 5.46, () => p, r);
  },
  bowbass(f, sr, r) {
    const p: [number, number, number][] = []; for (let k = 1; k <= Math.min(24, Math.floor(1800 / f)); k++) { const q = f * k; p.push([q, k ** -0.9 * (0.4 + formant(q, [[95, 50, 0.8], [220, 90, 0.8], [520, 220, 0.35]])) * Math.exp(-q / 800), q * 0.003 + 0.18]); }
    return table(sr, 5.46, () => p, r);
  },
};

/** Render one pitch, levelled so that all instruments and registers speak equally loud at full velocity. */
export function renderNote(id: InstId, midi: number, sampleRate: number): Sound {
  const m = INST[id], sr = sampleRate / (m.div ?? 1), r = new Rand(midi * 131 + id.length * 7 + id.charCodeAt(0) * 17 + id.charCodeAt(1)); const s = MAKE[id](mtof(midi), sr, r, midi);
  if (!s.loop) s.ch = trim(s.ch, sr, -50);
  // our ears expect high notes of a real instrument to be lighter
  level(s.ch, sr, m.lufs - Math.max(0, midi - 76) * 0.12, 0.3, 0.92); return s;
}
void [db, fadeEdges, gain, loudness, peak, shape, svf];
