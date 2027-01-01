/** What stood here first: a hall with a tiled floor and a harp of a wyrm's ribs over its gate, the face of whoever had it built (it hums), a sun of bronze let into the plain, a waymark, and the anchor of a ship that sailed the sky. */
import { rest } from '../kit/isle';
import { Batch, ball, box, convex, lathe, prism, ring, stone, tube, type V2, type V3 } from '@/kit';
import { noise2, smooth } from '@/core/math';
import { rune } from '../kit/runes';
import { cap, egg, skin, smaxd, smin, type Sdf } from '@/levels/oasis/sdf';
import { ANCHOR, COLUMNS, COMPASS, FACE, GATE, PLACES, RUIN, STONE, columnAt, fallenAt, height, local, onFloor, sand } from './land';

/** how loud the harp plays, 0..1: set by art.ts */ export const harp = { k: 0 };
const T = 6.2832, PALE = '#ecd3aa', WARM = '#dfc09c', DEEP = '#c9a084', TEAL = '#4f9c9a', INK = '#34539a', GOLD = '#e2b04a', RED = '#bf5c44';
/** a flat inlay whose upper face lies at y (it goes a little way down, so no gap shows under it) */
const inlay = (b: Batch, poly: V2[], y: number, color: string, surface = 'sandstone', jitter = 0.05): void => { b.add(prism(poly, 0.12, { bevel: 0 }), surface, { at: [0, y - 0.12, 0], color, jitter, top: 'none' }); };
const arc = (r0: number, r1: number, a0: number, a1: number, n = 3): V2[] => { const o: V2[] = []; for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; o.push([Math.sin(a) * r1, Math.cos(a) * r1]); } for (let k = n; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / n; o.push([Math.sin(a) * r0, Math.cos(a) * r0]); } return o; };

/** The sun, let into the hard plain in bronze and stone, a third of it under the sand. Quiet colours: a hundred feet run over it. Its signs wake at night. */
export function sunDisc(b: Batch): void {
  const y = height(COMPASS.x, COMPASS.z) + 0.045, R = COMPASS.r, gone = (x: number, z: number): boolean => noise2(x * 0.42 + 3.1, z * 0.42 + 8.4) + 0.10 * noise2(x * 2.1, z * 2.1) > 0.70, M = 'copper', BR = '#c58a50', BR2 = '#b27848', LI = '#dfae6c', PAT = '#9fae90';
  b.at([COMPASS.x, y, COMPASS.z], 0, () => {
    // the rim: bronze plates with a sign in every second one
    for (let k = 0; k < 24; k++) { const a = (k / 24) * T, m = a + T / 48; if (gone(Math.sin(m) * R, Math.cos(m) * R)) continue; inlay(b, arc(R - 0.95, R - 0.02, a + 0.010, a + T / 24 - 0.010, 2), 0, k % 2 ? BR : k % 3 ? BR2 : PAT, M); if (k % 2) b.at([Math.sin(m) * (R - 0.48), 0.012, Math.cos(m) * (R - 0.48)], [-Math.PI / 2, 0, 0], () => b.at([0, 0, 0], [0, 0, m + Math.PI], () => rune(b, k >> 1, 0.58, { surface: 'glow', color: '#ffd27a', w: 0.15, deep: 0.03 }))); }
    for (let k = 0; k < 36; k++) { const a = (k / 36) * T, m = a + T / 72; if (gone(Math.sin(m) * R * 0.8, Math.cos(m) * R * 0.8)) continue; inlay(b, arc(R - 1.22, R - 1.02, a + 0.006, a + T / 36 - 0.006, 1), 0.002, '#ecd6b0'); }
    // sixteen rays, straight and waved by turns, each with a light and a dark side
    const S = [1.32, 1.35, 1.3, R - 1.4]; for (let k = 0; k < 16; k++) { const a = (k / 16) * T, L = k % 2 ? R - 1.95 : S[3], w = k % 2 ? 0.20 : 0.30; for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const t0 = q / 3, t1 = (q + 1) / 3, ra = S[0] + (L - S[0]) * t0, rb = S[0] + (L - S[0]) * t1, wob = (t: number): number => (k % 2 ? 0.16 * Math.sin(t * 6.28) : 0), P = (r: number, o: number, t: number): V2 => [Math.sin(a) * r + Math.cos(a) * (o * s + wob(t)), Math.cos(a) * r - Math.sin(a) * (o * s + wob(t))], c = P((ra + rb) / 2, w * 0.5, t0); if (gone(c[0], c[1])) continue; inlay(b, q === 2 ? [P(ra, 0, t0), P(rb, 0, t1), P(ra, w * (1 - t0) + 0.012, t0)] : [P(ra, 0, t0), P(rb, 0, t1), P(rb, w * (1 - t1) + 0.012, t1), P(ra, w * (1 - t0) + 0.012, t0)], 0.004, s > 0 ? BR : LI, M); } }
    // and its face, that looks straight up
    inlay(b, arc(0, 1.18, 0, T * 0.9999, 28).slice(0, 28), 0.006, '#d39c5a', M); for (let k = 0; k < 28; k++) inlay(b, arc(1.08, 1.24, (k / 28) * T, ((k + 1) / 28) * T, 1), 0.012, BR2, M); for (const s of [-1, 1]) { inlay(b, arc(0.16, 0.28, 1.2, 5.1, 5).map(([x, z]): V2 => [x + s * 0.42, z - 0.22]), 0.02, '#8f5c3c', M, 0); } inlay(b, arc(0.52, 0.64, -0.95, 0.95, 8), 0.02, '#8f5c3c', M, 0); inlay(b, [[-0.06, -0.15], [0.06, -0.15], [0.14, 0.22], [-0.14, 0.22]], 0.02, '#b27848', M, 0);
  });
}

export function hall(b: Batch): void {
  const R = b.rng, S = 1.5625, nu = 16, nv = 11, F = (u: number, v: number): V2 => local(RUIN, u, v), sr = local({ x: 0, z: 0, rot: -RUIN.rot }, PLACES.ruin[0] - RUIN.x, PLACES.ruin[1] - RUIN.z);
  b.at([RUIN.x, RUIN.y, RUIN.z], RUIN.rot, () => {
    // the floor: two close tones, a glazed border, a ring where something used to stand
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = (i + 0.5) * S - RUIN.hx, v = (j + 0.5) * S - RUIN.hz, [x, z] = F(u, v), over = sand(x, z) - RUIN.y; if (over > 0.42) continue; const e = Math.min(i, j, nu - 1 - i, nv - 1 - j), loose = e < 2 && R.chance(0.06);
      const c = e === 1 ? ((i + j) % 2 ? TEAL : '#efdcb6') : e === 0 ? WARM : (i + j) % 2 ? '#ead0a6' : '#e2c094'; b.add(box(S - 0.05, 0.3, S - 0.05, { bevel: 0.02, skip: ['-y'] }), e === 1 && (i + j) % 2 ? 'terracotta.glazed' : 'sandstone', { at: [u, -0.15 - (loose ? 0.05 : 0), v], rot: loose ? [R.range(-0.05, 0.05), R.range(-0.06, 0.06), R.range(-0.05, 0.05)] : 0, color: c, jitter: 0.05, top: 'none' }); if (e === 1 && !((i + j) % 2) && over < 0.1) b.add(prism([[0, -0.42], [0.42, 0], [0, 0.42], [-0.42, 0]], 0.1, { bevel: 0 }), 'terracotta.glazed', { at: [u, -0.088, v], color: INK, top: 'none' }); }
    b.at([sr[0], 0, sr[1]], () => { for (let k = 0; k < 32; k++) if (!R.chance(0.08)) inlay(b, arc(3.62, 4.02, (k / 32) * T + 0.012, ((k + 1) / 32) * T - 0.012, 1), 0.014, k % 4 === 0 ? INK : k % 2 ? TEAL : '#f2e2c0', 'terracotta.glazed'); });
    // the step round it, where the wind keeps it clean
    for (const [u, v, w, d] of [[-7.8, RUIN.hz + 0.5, 9, 1.0], [2.2, RUIN.hz + 0.5, 9.2, 1.0], [9.8, RUIN.hz + 0.5, 5.2, 1.0], [RUIN.hx + 0.45, 3.4, 0.9, 8.6], [RUIN.hx + 0.45, -4.4, 0.9, 6.4]]) b.add(box(w, 0.7, d, { bevel: 0.06, wobble: 0.03, rng: R }), 'sandstone', { at: [u, -0.53, v], rot: [0, R.range(-0.01, 0.01), R.range(-0.012, 0.012)], color: DEEP, jitter: 0.06 });
  });
  COLUMNS.forEach(([, , h, broken], i) => { const [x, z] = columnAt(i); b.at([x, RUIN.y, z], RUIN.rot + (i * 0.7) % 1, () => column(b, h, 0.62, broken)); });
  // the way in, with half its lintel
  b.at([RUIN.x, RUIN.y, RUIN.z], RUIN.rot, () => {
    for (const s of [-1, 1]) b.at([GATE.u + s * GATE.half, 0, GATE.v], () => { b.add(box(1.7, 0.5, 1.7, { bevel: 0.06 }), 'sandstone', { at: [0, 0.25, 0], color: DEEP }); for (let k = 0; k < 5; k++) b.add(box(1.24 - k * 0.03, 0.98, 1.24 - k * 0.03, { bevel: 0.045, wobble: 0.02, rng: R }), 'sandstone', { at: [0, 0.99 + k * 0.98, 0], rot: R.range(-0.02, 0.02), color: k % 2 ? PALE : WARM, jitter: 0.05 }); for (const [y, c] of [[2.0, TEAL], [3.95, INK]] as const) b.add(box(1.30, 0.2, 1.30, { bevel: 0 }), 'terracotta.glazed', { at: [0, y, 0], color: c }); b.add(box(1.75, 0.34, 1.75, { bevel: 0.07 }), 'sandstone', { at: [0, 5.56, 0], color: DEEP }); });
    const lint = (u0: number, u1: number, y: number, rot: number): void => { b.add(box(u1 - u0, 0.9, 1.36, { bevel: 0.07, wobble: 0.03, rng: R }), 'sandstone', { at: [(u0 + u1) / 2, y, GATE.v], rot: [0, 0, rot], color: PALE }); }; lint(-3.8, 0.5, 6.18, 0.0); lint(1.5, 3.7, 6.14, -0.05);
    // a winged lamp over the door: the only thing that still shines
    b.at([-1.15, 6.2, GATE.v + 0.72], () => { b.add(ball(0.30, 12), 'brass.polished'); b.add(ring(0.44, 0.05, 18, 6).rot(Math.PI / 2, 0, 0), 'brass.polished'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(box(1.5 - k * 0.24, 0.13, 0.08, { bevel: 0.02 }), 'brass', { at: [s * (1.22 - k * 0.12), 0.22 - k * 0.15, 0], rot: [0, 0, s * (0.10 - k * 0.05)], color: k % 2 ? GOLD : '#d39a3e' }); });
  });
  // the harp: two ribs of the wyrm, set up over the gate by people who knew what they were doing. The wind plays it; when it plays by itself, run
  b.at([RUIN.x, RUIN.y, RUIN.z + 0], RUIN.rot, () => {
    const rib = (s: number, t: number): V3 => [s * (GATE.half + 0.95) * Math.max(0, Math.cos(t * 1.5708)) ** 0.62 + (s > 0 ? 0.3 * t : -0.2 * t), 5.2 + 6.6 * Math.sin(t * 1.5708) ** 0.9, GATE.v - 0.25]; for (const s of [-1, 1]) b.add(tube(Array.from({ length: 10 }, (_, k) => rib(s, k / 9)), (t) => 0.42 - 0.24 * t, { around: 9, seg: 22 }), 'bone', { color: '#f6e9cc', jitter: 0.03 }); b.add(ball(0.42, 12), 'gold', { at: [0.05, 11.75, GATE.v - 0.25], color: GOLD }); b.add(lathe([[0, 0], [0.16, 0.1], [0, 1.0]], 8), 'gold', { at: [0.05, 12.0, GATE.v - 0.25], color: GOLD });
    b.node('strings', [0, 0, GATE.v - 0.25], 0, (q) => { for (let k = 0; k < 9; k++) { const x = -2.7 + k * 0.68 + (k === 4 ? 0.02 : 0), u = Math.min(1, Math.abs(x - 0.05) / (GATE.half + 0.95)), t = Math.acos(Math.min(1, u ** (1 / 0.62))) / 1.5708, y1 = 5.2 + 6.6 * Math.sin(t * 1.5708) ** 0.9; q.add(box(0.07, y1 - 6.75, 0.07, { bevel: 0 }), 'glow.always', { at: [x, (y1 + 6.75) / 2, 0], color: k % 2 ? '#8ff4e6' : '#ffe9a8', top: 'none' }); } }, (o, t) => { const k = harp.k; o.position.x = rest(o).x + (0.012 + 0.07 * k) * Math.sin(t * 46) * (0.4 + 0.6 * Math.sin(t * 3.1) ** 2); o.scale.z = 1 + 1.2 * k; });
    b.light([0, 8.2, GATE.v + 1.6], { color: '#8ff4e6', intensity: 10, radius: 9, night: 1, priority: 1 });
  });
  // one that has lain down
  const f = fallenAt(0), y = height(f.x, f.z); b.at([f.x, y, f.z], f.rot, () => { for (let k = 0; k < 5; k++) b.add(drum(0.62 - k * 0.012, 1.18, k), 'sandstone', { at: [-2.55 + k * 1.26 + (k > 2 ? 0.16 : 0), 0.42 + 0.02 * k, (k > 2 ? 0.16 : 0) + 0.03 * k], rot: [0.3 * k, 0.05 * (k - 2), -Math.PI / 2], color: k % 2 ? PALE : WARM }); });
  for (let k = 0; k < 16; k++) { const s = k % 4, t = R.range(-1, 1), [x, z] = F(s < 2 ? t * 13.5 : (s === 2 ? -1 : 1) * R.range(13.2, 15), s < 2 ? (s ? -1 : 1) * R.range(9.6, 11) : t * 8), q = R.range(0.4, 0.95); if (Math.hypot(x - 4, z + 30) < 3 || onFloor(x, z).d < 0.6) continue; b.add(stone(q, q * 0.75, q * 0.9, { rng: R, round: 0.12, cuts: 5 }), 'sandstone', { at: [x, height(x, z) + q * 0.18, z], rot: [R.range(-0.4, 0.4), R.next() * 6, R.range(-0.4, 0.4)], color: R.pick([PALE, WARM, DEEP]) }); }
  b.light([RUIN.x, RUIN.y + 4.2, RUIN.z - 5.4], { color: '#7ce8dc', intensity: 9, radius: 9, night: 1, flicker: 0.05, priority: 1 });
}
const drum = (r: number, h: number, k: number): ReturnType<typeof lathe> => lathe([[0, 0], [r, 0], [r, h], [0, h]], 18, { bevel: 0.05, shape: (a) => 1 - 0.045 * Math.abs(Math.cos(a * 5 + k)) });
/** reed column with painted belts; broken 0..1 loses its upper part */
function column(b: Batch, h: number, r: number, broken: number): void {
  const R = b.rng, S = 'sandstone', H = broken ? h : h - 0.95, n = Math.max(1, Math.round(H / 1.1)), s = (H - 0.4) / n; b.add(lathe([[0, 0], [r * 1.5, 0], [r * 1.5, 0.22], [r * 1.12, 0.4], [0, 0.4]], 18), S, { color: DEEP });
  for (let k = 0; k < n; k++) { const last = broken && k === n - 1, rr = r * (1 - 0.05 * k * (1.1 / Math.max(1, s))); const g = drum(rr, s - 0.02, 0); if (last) g.warp((p) => { if (p[1] > s * 0.4) p[1] -= p[0] * 0.8 + 0.25 * Math.sin(p[2] * 6) * s; }).smooth(40); b.add(g, S, { at: [R.range(-0.02, 0.02), 0.4 + k * s, R.range(-0.02, 0.02)], rot: R.range(-0.05, 0.05), color: k % 2 ? PALE : WARM, jitter: 0.05 }); }
  if (h > 2 && !(broken > 0.6)) for (const [t, c] of [[0.62, RED], [0.70, GOLD], [0.78, TEAL]] as const) if (0.4 + t * H < H * (broken ? 0.75 : 1)) b.add(lathe([[r * 0.9, 0], [r * 1.03, 0], [r * 1.03, 0.22], [r * 0.9, 0.22]], 18, { bevel: 0.02 }), 'terracotta.glazed', { at: [0, 0.4 + t * (H - 0.4), 0], color: c });
  if (!broken) { b.add(lathe([[0, 0], [r * 0.86, 0], [r * 0.95, 0.18], [r * 1.7, 0.62], [r * 1.72, 0.70], [0, 0.70]], 18, { shape: (a, t) => 1 + 0.07 * t * Math.cos(a * 8) }), S, { at: [0, H - 0.02, 0], color: '#d8a468' }); b.add(box(r * 2.5, 0.3, r * 2.5, { bevel: 0.05 }), S, { at: [0, h - 0.12, 0], color: DEEP }); }
  else if (h > 2.6) for (let k = 0; k < 3; k++) { const a = R.next() * T, d = r * R.range(2, 3), q = R.range(0.3, 0.5); b.add(stone(q, q * 0.7, q, { rng: R, round: 0.15, cuts: 5 }), S, { at: [Math.cos(a) * d, q * 0.2, Math.sin(a) * d], rot: R.next() * 6, color: WARM }); }
}

/** Whoever had it built, up to the chin in sand and not the least put out. It hums, low, and the notes can be seen. */
export function face(b: Batch): void {
  const f: Sdf = (x0, y, z) => { const x = Math.abs(x0); let d = egg(x, y, z, [0, 1.35, -0.1], [1.42, 1.95, 1.38]); d = smin(d, egg(x, y, z, [0.0, 0.42, 0.55], [0.78, 0.62, 0.72]), 0.5);                                // skull, chin
    d = smin(d, egg(x, y, z, [0.66, 1.02, 0.78], [0.52, 0.46, 0.42]), 0.35); d = smin(d, cap(x, y, z, [0, 2.12, 1.10], [0, 1.18, 1.52], 0.15, 0.25), 0.16); d = smin(d, egg(x, y, z, [0.17, 1.14, 1.38], [0.17, 0.14, 0.17]), 0.10);       // cheeks, nose
    d = smin(d, cap(x, y, z, [0.18, 2.14, 1.14], [0.98, 2.02, 0.76], 0.13, 0.08), 0.12); d = smaxd(d, -egg(x, y, z, [0.62, 1.70, 1.22], [0.40, 0.22, 0.26]), 0.14); d = smin(d, egg(x, y, z, [0.60, 1.66, 0.94], [0.33, 0.17, 0.20]), 0.05);   // brows, sockets, closed lids
    d = smin(d, cap(x, y, z, [0, 0.80, 1.32], [0.40, 0.88, 1.10], 0.115, 0.05), 0.06); d = smin(d, cap(x, y, z, [0, 0.64, 1.28], [0.32, 0.74, 1.12], 0.105, 0.05), 0.06); d = smin(d, egg(x, y, z, [1.42, 1.46, -0.05], [0.16, 0.42, 0.26]), 0.08); return d; };
  b.at([FACE.x, height(FACE.x, FACE.z) - 0.62, FACE.z], [-0.20, FACE.rot, 0.10], () => {
    b.add(skin(f, [-1.75, -0.2, -1.6], [1.75, 3.35, 1.85], 0.105), 'sandstone', { color: '#e6bd92', jitter: 0 });
    // the headcloth: painted stripes, chipped
    for (let k = 0; k < 9; k++) { const y = 2.42 + (k < 3 ? k * 0.30 : 0), t = k / 8; void y; const a0 = -2.35 + t * 4.7 - 0.27, a1 = a0 + 0.50; b.add(lathe([[1.30, 1.9], [1.52, 2.2], [1.46, 2.75], [1.08, 3.22], [0.5, 3.45], [0, 3.5]], 6, { bevel: 0, shape: () => 1 }).warp((p) => { const q = Math.atan2(p[0], p[2]), r = Math.hypot(p[0], p[2]), n = Math.PI + a0 + ((q + Math.PI) / T) * (a1 - a0); p[0] = Math.sin(n) * r; p[2] = Math.cos(n) * r * 0.98 - 0.12; }), k % 2 ? 'terracotta.glazed' : 'sandstone', { color: k % 2 ? INK : '#efd19a', jitter: 0.03 }); }
    b.add(ring(1.44, 0.13, 26, 7).rot(0.06, 0, 0), 'brass', { at: [0, 2.32, -0.10], color: GOLD }); b.at([0, 2.40, 1.36], () => { b.add(tube([[0, -0.1, 0], [0, 0.25, 0.14], [0, 0.5, 0.05], [0, 0.62, 0.22]], (t) => 0.12 - 0.04 * t, { around: 7 }), 'brass.polished'); b.add(ball(0.13, 9), 'brass.polished', { at: [0, 0.64, 0.24] }); });
  });
  for (let i = 0; i < 3; i++) b.node('note' + i, [FACE.x + Math.sin(FACE.rot) * 2.2, height(FACE.x, FACE.z) + 0.9, FACE.z + Math.cos(FACE.rot) * 2.2], [-0.35, 0, 0], (q) => rune(q, [3, 1, 8][i], 0.72, { color: '#9ff2ea', w: 0.17, deep: 0.05 }), (o, t) => { const u = (t * 0.13 + i / 3) % 1, k = Math.sin(u * Math.PI); o.position.set(FACE.x + Math.sin(FACE.rot) * 2.2 + 0.5 * Math.sin(t * 0.9 + i * 2) + u * 1.1, height(FACE.x, FACE.z) + 0.8 + u * 3.6, FACE.z + Math.cos(FACE.rot) * 2.2); o.scale.setScalar(Math.max(0.001, k)); o.rotation.z = 0.25 * Math.sin(t * 1.3 + i); });
}

/** A needle of stone with the road written on it; its tip still catches the light before anything else does. */
export function waymark(b: Batch): void {
  b.at([STONE.x, height(STONE.x, STONE.z), STONE.z], [0.04, 0.35, -0.07], () => {
    b.add(box(2.1, 0.7, 2.1, { bevel: 0.08 }), 'sandstone', { at: [0, 0.1, 0], color: DEEP }); const q = (w: number, y: number): V3[] => [[-w, y, w], [w, y, w], [w, y, -w], [-w, y, -w]];
    const v = [...q(0.66, 0.4), ...q(0.46, 5.4), [0, 6.35, 0] as V3]; b.add(convex(v.slice(0, 8), [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], { grain: 'y' }), 'sandstone', { color: PALE }); b.add(convex([...q(0.49, 5.36), [0, 6.35, 0]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], {}), 'brass.polished');
    // four signs down the front: water, bones, tent, star
    const w = (y: number): number => 0.66 - ((y - 0.4) / 5) * 0.2 + 0.012; for (const [k, y] of [4.6, 3.75, 2.9, 2.05].entries()) for (const side of [0, 1]) b.at([0, 0, 0], side * (Math.PI / 2) * -1, () => b.at([0, y, w(y)], [-0.04, 0, 0], () => { const S = 'terracotta.glazed'; if (k === 0) b.add(box(0.5, 0.09, 0.05), S, { at: [0, 0.16, 0], color: INK }), b.add(box(0.5, 0.09, 0.05), S, { at: [0, 0, 0], color: TEAL }), b.add(box(0.5, 0.09, 0.05), S, { at: [0, -0.16, 0], color: INK }); if (k === 1) { b.add(ring(0.2, 0.05, 14, 5, Math.PI).rot(Math.PI / 2, 0, 0), S, { color: RED }); b.add(box(0.09, 0.34, 0.05), S, { at: [0, -0.08, 0], color: RED }); } if (k === 2) for (const s of [-1, 1]) b.add(box(0.1, 0.5, 0.05), S, { at: [s * 0.13, 0, 0], rot: [0, 0, s * 0.5], color: GOLD }); if (k === 3) for (let i = 0; i < 4; i++) b.add(box(0.07, 0.46, 0.05), S, { rot: [0, 0, (i / 4) * Math.PI], at: [0, 0, 0.004 * i], color: INK }); }));
  });
}

/** Dropped from a ship that sailed over this place when it was sea, or sky: the anchor, a good deal of its chain, and a shell nobody has collected. */
export function anchor(b: Batch): void {
  const y = height(ANCHOR.x, ANCHOR.z), S = 'iron.rusty', C = '#b0654a'; b.at([ANCHOR.x, y - 0.35, ANCHOR.z], [-0.42, 0.5, 0.40], () => {
    b.add(tube([[0, 0, 0], [0, 4.6, 0]], (t) => 0.30 - 0.09 * t, { around: 9 }), S, { color: C }); b.add(tube(Array.from({ length: 13 }, (_, k): V3 => { const a = -1.25 + (2.5 * k) / 12; return [Math.sin(a) * 1.95, 1.55 - Math.cos(a) * 1.55, 0]; }), (t) => 0.30 - 0.12 * Math.abs(t * 2 - 1), { around: 9, seg: 20 }), S, { color: C });
    for (const s of [-1, 1]) b.add(convex([[s * 1.45, 0.72, 0.3], [s * 1.45, 0.72, -0.3], [s * 2.3, 1.05, 0], [s * 1.86, 2.0, 0], [s * 1.35, 1.35, 0]], [[0, 2, 3, 4], [1, 4, 3, 2], [0, 1, 2], [0, 4, 1]].map((q) => (s > 0 ? q : [...q].reverse()))), S, { color: C }); b.add(tube([[0, 4.0, -1.3], [0, 4.05, 1.3]], 0.17, { around: 8 }), 'wood.old', { color: '#9a7350' }); for (const z of [-0.55, 0.55]) b.add(ring(0.20, 0.045, 12, 5).rot(Math.PI / 2, 0, 0), S, { at: [0, 4.02, z], color: C }); b.add(ring(0.46, 0.09, 20, 7).rot(Math.PI / 2, 0.4, 0), S, { at: [0, 5.0, 0], color: C });
  });
  // links coming up out of the sand and going down again
  const line: V2[] = [[ANCHOR.x + 1.4, ANCHOR.z - 2.4], [ANCHOR.x + 3.0, ANCHOR.z - 3.6], [ANCHOR.x + 4.9, ANCHOR.z - 3.4], [ANCHOR.x + 6.6, ANCHOR.z - 2.0], [ANCHOR.x + 7.8, ANCHOR.z + 0.2]]; for (let k = 0; k < 15; k++) { const t = (k / 15) * 4, i = Math.min(3, Math.floor(t)), f = t - i, x = line[i][0] + (line[i + 1][0] - line[i][0]) * f, z = line[i][1] + (line[i + 1][1] - line[i][1]) * f, a = Math.atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), up = 0.05 + 0.16 * Math.sin(k * 0.9); if (up < -0.06) continue; b.add(ring(0.24, 0.07, 14, 6).scale(0.75, 1, 1.35), S, { at: [x, height(x, z) + up, z], rot: [k % 2 ? 0.25 : 0, a, k % 2 ? 1.35 : 0.1], color: C }); }
  // a nautilus, large as a wheel
  const nx = ANCHOR.x - 2.6, nz = ANCHOR.z + 5.6; b.at([nx, height(nx, nz) + 0.28, nz], [0.5, 0.9, 0.5], () => { const P: V3[] = [], n = 46; for (let k = 0; k <= n; k++) { const a = (k / n) * T * 2.1, r = 0.10 * Math.exp(0.175 * a); P.push([Math.sin(a) * r, Math.cos(a) * r, 0]); } b.add(tube(P, (t) => 0.05 + 0.36 * t * t, { around: 10, seg: 60 }).paint((x, y2) => { const a = Math.atan2(x, y2) + Math.hypot(x, y2) * 2.2; return Math.sin(a * 9) > 0.35 ? [0.80, 0.52, 0.42] : [1, 1, 1]; }), 'ceramic', { color: '#f3dfc2' }); });
}
/** Flat stones in the sand round a place where one wants to stand still. */
export function flags(b: Batch, x0: number, z0: number, r: number, n: number, color = WARM): void {
  const R = b.rng; for (let k = 0; k < n; k++) { const a = (k / n) * T + R.range(-0.06, 0.06), q = r + R.range(-0.12, 0.3), w = R.range(0.7, 1.05), x = x0 + Math.sin(a) * q, z = z0 + Math.cos(a) * q; if (R.chance(0.14)) continue; b.add(stone(w, 0.3, w * 0.72, { rng: R, round: 0.12, cuts: 4 }), 'sandstone', { at: [x, height(x, z) - 0.06, z], rot: [R.range(-0.05, 0.05), a, R.range(-0.05, 0.05)], color, jitter: 0.08, top: 'none' }); } void smooth;
}
