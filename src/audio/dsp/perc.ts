/** Percussion found in drawers: felt, hide, brushes, seeds in a tin, clock parts, a very small anvil. */
import { ad, add, biquad, buf, cents, env, gain, level, lp1, plate, pulses, Rand, ring, shape, smooth01, svf, sweep, tick, trim, white, type Buf, type Sound } from './core';

export type PercId =
  | 'kick' | 'taiko' | 'boom' | 'bodhran_d' | 'bodhran_t' | 'doum' | 'tek' | 'ka' | 'brush' | 'swish' | 'ride' | 'shaker' | 'seeds' | 'snare' | 'tamb' | 'zill' | 'triangle'
  | 'wood_hi' | 'wood_lo' | 'clave' | 'tick' | 'tock' | 'tin' | 'anvil_hi' | 'anvil_lo' | 'drip_hi' | 'drip_lo'
  | 'bd' | 'sn' | 'rim' | 'hat' | 'hat_o' | 'tom_h' | 'tom_l' | 'crash' | 'clap' | 'rise';
/** loudness of a full stroke, number of round-robin variants */
export const PERC: Record<PercId, { lufs: number; n: number }> = {
  kick: { lufs: -19, n: 2 }, taiko: { lufs: -16, n: 3 }, boom: { lufs: -17, n: 1 }, bodhran_d: { lufs: -19, n: 3 }, bodhran_t: { lufs: -25, n: 4 }, doum: { lufs: -18, n: 3 }, tek: { lufs: -23, n: 4 }, ka: { lufs: -26, n: 4 }, brush: { lufs: -26, n: 4 }, swish: { lufs: -29, n: 3 }, ride: { lufs: -29, n: 3 },
  shaker: { lufs: -30, n: 4 }, seeds: { lufs: -30, n: 4 }, snare: { lufs: -25, n: 4 }, tamb: { lufs: -28, n: 3 }, zill: { lufs: -28, n: 2 }, triangle: { lufs: -29, n: 2 }, wood_hi: { lufs: -26, n: 3 }, wood_lo: { lufs: -24, n: 3 }, clave: { lufs: -24, n: 2 }, tick: { lufs: -28, n: 3 }, tock: { lufs: -27, n: 3 },
  tin: { lufs: -26, n: 3 }, anvil_hi: { lufs: -25, n: 3 }, anvil_lo: { lufs: -23, n: 3 }, drip_hi: { lufs: -26, n: 3 }, drip_lo: { lufs: -24, n: 3 },
  // the drum kit
  bd: { lufs: -18, n: 2 }, sn: { lufs: -21, n: 4 }, rim: { lufs: -25, n: 3 }, hat: { lufs: -31, n: 4 }, hat_o: { lufs: -29, n: 2 }, tom_h: { lufs: -20, n: 2 }, tom_l: { lufs: -19, n: 2 }, crash: { lufs: -23, n: 2 }, clap: { lufs: -24, n: 3 }, rise: { lufs: -26, n: 1 },
};
/** seconds from the start of `rise` to its crest: it is played so that the crest meets the next downbeat */
export const RISE = 1.35;
const burst = (sec: number, sr: number, r: Rand, lo: number, hi: number, a: number, t60: number): Buf => { const x = white(Math.round(sec * sr), r); biquad(x, sr, 'hp', lo, 0.7); biquad(x, sr, 'lp', hi, 0.7); return env(x, sr, ad(a, t60)); };
/** Stretched hide: circular-membrane modes over a pitch that relaxes. */
function skin(x: Buf, sr: number, r: Rand, f: number, t60: number, drop: number, stick: number, hard: number): void {
  sweep(x, sr, 0, t60 * 1.1, (t) => f * cents(drop * Math.exp(-t / 0.035)), (t) => 0.8 * Math.min(1, t / 0.002) * Math.exp(-6.91 * t / t60));
  ring(x, sr, 0, [[f * 1.594, 0.35, t60 * 0.5], [f * 2.136, 0.25, t60 * 0.36], [f * 2.65, 0.14, t60 * 0.26], [f * 3.16, 0.08, t60 * 0.2]].map(([a, b, c]) => [a * cents(r.range(-15, 15)), b * r.range(0.8, 1.2), c] as [number, number, number]), 0.8, hard); add(x, burst(0.05, sr, r, 120, stick, 0.0006, 0.03), 0.5);
}
/** thin bronze: many modes, the high ones first to go, with a wash of noise behind */
const bronze = (x: Buf, sr: number, r: Rand, n: number, lo: number, hi: number, t60: number, wash: number): Buf => { ring(x, sr, 0, plate(r, n, lo, hi, t60, 0.12), 0.09, 0.00005); const w = white(x.length, r); biquad(w, sr, 'hp', 3200, 0.6); lp1(w, sr, 9000); env(w, sr, (t) => Math.min(1, t / 0.002) * Math.exp(-6.91 * t / (t60 * 0.8))); return add(x, w, wash); };
const MAKE: Record<PercId, (sr: number, r: Rand) => Buf | Buf[]> = {
  /** kick: a point you can hear on a laptop, a body you can feel on headphones */
  bd(sr, r) { const x = buf(0.4, sr); sweep(x, sr, 0, 0.38, (t) => 50 + 115 * Math.exp(-t / 0.019), (t) => 0.9 * Math.min(1, t / 0.0015) * Math.exp(-6.91 * t / 0.3)); sweep(x, sr, 0, 0.16, (t) => 104 + 170 * Math.exp(-t / 0.014), (t) => 0.34 * Math.min(1, t / 0.001) * Math.exp(-6.91 * t / 0.13)); add(x, burst(0.02, sr, r, 1400, 4200, 0.0004, 0.012), 0.3); add(x, lp1(burst(0.05, sr, r, 120, 900, 0.001, 0.035), sr, 900), 0.4); return shape(x, 1.7); },
  sn(sr, r) { const x = buf(0.34, sr), k = r.range(-18, 18); ring(x, sr, 0, [[196, 0.75, 0.13], [331, 0.55, 0.09], [512, 0.25, 0.05], [790, 0.14, 0.035]].map(([a, b, c]) => [a * cents(k + r.range(-12, 12)), b, c] as [number, number, number]), 0.7, 0.00022); const w = burst(0.32, sr, r, 1100, 7200, 0.0008, 0.2); lp1(w, sr, 6200); add(x, w, 0.62); add(x, burst(0.012, sr, r, 900, 6500, 0.0003, 0.008), 0.5); return shape(x, 1.3); },
  rim(sr, r) { const x = buf(0.13, sr); ring(x, sr, 0, [[820, 0.7, 0.05], [1310, 0.55, 0.035], [1980, 0.4, 0.022], [3100, 0.18, 0.012]].map(([a, b, c]) => [a * cents(r.range(-18, 18)), b, c] as [number, number, number]), 0.6, 0.0001); ring(x, sr, 0, [[245, 0.4, 0.05]], 0.4, 0.0005); return x; },
  hat(sr, r) { const x = buf(0.12, sr); ring(x, sr, 0, plate(r, 16, 5200, 11500, 0.055, 0), 0.1, 0.00003); add(x, burst(0.07, sr, r, 5600, 10500, 0.0006, r.range(0.036, 0.05)), 0.5); return x; },
  hat_o(sr, r) { const x = buf(0.42, sr); ring(x, sr, 0, plate(r, 18, 4600, 10500, 0.32, 0), 0.08, 0.00003); add(x, burst(0.4, sr, r, 5000, 10000, 0.001, 0.3), 0.32); return x; },
  tom_h(sr, r) { const x = buf(0.6, sr); skin(x, sr, r, 172 * cents(r.range(-10, 10)), 0.4, 150, 1900, 0.0007); return shape(x, 1.3); },
  tom_l(sr, r) { const x = buf(0.8, sr); skin(x, sr, r, 104 * cents(r.range(-10, 10)), 0.55, 150, 1500, 0.0008); return shape(x, 1.3); },
  crash(sr, r) { const s = Math.floor(r.next() * 1e6); return [0, 1].map((k) => { const q = new Rand(s + k * 17); return env(bronze(buf(2.6, sr), sr, q, 44, 420, 9800, 2.5, 0.12), sr, (t) => (0.75 + 0.25 * smooth01(t / 0.05)) * (t < 2.2 ? 1 : (2.6 - t) / 0.4)); }); },
  clap(sr, r) { const x = buf(0.22, sr); for (const [t, g] of [[0, 0.7], [0.011, 0.8], [0.021, 1]]) { const b = burst(0.17, sr, r, 750, 4200, 0.0006, t > 0.02 ? 0.12 : 0.02); biquad(b, sr, 'peak', 1250, 1.2, 6); add(x, b, 0.5 * g, Math.round((t + r.range(0, 0.003)) * sr)); } return x; },
  /** a cymbal breathing in */
  rise(sr, r) { const s = Math.floor(r.next() * 1e6), L = RISE + 0.12; return [0, 1].map((k) => { const q = new Rand(s + k * 17), x = bronze(buf(L, sr), sr, q, 40, 500, 9000, 9, 0.12), n = white(x.length, q); svf(n, sr, 'bp', (t) => 900 + 5200 * (t / RISE) ** 2, 0.8); add(x, n, 0.2); return env(x, sr, (t) => (t < RISE ? (t / RISE) ** 2.6 : Math.max(0, 1 - (t - RISE) / 0.11) ** 2)); }); },
  kick(sr, r) { const x = buf(0.42, sr); sweep(x, sr, 0, 0.4, (t) => 52 + 46 * Math.exp(-t / 0.022), (t) => 0.9 * Math.min(1, t / 0.003) * Math.exp(-6.91 * t / 0.34)); sweep(x, sr, 0, 0.2, (t) => 108 + 80 * Math.exp(-t / 0.02), (t) => 0.3 * Math.min(1, t / 0.002) * Math.exp(-6.91 * t / 0.16)); add(x, lp1(burst(0.05, sr, r, 60, 1400, 0.001, 0.03), sr, 1100), 0.5); return x; },
  taiko(sr, r) { const x = buf(1.5, sr); skin(x, sr, r, 68 * cents(r.range(-20, 20)), 1.15, 170, 1900, 0.0011); ring(x, sr, 0, [[188, 0.45, 0.2], [291, 0.25, 0.13], [410, 0.2, 0.08], [690, 0.1, 0.04]], 0.6, 0.0008); return shape(x, 1.9); },
  boom(sr, r) { const x = buf(2.6, sr); sweep(x, sr, 0, 2.5, (t) => 38 + 20 * Math.exp(-t / 0.08), (t) => 0.9 * Math.min(1, t / 0.008) * Math.exp(-6.91 * t / 2.3)); sweep(x, sr, 0, 1.2, (t) => 77 + 40 * Math.exp(-t / 0.08), (t) => 0.35 * Math.min(1, t / 0.008) * Math.exp(-6.91 * t / 1.0)); add(x, lp1(lp1(burst(0.6, sr, r, 30, 500, 0.004, 0.5), sr, 240), sr, 240), 1.4); return shape(x, 1.2); },
  bodhran_d(sr, r) { const x = buf(0.6, sr); skin(x, sr, r, 92 * cents(r.range(-25, 25)), 0.42, 120, 1400, 0.0012); return x; },
  bodhran_t(sr, r) { const x = buf(0.2, sr); skin(x, sr, r, 232 * cents(r.range(-60, 60)), 0.11, 60, 3200, 0.0004); add(x, burst(0.03, sr, r, 1200, 5000, 0.0004, 0.018), 0.5); return x; },
  doum(sr, r) { const x = buf(0.62, sr); skin(x, sr, r, 88 * cents(r.range(-12, 12)), 0.46, 90, 1200, 0.0011); ring(x, sr, 0, [[176, 0.25, 0.2]], 0.6, 0.0006); return x; },
  tek(sr, r) { const x = buf(0.24, sr); ring(x, sr, 0, [[372, 0.5, 0.13], [596, 0.6, 0.11], [815, 0.45, 0.08], [1190, 0.3, 0.05], [1730, 0.2, 0.035]].map(([a, b, c]) => [a * cents(r.range(-25, 25)), b, c] as [number, number, number]), 0.6, 0.00012); add(x, burst(0.03, sr, r, 1600, 8000, 0.0002, 0.016), 0.6); return x; },
  ka(sr, r) { const x = buf(0.14, sr); ring(x, sr, 0, [[520, 0.35, 0.05], [930, 0.4, 0.045], [1480, 0.35, 0.03], [2350, 0.25, 0.02]].map(([a, b, c]) => [a * cents(r.range(-40, 40)), b, c] as [number, number, number]), 0.5, 0.0001); add(x, burst(0.022, sr, r, 1800, 9000, 0.0002, 0.011), 0.5); return x; },
  brush(sr, r) { const x = burst(0.2, sr, r, 900, 7500, 0.0035, 0.13); add(x, burst(0.12, sr, r, 180, 900, 0.002, 0.07), 0.5); return x; },
  swish(sr, r) { const x = white(Math.round(0.5 * sr), r); biquad(x, sr, 'bp', r.range(2600, 3400), 0.6); biquad(x, sr, 'lp', 7000); env(x, sr, (t) => Math.sin(Math.PI * Math.min(1, t / 0.46)) ** 1.5 * (0.8 + 0.2 * Math.sin(t * 90))); return x; },
  ride(sr, r) { const x = buf(1.1, sr); ring(x, sr, 0, plate(r, 34, 1100, 9500, 1.0, 0.15), 0.1, 0.00008); add(x, burst(0.02, sr, r, 2500, 10000, 0.0003, 0.012), 0.22); biquad(x, sr, 'hp', 700); return x; },
  shaker(sr, r) { const x = white(Math.round(0.12 * sr), r); biquad(x, sr, 'bp', r.range(5200, 6400), 1.1); env(x, sr, (t) => Math.min(1, t / 0.018) * Math.exp(-Math.max(0, t - 0.018) / 0.014)); return x; },
  seeds(sr, r) { const x = pulses(Math.round(0.14 * sr), sr, r, (t) => 520 * Math.exp(-t / 0.05) + 40, 0.9, 0.8); biquad(x, sr, 'bp', r.range(3000, 4200), 1.6); env(x, sr, (t) => Math.min(1, t / 0.008) * Math.exp(-t / 0.045)); return x; },
  snare(sr, r) { const x = buf(0.22, sr); ring(x, sr, 0, [[285, 0.6, 0.09], [452, 0.4, 0.06], [710, 0.2, 0.04]], 0.5, 0.0003); add(x, burst(0.2, sr, r, 1700, 8000, 0.0006, 0.12), 0.6); return x; },
  tamb(sr, r) { const x = buf(0.32, sr); for (let i = 0; i < 5; i++) ring(x, sr, r.range(0, 0.02), plate(r, 7, 4200, 11000, 0.22, 0), 0.12, 0.00004); add(x, burst(0.05, sr, r, 3000, 11000, 0.0006, 0.03), 0.18); return x; },
  zill(sr, r) { const x = buf(1.3, sr); ring(x, sr, 0, [[2730, 0.6, 1.2], [2744, 0.5, 1.1], [4180, 0.4, 0.7], [6120, 0.4, 0.45], [7950, 0.25, 0.3]], 0.35, 0.00004); tick(x, sr, 0, r, 0.001, 3000, 12000, 0.1); return x; },
  triangle(sr, r) { const x = buf(2.0, sr); ring(x, sr, 0, [[1210, 0.1, 1.1], [3040, 0.45, 1.9], [3058, 0.3, 1.7], [5230, 0.4, 1.4], [7680, 0.3, 0.9], [10150, 0.15, 0.6]], 0.3, 0.00003); tick(x, sr, 0, r, 0.0008, 4000, 14000, 0.08); return x; },
  wood_hi(sr, r) { const x = buf(0.12, sr), f = 1130 * cents(r.range(-30, 30)); ring(x, sr, 0, [[f, 1, 0.06], [f * 1.52, 0.5, 0.04], [f * 2.76, 0.35, 0.022], [f * 4.1, 0.15, 0.014]], 0.6, 0.00012); tick(x, sr, 0, r, 0.0015, 1500, 7000, 0.15); return x; },
  wood_lo(sr, r) { const x = buf(0.16, sr), f = 545 * cents(r.range(-30, 30)); ring(x, sr, 0, [[f, 1, 0.09], [f * 1.61, 0.5, 0.055], [f * 2.76, 0.3, 0.03], [f * 4.3, 0.12, 0.016]], 0.6, 0.0002); tick(x, sr, 0, r, 0.002, 900, 5000, 0.12); return x; },
  clave(sr, r) { const x = buf(0.34, sr), f = 1760 * cents(r.range(-8, 8)); ring(x, sr, 0, [[f, 1, 0.24], [f * 2.71, 0.2, 0.06]], 0.5, 0.0001); ring(x, sr, 0, [[430, 0.3, 0.05]], 0.4, 0.0004); return x; },
  tick(sr, r) { const x = buf(0.09, sr); ring(x, sr, 0, [[3150, 0.7, 0.03], [4780, 0.5, 0.02], [2080, 0.4, 0.025], [7300, 0.2, 0.012]], 0.5, 0.00005); ring(x, sr, 0.012, [[3150, 0.25, 0.02], [1650, 0.3, 0.02]], 0.5, 0.0001); ring(x, sr, 0, [[410, 0.2, 0.03]], 0.4, 0.0006); void r; return x; },
  tock(sr, r) { const x = buf(0.11, sr); ring(x, sr, 0, [[1980, 0.7, 0.035], [2960, 0.4, 0.022], [1240, 0.5, 0.032], [4700, 0.15, 0.012]], 0.5, 0.00007); ring(x, sr, 0.014, [[1980, 0.25, 0.02], [1050, 0.3, 0.02]], 0.5, 0.0001); ring(x, sr, 0, [[295, 0.35, 0.045]], 0.45, 0.0006); void r; return x; },
  tin(sr, r) { const x = buf(0.4, sr); ring(x, sr, 0, plate(r, 14, 720, 5200, 0.26, 0.55), 0.35, 0.0001); add(x, burst(0.02, sr, r, 1500, 8000, 0.0003, 0.01), 0.2); return x; },
  anvil_hi(sr, r) { const x = buf(1.5, sr); const f = 1318.5; ring(x, sr, 0, [[f, 0.7, 1.4], [f * 1.003, 0.4, 1.2], [f * 2.41, 0.6, 0.9], [f * 3.87, 0.4, 0.55], [f * 5.6, 0.22, 0.3], [f * 0.5, 0.12, 0.25]], 0.35, 0.00004); tick(x, sr, 0, r, 0.0012, 2500, 11000, 0.22); return x; },
  anvil_lo(sr, r) { const x = buf(1.7, sr); const f = 659.3; ring(x, sr, 0, [[f, 0.7, 1.6], [f * 1.004, 0.4, 1.3], [f * 2.33, 0.6, 1.0], [f * 3.64, 0.4, 0.65], [f * 5.2, 0.25, 0.4], [f * 7.1, 0.12, 0.2]], 0.35, 0.00007); tick(x, sr, 0, r, 0.002, 1500, 8000, 0.25); ring(x, sr, 0, [[120, 0.5, 0.08]], 0.4, 0.001); return x; },
  drip_hi(sr, r) { const x = buf(0.24, sr), f = r.range(1250, 1650); sweep(x, sr, 0, 0.2, (t) => f * (1 + 0.5 * (t / 0.16) ** 1.4), (t) => 0.7 * Math.min(1, t / 0.0025) * Math.exp(-t / 0.028)); tick(x, sr, 0, r, 0.0012, 2000, 8000, 0.05); return x; },
  drip_lo(sr, r) { const x = buf(0.34, sr), f = r.range(430, 560); sweep(x, sr, 0.004, 0.3, (t) => f * (1 + 0.7 * (t / 0.2) ** 1.5), (t) => 0.7 * Math.min(1, t / 0.004) * Math.exp(-t / 0.05)); tick(x, sr, 0, r, 0.002, 900, 5000, 0.05); return x; },
};
export function renderPerc(id: PercId, variant: number, sr: number): Sound { const r = new Rand(variant * 97 + id.charCodeAt(0) * 31 + id.charCodeAt(id.length - 1) * 7 + id.length); const x = MAKE[id](sr, r), ch = trim(Array.isArray(x) ? x : [x], sr, -60); level(ch, sr, PERC[id].lufs, 0.12, 0.95); return { sr, ch }; }
void gain;
