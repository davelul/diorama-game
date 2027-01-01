/** Small gestures more than one book of sounds is made of: wood, brass, breath, something that bounces. */
import { ad, add, biquad, buf, cents, crackle, env, fadeEdges, gain, line, lp1, peak, pulses, Rand, ring, sealLoop, smooth01, svf, sweep, swell, TAU, tick, white, type Buf, type Mode, type Sound } from '../core';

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

/* ------------------------------------------------------------ the fantasy: crystal, bronze, stone, throats */
/** a struck crystal: one clear tone, its octave, and a little of what is above. Never harder than a fingertip */
export const crystal = (x: Buf, sr: number, t: number, f: number, g: number, t60 = 0.8): void => { ring(x, sr, t, [[f, 0.8, t60], [f * 1.0021, 0.25, t60 * 0.9], [f * 2.005, 0.24, t60 * 0.6], [f * 2.98, 0.09, t60 * 0.35], [f * 5.1, 0.03, t60 * 0.16]], 0.3 * g, 0.0016); };
/** cast bronze: a hum an octave below, a minor third that comes forward as it dies */
export const bronze = (x: Buf, sr: number, t: number, f: number, g: number, t60 = 3): void => { ring(x, sr, t, [[f * 0.5, 0.5, t60], [f, 0.7, t60 * 0.8], [f * 1.003, 0.3, t60 * 0.75], [f * 1.19, 0.4, t60 * 0.6], [f * 1.5, 0.3, t60 * 0.45], [f * 2.0, 0.42, t60 * 0.4], [f * 2.74, 0.24, t60 * 0.24], [f * 3.76, 0.14, t60 * 0.14], [f * 5.2, 0.06, t60 * 0.07]], 0.26 * g, 0.0018); };
/** stone on stone: short, grey, no note anybody could name */
export const stone = (x: Buf, sr: number, t: number, r: Rand, f: number, g: number, t60 = 0.09): void => { ring(x, sr, t, J(r, [[f, 1, t60], [f * 1.63, 0.7, t60 * 0.7], [f * 2.87, 0.45, t60 * 0.45], [f * 4.6, 0.3, t60 * 0.28]], 70), 1.05 * g, 0.0011); };
/** gravel that runs out */
export const gravel = (sr: number, r: Rand, sec: number, rate: number, f: number, g: number): Buf => { const x = svf(crackle(Math.ceil(sec * sr), sr, r, (t) => rate * Math.exp(-t / (sec * 0.34)), (u) => 0.25 + 0.5 * u ** 2, Math.min(2200, f * 1.2)), sr, 'bp', c(f), 1); return gain(fadeEdges(x, sr, 0.001, sec * 0.2), 4 * g); };
/** a saw without the whistle of a cheap one (its corner is rounded off): reeds, horns, throats. `sq` 0 saw .. 1 square */
export const reed = (sec: number, sr: number, f: (t: number) => number, e: (t: number) => number, sq = 0, ph = 0): Buf => { const n = Math.ceil(sec * sr), x = new Float32Array(n), blep = (p: number, d: number): number => (p < d ? 2 * p / d - (p / d) ** 2 - 1 : p > 1 - d ? ((p - 1) / d) ** 2 + 2 * (p - 1) / d + 1 : 0); for (let i = 0; i < n; i++) { const t = i / sr, d = f(t) / sr; ph += d; ph -= Math.floor(ph); const p2 = (ph + 0.5) % 1, a = 2 * ph - 1 - blep(ph, d), b = 2 * p2 - 1 - blep(p2, d); x[i] = a - sq * b; } return fadeEdges(env(x, sr, e), sr, 0.002, 0.004); };
/** a throat: `v` formants that wander from one vowel to another over the length. [from, to, how wide, how loud] */
export const throat = (x: Buf, sr: number, v: [number, number, number, number][]): Buf => { const sec = x.length / sr, o = new Float32Array(x.length); for (const [a, b, q, g] of v) add(o, svf(x.slice(), sr, 'bp', line([0, a], [sec, b]), q), g); return o; };
/** a growl: a reed that shudders, and breath through the same throat. `rough` beats a second */
export const roar = (sec: number, sr: number, r: Rand, f: (t: number) => number, e: (t: number) => number, v: [number, number, number, number][], rough = 31, air = 0.5): Buf => { const l = r.range(0, 6), x = reed(sec, sr, (t) => f(t) * (1 + 0.035 * Math.sin(TAU * rough * t + l) + 0.02 * Math.sin(TAU * rough * 0.37 * t)), (t) => e(t) * (0.62 + 0.38 * Math.sin(TAU * rough * t + l)), 0.25); add(x, env(noise(sec, sr, r), sr, (t) => e(t) * (0.6 + 0.4 * Math.sin(TAU * rough * t + l))), air); return throat(x, sr, v); };
/** a horn somebody blows: dark at the lips, open a moment later */
export const horn = (sec: number, sr: number, r: Rand, f: (t: number) => number, open: number, g: number, e: (t: number) => number = swell(0.03, sec - 0.13, 0.1)): Buf => { const x = reed(sec, sr, f, c(1), 0.35); svf(x, sr, 'lp', (t) => 320 + open * smooth01(t / 0.07) * (0.75 + 0.25 * e(t)), 1); add(x, N(sec, sr, r, 'bp', c(1500), 1, c(1)), 0.035); return gain(env(x, sr, e), g); };
/** links of a chain, one after the other */
export const chain = (x: Buf, sr: number, t: number, r: Rand, n: number, gap: number, g: number, f = 1250): void => { for (let i = 0; i < n; i++) { const u = t + i * gap * r.range(0.85, 1.15), k = f * r.range(0.86, 1.2); ring(x, sr, u, [[k, 0.5, 0.06], [k * 1.71, 0.4, 0.045], [k * 2.63, 0.22, 0.03]], 0.75 * g * r.range(0.7, 1), 0.0011); } };
/** sheet ice carries its high notes faster than its low ones, so every crack arrives as a falling chirp, with splinters behind it */
export const rift = (x: Buf, sr: number, t: number, r: Rand, g: number, top = 4200): void => { tick(x, sr, t, r, 0.003, 900, 6000, 0.3 * g); sweep(x, sr, t, 0.18, (u) => 230 + top * Math.exp(-u / 0.018), (u) => 0.5 * g * Math.min(1, u / 0.001) * Math.exp(-u / 0.036)); add(x, svf(crackle(Math.ceil(0.4 * sr), sr, r, (u) => 1000 * Math.exp(-u / 0.07), (u) => 0.3 + 0.5 * u * u, 1900), sr, 'bp', c(2000), 0.9), 1.5 * g, Math.round((t + 0.002) * sr)); };
/** the same thing backwards */
export const turned = (x: Buf): Buf => x.reverse();
/** nothing longer than the tail it needs */
export const long = (sec: number, sr: number, f: (x: Buf) => void): Buf => { const x = buf(sec, sr); f(x); return x; };
/** electricity: dry, a little lower than one expects, over at once */
export const arc = (x: Buf, sr: number, t: number, r: Rand, sec: number, f: number, g: number): void => { const b = pulses(Math.ceil(sec * sr), sr, r, c(r.range(80, 190)), 0.7, 0.5, 0.0012), n = noise(sec, sr, r); for (let j = 0; j < b.length; j++) b[j] = b[j] * 1.5 + n[j] * (0.35 + 0.65 * Math.abs(Math.sin(j / sr * 640))) * 0.5; svf(b, sr, 'bp', c(f), 0.7); env(b, sr, swell(0.0014, sec * 0.4, sec * 0.5)); add(x, b, g, Math.round(t * sr)); };
