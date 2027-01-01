/**
 * The floor of the Star Forge, and every terrace, ramp and roof one walks on: blue slate laid in rings round one point, a pale marble platform with a great star and the map of the twelve islands, ivory roads with a gold line.
 * One sheet, one material. The stones are worked out in the shader, so they are crisp at any distance; what is drawn (gold inlay, channels of starlight, the roads and their joints) lies as distances in two small textures: R gold, G channel, B road edge, A open sky · R joints of the road, G tone of each slab, B broad brush, A pools of warm light at night.
 */
import * as THREE from 'three';
import { Path, type P2 } from '@/sim/path';
import { Rng } from '@/core/rng';
import { clamp, noise2, smooth } from '@/core/math';
import { detail } from '@/core/detail';
import { patchMaterial } from '@/render/patch';
import { LAYER } from '@/render/shared';
import { landOf } from '@/kit/terrain';
import { contact } from '@/kit/terrain/contact';
import { GLYPHS } from '@/view/hearth';
import type { LevelDef } from '../types';
import { ATLAS, BOUNDS, BRIDGE, LAMP, MAT, NOTE, RAMP_IN, RAMP_OUT, SLIM, STACK, STACK_LOW, WEDGE, height, local, paths, plots, stripBox, world, type Slab, type Strip } from './land';

/** the point everything is laid round */
export const HEART = { x: MAT.x, z: MAT.z };
const HX = BOUNDS.type === 'rect' ? BOUNDS.hx : 30, HZ = BOUNDS.type === 'rect' ? BOUNDS.hz : 26, W = HX + 1, D = HZ + 1, TAU = Math.PI * 2;
export const ROADS = paths.map((p, i) => new Path(p.pts, p.width, i));
/** distance to the nearest edge of a road, − on it */
export const roadD = (x: number, z: number): number => { let d = 99; for (const p of ROADS) d = Math.min(d, p.nearest(x, z).d - 1.5); return d; };
export const plotD = (x: number, z: number): number => { let d = 99; for (const p of plots) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - 1.45); return d; };

/** the twelve islands on the map, in the order of the journey, where neither road nor plot lies over them */
export const MAP: { id: string; x: number; z: number; r: number }[] = ([['cove', -15.8, 17.4, 1.35], ['mill', -9.9, 17.6, 1.35], ['stave', -8.7, 8.1, 1.7], ['aurora', -12.9, -0.5, 1.25], ['garden', -14.7, -4.5, 1.3], ['oasis', -8.3, -5.9, 1.25], ['temple', -0.5, -5.4, 1.25], ['raincity', 5.6, -7.0, 1.1], ['forge', 0.6, 4.4, 1.35], ['aquarium', 6.0, 9.1, 1.5], ['clouds', 14.5, 8.6, 1.35], ['workshop', 17.6, 12.1, 1.35]] as const).map(([id, x, z, r]) => ({ id, x, z, r }));
const LINES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9], [9, 10], [10, 11]];
/** what stands on each island, a few lines over a common keel. Box −1..1, y up */
const KEEL: P2[][] = [[[-0.62, 0.02], [0.62, 0.02], [0.30, -0.34], [0.02, -0.78], [-0.28, -0.36], [-0.62, 0.02]]], SIGNS: P2[][][] = [
  [[[-0.12, 0.04], [-0.07, 0.56], [0.07, 0.56], [0.12, 0.04]], [[-0.34, 0.66], [0.34, 0.66]]], [[[0, 0.04], [0, 0.42]], [[-0.3, 0.72], [0.3, 0.12]], [[-0.3, 0.12], [0.3, 0.72]]], [[[-0.3, 0.04], [0, 0.74], [0.3, 0.04]], [[-0.34, 0.34], [0.34, 0.34]]], [[[-0.4, 0.28], [-0.14, 0.58], [0.14, 0.32], [0.4, 0.62]], [[-0.4, 0.06], [0.4, 0.06]]],
  [[[-0.42, 0.62], [0.42, 0.62]], [[-0.24, 0.04], [-0.24, 0.62]], [[0.24, 0.04], [0.24, 0.62]], [[-0.3, 0.42], [0.3, 0.42]]], [[[-0.3, 0.04], [-0.3, 0.3], [0, 0.66], [0.3, 0.3], [0.3, 0.04]]], [[[-0.44, 0.04], [-0.16, 0.36], [-0.16, 0.5], [0.16, 0.5], [0.16, 0.36], [0.44, 0.04]]], [[[-0.3, 0.04], [-0.3, 0.4], [-0.1, 0.4], [-0.1, 0.7], [0.12, 0.7], [0.12, 0.28], [0.32, 0.28], [0.32, 0.04]]],
  [[[-0.42, 0.04], [-0.12, 0.44], [0.12, 0.44], [0.42, 0.04]], [[0, 0.5], [0, 0.8]]], [[[-0.4, 0.2], [-0.2, 0.34], [0, 0.2], [0.2, 0.34], [0.4, 0.2]], [[-0.4, 0.48], [-0.2, 0.62], [0, 0.48], [0.2, 0.62], [0.4, 0.48]]], [[[-0.4, 0.2], [-0.24, 0.46], [0, 0.34], [0.16, 0.6], [0.4, 0.34], [0.4, 0.2], [-0.4, 0.2]]], [[[0, 0.06], [0, 0.82]], [[-0.34, 0.44], [0.34, 0.44]]],
];
/** where starlight runs in the floor: from the foot of the crucible behind the columns to the star. */
export const CHANNEL: P2[] = [[2.9, -19.7], [4.4, -20.75], [13.0, -20.75], [14.6, -19.5], [14.6, -17.3]];

/** where windows and molten light throw a warm pool on the ground at night: from, to, reach, strength */
const P2at = (s: { x: number; z: number; rot: number }, u: number, v: number): P2 => world(s, u, v);
const WARM: [P2, P2, number, number][] = [[P2at(ATLAS, -7.6, 8.1), P2at(ATLAS, 7.6, 8.1), 3.0, 0.8], [P2at(STACK_LOW, -4, STACK_LOW.hz + 0.3), P2at(STACK_LOW, 4, STACK_LOW.hz + 0.3), 2.8, 0.8], [P2at(STACK_LOW, STACK_LOW.hx + 0.3, -4), P2at(STACK_LOW, STACK_LOW.hx + 0.3, 4), 2.4, 0.7], [P2at(SLIM, -1.4, SLIM.hz + 0.2), P2at(SLIM, 1.4, SLIM.hz + 0.2), 2.8, 0.9], [[8.9, 6.6], [14.2, 12.8], 2.6, 0.7], [[2.9, -20.6], [2.9, -19.8], 5.0, 1.0], [[-2.6, -22.0], [-2.6, -22.0], 4.2, 0.9], [CHANNEL[1], CHANNEL[2], 1.9, 0.7], [[LAMP.x, LAMP.z], [LAMP.x, LAMP.z], 4.6, 0.8], [[21.2, -12.6], [21.2, -12.6], 3.6, 0.9], [[24.4, -17], [23.6, -17.2], 3.0, 0.6], [[24.3, -9], [24.2, 0.4], 2.2, 0.6], [[17.2, -20.4], [17.2, -20.4], 3.2, 0.8], [[-28.3, -12.5], [-28.3, -12.5], 3.2, 0.8], [[24.6, 10.8], [25.4, 10.2], 2.6, 0.7], [[13, 23], [13, 23], 2.6, 0.7], [[15.3, 13.9], [15.3, 13.9], 1.8, 0.5]];

class Ink {
  readonly nx: number; readonly nz: number; readonly a: Float32Array;
  constructor(readonly px: number, readonly far: number) { this.nx = Math.round(2 * W * px); this.nz = Math.round(2 * D * px); this.a = new Float32Array(this.nx * this.nz).fill(far); }
  private box(x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number) => number): void { const { px, nx, nz, a } = this, i0 = Math.max(0, Math.floor((x0 + W) * px)), i1 = Math.min(nx - 1, Math.ceil((x1 + W) * px)), j0 = Math.max(0, Math.floor((z0 + D) * px)), j1 = Math.min(nz - 1, Math.ceil((z1 + D) * px)); for (let j = j0; j <= j1; j++) for (let i = i0, k = j * nx + i0; i <= i1; i++, k++) { const v = f((i + 0.5) / px - W, (j + 0.5) / px - D); if (v < a[k]) a[k] = v; } }
  line(a: P2, b: P2, hw: number): void { const e = hw + this.far, dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-6; this.box(Math.min(a[0], b[0]) - e, Math.min(a[1], b[1]) - e, Math.max(a[0], b[0]) + e, Math.max(a[1], b[1]) + e, (x, z) => { const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1); const ex = x - a[0] - dx * t, ez = z - a[1] - dz * t; return Math.sqrt(ex * ex + ez * ez) - hw; }); }
  poly(p: P2[], hw: number): void { for (let i = 0; i + 1 < p.length; i++) this.line(p[i], p[i + 1], hw); }
  ring(x0: number, z0: number, r: number, hw: number, ok: (x: number, z: number) => boolean = () => true): void { const e = r + hw + this.far; this.box(x0 - e, z0 - e, x0 + e, z0 + e, (x, z) => { const ax = x - x0, az = z - z0, q = Math.abs(Math.sqrt(ax * ax + az * az) - r) - hw; return q < this.far && ok(x, z) ? q : this.far; }); }
  disc(x0: number, z0: number, r: number): void { const e = r + this.far; this.box(x0 - e, z0 - e, x0 + e, z0 + e, (x, z) => Math.hypot(x - x0, z - z0) - r); }
  /** lines of a sign, size = half a box, standing upright for somebody who looks from +z */
  sign(lines: P2[][], x: number, z: number, size: number, hw: number, turn = 0): void { const c = Math.cos(turn), s = Math.sin(turn); for (const l of lines) this.poly(l.map(([a, b]): P2 => { const u = a * size, v = -b * size; return [x + u * c - v * s, z + u * s + v * c]; }), hw); }
}

const VERT_KIND = { court: 0, star: 1, terrace: 2, road: 3, side: 4, mould: 5 } as const;
export interface Floor { mesh: THREE.Mesh; /** 0..1 per island: how its inlay glows */ saved: number[]; /** x pulse toward the star, y the star is hurt */ mood: THREE.Vector4; /** prints what stands on the floor into it; once, when everything stands */ feet(def: LevelDef, root: THREE.Object3D, skip: THREE.Object3D[]): void; dispose(): void }

export function layFloor(): Floor {
  const lite = detail.name === 'low', px = lite ? 15 : 22, R = new Rng('star floor'), gold = new Ink(px, 0.5), chan = new Ink(px, 0.5), road = new Ink(px, 1), joint = new Ink(px, 0.5), n = gold.a.length, tone = new Float32Array(n).fill(0.5);
  // ---- roads: one outline for all of them; under the bridge of light there is none
  const onBridge = (x: number, z: number): boolean => { const q = stripBox(BRIDGE), [u, v] = local(q, x, z); return Math.abs(u) < q.hx - 0.02 && Math.abs(v) < 2; }, hint: P2 = [0, 0];
  ROADS.forEach((p, pi) => { const at = (s: number, l = 0): P2 => { const q = p.at(clamp(s, 0, p.length)), e = Math.min(0, s) + Math.max(0, s - p.length); return [q.x + q.tx * e - q.tz * l, q.z + q.tz * e + q.tx * l]; }; void hint;
    for (let s = -4; s < p.length - 0.1; s += 0.5) { const a = at(s), b = at(Math.min(p.length, s + 0.5)); if (!onBridge(...a) && !onBridge(...b)) road.line(a, b, 1.5); }
    // slabs: across every 1.5 or so, split along the middle in turn. Where roads share their way only the first one is drawn
    const shared = (x: number, z: number): boolean => pi > 0 && ROADS.slice(0, pi).some((q) => q.nearest(x, z).d < 1.9); let row = 0; for (let s = -3; s < p.length; row++) {
      const len = R.range(1.35, 1.75), m = at(s + len / 2); if (shared(...m) || onBridge(...m)) { s += len; continue; } joint.line(at(s, -1.22), at(s, 1.22), 0.025); const l0 = [-0.42, 0.36, 0.0][row % 3]; joint.poly([at(s, l0), at(s + len / 2, l0), at(s + len, l0)], 0.02);
      const t0 = R.next(), t1 = R.next(); for (let a = 0; a < len; a += 0.5 / px) for (let l = -1.26; l <= 1.26; l += 0.5 / px) { const q = at(s + a, l), i = Math.floor((q[0] + W) * px), j = Math.floor((q[1] + D) * px); if (i >= 0 && j >= 0 && i < gold.nx && j < gold.nz) tone[j * gold.nx + i] = l < l0 ? t0 : t1; } s += len; } });
  // ---- gold: the great star's rings, the edge of the platform, the map, lines out to the gates, the rose of the winds, the sundial
  const C: P2 = [HEART.x, HEART.z], inMat = (x: number, z: number): number => { const [u, v] = local(MAT, x, z); return Math.max(Math.abs(u) - MAT.hx, Math.abs(v) - MAT.hz); }, star = (x: number, z: number): boolean => inMat(x, z) < -0.5, court = (x: number, z: number): boolean => inMat(x, z) > 0.3;
  for (const [r, w] of [[9.5, 0.05], [10.7, 0.05], [1.1, 0.05], [3.0, 0.035]]) gold.ring(...C, r, w, star); for (const [r, w] of [[20.0, 0.05], [20.7, 0.10], [25.4, 0.06]]) gold.ring(...C, r, w, court);
  for (let k = 0; k < 40; k++) { const a = ((k + 0.5) / 40) * TAU, x = C[0] + Math.sin(a) * 10.1, z = C[1] + Math.cos(a) * 10.1; if (roadD(x, z) > 0.6 && plotD(x, z) > 0.3) gold.sign(GLYPHS[(k * 7) % GLYPHS.length], x, z, 0.62, 0.035, -a + Math.PI); }
  { const [hx, hz] = [MAT.hx - 0.42, MAT.hz - 0.42], e: P2[] = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]]; gold.poly(e.map(([u, v]) => world(MAT, u, v)), 0.075); }
  for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU, l = k % 6 ? 0.28 : 0.6, P = (r: number): P2 => [C[0] + Math.sin(a) * r, C[1] + Math.cos(a) * r]; if (court(...P(20.7)) && roadD(...P(20.9)) > 0.3) gold.line(P(20.8), P(20.8 + l), 0.045); }
  for (const p of ROADS) { const q = p.at(3.6); const g: P2 = [q.x, q.z], dx = g[0] - C[0], dz = g[1] - C[1], l = Math.hypot(dx, dz); for (let s = 20.9; s < l; s += 0.2) { const a: P2 = [C[0] + (dx / l) * s, C[1] + (dz / l) * s]; if (roadD(...a) > 0.25 && court(...a)) gold.line(a, [a[0] + (dx / l) * 0.2, a[1] + (dz / l) * 0.2], 0.05); } }
  for (const [i, m] of MAP.entries()) { gold.ring(m.x, m.z, m.r - 0.05, 0.05); gold.ring(m.x, m.z, m.r - 0.22, 0.02); gold.sign([...KEEL, ...SIGNS[i]], m.x, m.z + 0.05, m.r * 0.70, 0.04 + 0.008 * m.r); }
  for (const [a, b] of LINES) { const p = MAP[a], q = MAP[b], l = Math.hypot(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / l, uz = (q.z - p.z) / l; for (let s = p.r + 0.25; s < l - q.r - 0.2; s += 0.62) { const A: P2 = [p.x + ux * s, p.z + uz * s]; if (roadD(...A) > 0.1) gold.line(A, [A[0] + ux * 0.34, A[1] + uz * 0.34], 0.045); } }
  { const [x, z] = [3, -17]; gold.ring(x, z, 1.95, 0.05); gold.ring(x, z, 1.5, 0.03); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, L = k % 2 ? 0.95 : 1.42, w = k % 2 ? 0.2 : 0.3, P = (r: number, b: number): P2 => [x + Math.sin(b) * r, z + Math.cos(b) * r]; gold.poly([P(w, a - 0.6), P(L, a), P(w, a + 0.6)], 0.03); gold.line([x, z], P(L, a), 0.02); } }
  { const [x, z] = [-19, -5]; for (const r of [2.95, 2.1]) gold.ring(x, z, r, 0.05); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, P = (r: number): P2 => [x + Math.sin(a) * r, z + Math.cos(a) * r]; gold.sign(GLYPHS[k % GLYPHS.length], ...P(2.52), 0.55, 0.035, -a + Math.PI); gold.line(P(k % 3 ? 1.75 : 1.3), P(2.1), 0.03); } }
  chan.poly(CHANNEL, 0.15); chan.ring(LAMP.x, LAMP.z, 2.78, 0.12, (x, z) => roadD(x, z) > -0.9);

  const BS = 8, bw = Math.ceil(gold.nx / BS) + 2, bh = Math.ceil(gold.nz / BS) + 2, brush = new Float32Array(bw * bh); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const x = (i * BS) / px - W, z = (j * BS) / px - D; brush[j * bw + i] = clamp(noise2(x * 0.16 + 3, z * 0.2 + 7) * 0.7 + noise2(x * 0.5, z * 0.55 + 2) * 0.3, 0, 1) * 255; }
  const enc = (a: number, far: number): number => Math.round(clamp(0.5 + a / (2 * far), 0, 1) * 255), A = new Uint8Array(n * 4), B = new Uint8Array(n * 4); for (let j = 0, k = 0; j < gold.nz; j++) for (let i = 0; i < gold.nx; i++, k++) {
    A[k * 4] = enc(gold.a[k], 0.5); A[k * 4 + 1] = enc(chan.a[k], 0.5); A[k * 4 + 2] = enc(road.a[k], 1); A[k * 4 + 3] = 255; B[k * 4] = enc(joint.a[k], 0.5); B[k * 4 + 1] = tone[k] * 255; { const u = i / BS, v = j / BS, o = (v | 0) * bw + (u | 0), fu = u % 1, fv = v % 1; B[k * 4 + 2] = (brush[o] * (1 - fu) + brush[o + 1] * fu) * (1 - fv) + (brush[o + bw] * (1 - fu) + brush[o + bw + 1] * fu) * fv; } B[k * 4 + 3] = 0; }
  for (const [a, b, r, k] of WARM) { const e = r, i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - e + W) * px)), i1 = Math.min(gold.nx - 1, Math.ceil((Math.max(a[0], b[0]) + e + W) * px)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - e + D) * px)), j1 = Math.min(gold.nz - 1, Math.ceil((Math.max(a[1], b[1]) + e + D) * px)), dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-6; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) / px - W, z = (j + 0.5) / px - D, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1), q = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) / r; if (q < 1) { const o = (j * gold.nx + i) * 4 + 3; B[o] = Math.min(255, B[o] + 255 * k * (1 - q) * (1 - q)); } } }
  const tex = (d: Uint8Array): THREE.DataTexture => { const t = new THREE.DataTexture(d, gold.nx, gold.nz); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = lite ? 4 : 8; t.needsUpdate = true; return t; }, tA = tex(A), tB = tex(B);

  // ---- the sheet
  const pos: number[] = [], nor: number[] = [], kind: number[] = [], idx: number[] = []; type V = [number, number, number];
  const quad = (a: V, b: V, c: V, d: V, k: number, cells = 1): void => { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0], l = Math.hypot(nx, ny, nz) || 1, i0 = pos.length / 3, m = cells; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const u = i / m, v = j / m, q = (t: number): number => (a[t] * (1 - u) + b[t] * u) * (1 - v) + (d[t] * (1 - u) + c[t] * u) * v; pos.push(q(0), q(1), q(2)); nor.push(nx / l, ny / l, nz / l); kind.push(k); } for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const p = i0 + j * (m + 1) + i; idx.push(p, p + 1, p + m + 2, p, p + m + 2, p + m + 1); } };
  const P = (s: { x: number; z: number; rot: number }, u: number, y: number, v: number): V => { const [x, z] = world(s, u, v); return [x, y, z]; }, top = (s: Slab, y: number, k: number, cells = 1): void => quad(P(s, -s.hx, y, s.hz), P(s, s.hx, y, s.hz), P(s, s.hx, y, -s.hz), P(s, -s.hx, y, -s.hz), k, cells), skirt = (s: Slab, y: number, y0: number, k: number): void => { const { hx, hz } = s; for (const [[u0, v0], [u1, v1]] of [[[-hx, hz], [hx, hz]], [[hx, hz], [hx, -hz]], [[hx, -hz], [-hx, -hz]], [[-hx, -hz], [-hx, hz]]]) quad(P(s, u0, y0, v0), P(s, u1, y0, v1), P(s, u1, y, v1), P(s, u0, y, v0), k); };
  { // the court, to the rounded edge of the island: a fan of squares, so that bays can be cut out of it
    const r = BOUNDS.type === 'rect' ? BOUNDS.r : 2, N = 30, M = 26, ix = (i: number): number => -HX + (2 * HX * i) / N, iz = (j: number): number => -HZ + (2 * HZ * j) / M, i0 = pos.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { let x = ix(i), z = iz(j); const qx = Math.abs(x) - (HX - r), qz = Math.abs(z) - (HZ - r); if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz); if (l > r) { x = Math.sign(x) * (HX - r + (qx * r) / l); z = Math.sign(z) * (HZ - r + (qz * r) / l); } } pos.push(x, 0, z); nor.push(0, 1, 0); kind.push(VERT_KIND.court); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = i0 + j * (N + 1) + i; idx.push(a, a + N + 1, a + N + 2, a, a + N + 2, a + 1); } }
  top(MAT, MAT.h, VERT_KIND.star); skirt(MAT, MAT.h, -0.02, VERT_KIND.side); top(STACK_LOW, STACK_LOW.h, VERT_KIND.terrace); top(STACK, STACK.h, VERT_KIND.terrace); top(SLIM, SLIM.h, VERT_KIND.mould); top(NOTE, NOTE.h, VERT_KIND.terrace);
  for (const s of [RAMP_IN, RAMP_OUT, WEDGE] as Strip[]) { const q = stripBox(s), h = s.w / 2; quad(P(q, -q.hx, s.ha, h), P(q, q.hx, s.hb, h), P(q, q.hx, s.hb, -h), P(q, -q.hx, s.ha, -h), VERT_KIND.terrace); }
  // the way over the copper roof: a strip of its own that follows the slopes. It stops where the eave meets the court
  { const S = 0.25, seen = new Map<number, number>(), put = (i: number, j: number): number => { const k = j * 1000 + i, had = seen.get(k); if (had !== undefined) return had; const u = i * S - ATLAS.hx, v = j * S - ATLAS.hz, [x, z] = world(ATLAS, u, v), e = 0.15, h = (a: number, b: number): number => height(...world(ATLAS, clamp(a, -ATLAS.hx + 0.2, ATLAS.hx - 0.2), b)), gx = (h(u + e, v) - h(u - e, v)) / (2 * e), l = Math.hypot(gx, 1), c = Math.cos(ATLAS.rot), s = Math.sin(ATLAS.rot); pos.push(x, h(u, v) + 0.05, z); nor.push((-gx / l) * c, 1 / l, (gx / l) * s); kind.push(VERT_KIND.road); const q = pos.length / 3 - 1; seen.set(k, q); return q; };
    for (let j = 0; j < (2 * ATLAS.hz) / S; j++) for (let i = 0; i < (2 * ATLAS.hx) / S; i++) { const [x, z] = world(ATLAS, (i + 0.5) * S - ATLAS.hx, (j + 0.5) * S - ATLAS.hz); if (ROADS[2].nearest(x, z).d > 1.85) continue; const a = put(i, j), b = put(i, j + 1), c = put(i + 1, j + 1), d = put(i + 1, j); idx.push(a, b, c, a, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx); g.computeBoundingSphere();

  const saved = MAP.map((_, i) => (i < 11 ? 1 : 0)), mood = new THREE.Vector4(0, 0, 0, 0), col = (h: string): THREE.IUniform => ({ value: new THREE.Color(h) }), map = MAP.map((m) => new THREE.Vector3(m.x, m.z, m.r));
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0 }); mat.name = 'star floor'; mat.userData.ink = 0.5;
  patchMaterial(mat, { key: 'star-floor' + (lite ? '-lite' : ''), uniforms: { tFa: { value: tA }, tFb: { value: tB }, uMap: { value: map }, uSaved: { value: saved }, uMood: { value: mood }, uCourtA: col('#48528c'), uCourtB: col('#56619c'), uStarA: col('#7c80b0'), uStarB: col('#8c90bc'), uTerr: col('#6c75b6'), uRoad: col('#f4e7cc'), uGoldC: col('#f2c35c'), uNavy: col('#3b4792') },
    vertexPars: 'attribute float aKind; varying float vKind;', vertexPos: 'vKind = aKind;',
    fragPars: /* glsl */`varying float vKind; uniform sampler2D tFa, tFb; uniform vec3 uMap[12]; uniform float uSaved[12]; uniform vec4 uMood; uniform vec3 uCourtA, uCourtB, uStarA, uStarB, uTerr, uRoad, uGoldC, uNavy;
      vec4 fA, fB; float fGold, fChan, fEdge, fRoad, fLit, fAA, fMap; vec2 fuv(vec2 p){ return (p + vec2(${W.toFixed(1)}, ${D.toFixed(1)})) / vec2(${(2 * W).toFixed(1)}, ${(2 * D).toFixed(1)}); }
      float fh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 23758.5453); }
      /** stones in rings round the heart: x distance to the nearest joint, y a number for each */
      vec2 ringStones(vec2 p, float w, float len){ float r = length(p), i = floor(r / w), n = max(6.0, floor(6.28319 * (i + 0.5) * w / len)), u = (atan(p.x, p.y) / 6.28319 + 0.5) * n + fract(i * 0.618) , f = fract(u), q = fract(r / w); return vec2(min(min(q, 1.0 - q) * w, min(f, 1.0 - f) * 6.28319 * r / n), fh(vec2(i, mod(floor(u), n)))); }
      vec2 rowStones(vec2 p, float w, float len){ float j = floor(p.y / w), u = p.x / len + fract(j * 0.618) * 1.0, f = fract(u), q = fract(p.y / w); return vec2(min(min(q, 1.0 - q) * w, min(f, 1.0 - f) * len), fh(vec2(j, floor(u)))); }
      /** star of n points, pointing to +z: x distance inside, y which half of its point (light or dark) */
      vec2 facetStar(vec2 p, float n, float R, float r, float turn){ float a = atan(p.x, p.y) + turn, s = 6.28319 / n, k = floor(a / s + 0.5), b = a - k * s, l = length(p); vec2 q = vec2(abs(sin(b)), cos(b)) * l, A = vec2(0.0, R), B = vec2(sin(s * 0.5), cos(s * 0.5)) * r, e = B - A; return vec2((e.x * (q.y - A.y) - e.y * (q.x - A.x)) / length(e), step(0.0, b)); }
      float joint(float d, float w){ float k = min(1.0, w / max(fAA * 0.8, 1e-4)); return k * (1.0 - smoothstep(w, w + fAA * 1.4, d)); }`,
    fragColor: /* glsl */`
      vec2 fp = vWPos.xz, q = fp - vec2(${HEART.x.toFixed(2)}, ${HEART.z.toFixed(2)}); fA = texture2D(tFa, fuv(fp)); fB = texture2D(tFb, fuv(fp)); fAA = length(fwidth(fp)) * 0.55; fGold = fA.r - 0.5; fChan = fA.g - 0.5; fEdge = (fA.b - 0.5) * 2.0; fLit = 0.0; fRoad = 0.0; fMap = 0.0;
      int K = int(vKind + 0.5); vec3 c; float glowMap = 0.0, brush = fB.b - 0.5;
      if (K == 3 && fEdge > 0.10) discard;
      if (K == 4) { c = mix(vec3(0.80, 0.78, 0.92), uGoldC, 0.0); }
      else {
        if (K == 0) { vec2 s = ringStones(q, 2.35, 3.1); c = mix(uCourtA, uCourtB, 0.30 + 0.5 * s.y + 0.5 * brush); float in1 = smoothstep(20.0, 20.05, length(q)) * smoothstep(20.7, 20.65, length(q)); c = mix(c, uNavy * 1.05, in1 * 0.8); s.x = mix(s.x, 1.0, in1); c = mix(c, uNavy * 0.92, 0.85 * joint(s.x, 0.035)); c = mix(c, c * 1.16, joint(abs(s.x - 0.085), 0.018) * 0.55); }
        else if (K == 1) {
          float r = length(q); vec2 s = ringStones(q, 3.05, 4.4); c = mix(uStarA, uStarB, 0.25 + 0.5 * s.y + 0.6 * brush); float jn = joint(s.x, 0.022) * step(10.7, r); c = mix(c, uStarA * vec3(0.72, 0.73, 0.86), 0.75 * jn);
          float band = smoothstep(9.5, 9.5 + fAA, r) * smoothstep(10.7 + fAA, 10.7, r); c = mix(c, uNavy * 1.35, band); if (r < 9.5) c = mix(uStarA * vec3(0.80, 0.82, 0.96), uStarA * vec3(0.86, 0.88, 1.0), step(0.0, sin(atan(q.x, q.y) * 16.0)));
          vec2 st = facetStar(q, 8.0, 7.4, 2.5, 0.3927); float in2 = smoothstep(-fAA, fAA, st.x); c = mix(c, uStarA * mix(0.74, 0.84, st.y), in2); st = facetStar(q, 4.0, 9.3, 2.5, 0.0); in2 = smoothstep(-fAA, fAA, st.x); c = mix(c, mix(uStarB * 1.12, uStarB * 1.42, st.y), in2); c = mix(c, uGoldC, 0.9 * joint(abs(st.x), 0.035)); c = mix(c, uNavy * 1.2, smoothstep(1.1, 1.1 - fAA, r));
          for (int i = 0; i < 12; i++) { vec3 m = uMap[i]; float d = length(fp - m.xy) - m.z; if (d < 0.1) { c = mix(c, uNavy * (1.05 + 0.5 * uSaved[i] * smoothstep(0.0, -1.0, d)), smoothstep(fAA, -fAA, d)); glowMap = max(glowMap, uSaved[i] * step(d, 0.0) * (0.6 + 0.4 * smoothstep(-0.9, 0.0, d))); } } }
        else if (K == 5) { vec2 s = rowStones(fp * mat2(0.9928, -0.1197, 0.1197, 0.9928) + 0.4, 1.55, 2.3); c = mix(uTerr * vec3(0.80, 0.80, 0.94), uTerr * vec3(0.90, 0.90, 1.0), 0.3 + 0.4 * s.y + 0.6 * brush); c = mix(c, uNavy * 1.3, 0.7 * joint(s.x, 0.028)); }
        else { vec2 s = rowStones(fp + 0.3, 1.45, 2.15); c = mix(uTerr * 0.95, uTerr * 1.07, 0.3 + 0.4 * s.y + 0.6 * brush); c = mix(c, uNavy * 1.5, 0.62 * joint(s.x, 0.026)); }
        // gold let into the stone, with a dark line round it
        if (K < 2) { c = mix(c, uNavy * 0.8, 0.75 * (1.0 - smoothstep(0.03, 0.03 + fAA * 1.5, fGold))); float gk = smoothstep(fAA * 0.7, -fAA * 0.7, fGold); c = mix(c, uGoldC, gk); fLit = gk * (0.35 + glowMap); fMap = glowMap * (1.0 - gk); }
        // channels: a dark lip, and light in them
        if (K < 2) { c = mix(c, uNavy * 0.75, 1.0 - smoothstep(0.08, 0.08 + fAA, fChan)); float ck = smoothstep(fAA, -fAA, fChan); fLit = max(fLit, ck * 2.0); c = mix(c, vec3(1.0, 0.80, 0.42), ck); }
        // the road: ivory slabs, a gold line, a kerb that catches the light, and one clear line round it
        if (K != 5 || true) { c = mix(c, c * vec3(0.66, 0.66, 0.82), 0.75 * (1.0 - smoothstep(0.02, 0.34, fEdge)) * step(0.0, fEdge)); c = mix(c, uNavy * 0.72, 1.0 - smoothstep(0.055, 0.055 + fAA, fEdge)); fRoad = smoothstep(fAA * 0.6, -fAA * 0.6, fEdge);
          vec3 rd = uRoad * (0.955 + 0.07 * fB.g + 0.05 * brush); float core = smoothstep(-0.25, -0.25 - fAA, fEdge); rd = mix(uRoad * vec3(0.93, 0.92, 0.96), rd, core); rd = mix(rd, uRoad * vec3(0.74, 0.68, 0.66), 0.8 * smoothstep(fAA, -fAA * 0.4, fB.r - 0.5) * core); rd = mix(rd, uGoldC * vec3(0.98, 0.94, 0.86), smoothstep(fAA, -fAA, abs(fEdge + 0.215) - 0.042)); c = mix(c, rd, fRoad); fLit *= 1.0 - fRoad; fMap *= 1.0 - fRoad; }
      }
      c *= mix(vec3(0.60, 0.58, 0.78), vec3(1.0), smoothstep(0.30, 0.92, fA.a)); /* blue stone under a blue moon would glow like a screen */ c = mix(c, vec3(dot(c, vec3(0.34, 0.50, 0.16))) * vec3(1.02, 0.99, 1.06), 0.42 * smoothstep(0.5, 0.95, uNight) * (1.0 - fRoad)); diffuseColor.rgb = c;`,
    fragRough: 'roughnessFactor = mix(0.85, 0.5, step(0.3, fLit) * step(fLit, 1.5));',
    fragNormal: lite ? undefined : /* glsl */`if (fEdge < 0.02 && fEdge > -0.16 && vKind < 3.5) { vec2 fp = vWPos.xz; float e = 0.05; vec2 gd = vec2(texture2D(tFa, fuv(fp + vec2(e, 0.0))).b - texture2D(tFa, fuv(fp - vec2(e, 0.0))).b, texture2D(tFa, fuv(fp + vec2(0.0, e))).b - texture2D(tFa, fuv(fp - vec2(0.0, e))).b); float l = length(gd); if (l > 0.01) normal = normalize(normal + (viewMatrix * vec4(gd.x / l, 0.0, gd.y / l, 0.0)).xyz * 0.95 * smoothstep(-0.13, -0.09, fEdge)); }`,
    fragEmissive: /* glsl */`{ vec2 fp = vWPos.xz; float d = length(fp - vec2(${LAMP.x.toFixed(2)}, ${LAMP.z.toFixed(2)})), run = fract(d * 0.14 + uTime * 0.32), pulse = smoothstep(0.70, 0.95, run); if (fLit > 1.5) totalEmissiveRadiance += mix(vec3(1.0, 0.70, 0.28), vec3(1.0, 0.95, 0.74), 0.45 + 0.55 * pulse) * (0.55 + 0.75 * uNight + 0.35 * pulse); else if (fLit > 0.01) totalEmissiveRadiance += vec3(1.0, 0.72, 0.30) * (fLit * (0.05 + 0.34 * uNight) + max(0.0, fLit - 0.36) * 0.5) * (0.85 + 0.15 * sin(uTime * 0.9 - d * 0.5)); totalEmissiveRadiance += vec3(0.10, 0.20, 0.62) * fMap * (0.10 + 0.9 * uNight); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.56, 0.22) * (fB.a * fB.a * 1.1 + fB.a * 1.3) * 1.5 * smoothstep(0.35, 0.9, uNight) * step(vKind, 1.5); totalEmissiveRadiance += vec3(0.20, 0.17, 0.13) * uNight * 0.30 * step(0.5, fRoad); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'terrain'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.layers.set(LAYER.OPAQUE); mesh.userData.noContact = true;
  return { mesh, saved, mood,
    feet(def, root, skip) { const f = landOf(def), sky = contact(f, root, new Set(skip)), St = 6, nx = Math.ceil(gold.nx / St), nz = Math.ceil(gold.nz / St), s = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) s[j * (nx + 1) + i] = f.grid(sky, clamp((i * St) / px - W, -HX, HX), clamp((j * St) / px - D, -HZ, HZ));
      for (let j = 0, k = 0; j < gold.nz; j++) for (let i = 0; i < gold.nx; i++, k++) { const u = i / St, v = j / St, a = u | 0, b = v | 0, fu = u - a, fv = v - b, o = b * (nx + 1) + a; A[k * 4 + 3] = clamp((s[o] * (1 - fu) + s[o + 1] * fu) * (1 - fv) + (s[o + nx + 1] * (1 - fu) + s[o + nx + 2] * fu) * fv, 0, 1) * 255; } tA.needsUpdate = true; },
    dispose() { tA.dispose(); tB.dispose(); g.dispose(); mat.dispose(); } };
}
