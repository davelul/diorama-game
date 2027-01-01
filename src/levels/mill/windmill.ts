/** The windmill: whitewashed base, shingled smock, boat-shaped cap, gallery, tail pole and four cloth sails that weigh something. */
import { Batch, ball, beam, box, coil, door, extrude, hexa, lathe, lay, log, mixc, prism, railing, ring, rope, sheet, stone, tube, wall, window, type Slope, type V2, type V3 } from '@/kit';
import { detail } from '@/core/detail';
import { clamp01, smooth } from '@/core/math';
import { DOOR, MILL, PLACES } from './land';
export { DOOR };

export const RED = '#c8484a', WHITE = '#f4ead6', LIME = '#f1e9d8', TIMBER = '#7b5c41', TAR = '#33271e', CANVAS = '#f0dfba', INDIGO = '#4356a8', GILT = '#edbb52';
const T8 = Math.tan(Math.PI / 8), C8 = Math.cos(Math.PI / 8), PI = Math.PI;
/** heights above the knoll */
const BASE = 2.35, DECK = 2.5, SMOCK = 8.55, HUB = 9.45, A0 = 2.72, A1 = 2.4, A2 = 1.46, GAL = 3.62;
export const SAIL_R = 5.75, HUB_OUT = 2.75, TILT = 0.13;

const at8 = (a: number, r: number, y: number, out = 0): V3 => [Math.sin(a) * r + Math.cos(a) * out, y, Math.cos(a) * r - Math.sin(a) * out];
const corner = (k: number, ap: number, y: number): V3 => at8(k * PI / 4 + PI / 8, ap / C8, y);

function base(b: Batch): void {
  const R = b.rng, w = 2 * T8 * A0;
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4, front = k === 0, win = k === 7 || k === 2 || k === 5;
    b.at(at8(a, A0, -0.35), a, () => {
      const h = BASE + 0.35, os = front ? [{ x: 0, y: 0.35, w: 1.45, h: 2.0, arch: true }] : win ? [{ x: 0, y: 1.25, w: 0.62, h: 0.8 }] : [];
      wall(b, { w: w + 0.02, h, kind: 'plaster', color: LIME, thick: 0.34, openings: os, wear: 0.35 });
      if (win) window(b, { at: [0, 1.25, 0], w: 0.62, h: 0.8, panes: [2, 2], frame: WHITE, lit: 0.9, light: k === 7 });
      // a skirt of fieldstone the lime never quite covers
      let x = -w / 2; while (x < w / 2 - 0.1) { const l = Math.min(w / 2 - x, R.range(0.32, 0.6)); if (!(front && Math.abs(x + l / 2) < 0.95)) b.add(stone(l * 1.03, R.range(0.38, 0.62), 0.3, { rng: R, round: 0.4, rough: 0.06, cuts: 3, skip: ['-z'] }), 'stone', { at: [x + l / 2, 0.2 + R.range(0, 0.06), 0.02], color: mixc('#a59d90', '#7f7a75', R.next()), jitter: 0.12 }); x += l; }
    });
    // quoins
    const n = 6; for (let i = 0; i < n; i++) { const y = -0.3 + (i + 0.5) * ((BASE + 0.3) / n), long = (i + k) % 2 ? 0.52 : 0.36; b.add(box(long, (BASE + 0.3) / n - 0.025, 0.36, { rng: R, wobble: 0.025, bevel: 0.035 }), 'stone', { at: corner(k, A0 - 0.09, y), rot: a + PI / 8, color: mixc('#b3aa9a', '#8d8880', R.next()), jitter: 0.1 }); }
  }
  b.add(prism(Array.from({ length: 8 }, (_, k): V2 => { const c = corner(k, A0 - 0.36, 0); return [c[0], c[2]]; }), BASE + 0.3, { bevel: 0 }), 'wood.dark', { at: [0, -0.35, 0], color: '#2a1d14' });
  // string course the gallery sits on
  for (let k = 0; k < 8; k++) b.add(box(2 * T8 * (A0 + 0.1), 0.17, 0.3, { rng: R, wobble: 0.01 }), 'stone', { at: at8(k * PI / 4, A0 - 0.06, BASE + 0.02), rot: k * PI / 4, color: '#b9b0a0' });
}
function entrance(b: Batch): void {
  b.at(at8(0, A0, 0), 0, () => {
    // both leaves of the door stand open, the grinding floor glows
    door(b, { w: 1.45, h: 2.0, arch: true, style: 'double', color: '#7d2e22', frame: '#b9b0a0', open: 1.75, surround: false, step: false });
    const vs = 11; for (let k = 0; k < vs; k++) { const a0 = (k / vs) * PI + 0.02, a1 = ((k + 1) / vs) * PI - 0.02, r0 = 0.725, r1 = r0 + (k === 5 ? 0.42 : 0.3), y = 2.0 - r0, P = (a: number, r: number, z: number): V3 => [Math.cos(a) * r, y + Math.sin(a) * r, z]; b.add(hexa([P(a1, r0, 0.09), P(a0, r0, 0.09), P(a0, r1, 0.09), P(a1, r1, 0.09), P(a1, r0, -0.2), P(a0, r0, -0.2), P(a0, r1, -0.2), P(a1, r1, -0.2)], { bevel: 0.025 }), 'stone', { color: k === 5 ? '#cbbfa8' : '#b3a996', jitter: 0.1 }); }
    // the grinding floor behind it is lit
    { const P: V2[] = [[-0.69, 0], [0.69, 0], [0.69, 1.28], ...Array.from({ length: 9 }, (_, i): V2 => [Math.cos((i / 8) * PI) * 0.69, 1.28 + Math.sin((i / 8) * PI) * 0.69]), [-0.69, 1.28]]; b.add(extrude(P, 0.04, { bevel: 0, skipBack: true }), ['glow', { emissive: 2.6, night: 0.8 }], { at: [0, 0, -0.26], color: '#ffb25a' }); b.add(lathe([[0, 0], [0.62, 0], [0.62, 0.24], [0, 0.24]], 20, { bevel: 0.03, arc: PI, start: -PI / 2 }), 'granite', { at: [0.02, 0.36, -0.28], color: '#8f8494' }); b.add(beam([-0.3, 0, -0.18], [-0.3, 1.9, -0.18], 0.1, 0.1), 'wood.dark'); }
    // worn half-round step: an old millstone
    b.add(lathe([[0, -0.3], [1.02, -0.3], [1.02, 0.02], [0.94, 0.07], [0.2, 0.05], [0.16, -0.06], [0, -0.06]], 30, { bevel: 0.025, shape: (a) => 1 + 0.01 * Math.sin(a * 7) }), 'granite', { at: [0, 0.03, 0.62], color: '#a49c92' });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI; b.add(box(0.62, 0.012, 0.03, { bevel: 0 }), 'stone.dark', { at: [Math.sin(a) * 0.58, 0.093, 0.62 + Math.cos(a) * 0.58], rot: a + 1.15, color: '#6f6a64' }); }
    // the other millstone leans against the wall, retired
    b.at([1.62, 0.42, 0.34], [-0.28, -0.1, 0], () => { b.add(lathe([[0.13, -0.11], [0.6, -0.11], [0.63, -0.07], [0.63, 0.07], [0.6, 0.11], [0.13, 0.11], [0.13, -0.11]], 26, { bevel: 0.015 }).rot(PI / 2, 0, 0), 'granite', { color: '#968f86' }); });
    // sacks, one of them open
    for (const [x, z, s, r] of [[-1.36, 0.42, 1, 0.2], [-1.62, 0.86, 0.86, -0.3], [-1.18, 0.98, 0.8, 0.5]] as const) sack(b, [x, 0, z], s, r);
  });
}
/** A flour sack with tied ears. */
export function sack(b: Batch, p: V3, s = 1, rot = 0): void {
  b.at(p, [0, rot, b.rng.range(-0.06, 0.06)], () => { const ph = b.rng.next() * 6; b.add(lathe([[0, 0], [0.26, 0], [0.33, 0.1], [0.34, 0.34], [0.28, 0.55], [0.13, 0.66], [0.08, 0.7], [0.15, 0.8], [0.1, 0.83], [0, 0.78]].map(([r, y]): V2 => [r * s, y * s]), 16, { bevel: 0.01, crease: 150, shape: (a, t) => (1 + 0.05 * Math.sin(a * 3 + ph) + 0.03 * Math.sin(a * 7 + ph * 2) * (1 + 2 * t)) * (0.9 + 0.16 * Math.abs(Math.sin(a))) }), 'linen', { color: mixc('#d9c7a0', '#c4ad82', b.rng.next()) }); b.add(ring(0.088 * s, 0.018 * s, 12, 5), 'rope', { at: [0, 0.7 * s, 0], color: RED }); });
}
function gallery(b: Batch): void {
  const R = b.rng, rows = 5, r0 = A1 - 0.1, r1 = GAL;
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4;
    for (let i = 0; i < rows; i++) { const p = r0 + ((r1 - r0) * i) / rows + 0.012, q = r0 + ((r1 - r0) * (i + 1)) / rows - 0.012, y = DECK + R.range(-0.008, 0.008), P = (r: number, s: number, yy: number): V3 => at8(a, r, yy, s * T8 * r * 0.996); b.add(hexa([P(q, -1, y - 0.075), P(q, 1, y - 0.075), P(q, 1, y), P(q, -1, y), P(p, -1, y - 0.075), P(p, 1, y - 0.075), P(p, 1, y), P(p, -1, y)], { bevel: 0.016 }), 'wood.old', { color: mixc('#a08c72', '#8a7e70', R.next()), jitter: 0.12 }); }
    for (const s of [-0.62, 0, 0.62]) { const o = s * T8 * r1; b.add(beam(at8(a, A1 - 0.2, DECK - 0.17, o * 0.8), at8(a, r1 - 0.02, DECK - 0.17, o), 0.12, 0.17, { rng: R }), 'wood.rough', { color: TIMBER }); }
    const foot = corner(k, A0 - 0.02, 1.15), head = corner(k, r1 - 0.42, DECK - 0.2); b.add(beam(foot, head, 0.15, 0.17, { rng: R }), 'wood.rough', { color: TIMBER }); b.add(beam(corner(k, A1 - 0.2, DECK - 0.18), corner(k, r1, DECK - 0.18), 0.15, 0.2, { rng: R }), 'wood.rough', { color: TIMBER });
    const c0 = corner(k, r1 - 0.1, DECK), c1 = corner((k + 1) % 8, r1 - 0.1, DECK); railing(b, c0, c1, { h: 0.88, kind: 'cross', color: WHITE });
    b.add(box(2 * T8 * (r1 + 0.03), 0.2, 0.06, { rng: R, wobble: 0.01 }), 'wood.paint', { at: at8(a, r1 + 0.01, DECK - 0.1), rot: a, color: WHITE });
  }
}
/** apothem of the smock at height y: straight with a flared skirt */
const apo = (y: number): number => { const t = clamp01((y - DECK) / (SMOCK - DECK)); return A1 + (A2 - A1) * t + 0.22 * (1 - smooth(0, 0.2, t)); };
function smock(b: Batch): void {
  const R = b.rng, H = SMOCK - DECK;
  b.add(prism(Array.from({ length: 8 }, (_, k): V2 => { const c = corner(k, A1 - 0.06, 0); return [c[0], c[2]]; }), H, { bevel: 0, top: A2 / A1 * 0.985 }), 'wood.rough', { at: [0, DECK, 0], color: '#5a4431' });
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4, s: Slope = { L: H, half: (v) => T8 * apo(DECK + v), P: (u, v) => at8(a, apo(DECK + v), DECK + v, u) };
    lay(b, s, { cover: 'shingle', tileW: 0.29, tileL: 0.31, color: '#c0925f', accent: '#a87a58', accentAmount: 0.6, wear: 0.25 });
    const pts: V3[] = [0, 0.08, 0.2, 0.6, 1].map((t) => corner(k, apo(DECK + H * t) + 0.055, DECK + H * t)); for (let i = 1; i < pts.length; i++) b.add(beam(pts[i - 1], pts[i], 0.17, 0.12, { up: [Math.cos(a + PI / 8), 0, -Math.sin(a + PI / 8)], rng: R, wobble: 0.006 }), 'wood.paint', { color: WHITE });
  }
  // windows and the gallery door: dormer frames standing proud of the shingles
  const win = (k: number, y: number, w: number, h: number, light = false): void => { const a = k * PI / 4, lean = Math.atan2(A1 - A2, H); b.at(at8(a, apo(y) + 0.13, y), [-lean, a, 0], () => { b.add(box(w + 0.28, h + 0.28, 0.2, { rng: R }), 'wood.dark', { at: [0, h / 2, -0.2], color: '#1d1510' }); window(b, { w, h, panes: [2, 2], frame: WHITE, lit: 1, light }); b.add(beam([-w / 2 - 0.25, h + 0.2, 0.1], [w / 2 + 0.25, h + 0.2, 0.1], 0.34, 0.05, { rng: R }), 'wood.paint', { color: RED }); }); };
  win(0, 4.65, 0.62, 0.85, true); win(7, 6.5, 0.5, 0.66); win(1, 6.3, 0.5, 0.66); win(6, 4.6, 0.56, 0.75); win(2, 4.5, 0.56, 0.75, true); win(0, 7.35, 0.4, 0.46);
  { const a = -PI / 4, lean = Math.atan2(A1 - A2, H); b.at(at8(a, apo(DECK + 0.02) + 0.02, DECK + 0.02), [-lean, a, 0], () => { b.add(box(1.15, 1.9, 0.2, { rng: R }), 'wood.dark', { at: [0, 0.93, -0.1], color: '#1d1510' }); door(b, { at: [0, 0, 0.1], w: 0.85, h: 1.65, color: '#7d2e22', frame: WHITE, step: false, glass: true }); }); }
  // curb the cap turns on
  b.add(lathe([[0, 0], [A2 + 0.14, 0], [A2 + 0.22, 0.09], [A2 + 0.22, 0.24], [A2 + 0.1, 0.3], [0, 0.3]], 40, { bevel: 0.03 }), 'wood.rough', { at: [0, SMOCK - 0.02, 0], color: '#6e5138' });
  for (let k = 0; k < 20; k++) { const a = (k / 20) * 2 * PI; b.add(box(0.16, 0.16, 0.12, { rng: R }), 'iron', { at: at8(a, A2 + 0.23, SMOCK + 0.14), rot: a }); }
}
/** The cap, drawn in its own frame: +Z looks into the wind. */
function cap(b: Batch): void {
  const R = b.rng, Z0 = -2.15, Z1 = 1.95, L = 3.05, y0 = SMOCK + 0.2, H = 1.95; // upturned boat
  const half = (z: number): number => 1.92 * (1 - 0.2 * ((z - 0.1) / 2.2) ** 2 * (z < 0.1 ? 1.35 : 0.7)), top = (z: number): number => H * (1 - 0.13 * ((z - 0.35) / 2.4) ** 2 * (z < 0.35 ? 1.25 : 0.4)); const sec = (t: number): V2 => { const a = t * PI / 2; return [Math.pow(Math.cos(a), 0.74), Math.pow(Math.sin(a), 0.92)]; };
  const Pp = (sx: number, z: number, t: number): V3 => { const [c, s] = sec(t); return [sx * half(z) * c, y0 + top(z) * s, z]; };
  for (const sx of [1, -1]) {
    b.add(sheet(12, 10, (i, j) => Pp(sx, Z0 + (Z1 - Z0) * (sx > 0 ? 1 - i : i), j), { thick: 0.08, map: 'tri' }), 'wood.rough', { color: '#4a382a' });
    const s: Slope = { L, half: () => (Z1 - Z0) / 2 + 0.06, P: (u, v) => Pp(sx, (Z0 + Z1) / 2 - sx * u, Math.min(1, Math.max(0, v / L))) }; lay(b, s, { cover: 'shingle', tileW: 0.27, tileL: 0.29, color: '#3f7f9c', accent: '#35628c', accentAmount: 0.4, wear: 0.12, ridgeGap: 0.1 });
    b.add(tube([Z0 - 0.06, -1, 0, 1, Z1 + 0.06].map((z) => Pp(sx, z, 0).map((q, i) => q + [sx * 0.05, -0.04, 0][i]) as V3), 0.075, { around: 8, map: 'tri' }), 'wood.paint', { color: WHITE });
  }
  b.add(tube([Z0 - 0.1, -1.2, 0, 1, Z1 + 0.12].map((z): V3 => [0, y0 + top(z) + 0.09, z]), 0.1, { around: 8, map: 'tri' }), 'wood.old', { color: '#8a7561' });
  for (const [z, d] of [[Z0 - 0.12, -1], [Z1 + 0.16, 1]]) b.at([0, y0 + top(z) + 0.05, z], [d * 0.35, 0, 0], () => { b.add(lathe([[0, -0.12], [0.14, -0.06], [0.1, 0.08], [0.19, 0.26], [0.07, 0.48], [0.035, 0.8], [0, 1.15]], 12, { bevel: 0.008 }), 'gold'); });
  // front and rear boards
  const shape = (z: number, k = 1): V2[] => { const o: V2[] = []; for (let i = 0; i <= 10; i++) { const [c, s] = sec(i / 10); o.push([half(z) * c * k, top(z) * s * k]); } for (let i = 9; i >= 0; i--) { const [c, s] = sec(i / 10); o.push([-half(z) * c * k, top(z) * s * k]); } return o; };
  b.add(extrude(shape(Z1, 0.985), 0.1, { bevel: 0.02, grain: 'y' }), 'wood.paint', { at: [0, y0, Z1 - 0.02], color: RED }); b.add(extrude(shape(Z0, 0.985), 0.1, { bevel: 0.02, grain: 'y' }), 'wood.paint', { at: [0, y0, Z0 + 0.02], color: RED });
  for (let i = -4; i <= 4; i++) { const x = i * 0.36, h = top(Z1) * Math.pow(Math.max(0, 1 - Math.abs(x / half(Z1)) ** 2.4), 0.5); if (h > 0.2) b.add(box(0.05, h - 0.06, 0.03, { bevel: 0.008 }), 'wood.paint', { at: [x, y0 + h / 2, Z1 + 0.04], color: '#8d2c1d' }); }
  for (const [z, d] of [[Z1, 1], [Z0, -1]] as const) for (const sx of [1, -1]) b.add(tube(Array.from({ length: 9 }, (_, i) => { const p = Pp(sx, z, i / 8); return [p[0] * 1.0, p[1] + 0.02, z + d * 0.07] as V3; }), 0.075, { around: 7, map: 'tri' }), 'wood.paint', { color: WHITE });
  b.add(box(half(Z1) * 2 + 0.25, 0.2, 0.22, { rng: R }), 'wood.paint', { at: [0, y0 - 0.02, Z1 + 0.05], color: WHITE });
  // breast beam, neck bearing
  b.add(box(1.15, 0.34, 0.5, { rng: R, bevel: 0.04 }), 'wood.dark', { at: [0, HUB - 0.52, Z1 + 0.02] });
  // brake lever: sticks out on the left, the rope hangs from its end
  // tail pole, braces and winch
  const W: V3 = [0, 0.55, -6.15], K: V3 = [0, SMOCK + 0.75, Z0 + 0.1]; b.add(beam(K, W, 0.22, 0.26, { rng: R, seg: 6 }), 'wood.tar', { color: '#4a382b' });
  for (const sx of [1, -1]) { b.add(beam([sx * 1.75, SMOCK + 0.42, -0.75], [sx * 0.14, 1.35, -5.6], 0.14, 0.16, { rng: R }), 'wood.tar', { color: '#4a382b' }); b.add(beam([sx * 1.85, SMOCK + 0.42, 0.55], [sx * 1.85, SMOCK + 0.42, -1.1], 0.2, 0.2, { rng: R }), 'wood.dark'); b.add(beam([sx * 1.62, SMOCK - 0.0, -1.5], [sx * 0.12, 3.3, -4.4], 0.1, 0.12, { rng: R }), 'wood.tar', { color: '#4a382b' }); }
  b.at([0, 0.85, -5.95], 0, () => { b.add(ring(0.62, 0.05, 26, 7).rot(0, 0, PI / 2), 'wood.dark', { at: [0.34, 0, 0] }); for (let k = 0; k < 4; k++) b.add(beam([0.34, -0.72 * Math.cos(k * PI / 4), -0.72 * Math.sin(k * PI / 4)], [0.34, 0.72 * Math.cos(k * PI / 4), 0.72 * Math.sin(k * PI / 4)], 0.06, 0.07), 'wood.old'); b.add(log(0.9, 0.12, 0.12, { rng: R }), 'log.old'); for (const x of [-0.42, 0.18]) b.add(box(0.1, 1.5, 0.16, { grain: 'y', rng: R }), 'wood.rough', { at: [x, -0.35, 0], color: TIMBER }); });
}

/** One sail, stock along +Y, wind from +Z. `cloth` 0..1 = how much canvas is set. Hemmed with blue and stitched with gold: the wind should know whose it is */
function sail(b: Batch, cloth: number): void {
  const R = b.rng, Y0 = 1.15, Y1 = SAIL_R, wd = 1.3, n = 15; const tw = (y: number): number => 0.42 - 0.34 * smooth(Y0, Y1, y); const P = (x: number, y: number, z = 0): V3 => { const a = tw(y); return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]; };
  // sail bars, uplongs
  for (let i = 0; i <= n; i++) { const y = Y0 + ((Y1 - Y0) * i) / n; b.add(beam(P(-0.36, y, 0.0), P(wd, y, 0.0), 0.06, 0.05, { rng: R, wobble: 0.006 }), 'wood.light', { color: mixc('#b8936a', '#9f8465', R.next()) }); }
  for (const x of [0.45, 0.87, wd]) { const p: V3[] = [0, 0.33, 0.66, 1].map((t) => P(x, Y0 - 0.06 + (Y1 - Y0 + 0.12) * t, -0.05)); for (let i = 1; i < 4; i++) b.add(beam(p[i - 1], p[i], 0.055, 0.06, { up: [0, 0, 1] }), 'wood.light', { color: '#a88b69' }); }
  // leading boards, painted
  const m = 4; for (let i = 0; i < m; i++) { const a = Y0 + ((Y1 - Y0) * (i + 0.02)) / m, c = Y0 + ((Y1 - Y0) * (i + 0.98)) / m, col = i === m - 1 ? RED : WHITE; b.add(hexa([P(-0.42, a, 0.075), P(-0.13, a, 0.075), P(-0.13, c, 0.075), P(-0.42, c, 0.075), P(-0.42, a, 0.035), P(-0.13, a, 0.035), P(-0.13, c, 0.035), P(-0.42, c, 0.035)], { bevel: 0.01, grain: 'y' }), 'wood.paint', { color: col, jitter: 0.04 }); }
  // canvas, pressed into the lattice between the bars
  const top = Y1 - 0.05, bot = Y1 - (Y1 - Y0 - 0.1) * cloth; const belly = (x: number, y: number): number => { const u = clamp01((x - 0.1) / (wd - 0.1)), q = ((y - Y0) / (Y1 - Y0)) * n, f = Math.abs(((q % 1) + 1) % 1 - 0.5) * 2; return 0.075 - 0.055 * Math.sin(u * PI) * (1 - f * f) + 0.02 * Math.sin(y * 1.7 + x * 3); };
  b.add(sheet(detail.name === 'low' ? 5 : 9, detail.name === 'low' ? 27 : 52, (u, v) => { const y = bot + (top - bot) * v, x = 0.1 + (wd - 0.06 - 0.03 * Math.sin(v * PI * 9) ** 2) * u; return P(x, y, belly(x, y)); }, { thick: 0.012, sway: (u, v) => [0, 0, 0.028 * u, u * (1 - v) * 0.8] }), 'canvas', { color: CANVAS, jitter: 0.03 });
  // hem rope, ties, the furled remainder
  b.add(tube([0, 0.25, 0.5, 0.75, 1].map((t) => P(wd + 0.04, bot + (top - bot) * t, 0.08)), 0.022, { around: 5, rope: true, caps: false }), 'rope');
  for (let i = 0; i < 6; i++) { const y = bot + ((top - bot) * (i + 0.5)) / 6; b.add(rope(P(wd + 0.03, y, 0.09), P(wd + 0.02, y, -0.08), 0.014), 'rope'); b.add(ring(0.045, 0.012, 8, 4).rot(PI / 2, 0, 0), 'rope', { at: P(0.12, y, 0.11) }); }
  if (cloth < 0.95) { b.add(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => P(0.14 + (wd - 0.16) * t, bot - 0.06 - 0.05 * Math.sin(t * PI), 0.11)), (t) => 0.1 + 0.02 * Math.sin(t * 19), { around: 8, map: 'tri', seg: 16 }), 'canvas', { color: '#dcc79c' }); for (const t of [0.15, 0.5, 0.85]) b.add(ring(0.125, 0.014, 10, 4).rot(0, 0, PI / 2), 'rope', { at: P(0.14 + (wd - 0.16) * t, bot - 0.09, 0.11) }); }
  // embroidery: bands that lie on the canvas and move with it. u, v as on the canvas
  const on = (x: number, y: number, lift: number): V3 => P(x, y, belly(x, y) + lift), free = (x: number, y: number): [number, number, number, number] => { const u = clamp01((x - 0.1) / (wd - 0.1)); return [0, 0, 0.028 * u, u * (1 - clamp01((y - bot) / (top - bot))) * 0.8]; };
  const patchwork = (nu: number, nv: number, f: (u: number, v: number) => V2, lift: number, color: string): void => { b.add(sheet(detail.name === 'low' ? Math.max(1, nu >> 1) : nu, detail.name === 'low' && nv > 20 ? nv >> 1 : nv, (u, v) => { const [x, y] = f(u, v); return on(x, y, lift); }, { thick: 0.006, sway: (u, v) => free(...f(u, v)) }), 'silk', { color, jitter: 0.02 }); }; const x1 = wd - 0.12, h = top - bot, rhomb = (x: number, y: number, rx: number, ry: number, lift: number, color: string): void => patchwork(2, 2, (u, v) => [x + (u - v) * rx, y + (u + v - 1) * ry], lift, color);
  patchwork(2, 40, (u, v) => [x1 - 0.26 + 0.26 * u, bot + 0.03 + (h - 0.06) * v], 0.012, INDIGO); patchwork(8, 3, (u, v) => [0.14 + (x1 - 0.38) * u, top - 0.34 + 0.3 * v], 0.012, INDIGO); for (const [x, w] of [[x1 - 0.28, 0.035], [x1 - 0.005, 0.03]]) patchwork(1, 40, (u, v) => [x + w * u, bot + 0.03 + (h - 0.06) * v], 0.018, GILT); patchwork(8, 1, (u, v) => [0.14 + (x1 - 0.4) * u, top - 0.37 + 0.035 * v], 0.018, GILT);
  const m2 = Math.round(h / 0.36); for (let i = 0; i < m2; i++) rhomb(x1 - 0.13, bot + (h * (i + 0.5)) / m2, 0.062, i % 2 ? 0.07 : 0.12, 0.022, i % 2 ? '#fff0cc' : GILT); for (let i = 0; i < 3; i++) rhomb(0.3 + i * 0.25, top - 0.19, 0.085, 0.085, 0.022, i % 2 ? '#fff0cc' : GILT);
  { const x = 0.5, y = bot + h * 0.56, r = Math.min(0.62, h * 0.18); rhomb(x, y, 0.13, r * 0.5 + 0.18, 0.014, INDIGO); rhomb(x, y, 0.33, 0.13, 0.016, INDIGO); rhomb(x, y, 0.075, r * 0.5 + 0.1, 0.022, GILT); rhomb(x, y, 0.25, 0.075, 0.024, GILT); rhomb(x, y, 0.05, 0.055, 0.03, '#fff8e4'); }
}
function sails(b: Batch): void {
  const R = b.rng;
  for (const [a, z] of [[0, 0.0], [PI / 2, 0.27]] as const) b.at([0, 0, z], [0, 0, a], () => { b.add(beam([0, -SAIL_R - 0.1, 0], [0, SAIL_R + 0.1, 0], 0.27, 0.25, { up: [0, 0, 1], rng: R, bevel: 0.05 }), 'wood.tar', { color: '#3a2b20' }); for (const s of [1, -1]) { b.at([0, 0, 0.05], [0, 0, s > 0 ? 0 : PI], () => { b.add(beam([0, 0.55, 0.13], [0, 2.4, 0.13], 0.2, 0.09, { up: [0, 0, 1], rng: R }), 'wood.dark'); for (const y of [0.8, 1.5, 2.2]) b.add(box(0.33, 0.07, 0.42, { bevel: 0.012 }), 'iron', { at: [0, y, 0] }); sail(b, a === 0 && s > 0 ? 0.7 : 1); }); } });
  // canister, shaft and the brass nose
  b.add(box(0.62, 0.62, 0.72, { bevel: 0.09 }), 'iron', { at: [0, 0, 0.13] }); b.add(lathe([[0, -1.5], [0.3, -1.5], [0.3, -0.5], [0.36, -0.42], [0.36, -0.2], [0, -0.2]], 14).rot(PI / 2, 0, 0), 'wood.dark'); for (const z of [-0.5, -0.75, -1.0]) b.add(ring(0.31, 0.03, 18, 6).rot(PI / 2, 0, 0), 'iron', { at: [0, 0, z] });
  b.add(lathe([[0, 0], [0.24, 0], [0.26, 0.06], [0.16, 0.12], [0.2, 0.2], [0.17, 0.32], [0.06, 0.42], [0.05, 0.5], [0, 0.52]], 18, { bevel: 0.01 }).rot(PI / 2, 0, 0), 'brass', { at: [0, 0, 0.48] });
}

export interface Spin { angle: number; speed: number; target: number }
/** Adds the mill to the level's batch. `spin.angle` drives the sails. */
export function windmill(b: Batch, spin: Spin): void {
  b.at([MILL.x, MILL.y, MILL.z], DOOR, () => { base(b); entrance(b); gallery(b); smock(b); });
  b.at([MILL.x, MILL.y, MILL.z], MILL.face, () => {
    cap(b);
    const hub: V3 = [0, HUB + Math.sin(TILT) * HUB_OUT * 0.4, HUB_OUT]; b.node('shaft', hub, [-TILT, 0, 0], (q) => { q.node('sails', [0, 0, 0], 0, sails, (o) => { o.rotation.z = spin.angle; }); });
  });
  brake(b);
}
/** Brake lever out of the cap's left side, a rope down to a post on the terrace, a red handle at grabbing height. */
function brake(b: Batch): void {
  const p = PLACES.brake, dx = p.x - MILL.x, dz = p.z - MILL.z, a = Math.atan2(dx, dz), y = MILL.y, tip: V3 = [MILL.x + Math.sin(a) * 3.35, y + SMOCK + 0.62, MILL.z + Math.cos(a) * 3.35], P = (rr: number, yy: number): V3 => [MILL.x + Math.sin(a) * rr, y + yy, MILL.z + Math.cos(a) * rr];
  b.add(beam(P(1.2, SMOCK + 0.95), tip, 0.16, 0.2, { rng: b.rng }), 'wood.paint', { color: WHITE }); b.add(ring(0.1, 0.02, 12, 5).rot(PI / 2, 0, 0), 'iron', { at: [tip[0], tip[1] - 0.18, tip[2]], rot: a });
  b.at([p.x, y, p.z], a, () => { // the belaying post
    b.add(log(1.35, 0.13, 0.115, { rng: b.rng }), 'log.old', { at: [0, 0.6, -0.1], rot: [0, 0, PI / 2] }); b.add(ball(0.14, 12, 0.7), 'wood.paint', { at: [0, 1.3, -0.1], color: RED }); b.add(beam([-0.3, 0.82, 0.02], [0.3, 0.82, 0.02], 0.07, 0.08), 'wood.old'); for (const q of [0.76, 0.86, 0.93]) b.add(ring(0.14, 0.024, 14, 5), 'rope', { at: [0, q, -0.1] }); b.add(coil(0.26, 0.032, 3, 2), 'rope', { at: [0.5, 0.0, 0.1] });
  });
  b.anchor('brakeTop', [tip[0], tip[1] - 0.24, tip[2]]); b.anchor('brakeEnd', [p.x + Math.sin(a) * 0.02, y + 0.95, p.z + Math.cos(a) * 0.02]);
}
