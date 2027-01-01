/** What the screen says: crystal, leather and paper. What has a pitch is written in D (`KEYED` in effects.ts). */
import { ad, add, buf, crackle, env, line, pluck, Rand, ring, smooth01, svf, swell, type Buf } from '../core';
import { J, N, c, wood, button, thud, stereo, crystal, bronze, stone, reed, turned, FREE, type SfxSpec } from './kit';

/** D major without the two notes that quarrel: what the sky and the steps of a tower are tuned to */ const ROW = [587.3, 659.3, 740, 880, 987.8];
/** a string that is drawn, and not let go */
const drawn = (sr: number, r: Rand): Buf => { const x = N(0.14, sr, r, 'bp', line([0, 700], [0.12, 1900]), 1.2, (t) => smooth01(t / 0.08) * smooth01((0.14 - t) / 0.03)); add(x, N(0.14, sr, r, 'lp', c(520), 0.7, (t) => smooth01(t / 0.1) * smooth01((0.14 - t) / 0.03)), 0.4); return x; };
/** three steps up, and the bell that stands there */
const steps = (x: Buf, sr: number, side: number, k = 1): void => { [587.3, 740, 880].forEach((f, i) => crystal(x, sr, i * 0.085, f * k, (i + side) % 2 ? 0.55 : 0.8, 0.45)); crystal(x, sr, 0.27, 1174.7 * k * (side ? 1.001 : 0.999), 1, 1.1); };

/** A light comes on at the foot of a tower; every step one tone higher. */
function lit(k: number): SfxSpec { return { n: 1, lufs: -25, win: 0.25, limit: [0.1, 2], half: true, make: (sr, r) => stereo(r, (q, side) => { const x = buf(1.3, sr); stone(x, sr, 0, q, 330, 0.5, 0.06); crystal(x, sr, 0.012, ROW[k] * (side ? 1.001 : 0.999), 1, 0.9); if (k === 4) crystal(x, sr, 0.1, 1174.7, 0.7, 1); return x; }) }; }
/** A blessing: as many bells as it is dear. */
function bells(n: number): SfxSpec { return { n: 1, lufs: -26 + n, win: 0.3, limit: [0.3, 1], half: true, make: (sr, r) => stereo(r, (_, side) => { const x = buf(1.9 + 0.2 * n, sr); [[587.3], [440, 587.3], [440, 587.3, 880]][n - 1].forEach((f, i) => { crystal(x, sr, i * 0.16, f * (side ? 1.001 : 0.999), 0.9, 1.5); bronze(x, sr, i * 0.16, f, 0.25, 1.2); }); return x; }) }; }

export const book: Record<string, SfxSpec> = {
  /* ------------------------------------------------------------ interface: felt, brass, paper */
  ui_hover: { n: 4, lufs: -40, win: 0.1, limit: [0.03, 3], make(sr, r) { const x = buf(0.06, sr); ring(x, sr, 0, J(r, [[1150, 0.5, 0.02], [1900, 0.25, 0.012]], 40), 0.4, 0.0005); add(x, N(0.03, sr, r, 'lp', c(2400), 0.7, ad(0.002, 0.02)), 0.2); return x; } },
  ui_click: { n: 4, lufs: -29, win: 0.1, limit: FREE, make(sr, r) { const x = buf(0.15, sr); wood(x, sr, 0, r, 560, 1, 0.045, 0.0011); ring(x, sr, 0.022, J(r, [[1174.7, 0.4, 0.06], [2355, 0.16, 0.035]], 12), 0.4, 0.0014); return x; } },
  ui_open: { n: 2, lufs: -28, limit: FREE, make(sr, r) { const x = buf(0.55, sr); add(x, N(0.3, sr, r, 'bp', line([0, 480], [0.26, 1500]), 0.9, swell(0.12, 0.05, 0.12)), 0.6); wood(x, sr, 0.24, r, 400, 0.6, 0.06, 0.0012); crystal(x, sr, 0.25, 880, 0.36, 0.24); return x; } },
  ui_close: { n: 2, lufs: -28, limit: FREE, make(sr, r) { const x = buf(0.4, sr); add(x, N(0.22, sr, r, 'bp', line([0, 1300], [0.2, 460]), 0.9, swell(0.05, 0.06, 0.1)), 0.6); wood(x, sr, 0.19, r, 300, 1.2, 0.09, 0.0006); return x; } },
  /** a star comes down where it belongs */
  ui_stamp: { n: 3, lufs: -20, limit: FREE, make(sr, r) { const x = buf(0.5, sr); thud(x, sr, 0, 200, 96, 0.12, 0.3, 0.012); ring(x, sr, 0, J(r, [[1174.7, 0.8, 0.38], [1760, 0.5, 0.3], [2361, 0.2, 0.18]], 4), 1.5, 0.0014); stone(x, sr, 0, r, 420, 0.5, 0.05); return x; } },
  ui_denied: { n: 2, lufs: -24, limit: FREE, make(sr, r) { const x = buf(0.32, sr); wood(x, sr, 0, r, 250, 1, 0.07, 0.0012); wood(x, sr, 0.105, r, 208, 1.1, 0.08, 0.0012); return x; } },
  ui_dial: { n: 5, lufs: -31, win: 0.1, limit: [0.02, 4], make(sr, r) { const x = buf(0.07, sr); ring(x, sr, 0, J(r, [[1560, 0.5, 0.03], [2380, 0.25, 0.018], [780, 0.5, 0.03]], 25), 0.45, 0.0011); return x; } },
  ui_page: { n: 3, lufs: -30, limit: FREE, make(sr, r) { const x = N(0.34, sr, r, 'bp', line([0, 1400], [0.14, 4200], [0.34, 2000]), 0.8, swell(0.1, 0.04, 0.18)); const w = swell(0.1, 0.05, 0.15); add(x, svf(crackle(x.length, sr, r, (t) => 300 * w(t)), sr, 'bp', c(3000), 1), 0.5); return x; } },
  /** taken. Leather closes over it */
  ui_pin: { n: 3, lufs: -26, limit: FREE, make(sr, r) { const x = buf(0.28, sr); add(x, N(0.07, sr, r, 'lp', c(1500), 0.8, ad(0.002, 0.055)), 0.7); thud(x, sr, 0.008, 240, 130, 0.07, 0.6, 0.01); wood(x, sr, 0.01, r, 330, 0.6, 0.05, 0.0012); ring(x, sr, 0.07, J(r, [[880, 0.4, 0.1], [1420, 0.2, 0.06]], 20), 0.3, 0.0012); return x; } },
  ui_switch: { n: 2, lufs: -28, win: 0.1, limit: FREE, make(sr, r) { const x = buf(0.16, sr); ring(x, sr, 0, J(r, [[1200, 0.5, 0.04], [2050, 0.3, 0.025], [690, 0.5, 0.04]], 20), 0.5, 0.0011); ring(x, sr, 0.034, J(r, [[1620, 0.4, 0.04], [2700, 0.2, 0.025]], 20), 0.4, 0.0011); return x; } },
  ui_card: { n: 3, lufs: -29, limit: FREE, make(sr, r) { const x = N(0.18, sr, r, 'bp', line([0, 1800], [0.1, 3400]), 0.8, swell(0.05, 0.02, 0.07)); add(x, N(0.05, sr, r, 'lp', c(1400), 0.8, ad(0.001, 0.04)), 0.8, Math.round(0.09 * sr)); return x; } },
  ui_lock: { n: 2, lufs: -24, limit: FREE, make(sr, r) { const x = buf(0.6, sr); stone(x, sr, 0, r, 300, 1, 0.09); ring(x, sr, 0.1, J(r, [[980, 0.5, 0.1], [1730, 0.35, 0.07]], 15), 0.5, 0.0012); wood(x, sr, 0.1, r, 250, 0.9, 0.09, 0.0012); return x; } },

  /* ------------------------------------------------------------ one's own hand: aiming, waiting, ready. Small, because they come a hundred times in a game */
  ab_aim: { n: 3, lufs: -37, win: 0.1, limit: [0.12, 1], make: (sr, r) => drawn(sr, r) },
  /** the same backwards, duller: never mind */
  ab_drop: { n: 3, lufs: -38, win: 0.1, limit: [0.12, 1], make: (sr, r) => svf(turned(drawn(sr, r)), sr, 'lp', c(900), 0.7) },
  ab_wait: { n: 3, lufs: -36, win: 0.1, limit: [0.2, 1], make(sr, r) { const x = buf(0.08, sr); wood(x, sr, 0, r, 620, 0.8, 0.03, 0.0014); return x; } },
  /** a fifth, on glass. The rate says which hand: 1, 1.12, 1.26 */
  ab_ready: { n: 1, lufs: -31, win: 0.15, limit: [0.15, 2], make(sr) { const x = buf(0.5, sr); crystal(x, sr, 0, 587.3, 0.8, 0.26); crystal(x, sr, 0.09, 880, 0.9, 0.36); return x; } },
  /** the great one is there, and it has been waiting for this */
  ab_great: { n: 1, lufs: -24, win: 0.4, limit: [2, 1], half: true, make: (sr, r) => stereo(r, (q, side) => { const x = buf(2.4, sr), T = 0.4; const h = reed(1.4, sr, () => 146.8 * (side ? 1.004 : 0.996), (t) => (t < T ? (t / T) ** 1.6 : Math.exp(-(t - T) / 0.34) * smooth01((1.38 - t) / 0.4)), 0.2); svf(h, sr, 'lp', line([0, 220], [T, 1100], [1.4, 260]), 0.8); add(x, h, 0.3); add(x, N(T, sr, q, 'bp', line([0, 260], [T, 1100]), 1, (t) => (t / T) ** 2 * smooth01((T - t) / 0.03)), 0.5); bronze(x, sr, T, 293.7, 0.6, 1.8); crystal(x, sr, T, 587.3, 1.1, 1.7); crystal(x, sr, T + 0.012, 1174.7, 0.9, 1.5); return x; }) },
  auto_on: { n: 1, lufs: -32, win: 0.1, limit: [0.2, 1], make(sr, r) { const x = buf(0.22, sr); [[0, 620], [0.075, 880]].forEach(([t, f]) => { wood(x, sr, t, r, f, 0.7, 0.03, 0.0012); ring(x, sr, t, [[f * 1.5, 0.4, 0.06]], 0.4, 0.0014); }); return x; } },
  auto_off: { n: 1, lufs: -32, win: 0.1, limit: [0.2, 1], make(sr, r) { const x = buf(0.22, sr); [[0, 880], [0.075, 620]].forEach(([t, f]) => { wood(x, sr, t, r, f, 0.7, 0.03, 0.0012); ring(x, sr, t, [[f * 1.5, 0.4, 0.06]], 0.4, 0.0014); }); return x; } },

  /* ------------------------------------------------------------ growing */
  rank_open: { n: 2, lufs: -32, limit: [0.2, 1], make(sr, r) { const x = N(0.24, sr, r, 'bp', line([0, 1100], [0.18, 2700]), 0.8, swell(0.08, 0.03, 0.12)); add(x, svf(crackle(x.length, sr, r, c(160), (u) => 0.4 * u * u, 1700), sr, 'bp', c(2000), 1), 0.5); return x; } },
  rank_up: { n: 1, lufs: -25, win: 0.25, limit: [0.2, 1], half: true, make: (sr, r) => stereo(r, (_, side) => { const x = buf(1.5, sr); steps(x, sr, side); return x; }) },
  /** the same, and something underneath it that was not there yesterday */
  form_take: { n: 1, lufs: -22, win: 0.4, limit: [0.5, 1], half: true, make: (sr, r) => stereo(r, (q, side) => { const x = buf(2.3, sr); steps(x, sr, side); for (const [f, g] of [[146.8, 0.5], [220, 0.34], [293.7, 0.26]]) { const h = reed(2.2, sr, () => f * (side ? 1.004 : 0.996), swell(0.3, 0.5, 1.3), 0.2, q.next()); svf(h, sr, 'lp', line([0, 300], [0.5, 1000], [2.2, 300]), 0.7); add(x, h, 0.6 * g); } bronze(x, sr, 0.27, 146.8, 0.5, 1.8); return x; }) },
  /** the whole team goes up a step. Variant 1 is for the last one: one tone more, and a chord to stand on */
  level_up: { n: 2, lufs: -25, win: 0.3, limit: [0.5, 1], half: true, make: (sr, r, v) => stereo(r, (q, side) => { const x = buf(1.9, sr); thud(x, sr, 0, 150, 98, 0.2, 0.12, 0.03); thud(x, sr, 0.26, 160, 104, 0.2, 0.15, 0.03); add(x, N(0.14, sr, q, 'lp', c(900), 0.7, ad(0.006, 0.12)), 0.5, Math.round(0.26 * sr)); (v ? [587.3, 740, 880, 1174.7] : [587.3, 740, 880]).forEach((f, i) => crystal(x, sr, i * 0.13, f * (side ? 1.001 : 0.999), ((i + side) % 2 ? 0.6 : 0.85), i < 2 ? 0.5 : 1)); if (v) for (const f of [146.8, 220, 293.7]) { const h = reed(1.8, sr, () => f * (side ? 1.003 : 0.997), swell(0.2, 0.5, 1), 0.2, q.next()); svf(h, sr, 'lp', c(800), 0.7); add(x, h, 0.22); } return x; }) },
  /** stone settles on stone, and then it has a name */
  learn: { n: 1, lufs: -22, win: 0.35, limit: [0.3, 1], half: true, make: (sr, r) => stereo(r, (q, side) => { const x = buf(2.3, sr); stone(x, sr, 0, q, 160, 1.3, 0.16); thud(x, sr, 0, 150, 62, 0.3, 0.8, 0.024); stone(x, sr, 0.15, q, 240, 0.7, 0.1); bronze(x, sr, 0.42, 293.7 * (side ? 1.001 : 0.999), 0.7, 1.8); crystal(x, sr, 0.42, 880, 0.6, 1.5); return x; }) },
  master_1: lit(0), master_2: lit(1), master_3: lit(2), master_4: lit(3), master_5: lit(4),
  /** one star. Its place in the figure is its pitch: `rate` from the sky */
  star_lit: { n: 1, lufs: -25, win: 0.2, limit: [0.05, 3], half: true, make: (sr, r) => stereo(r, (_, side) => { const x = buf(1.6, sr); crystal(x, sr, 0, 587.3 * (side ? 1.001 : 0.999), 1, 1.3); return x; }) },
  star_end: { n: 1, lufs: -22, win: 0.35, limit: [0.5, 1], half: true, make: (sr, r) => stereo(r, (_, side) => { const x = buf(3, sr); [293.7, 440, 587.3, 740, 880, 1174.7].forEach((f, i) => crystal(x, sr, i * 0.035, f * (side ? 1.0015 : 0.9985), ((i + side) % 2 ? 0.5 : 0.8), 2.2)); return x; }) },
  star_out: { n: 1, lufs: -32, win: 0.2, limit: [0.05, 2], make(sr) { const x = buf(0.6, sr); crystal(x, sr, 0, 587.3, 1, 0.5); return turned(env(x, sr, (t) => smooth01(t / 0.03))); } },
  dust_tick: { n: 3, lufs: -34, win: 0.1, limit: [0.05, 2], make(sr, r) { const x = buf(0.14, sr); ring(x, sr, 0, J(r, [[1760, 0.5, 0.07], [2640, 0.25, 0.05]], 10), 0.5, 0.0014); return x; } },
  /** a handful of glass, into a bag */
  dust_sum: { n: 2, lufs: -26, win: 0.25, limit: [0.3, 1], half: true, make: (sr, r) => stereo(r, (q) => { const x = buf(1, sr); for (let i = 0; i < 18; i++) crystal(x, sr, 0.34 * q.next() ** 1.2, q.pick([1174.7, 1318.5, 1480, 1760, 1975.5]) * q.range(0.997, 1.003), 0.34 * q.range(0.5, 1), 0.3); add(x, N(0.16, sr, q, 'lp', c(900), 0.7, ad(0.01, 0.14)), 0.3, Math.round(0.3 * sr)); return x; }) },
  bless_0: bells(1), bless_1: bells(2), bless_2: bells(3),
};
