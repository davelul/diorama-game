/**
 * The mountain behind the forge as a body: a broken crater on its right shoulder, and under the flank a few great roots in uneven families, each with one that is half again as big as the rest and quiet bays between them. Streams of melt run over the joints, out of the crater in front and behind.
 * Pure geometry, no renderer. The cone is drawn in the mesh of the flank (rock.ts: buildShell), the roots are stones of the island kit in the colours of the mountain: one draw call.
 */
import * as THREE from 'three';
import { Rocks, type Glow, type RockLook } from '@/kit/island';
import { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { flank, wall, type Knot, type Tris } from './rock';

type V3 = [number, number, number];
/** the flank's own colours for stones that grow out of it: violet-brown, ash on what faces up */
export const MOUNTAIN: RockLook = { top: '#54406a', mid: '#452b55', low: '#251a3e', band: '#5e3550', moss: '#6a567e', moss2: '#7a668c' };
const D = Math.PI / 180, HASH = (k: number): number => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ the crater
/** its middle, and the melt that stands in it */
export const CRATER = { x: 18.6, z: -28.2, y: 14.6, r: 4.5 };
/** the rim: bearing (0 = toward the forge, 90 = right) and height. Lowest in front, where the lip broke; a second, smaller breach behind */
const RIM: [number, number][] = [[2, 18.6], [22, 15.5], [36, 15.9], [52, 19.0], [74, 17.9], [98, 21.3], [121, 20.1], [145, 23.9], [168, 22.3], [192, 24.3], [215, 22.6], [233, 19.3], [254, 22.7], [280, 20.2], [304, 21.5], [327, 18.3], [346, 19.6]];
export const LIP = 29 * D, BREACH = 233 * D;
/** the cone under the rim, ring by ring: middle, half width, height. It leans out behind, and its root is the biggest of all */
const RINGS: [number, number, number, number][] = [[18.6, -29.2, 6.5, 13.8], [18.8, -30.3, 8.3, 6.9], [18.5, -30.9, 9.3, 0.2], [18.0, -30.0, 8.1, -4.6], [17.3, -28.8, 5.2, -9.6], [16.7, -27.9, 2.7, -14.2], [16.3, -27.4, 0.15, -18.2]];
const at = (i: number, j: number): THREE.Vector3 => { // j = -1: the rim
  const n = RIM.length, k = ((i % n) + n) % n, a = RIM[k][0] * D; if (j < 0) return new THREE.Vector3(CRATER.x + Math.sin(a) * CRATER.r * (0.94 + 0.12 * HASH(k + 3)), RIM[k][1], CRATER.z + Math.cos(a) * CRATER.r * (0.92 + 0.12 * HASH(k + 9)));
  const [cx, cz, r, y] = RINGS[j], tip = j === RINGS.length - 1, q = r * (k % 2 ? 1.07 : 0.93) * (0.93 + 0.14 * HASH(k * 7.1 + j)), z = cz + Math.cos(a) * q; return new THREE.Vector3(cx + Math.sin(a) * q, y + (tip ? 0 : (HASH(k * 3.3 + j * 11) - 0.5) * 2.2), j < 4 ? Math.min(z, -24.0 - 0.3 * j) : z);
};
const flat = (o: Tris, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, r: [number[], number[], number[]], u: [number, number, number]): void => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); [a, b, c].forEach((v, i) => { o.p.push(v.x, v.y, v.z); o.n.push(n.x, n.y, n.z); o.r.push(...r[i]); o.u.push(u[i], v.y); }); };
let CONE: Tris | null = null;
/** outside, rim, and the throat with the fire in it */
export function cone(): Tris {
  if (CONE) return CONE; const o: Tris = { p: [], n: [], r: [], u: [] }, n = RIM.length; let id = 900;
  const face = (q: THREE.Vector3[], s0: number, s1: number, hot: number): void => { const [a, b, c, d] = q, h = HASH(++id), r = [0, 1, h, hot], R: [number[], number[], number[]] = [r, r, r], m = a.clone().add(b).add(c).add(d).multiplyScalar(0.25), N = c.clone().sub(a).cross(b.clone().sub(a)).normalize(), big = a.distanceTo(d); // a b = left, upper and lower; c d = right
    if (big > 3.2) { m.addScaledVector(N, (HASH(id + 0.5) - 0.42) * 0.17 * big); const sm = (s0 + s1) / 2; flat(o, a, m, c, R, [s0, sm, s1]); flat(o, c, m, d, R, [s1, sm, s1]); flat(o, d, m, b, R, [s1, sm, s0]); flat(o, b, m, a, R, [s0, sm, s0]); } else { flat(o, a, b, c, R, [s0, s0, s1]); flat(o, c, b, d, R, [s1, s0, s1]); } };
  // seen from outside the bearing grows to the left: a = the one further on
  for (let i = 0; i < n; i++) { const s0 = 200 + (i + 1) * 2.1, s1 = 200 + i * 2.1; for (let j = -1; j < RINGS.length - 1; j++) face([at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i, j + 1)], s0, s1, j < 1 ? 0.95 : 0.7);
    // the top of the rim is as thick as a man, and uneven; from there down to the melt
    const inn = (k: number, e: number, y: number): THREE.Vector3 => { const p = at(k, -1); return new THREE.Vector3(lerp(CRATER.x, p.x, e), y, lerp(CRATER.z, p.z, e)); }, P = at(i, -1), Q = at(i + 1, -1), pi = inn(i, 0.84, P.y - 0.55 - 0.5 * HASH(i + 20)), qi = inn(i + 1, 0.84, Q.y - 0.55 - 0.5 * HASH(((i + 1) % n) + 20)); face([P, pi, Q, qi], s1, s0, 0.3);
    const H = (v: THREE.Vector3, top: number): number[] => [v.y - CRATER.y, 3, HASH(i + 40), top - CRATER.y]; let a = pi, b = qi; const K = 4; for (let k = 1; k <= K; k++) { const e = 0.84 - 0.34 * (k / K), c = inn(i, e + 0.03 * (HASH(i * 5 + k) - 0.5), lerp(pi.y, CRATER.y, k / K)), d = inn(i + 1, e + 0.03 * (HASH(((i + 1) % n) * 5 + k) - 0.5), lerp(qi.y, CRATER.y, k / K)); flat(o, a, c, b, [H(a, pi.y), H(c, pi.y), H(b, qi.y)], [s1, s1, s0]); flat(o, b, c, d, [H(b, qi.y), H(c, pi.y), H(d, qi.y)], [s0, s1, s0]); a = c; b = d; }
    const mid = new THREE.Vector3(CRATER.x, CRATER.y, CRATER.z); flat(o, a, mid, b, [[0, 3, 0, 8], [0, 3, 0, 8], [0, 3, 0, 8]], [s1, (s0 + s1) / 2, s0]); }
  return (CONE = o);
}

// ------------------------------------------------------------------ the roots
/** the flank at s: where it stands at a height (the outermost place), and which way is out */
function face(s: number, y: number): { x: number; z: number; nx: number; nz: number; d: number } {
  const K = flank(); let k = 0; while (k < K.length - 2 && K[k + 1].s < s) k++; const a = K[k], b = K[k + 1], t = clamp01((s - a.s) / (b.s - a.s)), far = (q: Knot): number => { let d = 0; for (let i = 2; i < q.row.length - 1; i++) { const A = q.row[i], B = q.row[i + 1]; if ((A.y - y) * (B.y - y) <= 0 && A.y !== B.y) d = Math.max(d, lerp(A.d, B.d, (y - A.y) / (B.y - A.y))); } return d || q.row[y > q.row[2].y ? 2 : 6].d * 0.8; }, nx = lerp(a.nx, b.nx, t), nz = lerp(a.nz, b.nz, t), l = Math.hypot(nx, nz), d = lerp(far(a), far(b), t); return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), nx: nx / l, nz: nz / l, d };
}
/** s, top, half width, bottom, out = how far its middle stands in front of the flank in half widths (-0.35 = two thirds inside), courses */
type Root = [number, number, number, number, number, number];
const ROOTS: Root[] = [
  // the left corner: the long one and its three, leaning on each other
  [37.4, 4.6, 4.9, -19.5, -0.30, 3], [31.6, 1.8, 2.9, -10.6, -0.30, 2], [43.6, -1.4, 3.0, -12.8, -0.30, 2], [40.6, -3.4, 1.7, -14.4, 0.25, 1], [27.2, -0.4, 1.9, -7.4, -0.3, 1],
  // the middle: a short broad one and a small one beside it, under the gap in the wall
  [58.2, 4.4, 3.9, -13.6, -0.34, 2], [62.8, -2.4, 2.0, -8.8, -0.2, 1],
  // beside the volcano, whose own root is the great one here
  [68.6, 3.4, 2.7, -10.8, -0.32, 2], [86.8, 2.8, 3.2, -12.6, -0.3, 2], [90.6, -1.8, 1.9, -8.6, -0.2, 1],
  // the right side: two, going down in steps to the rock of the island
  [97.4, 1.4, 2.5, -9.0, -0.3, 2], [101.8, 0.2, 1.8, -6.4, -0.25, 1], [105.4, -0.6, 1.3, -4.8, -0.2, 1],
  [22.2, 0.3, 1.7, -6.2, -0.25, 1], [18.2, -0.5, 1.3, -4.9, -0.2, 1],
];
/** ribs that stand on a root and lean against the flank, so that root and rib are one spur from the cloud to the crest: s, foot, half width, height */
const RIBS: [number, number, number, number][] = [[37.9, 3.4, 3.7, 12.0], [31.2, 0.8, 2.2, 8.4], [44.2, -2.6, 2.3, 12.5], [68.2, 2.4, 2.1, 12.6], [86.4, 1.6, 2.5, 11.4], [97.2, 0.4, 1.9, 6.6]];
let ROCK: Rocks | null = null;
export function roots(): Rocks {
  if (ROCK) return ROCK; const k = new Rocks(new Rng('the roots of ember mountain')), R = new Rng('ribs'); k.mass(6, 24);
  for (const [s, top, r, bottom, out, courses] of ROOTS) { const q = face(s, Math.min(-0.6, top - 1)), d = q.d + r * out, big = r > 3.2; k.shard({ x: q.x + q.nx * d, z: q.z + q.nz * d, top, r, long: R.range(1.05, 1.3), turn: Math.atan2(q.nx, -q.nz), depth: top - bottom, lean: [-q.nx * r * 0.55, -q.nz * r * 0.55], waist: big ? 0.42 : 0.5, girth: big ? 0.8 : 0.72, courses, sides: big ? 7 : 6, tilt: 0.16, chisel: 0.8, moss: 0.75 });
    if (big) for (const u of [-1, 1]) { const e = q.d + r * (out + 0.55), w = r * 0.72 * u; k.shard({ x: q.x + q.nx * e + q.nz * w, z: q.z + q.nz * e - q.nx * w, top: top - r * (u > 0 ? 0.9 : 1.5), r: r * (u > 0 ? 0.44 : 0.34), depth: (top - bottom) * (u > 0 ? 0.52 : 0.38), lean: [-q.nx * r * 0.3, -q.nz * r * 0.3], sides: 6, tilt: 0.2, chisel: 0.8, moss: 0.6 }); } }
  for (const [s, foot, r, h] of RIBS) { const q = face(s, foot + 0.6), t = face(s, foot + h * 0.86), d = q.d - r * 0.25, e = Math.max(1.2, t.d + r * 0.18); k.spire({ x: q.x + q.nx * d, z: q.z + q.nz * d, foot, r, h, lean: [q.nx * (e - d), q.nz * (e - d)], sides: 7, moss: 0.5 }); }
  // ridges of old melt on the cone
  for (const [a, foot, r, h] of [[104, -1, 1.7, 13.5], [150, -2, 2.1, 11], [196, -1, 1.8, 15], [258, -1.5, 2.0, 12.5]]) { const A = a * D, [cx, cz, w] = RINGS[2], d = w - r * 0.1, x = cx + Math.sin(A) * d, z = cz + Math.cos(A) * d, e = lerp(CRATER.r, RINGS[1][2], clamp01((19 - foot - h) / 12)) + 0.5; k.spire({ x, z, foot, r, h, lean: [CRATER.x + Math.sin(A) * e - x, CRATER.z - 0.6 + Math.cos(A) * e - z], sides: 6, moss: 0.4 }); k.shard({ x, z, top: foot + 1.4, r: r * 1.05, depth: r * 3.2, lean: [-Math.sin(A) * r * 1.3, -Math.cos(A) * r * 1.3], sides: 6, moss: 0.3 }); }
  return (ROCK = k);
}

// ------------------------------------------------------------------ the streams
/** first place where a ray meets the flank, the cone or a root, with the way the stone faces there */
function meet(o: V3, d: V3, tris: Tris[], far = 40): { p: THREE.Vector3; n: THREE.Vector3 } | null {
  let t = far, n: THREE.Vector3 | null = null; for (const m of tris) for (let i = 0; i < m.p.length; i += 9) { if (m.r[(i / 3) * 4 + 1] !== 1) continue; const P = m.p, ax = P[i], ay = P[i + 1], az = P[i + 2], e1x = P[i + 3] - ax, e1y = P[i + 4] - ay, e1z = P[i + 5] - az, e2x = P[i + 6] - ax, e2y = P[i + 7] - ay, e2z = P[i + 8] - az, hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-7) continue; const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue; const w = f * (e2x * qx + e2y * qy + e2z * qz); if (w > 0.01 && w < t) { t = w; n = new THREE.Vector3(m.n[i], m.n[i + 1], m.n[i + 2]); } }
  const h = roots().touch(o, d, t); if (h) return { p: new THREE.Vector3(...h), n: new THREE.Vector3(-d[0], 0.3, -d[2]).normalize() }; if (!n) return null; if (n.x * d[0] + n.y * d[1] + n.z * d[2] > 0) n.negate(); return { p: new THREE.Vector3(...o).addScaledVector(new THREE.Vector3(...d), t), n };
}
/** what runs: [the middle of every step, half width there] and a list of places that shine on the rock round them */
export interface Streams { tris: Tris; glows: Glow[]; ends: V3[] }
/** the flank's triangles are handed in, as they are made in rock.ts */
export function streams(skin: Tris): Streams {
  const o: Tris = { p: [], n: [], r: [], u: [] }, glows: Glow[] = [], ends: V3[] = [], all = [skin, cone()];
  type Step = { p: THREE.Vector3[]; n: THREE.Vector3; l: number };
  const lay = (S: Step[], id: number): void => { for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; for (let u = 0; u < a.p.length - 1; u++) { const M = a.p.length - 1, q = [a.p[u], b.p[u], a.p[u + 1], b.p[u + 1]], U = (u / M) * 2 - 1, W = ((u + 1) / M) * 2 - 1, tri = (x: number, y: number, z: number, e: number[], l: number[]): void => { const A = q[x], B = q[y], C = q[z], N = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (N.dot(a.n) < 0) N.negate(); [A, B, C].forEach((v, k) => { o.p.push(v.x, v.y, v.z); o.n.push(N.x, N.y, N.z); o.r.push(e[k], 2, l[k], 1); o.u.push(id, v.y); }); }; tri(0, 1, 2, [U, U, W], [a.l, b.l, a.l]); tri(2, 1, 3, [W, U, W], [a.l, b.l, b.l]); } } };
  /** a stream down the outside. from, toward = the ray for a height y and a shift sideways; w = half width along the way 0..1 */
  const run = (id: number, y0: number, y1: number, ray: (y: number, side: number) => [V3, V3], w: (t: number) => number, first: Step[] = []): void => {
    const S: Step[] = [...first], n = Math.round((y0 - y1) / 0.42); let l = S.length ? S[S.length - 1].l : 0, was = S.length ? S[S.length - 1].p[1] : null;
    for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(y0, y1, t), W = w(t), [f, d] = ray(y, 0), c = meet(f, d, all); if (!c) continue; if (was) l += was.distanceTo(c.p); was = c.p; const P = [-1, -0.5, 0, 0.5, 1].map((e) => { if (!e) return c.p.clone(); const [f2, d2] = ray(y, e * W), h = meet(f2, d2, all), flatP = c.p.clone().add(new THREE.Vector3(f2[0] - f[0], 0, f2[2] - f[2])); if (!h) return flatP; const k = flatP.clone().sub(h.p), off = k.length(); return off > W * 0.9 + 0.15 ? h.p.clone().add(k.multiplyScalar(1 - (W * 0.9 + 0.15) / off)) : h.p; }); P.forEach((p) => p.add(new THREE.Vector3(-d[0], 0.35, -d[2]).multiplyScalar(0.2))); S.push({ p: P, n: new THREE.Vector3(-d[0], 0.3, -d[2]), l }); if (i % 5 === 2) glows.push({ x: c.p.x - d[0] * 0.8, y: c.p.y, z: c.p.z - d[2] * 0.8, r: 3.4 + W * 1.5, k: 0.8 }); }
    lay(S, id); if (S.length) { const e = S[S.length - 1].p[2]; ends.push([e.x, e.y, e.z]); }
  };
  const round = (bear: (y: number) => number) => (y: number, side: number): [V3, V3] => { const a = bear(y) * D, s = Math.sin(a), c = Math.cos(a); let j = 0; while (j < RINGS.length - 2 && RINGS[j + 1][3] > y) j++; const t = clamp01((RINGS[j][3] - y) / (RINGS[j][3] - RINGS[j + 1][3])), cx = lerp(RINGS[j][0], RINGS[j + 1][0], t), cz = lerp(RINGS[j][1], RINGS[j + 1][1], t); return [[cx + s * 20 + c * side, y, cz + c * 20 - s * side], [-s, 0, -c]]; };
  const along = (s: (y: number) => number) => (y: number, side: number): [V3, V3] => { const q = face(s(y), 0); return [[q.x + q.nx * 30 - q.nz * side, y, q.z + q.nz * 30 + q.nx * side], [-q.nx, 0, -q.nz]]; };
  // behind: out of the breach, down the cone, over its root, and a thin arm that leaves it at the shoulder
  run(1, 19.2, -11.5, round((y) => 233 - 16 * smooth(18, 4, y) + 7 * Math.sin(y * 0.42) + 10 * smooth(-2, -11, y)), (t) => (0.55 + 0.75 * smooth(0, 0.5, t)) * smooth(1.02, 0.72, t) + 0.05);
  run(2, 9.5, -3.5, round((y) => 222 - 30 * smooth(9.5, 5, y) + 5 * Math.sin(y * 0.6)), (t) => 0.62 * smooth(1.02, 0.5, t) * smooth(-0.1, 0.1, t) + 0.05);
  // the left corner: over the great root
  run(3, 12.6, -10.4, along((y) => 36.4 + 1.5 * Math.sin(y * 0.33 + 1) + 0.9 * smooth(0, -10, y)), (t) => (0.5 + 0.7 * smooth(0, 0.45, t)) * smooth(1.02, 0.7, t) + 0.05);
  // the right side: a short one from under the crest to the second root
  // in front: over the broken lip and down the wall inside, where it sets before it reaches the floor
  const S: Step[] = [], V = (p: V3): THREE.Vector3 => new THREE.Vector3(...p); let l = 0, was: THREE.Vector3 | null = null; const sx = Math.sin(LIP), sz = Math.cos(LIP), push = (c: THREE.Vector3, w: number, side: [number, number], n: THREE.Vector3): void => { if (was) l += was.distanceTo(c); was = c; S.push({ p: [-1, 0, 1].map((e) => V([c.x + side[0] * e * w, c.y - Math.abs(e) * 0.06, c.z + side[1] * e * w])), n, l }); };
  for (const [e, y] of [[0.42, 15.15], [0.7, 15.55], [0.9, 15.95], [1.06, 16.0]]) push(V([CRATER.x + sx * CRATER.r * e, y, CRATER.z + sz * CRATER.r * e]), 0.95, [sz, -sx], V([0, 1, 0]));
  const s0 = 83.6, top = wall(s0, 20), H = Math.min(top.H, 15.9); push(V([top.p[0] + top.n[0] * 0.05, H + 0.22, top.p[2] + top.n[1] * 0.05]), 1.0, [-top.n[1], top.n[0]], V([0, 1, 0.5]));
  const low = 4.6, n = Math.round((H - low) / 0.5); for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(H - 0.15, low, t), s = s0 + 0.9 * Math.sin(t * 5.2) * (0.3 + t), w = (1.0 - 0.25 * t) * smooth(1.03, 0.62, t) + 0.05, c = wall(s, y), L = wall(s - w, y), R = wall(s + w, y), out = 0.16; if (was) l += was.distanceTo(V(c.p)); was = V(c.p); S.push({ p: [R, c, L].map((q) => V([q.p[0] + q.n[0] * out, y, q.p[2] + q.n[1] * out])), n: V([c.n[0], 0.2, c.n[1]]), l }); }
  lay(S, 7); return { tris: o, glows, ends };
}
