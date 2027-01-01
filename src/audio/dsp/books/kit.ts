/** Small gestures more than one book of sounds is made of: wood, brass, breath, something that bounces. */
import { ad, add, biquad, cents, crackle, env, fadeEdges, gain, line, lp1, peak, pulses, Rand, ring, sealLoop, smooth01, svf, sweep, swell, tick, white, type Buf, type Mode, type Sound } from '../core';

type Make = (sr: number, r: Rand, v: number) => Buf | Buf[];
/** One sound. `n` variants with slightly different hands; `lufs` how loud, the whole hierarchy of the mix is written in this number; `win` the window it is measured in; `limit` least seconds between two starts, and how many at once. */
export interface SfxSpec { make: Make; n: number; lufs: number; win?: number; loop?: boolean; limit?: [number, number]; /** long and mostly low: baked at half the rate, at half the memory */ half?: boolean }
/** nobody has to wait: every start is heard, as many at once as there are voices */
export const FREE: [number, number] = [-Infinity, Infinity];

export const J = (r: Rand, m: Mode[], c = 40): Mode[] => m.map(([f, a, t, p]) => [f * cents(r.range(-c, c)), a * r.range(0.8, 1.2), t * r.range(0.85, 1.15), p]);
export const noise = (sec: number, sr: number, r: Rand): Buf => white(Math.ceil(sec * sr), r);
export const N = (sec: number, sr: number, r: Rand, kind: 'lp' | 'bp' | 'hp', cut: (t: number) => number, q: number, e: (t: number) => number): Buf => fadeEdges(env(svf(noise(sec, sr, r), sr, kind, cut, q), sr, e), sr, 0, Math.min(0.005, sec * 0.1));
export const c = (f: number) => (): number => f;
/** wood: short, dark, slightly hollow */
export const wood = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, t60 = 0.07, soft = 0.0004): void => { ring(x, sr, t, J(r, [[f, 1, t60], [f * 1.58, 0.55, t60 * 0.62], [f * 2.71, 0.32, t60 * 0.36], [f * 4.1, 0.14, t60 * 0.22]]), 0.5 * g, soft); tick(x, sr, t, r, 0.0018, 700, 5000, 0.1 * g); };
/** a brass button, beads, pins */
export const button = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, t60 = 0.16): void => { ring(x, sr, t, J(r, [[f, 0.8, t60], [f * 1.52, 0.4, t60 * 0.6], [f * 2.74, 0.4, t60 * 0.45], [f * 3.9, 0.2, t60 * 0.3]], 25), 0.35 * g, 0.00006); tick(x, sr, t, r, 0.0009, 2500, 11000, 0.07 * g); };
/** something small that bounces: intervals shrink, energy shrinks */
export const bounce = (n: number, gap: number, rest: number, f: (i: number, t: number, g: number) => void, t0 = 0): void => { let t = t0, d = gap, g = 1; for (let i = 0; i < n; i++) { f(i, t, g); t += d; d *= rest; g *= rest * 0.92; } };
export const thud = (x: Buf, sr: number, t: number, hi: number, lo: number, t60: number, g: number, k = 0.03): Buf => sweep(x, sr, t, t60 * 1.1, (u) => lo + (hi - lo) * Math.exp(-u / k), (u) => g * Math.min(1, u / 0.003) * Math.exp(-6.91 * u / t60)) && sweep(x, sr, t, t60 * 0.7, (u) => 2.02 * (lo + (hi - lo) * Math.exp(-u / k)), (u) => 0.34 * g * Math.min(1, u / 0.002) * Math.exp(-6.91 * u / (t60 * 0.55)));
/** drum wires: hiss without the hurt */
export const wires = (sec: number, sr: number, r: Rand, d: number): Buf => { const x = N(sec, sr, r, 'hp', c(1800), 0.7, ad(0.0008, d)); lp1(x, sr, 4200); return lp1(x, sr, 7000); };
/** lint: the soft remains of a pest */
export const poof = (sr: number, r: Rand, sec: number, from: number, to: number, g: number, a = 0.006): Buf => { const x = N(sec, sr, r, 'lp', line([0, from], [sec, to]), 0.6, ad(a, sec * 0.95)); lp1(x, sr, 5000); add(x, svf(crackle(x.length, sr, r, (t) => 260 * Math.exp(-t / (sec * 0.35))), sr, 'bp', c(1700), 1.2), 0.5); return gain(x, g); };
export const whoosh = (sr: number, r: Rand, sec: number, lo: number, hi: number, q = 1.1, at = 0.42): Buf => N(sec, sr, r, 'bp', (t) => lo + (hi - lo) * Math.sin(Math.PI * Math.min(1, t / sec)) ** 2, q, (t) => { const u = t / sec; return u < at ? smooth01(u / at) : smooth01(1 - (u - at) / (1 - at)); });
/** stick-slip: something dry turning in something tight */
export const creak = (x: Buf, sr: number, t: number, r: Rand, sec: number, rate: (t: number) => number, modes: [number, number, number][], g: number): void => { const p = pulses(Math.ceil(sec * sr), sr, r, rate, 0.25, 0.5); env(p, sr, swell(sec * 0.25, sec * 0.35, sec * 0.4)); const o = new Float32Array(p.length); for (const [f, a, q] of modes) add(o, biquad(p.slice(), sr, 'bp', f * cents(r.range(-60, 60)), q), a); const k = peak(o) || 1; add(x, o, g / k, Math.round(t * sr)); };
export const WOOD_CREAK: [number, number, number][] = [[310, 1, 9], [620, 0.8, 10], [980, 0.6, 12], [1740, 0.35, 10]];
export const stereo = (r: Rand, f: (r: Rand, side: number) => Buf): Buf[] => { const s = Math.floor(r.next() * 1e6); return [f(new Rand(s), 0), f(new Rand(s + 77), 1)]; };
/** looped bed from a long render */
export const bed = (x: Buf[], sr: number, pre: number, len: number): Sound => { for (const k of x) sealLoop(k, sr, pre, pre + len, pre * 0.95); const a = Math.round(pre * sr), b = Math.round((pre + len) * sr); return { sr, ch: x.map((k) => k.slice(a, b)), loop: [0, (b - a) / sr] }; };
/** the moment in a gate's recording when it stands open, and the moment the cut-in's picture lands */
export const OPEN = 2.7, CUT = 0.087;

/** porcelain: high, thin, a little out of tune with itself, gone at once */
export const china = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, t60 = 0.12): void => { ring(x, sr, t, J(r, [[f, 0.7, t60], [f * 1.47, 0.5, t60 * 0.8], [f * 2.09, 0.34, t60 * 0.6], [f * 2.83, 0.2, t60 * 0.42]], 30), 0.34 * g, 0.00012); };
/** the gold in the seams: slower, rounder, in tune */
export const gold = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, t60 = 0.9): void => { ring(x, sr, t, J(r, [[f, 0.8, t60], [f * 2.003, 0.3, t60 * 0.7], [f * 3.01, 0.16, t60 * 0.4], [f * 4.2, 0.08, t60 * 0.2]], 5), 0.3 * g, 0.0012); };
/** ink: a drop with a round belly */
export const drop = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, sec = 0.07): void => { const up = r.range(1.5, 2.1); sweep(x, sr, t, sec, (u) => f * (1 + (up - 1) * smooth01(u / sec)), (u) => g * Math.min(1, u / 0.004) * Math.exp(-u / (sec * 0.32))); };
