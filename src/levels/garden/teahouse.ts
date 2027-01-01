/**
 * The tea house: two storeys, cedar posts on stones, juraku plaster, paper doors lit from within, a veranda for the cat,
 * and upstairs one round window. Origin: middle of the ground floor on the terrace, front along +Z.
 */
import * as THREE from 'three';
import { Geo, beam, box, cyl, extrude, lathe, log, plank, prism, ring, rope, rrect, sheet, stone, sweep, tube, type Batch, type V2, type V3 } from '@/kit';
import { CEDAR, CEDAR_DARK, gableZ, irimoya, skirt } from './kawara';

export const JURAKU = '#dcc79c', JURAKU_UP = '#ece0c4', PAPER = '#ffecc9';
const FLOOR = 0.62, HEAD = 2.42, EAVE = 2.68;
/** the round window, in the house's own frame: the Hearth floats in front of it */
export const MARUMADO = { x: -1.3, y: 5.32, z: 2.42, r: 0.86 };
const PLAN = { x0: -4.3, x1: 4.3, z0: -2.9, z1: 2.9, vx: -5.65, vz: 4.25, up: { cx: -0.5, cz: 0.45, hx: 2.5, hz: 1.9 }, bay: { x0: 0.95, x1: 4.3, z: 4.32 } };

const post = (b: Batch, x: number, z: number, y0: number, y1: number, s = 0.17): void => { b.add(box(s, y1 - y0, s, { grain: 'y', bevel: 0.018 }), 'wood', { at: [x, (y0 + y1) / 2, z], color: CEDAR }); };
const rail = (b: Batch, a: V3, c: V3, w = 0.12, h = 0.12): void => { b.add(beam(a, c, w, h, { bevel: 0.012 }), 'wood', { color: CEDAR }); };
/** a field of plaster between posts; a → c along the floor plan, y0..y1 */
const field = (b: Batch, a: V2, c: V2, y0: number, y1: number, color = JURAKU, surf = 'plaster'): void => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); b.add(box(l, y1 - y0, 0.09, { bevel: 0.004 }), surf, { at: [(a[0] + c[0]) / 2, (y0 + y1) / 2, (a[1] + c[1]) / 2], rot: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), color, jitter: 0.02 }); };

/** One paper door. Origin bottom centre, faces +Z. Light falls off toward the top; `shadow` = what stands behind it. */
function shoji(b: Batch, w: number, h: number, o: { cols?: number; rows?: number; skirt?: number; lit?: number; shadow?: 'kettle' | 'branch' | 'guest'; tall?: boolean } = {}): void {
  const f = 0.055, sk = o.skirt ?? 0.32, H = h - sk, lit = o.lit ?? 1, W = (x: number, y: number, ww: number, hh: number, d = 0.035): void => { b.add(box(ww, hh, d, { bevel: 0.005 }), 'wood.light', { at: [x, y, 0], color: '#c79a66', jitter: 0.04 }); };
  b.add(sheet(6, 8, (u, v) => [(u - 0.5) * (w - f), sk + v * H, -0.012]).paint((x, y) => { const k = lit * (0.62 + 0.55 * Math.exp(-((x * 0.8) ** 2) - ((y - sk - H * 0.36) * 0.95) ** 2)); return [k, k * 0.985, k * 0.94]; }), 'glow.paper', { color: PAPER, jitter: 0.03, aligned: true });
  if (sk > 0.05) b.add(box(w - f, sk, 0.025, { grain: 'x' }), 'wood', { at: [0, sk / 2, -0.004], color: '#a67a4c' });
  for (const s of [-1, 1]) W(s * (w / 2 - f / 2), h / 2, f, h, 0.05); W(0, f / 2, w, f, 0.05); W(0, h - f / 2, w, f, 0.05); if (sk > 0.05) W(0, sk, w, f, 0.05);
  const c = o.cols ?? 3, r = o.rows ?? 5; for (let i = 1; i < c; i++) W(-w / 2 + (w * i) / c, sk + H / 2, 0.017, H, 0.022); for (let i = 1; i < r; i++) W(0, sk + (H * i) / r, w - f, 0.017, 0.02);
  const ink = (g: Geo, at: V3): void => { b.add(g, 'glow.paper', { at, color: '#7a4a22', jitter: 0, aligned: true }); };
  if (o.shadow === 'kettle') { ink(extrude([[-0.17, 0], [0.17, 0], [0.21, 0.1], [0.17, 0.22], [0.06, 0.27], [-0.06, 0.27], [-0.17, 0.22], [-0.21, 0.1]], 0.004, { bevel: 0 }), [0.02, sk + 0.06, -0.006]); ink(ring(0.15, 0.012, 14, 4, Math.PI).rot(Math.PI / 2, 0, Math.PI / 2).rot(0, 0, Math.PI / 2), [0.02, sk + 0.3, -0.006]); ink(extrude([[0.17, 0.1], [0.32, 0.24], [0.29, 0.25], [0.16, 0.18]], 0.004, { bevel: 0 }), [0.02, sk + 0.06, -0.006]); }
  if (o.shadow === 'branch') { const P: V3[] = [[-0.12, 0, 0], [-0.05, 0.35, 0], [0.12, 0.62, 0], [0.1, 0.95, 0], [0.26, 1.2, 0]]; ink(tube(P, (t) => 0.014 * (1.1 - t), { around: 4 }), [0, sk + 0.05, -0.008]); ink(tube([[0.1, 0.58, 0], [-0.1, 0.8, 0], [-0.2, 1.02, 0]], 0.007, { around: 4 }), [0, sk + 0.05, -0.008]); for (const [x, y, s] of [[-0.05, 0.42, 1], [0.12, 0.6, 1.2], [0.02, 0.7, 0.8], [0.1, 0.92, 1], [0.2, 1.08, 1.2], [0.27, 1.2, 0.8], [-0.12, 0.84, 1], [-0.2, 1.02, 1.1]]) ink(cyl(0.036 * s, 0.036 * s, 0.004, 7, { bevel: 0 }).rot(Math.PI / 2, 0, 0), [x, sk + 0.05 + y, -0.007]); ink(extrude([[-0.08, 0], [0.08, 0], [0.11, 0.12], [0.05, 0.2], [-0.05, 0.2], [-0.11, 0.12]], 0.004, { bevel: 0 }), [-0.12, sk + 0.02, -0.006]); }
  if (o.shadow === 'guest') ink(extrude([[-0.34, 0], [0.36, 0], [0.33, 0.12], [0.2, 0.24], [0.17, 0.44], [0.07, 0.52], [0.1, 0.6], [0.09, 0.7], [0.12, 0.76], [0.07, 0.82], [0, 0.82], [-0.07, 0.74], [-0.06, 0.6], [-0.03, 0.52], [-0.16, 0.42], [-0.22, 0.2]], 0.004, { bevel: 0, smooth: 50 }), [0.05, sk + 0.01, -0.006]);
}
/** vertical lattice window over glowing paper. Origin = middle, faces +Z */
function lattice(b: Batch, w: number, h: number, lit = 1): void { b.add(sheet(4, 4, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, -0.03]).paint((x, y) => { const k = lit * (0.7 + 0.4 * Math.exp(-(x * x) * 2 - y * y * 3)); return [k, k, k * 0.95]; }), 'glow.paper', { color: PAPER }); const n = Math.round(w / 0.2); for (let i = 0; i <= n; i++) b.add(box(0.055, h, 0.05, { bevel: 0.01 }), 'wood', { at: [(i / n - 0.5) * w, 0, 0.01], color: CEDAR_DARK }); for (const y of [-0.3, 0.3]) b.add(box(w, 0.03, 0.03, { bevel: 0.005 }), 'wood', { at: [0, y * h, 0.0], color: CEDAR_DARK }); for (const s of [-1, 1]) { b.add(box(w + 0.16, 0.07, 0.11, { bevel: 0.012 }), 'wood', { at: [0, s * (h / 2 + 0.03), 0], color: CEDAR }); b.add(box(0.07, h + 0.1, 0.11, { bevel: 0.012 }), 'wood', { at: [s * (w / 2 + 0.035), 0, 0], color: CEDAR }); } }

function veranda(b: Batch): void {
  const P = PLAN, R = b.rng, stoneFoot = (x: number, z: number): void => { b.add(stone(0.4, 0.22, 0.36, { rng: R, round: 0.7, rough: 0.05, detail: 3 }), 'granite', { at: [x, 0.04, z], rot: R.next() * 6, color: '#aeabad' }); };
  // boards run along the edge; the corner is mitred the easy way: the front run goes through
  const run = (x0: number, x1: number, z0: number, z1: number, along: 'x' | 'z'): void => { const n = Math.round((along === 'x' ? z1 - z0 : x1 - x0) / 0.34); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = (along === 'x' ? z1 - z0 : x1 - x0) / n - 0.012; const L = along === 'x' ? x1 - x0 : z1 - z0, cut = along === 'x' ? 0.35 + R.next() * 0.3 : 1; for (const [a, c] of cut < 1 ? [[0, cut], [cut, 1]] : [[0, 1]]) { const l = L * (c - a) - 0.01, m = L * ((a + c) / 2 - 0.5); b.add(plank(l, w, 0.05, { bevel: 0.01, rng: R }), 'wood.varnish', { at: along === 'x' ? [(x0 + x1) / 2 + m, FLOOR - 0.025, z0 + t * (z1 - z0)] : [x0 + t * (x1 - x0), FLOOR - 0.025, (z0 + z1) / 2 + m], rot: along === 'x' ? 0 : Math.PI / 2, color: '#a8794c', jitter: 0.09 }); } } };
  run(P.vx, P.bay.x0 - 0.05, P.z1, P.vz, 'x'); run(P.vx, P.x0, P.z0, P.z1, 'z');
  rail(b, [P.vx - 0.02, FLOOR - 0.13, P.vz - 0.05], [P.bay.x0, FLOOR - 0.13, P.vz - 0.05], 0.1, 0.17); rail(b, [P.vx + 0.05, FLOOR - 0.13, P.z0], [P.vx + 0.05, FLOOR - 0.13, P.vz], 0.1, 0.17);
  for (const x of [P.vx + 0.09, -4.15, -2.45, -0.72, 0.86]) { stoneFoot(x, P.vz - 0.12); post(b, x, P.vz - 0.12, 0.1, EAVE - 0.02, 0.13); } for (const z of [P.z0 + 0.1, -1, 1, 2.85]) { stoneFoot(P.vx + 0.09, z); post(b, P.vx + 0.09, z, 0.1, EAVE - 0.02, 0.13); }
  rail(b, [P.vx - 0.1, EAVE - 0.06, P.vz - 0.12], [P.bay.x0, EAVE - 0.06, P.vz - 0.12], 0.12, 0.15); rail(b, [P.vx + 0.09, EAVE - 0.06, P.z0], [P.vx + 0.09, EAVE - 0.06, P.vz + 0.1], 0.12, 0.15);
  // shadow under the floor
  b.add(box(P.bay.x0 - P.vx - 0.5, 0.42, 0.05), 'plaster.old', { at: [(P.vx + P.bay.x0) / 2, 0.3, P.z1 - 0.2], color: '#5b5146' });
  // the shoe-stone, and the sandals of whoever is inside
  b.add(stone(1.35, 0.42, 0.62, { rng: R, round: 0.35, rough: 0.05, detail: 4, cuts: 3 }), 'granite', { at: [-1.7, 0.12, P.vz + 0.36], color: '#9d9ca2' });
  for (const [x, dx, c] of [[-1.95, 0.02, '#a3241c'], [-1.45, -0.03, '#2f3a56']] as const) for (const s of [-1, 1]) { b.add(extrude([[-0.045, -0.12], [0.045, -0.12], [0.055, 0.06], [0.03, 0.13], [-0.03, 0.13], [-0.055, 0.06]], 0.03, { bevel: 0.008 }), 'straw', { at: [x + s * 0.065 + dx, 0.345, P.vz + 0.36], rot: [-Math.PI / 2, 0.06 * s + 3.1, 0], color: '#d8b878' }); b.add(tube([[-0.045, 0, 0], [0, 0.035, 0.05], [0.045, 0, 0]], 0.009, { around: 5 }), 'silk', { at: [x + s * 0.065 + dx, 0.36, P.vz + 0.36], color: c }); }
}
function noren(b: Batch, w: number, h: number): void {
  // indigo, split in three, one white moon across all of them
  b.add(log(w + 0.3, 0.025, 0.025), 'wood.light', { at: [0, 0.02, 0] }); b.node('noren', [0, 0, 0], 0, (q) => { const n = 3; for (let i = 0; i < n; i++) { const pw = w / n, x0 = -w / 2 + i * pw; q.add(sheet(16, 24, (u, v) => [x0 + 0.012 + u * (pw - 0.024), -v * h, 0.012 * Math.sin(u * 9 + i) + 0.03 * v * v * Math.sin(i * 2.1 + 0.6)], { thick: 0.012 }).paint((x, y) => { const m = Math.hypot(x, y + h * 0.5) < h * 0.27; return m ? [1, 1, 1] : [0.045, 0.075, 0.2]; }), 'linen', { color: '#f1ece0', aligned: true, jitter: 0, bucket: 'solid' }); } }, (o, t) => { o.rotation.x = 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 1.7 + 1); });
}
function ground(b: Batch): void {
  const P = PLAN, W = [P.x0, -2.58, -0.86, P.bay.x0, 2.62, P.x1];
  b.add(box(P.x1 - P.x0 - 0.1, FLOOR - 0.05, P.z1 - P.z0 - 0.1, { skip: ['-y'] }), 'plaster.old', { at: [0, (FLOOR - 0.05) / 2, 0], color: '#6d6152' });
  // skeleton
  for (const x of W) { post(b, x, P.z1, 0.05, EAVE + 0.35); post(b, x, P.z0, 0.05, EAVE + 0.2); } for (const z of [-1, 0.95]) { post(b, P.x0, z, 0.05, EAVE + 0.35); post(b, P.x1, z, 0.05, EAVE + 0.35); }
  for (const y of [FLOOR + 0.02, HEAD, EAVE + 0.3]) { rail(b, [P.x0, y, P.z1], [P.bay.x0, y, P.z1], 0.14, 0.11); for (const x of [P.x0, P.x1]) rail(b, [x, y, P.z0], [x, y, P.z1], 0.14, 0.11); rail(b, [P.x0, y, P.z0], [P.x1, y, P.z0], 0.14, 0.11); }
  field(b, [P.x0, P.z1 - 0.02], [P.bay.x0, P.z1 - 0.02], HEAD, EAVE + 0.32); field(b, [P.x0, P.z0], [P.x1, P.z0], FLOOR, EAVE + 0.3); field(b, [P.x1, P.z0], [P.x1, P.z1], FLOOR, EAVE + 0.3); field(b, [P.x0, P.z0], [P.x0, P.z1], HEAD, EAVE + 0.3);
  // front: two doors, the opening with its curtain, two doors
  const dh = HEAD - FLOOR - 0.1, door = (x: number, o = {}): void => { b.at([x, FLOOR + 0.06, P.z1 + 0.02], 0, () => shoji(b, 0.84, dh, o)); };
  door(-3.86); door(-3.02, { shadow: 'branch' }); door(-0.44, { shadow: 'kettle' }); door(0.47);
  // inside the opening: mats, a scroll with a moon on it, and light from the next room
  b.add(box(1.72, 0.04, 2.0), 'straw', { at: [-1.72, FLOOR + 0.0, 1.9], color: '#b9b27a' }); for (const x of [-1.95, -1.05]) b.add(box(0.05, 0.045, 2.0), 'silk', { at: [x, FLOOR + 0.002, 1.9], color: '#27324a' }); b.add(sheet(6, 6, (u, v) => [-2.6 + u * 1.76, FLOOR + v * (HEAD - FLOOR), 0.95]).paint((x, y) => { const k = 0.35 + 0.75 * Math.exp(-((x + 1.9) ** 2) * 1.5 - (y - 1.1) ** 2 * 1.5); return [k, k * 0.86, k * 0.62]; }), 'glow.paper', { color: '#f7c98a' });
  b.add(box(0.5, 1.2, 0.02), 'paper', { at: [-1.62, 1.68, 1.0], color: '#efe7d4' }); b.add(cyl(0.11, 0.11, 0.012, 18).rot(Math.PI / 2, 0, 0), 'paper', { at: [-1.62, 1.86, 1.01], color: '#c9463a' }); for (const y of [1.06, 2.3]) b.add(log(0.58, 0.022), 'wood.walnut', { at: [-1.62, y, 1.01] });
  for (const s of [-1, 1]) b.add(box(0.03, HEAD - FLOOR, 1.95), 'plaster', { at: [-1.72 + s * 0.87, (HEAD + FLOOR) / 2, 1.95], color: JURAKU });
  b.at([-1.72, HEAD - 0.04, P.z1 + 0.1], 0, () => noren(b, 1.6, 0.72));
  // west side toward the garden: doors all the way, one ajar
  [-2.42, -1.5, 0.0, 0.62, 1.95, 2.42].forEach((z, i) => b.at([P.x0 - 0.02 - (i === 3 ? 0.05 : 0), FLOOR + 0.06, z], -Math.PI / 2, () => shoji(b, 0.92, dh, i === 1 ? { shadow: 'guest' } : {})));
  // the projecting tea room under its own gable
  const B = P.bay, zc = (P.z1 + B.z) / 2; for (const x of [B.x0, B.x1]) { post(b, x, B.z, 0.05, EAVE + 0.4); field(b, [x, P.z1], [x, B.z], 0.35, EAVE + 0.4); } b.add(box(B.x1 - B.x0, 0.5, B.z - P.z1), 'plaster.old', { at: [(B.x0 + B.x1) / 2, 0.28, zc], color: '#6d6152' });
  field(b, [B.x0, B.z - 0.02], [B.x1, B.z - 0.02], 0.35, 0.98); field(b, [B.x0, B.z - 0.02], [B.x1, B.z - 0.02], HEAD - 0.02, EAVE + 0.55); for (const y of [0.36, 0.98, HEAD, EAVE + 0.42]) rail(b, [B.x0 - 0.08, y, B.z], [B.x1 + 0.08, y, B.z], 0.14, 0.11);
  field(b, [B.x0, B.z - 0.02], [B.x0 + 0.42, B.z - 0.02], 0.98, HEAD); field(b, [B.x1 - 0.42, B.z - 0.02], [B.x1, B.z - 0.02], 0.98, HEAD); for (const x of [B.x0 + 0.42, B.x1 - 0.42]) post(b, x, B.z, 0.98, HEAD, 0.11);
  const ww = (B.x1 - B.x0 - 0.84) / 3; for (let i = 0; i < 3; i++) b.at([B.x0 + 0.42 + ww * (i + 0.5), 1.03, B.z + (i === 1 ? 0.03 : 0)], 0, () => shoji(b, ww, HEAD - 1.08, { skirt: 0, cols: 3, rows: 4, shadow: i === 0 ? 'branch' : i === 2 ? 'kettle' : undefined, lit: 1.1 }));
  // cedar bark wainscot held by split bamboo
  for (let i = 0; i < 9; i++) b.add(box((B.x1 - B.x0 - 0.2) / 9 - 0.01, 0.52, 0.03, { grain: 'y', wobble: 0.02, rng: b.rng }), 'bark', { at: [B.x0 + 0.1 + ((i + 0.5) * (B.x1 - B.x0 - 0.2)) / 9, 0.66, B.z + 0.045], color: '#7d5a41', jitter: 0.12 }); for (const y of [0.52, 0.82]) b.add(log(B.x1 - B.x0, 0.022, 0.02), 'wood.light', { at: [(B.x0 + B.x1) / 2, y, B.z + 0.075], color: '#c8b878' });
  // east side: a lattice window
  b.at([P.x1 + 0.05, 1.6, 0], Math.PI / 2, () => lattice(b, 1.5, 0.9));
  b.light([-1.72, 1.4, 3.4], { color: '#ffb868', intensity: 16, radius: 6.5, priority: 3 }); b.light([2.62, 1.7, 5.3], { color: '#ffbf74', intensity: 15, radius: 6, priority: 3 }); b.light([-5.6, 1.4, 0.4], { color: '#ffb868', intensity: 13, radius: 6, priority: 2 });
}
function upper(b: Batch): void {
  const U = PLAN.up, x0 = U.cx - U.hx, x1 = U.cx + U.hx, z0 = U.cz - U.hz, z1 = U.cz + U.hz, y0 = 3.95, y1 = 6.75, M = MARUMADO;
  for (const x of [x0, x1]) for (const z of [z0, z1]) post(b, x, z, y0, y1 + 0.12, 0.18); for (const x of [M.x - 1.12, M.x + 1.12]) post(b, x, z1, y0, y1, 0.13); post(b, x0, U.cz, y0, y1, 0.13); post(b, x1, U.cz, y0, y1, 0.13);
  for (const y of [y0 + 0.42, y1 - 0.42, y1 + 0.06]) { for (const z of [z0, z1]) rail(b, [x0 - 0.1, y, z], [x1 + 0.1, y, z], 0.13, 0.12); for (const x of [x0, x1]) rail(b, [x, y, z0 - 0.1], [x, y, z1 + 0.1], 0.13, 0.12); }
  field(b, [x0, z0], [x1, z0], y0, y1, JURAKU_UP); field(b, [x0, z0], [x0, z1], y0, y1, JURAKU_UP); field(b, [x1, z0], [x1, z1], y0, y1, JURAKU_UP);
  // front wall with the round hole
  const hole: V2[] = Array.from({ length: 36 }, (_, i): V2 => [M.x + Math.cos((-i / 36) * 6.2832) * M.r, Math.sin((-i / 36) * 6.2832) * M.r + M.y]); b.add(extrude([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.1, { holes: [hole], bevel: 0.01 }), 'plaster', { at: [0, 0, z1 - 0.01], color: JURAKU_UP, jitter: 0 });
  b.add(ring(M.r + 0.02, 0.055, 40, 8).rot(Math.PI / 2, 0, 0), 'wood.varnish', { at: [M.x, M.y, z1 + 0.05], color: '#6b3f22' });
  // bars of the round window: a lattice that is slightly off centre, as it should be
  const bar = (a: V2, c: V2, t = 0.026): void => { b.add(beam([M.x + a[0], M.y + a[1], z1 + 0.03], [M.x + c[0], M.y + c[1], z1 + 0.03], t, t, { bevel: 0.005 }), 'wood', { color: CEDAR_DARK }); }; for (const q of [-0.5, -0.17, 0.17, 0.5]) { const h = Math.sqrt(M.r ** 2 - (q * M.r) ** 2); bar([q * M.r, -h], [q * M.r, h]); } for (const q of [-0.42, 0.1, 0.55]) { const h = Math.sqrt(M.r ** 2 - (q * M.r) ** 2); bar([-h, q * M.r], [h, q * M.r]); }
  // a second, ordinary window to the right, and one on each side
  b.at([x1 - 0.92, M.y - 0.02, z1 + 0.05], 0, () => lattice(b, 1.05, 1.0, 0.8)); b.at([x0 - 0.05, M.y, U.cz + 0.95], -Math.PI / 2, () => lattice(b, 1.1, 0.95, 0.9)); b.at([x1 + 0.05, M.y, U.cz + 0.95], Math.PI / 2, () => lattice(b, 1.1, 0.95, 0.9));
  // bracket blocks under the eave
  for (const x of [x0, U.cx - 0.85, U.cx + 0.85, x1]) { b.add(prism([[-0.13, -0.11], [0.13, -0.11], [0.13, 0.11], [-0.13, 0.11]], 0.12, { top: 1.35, bevel: 0.012 }), 'wood', { at: [x, y1 + 0.12, z1 + 0.02], color: CEDAR }); b.add(beam([x - 0.34, y1 + 0.27, z1 + 0.05], [x + 0.34, y1 + 0.27, z1 + 0.05], 0.1, 0.11, { bevel: 0.025 }), 'wood', { color: CEDAR }); b.add(beam([x, y1 + 0.27, z1 - 0.1], [x, y1 + 0.27, z1 + 0.42], 0.1, 0.11, { bevel: 0.025 }), 'wood', { color: CEDAR }); }
}
/** paper lantern on a cord; own pivot so that it swings */
export function chochin(b: Batch, at: V3, r = 0.2, color = '#ffd9a0', light = 8): void {
  const ph = b.rng.next() * 6; b.node('chochin', at, 0, (q) => {
    q.add(rope([0, 0, 0], [0, -0.16, 0], 0.012), 'rope.dark'); const n = 9, pr: V2[] = [[r * 0.5, -0.16 - r * 2.5]]; for (let i = 0; i <= n * 2; i++) { const a = -1.12 + (2.24 * i) / (n * 2); pr.push([Math.cos(a) * r * (i % 2 ? 1.02 : 0.975), -0.16 - r * 1.25 + Math.sin(a) * r * 1.32]); } pr.push([r * 0.5, -0.16]);
    q.add(lathe(pr, 16, { bevel: 0, crease: 20 }).paint((_x, y) => { const k = 0.75 + 0.4 * Math.exp(-(((y + 0.16 + r * 1.35) / r) ** 2)); return [k, k * 0.98, k * 0.94]; }), 'glow.paper', { color, top: 'none' }); for (const y of [-0.16, -0.16 - r * 2.5]) q.add(cyl(r * 0.52, r * 0.52, 0.05, 14), 'lacquer', { at: [0, y - 0.025, 0], color: '#1d1512' }); q.add(rope([0, -0.2 - r * 2.5, 0], [0, -0.42 - r * 2.5, 0], 0.014), 'silk', { color: '#a3241c' });
  }, (o, t) => { o.rotation.z = Math.sin(t * 1.35 + ph) * 0.06; o.rotation.x = Math.sin(t * 1.1 + ph * 2) * 0.05; });
  if (light) b.light([at[0], at[1] - 0.45, at[2] + 0.1], { color: '#ffa94e', intensity: light, radius: 5.5, flicker: 0.12, priority: 2 });
}
/** glass wind bell with its paper strip */
function furin(b: Batch, at: V3): void { b.node('furin', at, 0, (q) => { q.add(rope([0, 0, 0], [0, -0.14, 0], 0.006), 'rope'); q.add(lathe([[0, -0.13], [0.05, -0.14], [0.085, -0.2], [0.08, -0.27], [0.074, -0.275]], 14, { bevel: 0, crease: 180 }), 'ceramic', { color: '#bfe3ea' }); q.add(rope([0, -0.2, 0], [0, -0.4, 0], 0.004), 'rope'); q.add(box(0.07, 0.24, 0.006), 'paper', { at: [0, -0.52, 0], color: '#e9b6c2' }); }, (o, t) => { o.rotation.z = 0.16 * Math.sin(t * 2.3) * (0.5 + 0.5 * Math.sin(t * 0.37)); o.rotation.y = Math.sin(t * 0.9) * 0.8; }); }

export function teahouse(b: Batch): void {
  const P = PLAN, U = P.up; veranda(b); ground(b); upper(b);
  skirt(b, { cx: U.cx, cz: U.cz, ox: 5.65, oz: 4.2, ix: U.hx + 0.02, iz: U.hz + 0.02, y0: EAVE + 0.1, y1: 4.28, k: 0.34, lift: 0.24, reach: 1.7 });
  gableZ(b, { x: (P.bay.x0 + P.bay.x1) / 2, z0: 2.5, z1: P.bay.z + 0.55, w: 2.2, y0: EAVE + 0.02, y1: 4.35, wall: (P.bay.x1 - P.bay.x0) / 2, k: 0.28 });
  irimoya(b, { cx: U.cx, cz: U.cz, ox: U.hx + 0.95, oz: U.hz + 0.78, gx: 2.05, y0: 6.95, y1: 8.95, k: 0.42, lift: 0.34, tg: 0.42, reach: 0.95 });
  // lanterns along the eave, a wind bell, a rolled reed blind
  for (const x of [-4.95, -3.3, -0.1]) chochin(b, [x, EAVE + 0.0, P.vz + 0.12], 0.19, '#ffd9a0', x === -3.3 ? 0 : 7); furin(b, [-2.45, EAVE - 0.08, P.vz + 0.05]);
  for (let i = 0; i < 5; i++) b.add(log(1.5, 0.05 - i * 0.004), 'straw', { at: [-5.55, EAVE - 0.24 - i * 0.012, 1.85 + (i - 2) * 0.02], rot: Math.PI / 2, color: '#b7a263' });
}
void THREE; void sweep; void rrect;
