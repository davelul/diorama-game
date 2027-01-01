/**
 * One who lay down by the brook before there were mills. His body IS the bank: one height field of turf that grows out of the slope, with the rock he is made of where the turf has slid off.
 * Head, arms and feet are boulders of the island. He breathes once in seven seconds and has one eye for the mill.
 */
import { Geo, lathe, stone, tuft, tube, xform, type Batch, type V2, type V3 } from '@/kit';
import { GLYPHS, type Crystals } from '@/view/hearth';
import { spray } from './leaf';
import { ground } from './land';
import { GIANT as G } from './places';

const TAU = Math.PI * 2, S = Math.sin(G.yaw), K = Math.cos(G.yaw); void GLYPHS;
/** loam rock in three tones, and the olive of the meadow */
const ROCK = '#b3a098', PALE = '#c8b7aa', DARK = '#93838a', TURF = '#678845', DEEP = '#52733c', STRAW = '#a9a650';
/** his head in the frame of the body: how far it is turned, laid back, and how big it is */
const HEAD = { x: -3.0, y: -0.02, z: 0.62, turn: -0.62, up: -0.46, k: 1.26 };
/** the eye in the frame of the head */
const EYE: V3 = [0.4, 0.93, 1.08];

/** ground in the frame of the body */
const soil = (x: number, z: number): number => ground(G.x + K * x + S * z, G.z - S * x + K * z) - G.y;
// x, z, half length, half width, height, turn: hip, loin, shoulder, the thigh drawn up, the knee, the upper arm
const LUMPS: [number, number, number, number, number, number][] = [[1.75, -0.35, 2.05, 1.85, 2.5, 0], [0.15, -0.35, 2.1, 1.75, 1.72, 0], [-1.45, -0.2, 1.5, 1.6, 2.12, 0.1], [1.95, 1.05, 1.25, 1.55, 1.42, 0.3], [2.55, 1.65, 1.35, 0.85, 0.78, -0.35], [-1.15, 0.95, 0.95, 1.2, 1.28, 0.3]];
/** height of his back, body frame. Where the turf ends it dives into the slope */
function back(x: number, z: number): number {
  const g = soil(x, z), lo = Math.min(g, 0.1); let s = 0, n = 0; for (const [cx, cz, rx, rz, h, t] of LUMPS) { const dx = x - cx, dz = z - cz, c = Math.cos(t), q = Math.sin(t), d = Math.hypot((dx * c - dz * q) / rx, (dx * q + dz * c) / rz), y = lo - 0.35 + (h - lo + 0.35) * (d < 1 ? Math.pow(1 - Math.pow(d, 2.3), 0.62) : -(d - 1) * 1.2), e = Math.exp(4.2 * y); s += e; n++; } void n;
  const w = 0.05 * Math.sin(x * 2.6 + z * 1.1) + 0.045 * Math.sin(z * 3.7 - x * 1.9 + 1); return Math.log(s + Math.exp(4.2 * (g - 0.45))) / 4.2 + w;
}
/** height of the giant over a place in the world, or −∞ where he is not. Grass and trees on him stand by this */
export function giantTop(wx: number, wz: number): number { const dx = wx - G.x, dz = wz - G.z, x = K * dx - S * dz, z = S * dx + K * dz, y = back(x, z); return y > soil(x, z) + 0.12 ? G.y + y : -Infinity; }
/** body frame → world */
export const onGiant = (x: number, z: number): V3 => [G.x + K * x + S * z, G.y + back(x, z), G.z - S * x + K * z];

function hill(): Geo {
  const g = new Geo(), d = 0.27, x0 = -3.3, x1 = 4.3, z0 = -2.5, z1 = 3.0, nx = Math.round((x1 - x0) / d), nz = Math.round((z1 - z0) / d), id: number[] = [], in_: boolean[] = []; g.c = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * d + (j % 2 ? d * 0.25 : -d * 0.25), z = z0 + j * d, y = back(x, z), e = 0.1, st = Math.hypot(back(x + e, z) - y, back(x, z + e) - y) / e; in_.push(y > soil(x, z) - 0.06); const q = 0.5 + 0.5 * Math.sin(x * 2.1 + 1.3) * Math.sin(z * 2.7 + x), k = Math.min(1, st / 1.9), v = 1.06 - 0.2 * k + 0.1 * (q - 0.5); g.c.push(v * (1 + 0.14 * q * (1 - k)), v, v * (0.94 - 0.1 * q)); id.push(g.v(x, y, z, 0, 1, 0, x, y, z, 0, 1, 0, 2)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; if (in_[a] || in_[b] || in_[c] || in_[e]) { if (j % 2) { g.tri(id[a], id[c], id[e]); g.tri(id[a], id[e], id[b]); } else { g.tri(id[a], id[c], id[b]); g.tri(id[b], id[c], id[e]); } } }
  g.smooth(); for (let k = 0; k < g.n.length; k++) g.ln[k] = g.n[k]; return g;
}

/** boulders that lie against each other along a line: an arm, a shin */
function limb(b: Batch, P: [number, number, number, number][]): void {
  const R = b.rng; P.forEach(([x, y, z, s], i) => { const n = P[Math.min(P.length - 1, i + 1)], p = P[Math.max(0, i - 1)], yaw = Math.atan2(-(n[2] - p[2]), n[0] - p[0]), pitch = Math.atan2(n[1] - p[1], Math.hypot(n[0] - p[0], n[2] - p[2])); b.add(stone(s * 1.28, s * R.range(0.88, 1), s * R.range(0.92, 1.06), { rng: R, round: 0.56, rough: 0.09, cuts: 9, detail: 4 }), 'rock', { at: [x, y, z], rot: [R.range(-0.25, 0.25), yaw + R.range(-0.2, 0.2), pitch + R.range(-0.12, 0.12)], color: [ROCK, PALE, DARK][i % 3], jitter: 0.03, top: 'moss', topAmount: 0.72 }); });
}
function hand(b: Batch, p: V3, yaw: number, k: number, droop = 0.05): void {
  const R = b.rng; b.at(p, [0, yaw, droop], () => { b.add(stone(0.8 * k, 0.4 * k, 0.78 * k, { rng: R, round: 0.55, detail: 4, cuts: 9 }), 'rock', { color: ROCK, top: 'moss', topAmount: 0.5 }); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.21 * k, l = i === 1 || i === 2 ? 0.07 : 0; b.add(stone(0.36 * k, 0.25 * k, 0.2 * k, { rng: R, round: 0.65, cuts: 6 }), 'rock', { at: [-0.5 * k - l, -0.01, z], rot: [0, (i - 1.5) * 0.12, 0.1], color: PALE }); b.add(stone(0.3 * k, 0.21 * k, 0.18 * k, { rng: R, round: 0.65, cuts: 6 }), 'rock', { at: [-0.78 * k - l * 1.5, -0.08, z * 1.1], rot: [0, (i - 1.5) * 0.14, 0.32], color: ROCK }); } b.add(stone(0.42 * k, 0.26 * k, 0.24 * k, { rng: R, round: 0.65, cuts: 6 }), 'rock', { at: [-0.1, 0.02, 0.48 * k], rot: [0, -0.9, 0], color: PALE }); });
}

/** features of stone, turf on top of the head only. All lengths in heads; the frame is scaled */
function head(b: Batch): void {
  const R = b.rng, st = (w: number, h: number, d: number, at: V3, color: string, o: { rot?: V3; /** wider above (+) or below (−) */ taper?: number; round?: number; cuts?: number; top?: number; rough?: number } = {}): void => { b.add(stone(w, h, d, { rng: R, round: o.round ?? 0.5, rough: o.rough ?? 0.07, cuts: o.cuts ?? 9, detail: 4 }).warp((p) => { const k = 1 + (o.taper ?? 0) * (p[1] / h); p[0] *= k; }).smooth(38), 'rock', { at, rot: o.rot, color, jitter: 0.02, top: o.top ? 'moss' : 'none', topAmount: o.top ?? 0 }); };
  st(1.95, 1.8, 1.6, [0, 0.8, 0.0], DARK, { round: 0.72, cuts: 9 }); // the skull
  for (const s of [1, -1]) {
    st(1.0, 0.44, 0.66, [s * 0.42, 1.22, 0.76], PALE, { rot: [0.16, -s * 0.2, -s * 0.19], round: 0.42, top: 0.7 }); // a heavy brow, lower at the temples: he dreams
    st(0.68, 0.56, 0.52, [s * 0.58, 0.54, 0.70], ROCK, { rot: [0, s * 0.4, s * 0.25], taper: 0.25 }); // cheek bones
    st(0.5, 0.24, 0.32, [s * 0.41, 0.93, 0.80], PALE, { rot: [0.3, s * 0.1, -s * 0.05], round: 0.8, cuts: 2 }); b.add(tube([[s * 0.17, 0.87, 0.92], [s * 0.4, 0.80, 0.97], [s * 0.64, 0.88, 0.87]], (t) => 0.018 + 0.03 * Math.sin(t * Math.PI), { around: 5 }), 'coal', { color: '#3c3048' }); // the lid and its shadow
    st(0.36, 0.66, 0.46, [s * 0.99, 0.76, -0.05], ROCK, { rot: [0, s * 0.3, -s * 0.16], top: 0.6 });
  }
  st(0.5, 0.86, 0.5, [0, 0.88, 0.96], ROCK, { rot: [-0.16, 0, 0.02], taper: -0.5, round: 0.4 }); st(0.7, 0.38, 0.5, [0.01, 0.52, 1.08], PALE, { round: 0.62 }); // the nose, broad below
  st(1.12, 0.26, 0.5, [0, 0.25, 0.78], ROCK, { rot: [0.1, 0, 0.03], round: 0.6 }); st(0.92, 0.22, 0.46, [0.02, 0.0, 0.76], DARK, { round: 0.6 }); st(1.22, 0.62, 0.78, [0, -0.28, 0.5], PALE, { taper: 0.5, round: 0.62, cuts: 10, top: 0.3 }); // lip, lip, chin
  b.add(lathe([[0, 1], [0.34, 0.95], [0.64, 0.78], [0.86, 0.52], [0.98, 0.2], [1.0, -0.05], [0.9, -0.2]] as V2[], 22, { bevel: 0, crease: 170, shape: (a, t) => 1 + 0.06 * Math.sin(a * 3 + 1) * t + 0.05 * Math.sin(a * 7 + t * 5) * t }).paint((x, y, z) => { const q = 0.5 + 0.5 * Math.sin(x * 5 + z * 3) * Math.sin(z * 6 - x * 2); return [0.94 + 0.16 * q, 0.94 + 0.08 * q, 0.9]; }), 'moss', { at: [0.01, 1.12, -0.12], rot: [-0.12, 0, 0.04], scale: [1.07, 0.72, 0.96], color: TURF, top: 'none', jitter: 0 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.85 * Math.sqrt((i + 0.5) / 16); tuft(b, [Math.sin(a) * d * 1.05, 1.1 + 0.72 * Math.sqrt(1 - d * d), -0.12 + Math.cos(a) * d * 0.94], { h: R.range(0.2, 0.36), color: R.pick([TURF, STRAW, DEEP]), blades: 4 }); }
  for (let i = 0; i < 7; i++) { const x = -0.72 + i * 0.24; tuft(b, [x, 1.43 - 0.35 * Math.abs(x) * Math.abs(x), 0.86 - 0.2 * Math.abs(x)], { h: R.range(0.16, 0.26), color: R.pick([TURF, STRAW]), blades: 3 }); }
  // antlers of driftwood, with leaves that are his own
  for (const s of [1, -1]) { const X = s * 0.5, w = (P: V3[], q: number): void => { b.add(tube(P, (t) => q * (1 - 0.66 * t), { around: 6 }), 'bark', { color: '#8a6c56', top: 'moss', topAmount: 0.35 }); }; w([[X, 1.6, 0.05], [X + s * 0.3, 2.08, -0.05], [X + s * 0.32, 2.5, 0.02], [X + s * 0.62, 2.9, 0]], 0.095); w([[X + s * 0.28, 2.1, -0.05], [X + s * 0.68, 2.3, 0.14], [X + s * 0.86, 2.62, 0.12]], 0.066); w([[X + s * 0.32, 2.46, 0], [X + s * 0.08, 2.9, -0.1]], 0.05); w([[X + s * 0.1, 1.82, 0], [X - s * 0.12, 2.1, 0.16]], 0.045); for (const [u, v, q] of [[0.62, 2.92, 0], [0.86, 2.64, 0.12], [0.08, 2.92, -0.1], [0.46, 2.7, 0]] as V3[]) spray(b, [X + s * u, v, q], { n: 7, s: 0.2, r: 0.13, cols: ['#9aa848', '#b9ab4c', '#7d9142'] }); }
}

const spiral = (r: number, turns: number): V2[] => Array.from({ length: 26 }, (_, i): V2 => { const t = i / 25, a = t * turns * TAU; return [Math.sin(a) * r * (0.1 + 0.9 * t), Math.cos(a) * r * (0.1 + 0.9 * t)]; });

/** `floating` = something of light at a place in the world that grows out of nothing with state.steps */
export function giant(b: Batch, c: Crystals, floating: (c: Crystals, w: V3, step: number, yaw: number, f: () => void) => void): void {
  b.at([G.x, G.y, G.z], G.yaw, () => {
    b.node('sleeper', [0, 0, 0], 0, (q) => {
      const R = q.rng; q.add(hill(), 'moss', { color: TURF, jitter: 0, top: 'none', aligned: true });
      // what the turf has slid off: ribs, hip bone, shoulder blade
      for (const [x, z, s, dy] of [[-1.9, 0.75, 0.9, 0.0], [-0.35, 1.05, 0.62, -0.02], [0.35, 1.15, 0.5, -0.04], [3.35, -0.5, 0.95, -0.1], [2.9, 0.55, 0.6, 0], [0.9, -1.55, 0.8, 0], [-2.35, -0.9, 0.9, -0.1], [1.2, -0.3, 0.4, 0.02], [-0.6, -0.7, 0.34, 0.02], [2.3, -1.3, 0.55, 0]] as [number, number, number, number][]) q.add(stone(s * 1.3, s * 0.8, s, { rng: R, round: 0.5, cuts: 9, detail: 4, rough: 0.08 }), 'rock', { at: [x, back(x, z) - s * 0.16 + dy, z], rot: [R.range(-0.3, 0.3), R.range(-0.6, 0.6), R.range(-0.2, 0.2)], color: R.pick([ROCK, PALE, DARK]), top: 'moss', topAmount: 0.6, jitter: 0.03 });
      for (let i = 0; i < 64; i++) { const x = R.range(-2.6, 3.7), z = R.range(-1.9, 2.4), y = back(x, z); if (y < soil(x, z) + 0.25) continue; tuft(q, [x, y, z], { h: R.range(0.2, 0.42), color: R.pick([TURF, TURF, DEEP, STRAW]), blades: 4 }); }
      // shins and feet drawn up, one arm on the grass with the hand open, the other his pillow: it hangs in the brook
      limb(q, [[2.95, 0.42, 1.95, 0.72], [3.35, 0.3, 1.55, 0.66]]); q.add(stone(0.78, 0.7, 1.3, { rng: R, round: 0.55, cuts: 9, detail: 4 }), 'rock', { at: [3.75, 0.26, 1.85], rot: 0.5, color: PALE, top: 'moss', topAmount: 0.5 }); for (let i = 0; i < 4; i++) q.add(stone(0.27, 0.3 - i * 0.02, 0.36, { rng: R, round: 0.65, cuts: 6 }), 'rock', { at: [3.68 + i * 0.25, 0.17, 2.54 - i * 0.13], rot: 0.5, color: ROCK });
      limb(q, [[-1.12, 1.12, 1.15, 0.92], [-0.72, 0.72, 1.72, 0.84], [-0.98, 0.34, 2.28, 0.76], [-1.62, 0.2, 2.5, 0.68]]); hand(q, [-2.3, 0.1, 2.52], 0.12, 1.12);
      limb(q, [[-1.75, 0.1, 0.35, 1.02], [-2.5, -0.3, 0.1, 0.96], [-3.25, -0.62, -0.02, 0.88], [-3.95, -0.98, 0.1, 0.8], [-4.45, -1.4, 0.3, 0.68]]); hand(q, [-5.0, -1.8, 0.45], 0.25, 1.15, 0.35);
      q.at([HEAD.x, HEAD.y, HEAD.z], [HEAD.up, HEAD.turn, 0], () => q.within(xform([0, 0, 0], 0, HEAD.k), () => head(q)));
    }, (o, t) => { const k = Math.sin(t * 0.9) * 0.5 + 0.5, e = k * k * (3 - 2 * k); o.scale.set(1 + 0.006 * e, 1 + 0.035 * e, 1 + 0.018 * e); });
  });
  c.at([G.x, G.y, G.z], () => c.stroke([spiral(0.56, 1.75)], 1, 0.08, (u, v) => { const x = 0.15 + u, z = 0.62 - v * 0.72; return [x, back(x, z) * 1.018 + 0.07, z + 0.05]; }, 0.2, -0.1), [0, G.yaw, 0]);
  // the eye: closed it is not there. It opens when the wind does (step 1)
  const hs = Math.sin(HEAD.turn), hk = Math.cos(HEAD.turn), us = Math.sin(HEAD.up), uk = Math.cos(HEAD.up), k = HEAD.k, fy = k * (EYE[1] * uk - EYE[2] * us), fz = k * (EYE[1] * us + EYE[2] * uk), ex = HEAD.x + hk * EYE[0] * k + hs * fz, ey = HEAD.y + fy, ez = HEAD.z - hs * EYE[0] * k + hk * fz;
  floating(c, [G.x + K * ex + S * ez, G.y + ey, G.z - S * ex + K * ez], 1, G.yaw + HEAD.turn, () => c.at([0, 0, 0], () => { const P = Array.from({ length: 12 }, (_, i): V2 => { const a = (i / 12) * TAU; return [Math.cos(a) * 0.29, Math.sin(a) * 0.19 * (1 - 0.25 * Math.cos(a) ** 2)]; }); c.fill(P.map((p, i): [V2, V2, V2] => [[0, 0], P[(i + 1) % 12], p]), (x, y) => [x, y, 0], 0, 0.3, -0.1); c.ink(() => c.at([0, 0, 0.02], () => c.gem({ up: 0.15, down: 0.15, r: 0.055, n: 4, flat: 0.4 }))); }, [HEAD.up, 0, 0]));
}
