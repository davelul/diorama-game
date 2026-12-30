/** The vermilion bridge, and the zigzag one that nobody photographs but everybody remembers. */
import { beam, box, log, lathe, rrect, stone, sweep, tube, type Batch, type V2, type V3 } from '@/kit';
import { BRIDGE, SAWATARI, YATSU, bridgeDeck, ground, yatsuZ } from './land';

export const SHU = '#dc3d28', SHU_DEEP = '#b22c2c';
const BRONZE = '#6d6a4c';
/** onion finial of a bridge post */
const GIBOSHI: V2[] = [[0, 0], [0.105, 0], [0.105, 0.05], [0.09, 0.07], [0.09, 0.2], [0.108, 0.22], [0.108, 0.25], [0.07, 0.29], [0.062, 0.33], [0.1, 0.38], [0.122, 0.45], [0.112, 0.53], [0.066, 0.59], [0.02, 0.64], [0, 0.69]];

export function vermilionBridge(b: Batch): void {
  const B = BRIDGE, R = b.rng, h = B.len / 2, W = B.w / 2, y = (x: number): number => bridgeDeck(B.x + x) - B.y, sl = (x: number): number => (Math.abs(x) > h ? 0 : (-8 * B.rise * x) / (B.len * B.len));
  b.at([B.x, B.y, B.z], 0, () => {
    // deck: dark planks across, each a little different, worn pale down the middle by feet
    const n = 26; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (B.len - 0.1), a = Math.atan(sl(x)); b.add(box(B.len / n + 0.012, 0.075, B.w - 0.16 + (R.next() - 0.5) * 0.03, { grain: 'z', bevel: 0.014, wobble: 0.006, rng: R }).paint((_x, _y, z) => { const k = 1 + 0.35 * Math.exp(-((z * 1.1) ** 2)); return [k, k * 0.99, k * 0.96]; }), 'wood.varnish', { at: [x, y(x) - 0.037, 0], rot: [0, 0, a], color: '#93604a', jitter: 0.06 }); }
    const arc = (dy: number, z: number, x0 = -h, x1 = h, m = 16): V3[] => Array.from({ length: m + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / m; return [x, y(x) + dy, z]; });
    // girders, painted fascia with a dark lower edge, end caps
    for (const s of [-1, 1]) { b.add(sweep(rrect(0.16, 0.36, 0.03), arc(-0.25, s * (W - 0.1)), { seg: 18 }), 'wood.paint.new', { color: SHU }); b.add(sweep(rrect(0.18, 0.06, 0.015), arc(-0.45, s * (W - 0.1)), { seg: 18 }), 'wood.paint.new', { color: '#4a2434' }); b.add(sweep(rrect(0.24, 0.09, 0.02), arc(0.035, s * (W - 0.1)), { seg: 18 }), 'wood.paint.new', { color: SHU_DEEP }); }
    for (const z of [-0.6, 0.6]) b.add(sweep(rrect(0.2, 0.3, 0.03), arc(-0.24, z), { seg: 14 }), 'wood.paint.new', { color: SHU_DEEP });
    // trestles standing in the pond
    for (const x of [-2.55, 2.55]) { const top = y(x) - 0.42, zz = W - 0.32; for (const s of [-1, 1]) { const g = ground(B.x + x, B.z + s * (zz + 0.18)) - B.y; b.add(beam([x, g - 0.3, s * (zz + 0.2)], [x, top + 0.05, s * zz], 0.24, 0.24, { bevel: 0.035 }), 'wood.paint.new', { color: SHU }); b.add(lathe([[0.2, -0.3], [0.2, 0.1], [0.17, 0.12]], 14), 'copper.patina', { at: [x, -B.y - 0.02, s * (zz + 0.12)], color: BRONZE }); }
      b.add(beam([x, top - 0.08, -W - 0.12], [x, top - 0.08, W + 0.12], 0.22, 0.24, { bevel: 0.03 }), 'wood.paint.new', { color: SHU }); b.add(beam([x, top - 0.82, -W - 0.1], [x, top - 0.82, W + 0.1], 0.1, 0.2, { bevel: 0.02 }), 'wood.paint.new', { color: SHU_DEEP }); for (const s of [-1, 1]) for (const yy of [-0.08, -0.82]) b.add(box(0.235, yy === -0.08 ? 0.255 : 0.215, 0.05, { bevel: 0.01 }), 'copper.patina', { at: [x, top + yy, s * (W + (yy === -0.08 ? 0.12 : 0.1))], color: BRONZE, scale: yy === -0.08 ? 1 : [0.5, 1, 1] }); }
    // railing: posts, three rails, giboshi on the five that carry them
    const px = [-6.35, -4.9, -3.35, -1.7, 0, 1.7, 3.35, 4.9, 6.35];
    for (const s of [-1, 1]) {
      const z = s * (W - 0.1); px.forEach((x, i) => { const main = i % 4 === 0 || i === 2 || i === 6, hh = main ? 1.02 : 0.74, yy = y(Math.max(-h, Math.min(h, x))); b.add(box(main ? 0.19 : 0.12, hh + (Math.abs(x) > h ? 0.5 : 0.3), main ? 0.19 : 0.12, { grain: 'y', bevel: 0.025 }), 'wood.paint.new', { at: [x, yy + hh / 2 - (Math.abs(x) > h ? 0.25 : 0.15), z], color: SHU }); if (main) b.add(lathe(GIBOSHI, 16, { bevel: 0.006 }), 'brass', { at: [x, yy + hh - 0.02, z], color: '#e2ae48', wear: 0.2 }); });
      const rail = (dy: number, w: number, hh: number, over: number, round = false): void => { const P = arc(dy, z, -6.35 - over, 6.35 + over, 20); if (over > 0) { P[0][1] += 0.13; P[20][1] += 0.13; } b.add(round ? tube(P, w / 2, { around: 9, seg: 24 }) : sweep(rrect(w, hh, 0.018), P, { seg: 22 }), 'wood.paint.new', { color: SHU }); }; rail(0.79, 0.135, 0, 0.42, true); rail(0.5, 0.09, 0.1, 0.02); rail(0.17, 0.13, 0.1, 0.02);
      for (const e of [-1, 1]) b.add(lathe([[0, 0], [0.08, 0], [0.08, 0.06], [0, 0.08]], 12, { bevel: 0.008 }), 'brass', { at: [e * 6.79, y(e * h) + 0.92, z], rot: [0, 0, -e * 1.45], color: '#e2ae48' });
      for (const x of px) if (x > -6 && x < 6) b.add(box(0.15, 0.09, 0.15, { bevel: 0.015 }), 'brass', { at: [x, y(x) + 0.5, z], color: '#d29a3e', scale: 0.98 });
    }
    // landings: three broad granite steps' worth of cut stone, sunk level with the path
    for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) b.add(box(0.5, 0.42, B.w / 3 + 0.16, { bevel: 0.035, wobble: 0.02, rng: R }), 'granite', { at: [e * (h + 0.16), -0.2, (i - 1) * (B.w / 3 + 0.18)], color: '#b6b1b5' }); for (const s of [-1, 1]) b.add(stone(0.95, 0.9, 0.8, { rng: R, round: 0.5, rough: 0.08, detail: 5, cuts: 5 }), 'rock', { at: [e * (h + 0.05), -0.25, s * (W + 0.35)], rot: R.next() * 6, color: '#a29fa4', top: 'moss', topAmount: 0.2 }); }
  });
}
export function yatsuhashi(b: Batch): void {
  const Y = YATSU, R = b.rng, l = (Y.x1 - Y.x0) / Y.n, D = '#a8988a';
  for (let i = 0; i < Y.n; i++) {
    const x = Y.x0 + l * (i + 0.5), z = yatsuZ(i), m = 4, w = Y.w / m; for (let k = 0; k < m; k++) { const L = l + 0.36 + R.range(-0.08, 0.08); b.add(box(L, 0.085, w - 0.035, { grain: 'x', bevel: 0.018, wobble: 0.012, rng: R }).paint((_x, _y, zz) => { const f = 1 + 0.14 * Math.exp(-(((k + 0.5 - m / 2) * w + zz) ** 2) * 1.2); return [f, f, f * 0.98]; }), 'wood.old', { at: [x + R.range(-0.04, 0.04), Y.y - 0.045 + (i % 2) * 0.05 - 0.03, z - Y.w / 2 + (k + 0.5) * w], rot: [0, R.range(-0.006, 0.006), 0], color: D, jitter: 0.13, top: k === 0 || k === m - 1 ? 'moss' : 'none', topAmount: 0.28 }); }
  }
  for (let i = 0; i <= Y.n; i++) { const x = Math.max(Y.x0 + 0.2, Math.min(Y.x1 - 0.2, Y.x0 + l * i)); b.add(beam([x, Y.y - 0.19, Y.z - Y.w / 2 - 0.62], [x, Y.y - 0.19, Y.z + Y.w / 2 + 0.62], 0.16, 0.18, { rng: R, wobble: 0.015 }), 'wood.old', { color: '#8a7668' }); for (const s of [-1, 0, 1]) { const z = Y.z + s * (Y.w / 2 + 0.42), g = ground(x, z); if (s === 0 && g > -0.2) continue; b.add(log(Y.y + (s ? 0.2 : -0.2) - g + 0.3, 0.1, 0.095, { rng: R, around: 9 }).rot(0, R.next() * 6, Math.PI / 2), 'log.old', { at: [x + (s ? 0.13 : 0), (g - 0.3 + Y.y + (s ? 0.2 : -0.2)) / 2, z], color: '#82705f', top: 'moss', topAmount: 0.2 }); } }
  // stepping stones out to the island
  for (const [x, z] of SAWATARI) { const g = ground(x, z); b.add(stone(1.0, 0.3 - g + 0.25, 0.85, { rng: R, round: 0.75, rough: 0.05, detail: 5, cuts: 3 }).warp((p) => { const t = (0.3 - g + 0.25) / 2; if (p[1] > t - 0.1) p[1] = t - 0.1 + (p[1] - t + 0.1) * 0.25; }).smooth(50), 'granite', { at: [x, (0.3 + g - 0.25) / 2 + 0.04, z], rot: R.next() * 3, color: '#9f9ea3' }); }
}
