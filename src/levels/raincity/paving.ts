/**
 * The ground of Rain City, painted: one big picture seen from above (streets, rail bed, pavements, the umbrella in front of the clock tower, stones only here and there)
 * on a plain sheet of ground, with kerbs, copings and rails as real things on top. A second, tiny picture says where the puddles lie, where the street is and where the walls stand.
 * The paint is made for sunshine; wet.ts makes it wet.
 */
import { Path } from '@/sim/path';
import { Rng } from '@/core/rng';
import { clamp, noise2, smooth } from '@/core/math';
import { Geo, type V3 } from '@/kit';
import { detail } from '@/core/detail';
import * as THREE from 'three';
import { GAUGE, HOUSES, HX, HZ, PATHS, R as CR, RAIL_LEN, TERRACES, TOWER, canalSd, deckY, onBridge, pavement, railAt } from './plan';
import { TRACK } from './cloud';
import type { LevelDef } from '../types';
import { landOf } from '@/kit/terrain';
import { contact } from '@/kit/terrain/contact';

type P2 = [number, number];
const paths = PATHS.map((p, i) => new Path(p.pts, p.width, i));
/** ground height of the finished paving incl. bridge deck */
const topY = (x: number, z: number): number => pavement(x, z) + (onBridge(x, z, 0.2) ? deckY(x) : 0);

/** coarse lookup of distances to things, 0.25 u cells */
const ST = 0.25, NX = Math.round((2 * HX) / ST) + 1, NZ = Math.round((2 * HZ) / ST) + 1;
interface Maps { road: Float32Array; rail: Float32Array; house: Float32Array }
let maps: Maps | null = null;
function field(): Maps {
  if (maps) return maps; const road = new Float32Array(NX * NZ).fill(9), rail = new Float32Array(NX * NZ).fill(9), house = new Float32Array(NX * NZ).fill(9);
  const splat = (a: Float32Array, x: number, z: number, r: number): void => { const i0 = Math.max(0, Math.ceil((x - r + HX) / ST)), i1 = Math.min(NX - 1, Math.floor((x + r + HX) / ST)), j0 = Math.max(0, Math.ceil((z - r + HZ) / ST)), j1 = Math.min(NZ - 1, Math.floor((z + r + HZ) / ST)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * ST - HX - x, j * ST - HZ - z); if (d < a[j * NX + i]) a[j * NX + i] = d; } };
  for (const p of paths) for (let s = -3; s <= p.length + 0.6; s += 0.2) { const q = p.at(Math.max(0, s)); const e = Math.min(0, s); splat(road, q.x + q.tx * e, q.z + q.tz * e, 2.6); }
  for (let s = 10; s < RAIL_LEN - 10; s += 0.2) { const q = railAt(s); if (Math.abs(q.x) < HX + 1) splat(rail, q.x, q.z, 1.6); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i * ST - HX, z = j * ST - HZ; let d = 9; for (const h of HOUSES) { const flip = Math.abs(Math.sin(h.rot)) > 0.5, hx = (flip ? h.d : h.w) / 2, hz = (flip ? h.w : h.d) / 2; const a = Math.abs(x - h.x) - hx, b = Math.abs(z - h.z) - hz; d = Math.min(d, Math.max(a, b) < 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0))); } d = Math.min(d, Math.max(Math.abs(x - TOWER.x), Math.abs(z - TOWER.z)) - TOWER.w / 2 - 0.15); for (const t of TERRACES) { const a = Math.abs(x - t.x) - t.hx, b = Math.abs(z - t.z) - t.hz; d = Math.min(d, Math.max(a, b)); } house[j * NX + i] = d; }
  return (maps = { road, rail, house });
}
const look = (a: Float32Array, x: number, z: number): number => { const u = clamp((x + HX) / ST, 0, NX - 1.001), v = clamp((z + HZ) / ST, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + NX] * (1 - f) + a[k + NX + 1] * f) * g; };
export const roadD = (x: number, z: number): number => look(field().road, x, z);
export const railD = (x: number, z: number): number => look(field().rail, x, z);
export const houseD = (x: number, z: number): number => look(field().house, x, z);

/** Where water stands when it has rained: nine pools and no more, each where there is something worth seeing upside down (the clock, the shop windows, a lamp). None on a road, none within a step of a place to build. x, z, half width, half depth */
const POOLS: [number, number, number, number][] = [[-23.9, -16.5, 2.3, 1.0], [-6.2, -17.5, 2.4, 0.95], [8.3, -12.7, 2.2, 1.0], [23.5, -17.6, 2.2, 1.05], [24.7, 10.2, 2.3, 1.25], [11.9, 12.9, 1.7, 0.8], [9.4, 5.25, 2.5, 0.62], [20.8, 22.7, 2.4, 1.05], [0.9, 23.3, 2.0, 0.8]];
/**
 * > 0.5 where water stands, the outline is drawn at 0.5; the value climbs half a step for every unit inward. Far from water it rests at 0.3, and it sinks to 0 round a place to build: there the ground shines of nothing at all (wet.ts)
 */
function puddle(x: number, z: number, plots: { x: number; z: number }[]): number {
  let p = 9, v = -9; for (const q of plots) p = Math.min(p, Math.hypot(q.x - x, q.z - z)); const wob = (noise2(x * 0.55 + 3.7, z * 0.75 + 1.1) - 0.5) * 1.1 + (noise2(x * 1.5, z * 1.7 + 8) - 0.5) * 0.3;
  for (const [cx, cz, rx, rz] of POOLS) { const d = Math.hypot((x - cx - 0.35 * (z - cz)) / rx, (z - cz) / rz); if (d < 2.2) v = Math.max(v, (1 - d + wob) * rz * 1.15); }
  v = Math.min(v, roadD(x, z) - 2.15, canalSd(x, z) - 0.7, houseD(x, z) - 0.25, p - 2.9); return Math.max(0.3 * smooth(1.8, 2.5, p), clamp(0.5 + v * 0.5, 0, 1) * (p < 2.5 ? 0 : 1));
}
const lin = (r: number, g: number, b: number): V3 => [r, g, b];
/** the kerb of the streets is blue stone: a line between the light road and the dark setts */
const KERB = lin(0.60, 0.70, 0.80);
const COPE = [lin(1, 1, 1), lin(0.94, 0.95, 0.97), lin(1.05, 1.04, 1.01)];
/** one stone with sloping shoulders from four corners (any convex quad), sharing 8 vertices */
function block(g: Geo, c: P2[], top: number, col: V3, dome = 0.2, inset = 0.045, drop = 0.14): void {
  const mx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, mz = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4, a = g.verts;
  let ar = 0; for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar > 0) c = [c[3], c[2], c[1], c[0]];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { let x = c[k][0], z = c[k][1]; const dx = x - mx, dz = z - mz, l = Math.hypot(dx, dz) || 1; if (r === 0) { const e = Math.min(0.4, inset * 1.4 / l); x -= dx * e; z -= dz * e; } const y = topY(x, z) + top - (r ? drop : 0); const n = r ? 1.5 : dome, ny = r ? 0.5 : 1, q = 1 / Math.hypot(n, ny); g.v(x, y, z, (dx / l) * n * q, ny * q, (dz / l) * n * q, x, z, y, (dx / l) * n * q, (dz / l) * n * q, ny * q, 2); g.c!.push(col[0], col[1], col[2]); }
  g.quad(a, a + 1, a + 2, a + 3); for (let k = 0; k < 4; k++) { const b = (k + 1) % 4; g.quad(a + k, a + 4 + k, a + 4 + b, a + b); }
}

export interface Paving { sheet: THREE.BufferGeometry; paint: THREE.CanvasTexture; field: THREE.DataTexture; kerbs: Geo; rails: Geo }
/** colours in sunshine */
const C = { yard: '#668795', isle: '#72907f', road: '#d6ccb4', roadLine: '#a89d86', bed: '#8b999c', slab: '#8fa3aa', slabLine: '#647d88', line: '#456878', kerbLine: '#2f4a5e', kerb: '#8093a2', zebra: '#eee6d2' };

function picture(R: Rng): HTMLCanvasElement {
  const PX = detail.name === 'low' ? 24 : 40, cv = document.createElement('canvas'); cv.width = 2 * HX * PX; cv.height = 2 * HZ * PX; const g = cv.getContext('2d')!; g.scale(PX, PX); g.translate(HX, HZ); g.lineCap = g.lineJoin = 'round';
  const col = new THREE.Color(), mix = (hex: string, k: number): string => { col.set(hex); const q = (v: number): number => Math.round(clamp(v * k, 0, 1) * 255); col.convertLinearToSRGB(); return `rgb(${q(col.r)},${q(col.g)},${q(col.b)})`; };
  const poly = (c: P2[]): void => { g.beginPath(); c.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  const stone = (c: P2[], fill: string, line: string, w = 0.07): void => { poly(c); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = w; g.stroke(); };
  const some = (x: number, z: number, k: number): number => noise2(x * 0.17 + k, z * 0.21 + k * 1.7) * 0.72 + noise2(x * 0.55 + k, z * 0.6) * 0.28;
  g.fillStyle = C.yard; g.fillRect(-HX, -HZ, 2 * HX, 2 * HZ); g.fillStyle = C.isle; g.fillRect(-HX, 1.5, HX - 12.5, HZ);
  // broad brush: a darker and a lighter tone in big calm shapes
  for (let k = 0; k < 90; k++) { const x = R.range(-HX, HX), z = R.range(-HZ, HZ), r = R.range(1.2, 3.4), isle = x < -12 && z > 2; g.fillStyle = mix(isle ? C.isle : C.yard, k % 2 ? 1.06 : 0.93); g.beginPath(); g.ellipse(x, z, r * 1.7, r * 0.55, R.range(-0.25, 0.25), 0, 7); g.fill(); }
  // stones where the brush had the patience: long courses, never everywhere
  for (let v = -HZ; v < HZ; v += 0.62) { let u = -HX - R.next(); while (u < HX) { const w = R.range(0.72, 1.25), x = u + w / 2, z = v + 0.31, q = some(x, z, 3); if (q > 0.515 + (R.next() - 0.5) * 0.07) { const W = (a: number, b: number): P2 => [a, b + 0.16 * Math.sin(a * 0.42 + b * 0.1)], isle = x < -12 && z > 2; stone([W(u, v), W(u + w, v), W(u + w, v + 0.62), W(u, v + 0.62)], mix(isle ? C.isle : C.yard, R.pick([0.9, 1, 1.05, 1.12])), isle ? '#5b7a6e' : C.line); } u += w; } }
  // the square before the clock tower is an umbrella seen from above
  { const x = TOWER.x, z = TOWER.z + 4.9, r = 6.3; for (let k = 0; k < 8; k++) { const a = ((k - 0.5) / 8) * Math.PI * 2, b = ((k + 0.5) / 8) * Math.PI * 2, P = (t: number, q: number): P2 => [x + Math.sin(t) * q, z + Math.cos(t) * q], c = P((a + b) / 2, r * 0.86), e0 = P(a, r), e1 = P(b, r); g.beginPath(); g.moveTo(x, z); g.lineTo(e0[0], e0[1]); g.quadraticCurveTo(c[0], c[1], e1[0], e1[1]); g.closePath(); g.fillStyle = k % 2 ? '#c7c0ac' : '#b97f72'; g.fill(); g.strokeStyle = '#7d6e74'; g.lineWidth = 0.09; g.stroke(); }
    for (const q of [0.34, 0.66]) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = ((k - 0.5) / 8) * Math.PI * 2, b = ((k + 0.5) / 8) * Math.PI * 2, P = (t: number, e: number): P2 => [x + Math.sin(t) * e, z + Math.cos(t) * e], c = P((a + b) / 2, r * q * 0.88), e0 = P(a, r * q), e1 = P(b, r * q); if (!k) g.moveTo(e0[0], e0[1]); g.quadraticCurveTo(c[0], c[1], e1[0], e1[1]); } g.strokeStyle = 'rgba(94,80,92,.55)'; g.lineWidth = 0.07; g.stroke(); } g.beginPath(); g.arc(x, z, 0.4, 0, 7); g.fillStyle = '#8c6a4e'; g.fill(); }
  // pavements along the fronts
  for (const [x0, z0, x1, z1] of [[-29.6, -21.4, 2.0, -20.0], [13.4, -21.4, 29.4, -20.0], [26.0, -20.2, 27.4, 2.1], [6.0, 1.6, 17.2, 3.9], [5.0, -5, 6.4, 3.9], [16.8, -5, 18.0, 3.9], [-27.6, 3.4, -26.6, 15.2], [23.6, 18.8, 30, 19.9]] as const) { const lx = x1 - x0 > z1 - z0, L = lx ? x1 - x0 : z1 - z0; let u = 0; while (u < L - 0.05) { let w = R.range(1.15, 1.9); if (L - u - w < 0.8) w = L - u; stone(lx ? [[x0 + u, z0], [x0 + u + w, z0], [x0 + u + w, z1], [x0 + u, z1]] : [[x0, z0 + u], [x1, z0 + u], [x1, z0 + u + w], [x0, z0 + u + w]], mix(C.slab, R.pick([0.96, 1, 1.04])), C.slabLine, 0.06); u += w; } }
  // the bed of the rails, then the streets over it
  g.beginPath(); for (let s = 0; s < RAIL_LEN; s += 0.4) { const q = railAt(s); if (s) g.lineTo(q.x, q.z); else g.moveTo(q.x, q.z); } g.strokeStyle = '#7e9096'; g.lineWidth = 2.16; g.stroke(); g.strokeStyle = C.bed; g.lineWidth = 2.0; g.stroke();
  for (let s = 0; s < RAIL_LEN; s += 1.3) { const q = railAt(s), w = 1; g.beginPath(); g.moveTo(q.x - q.tz * w, q.z + q.tx * w); g.lineTo(q.x + q.tz * w, q.z - q.tx * w); g.strokeStyle = '#8b999b'; g.lineWidth = 0.05; g.stroke(); }
  const trace = (p: Path): void => { g.beginPath(); const q0 = p.at(0); g.moveTo(q0.x - q0.tx * 4, q0.z - q0.tz * 4); for (let s = 0; s <= p.length; s += 0.25) { const q = p.at(s); g.lineTo(q.x, q.z); } };
  // where the two streets run together the tongue of yard between them ends blunt, not in a thorn
  const fork: { s: number; a: P2; b: P2 }[] = []; { const gap = (s: number): { d: number; s: number } => { const q = paths[1].at(s); return paths[0].nearest(q.x, q.z); }; let s = 0; while (s < paths[1].length && gap(s).d > 0.4) s += 0.05; for (; s > 0; s -= 0.05) { const n = gap(s); if (n.d > 6) break; const q = { ...paths[1].at(s) }, o = paths[0].at(n.s); fork.unshift({ s, a: [q.x, q.z], b: [o.x, o.z] }); } }
  const web = (grow: number): void => { const f = fork.filter((q) => q.s >= fork[0].s + 0.62 - grow); if (!f.length) return; g.beginPath(); f.forEach((q, k) => (k ? g.lineTo(q.a[0], q.a[1]) : g.moveTo(q.a[0], q.a[1]))); for (let k = f.length; k-- > 0; ) g.lineTo(f[k].b[0], f[k].b[1]); g.closePath(); g.fillStyle = g.strokeStyle; g.fill(); };
  for (const [w, colour, grow] of [[4.08, C.kerbLine, 0.53], [3.84, C.kerb, 0.41], [3.22, C.roadLine, 0.1], [3.02, C.road, 0]] as const) { g.lineCap = 'butt'; g.strokeStyle = colour; for (const p of paths) { trace(p); g.lineWidth = w; g.stroke(); } web(grow); }
  // flagstones across the street, drawn thinly, two out of three left to the eye
  paths.forEach((p, pi) => { const q = { x: 0, z: 0, tx: 0, tz: 0 }, at = (s: number, l: number): P2 => { p.at(clamp(s, 0, p.length), 0, q); return [q.x - q.tz * l, q.z + q.tx * l]; }; let row = 0;
    for (let s = -1; s < p.length; s += 1.18, row++) { const cut = [-1.46, -0.5 + (row % 2 ? 0.34 : -0.1), 0.46 + (row % 2 ? 0.2 : -0.3), 1.46]; for (let k = 0; k < 3; k++) { const m = at(s + 0.6, (cut[k] + cut[k + 1]) / 2); if (s > p.length - 1.4 || (pi && paths[0].nearest(m[0], m[1]).d < 2.4) || some(m[0], m[1], 11) < 0.47 + R.next() * 0.1) continue; stone([at(s, cut[k]), at(s, cut[k + 1]), at(s + 1.18, cut[k + 1]), at(s + 1.18, cut[k])], mix(C.road, R.pick([0.965, 1, 1.035])), '#bdb39c', 0.05); } } });
  // one great star of pale stone let into the road, where the dragon's passengers step off: two rings, eight points, a small star on each
  { const p = paths[0], a = p.at(p.nearest(9.4, 15.6).s), star = (x: number, z: number, n: number, r: number, q: number, turn: number): void => { g.beginPath(); for (let k = 0; k < n * 2; k++) { const t = turn + (k / (n * 2)) * Math.PI * 2, e = k % 2 ? r * q : n === 8 && k % 4 ? r * 0.66 : r; if (k) g.lineTo(x + Math.sin(t) * e, z + Math.cos(t) * e); else g.moveTo(x + Math.sin(t) * e, z + Math.cos(t) * e); } g.closePath(); g.fill(); };
    g.strokeStyle = '#bfb298'; for (const [r, w] of [[1.34, 0.09], [1.12, 0.05]]) { g.lineWidth = w; g.beginPath(); g.arc(a.x, a.z, r, 0, 7); g.stroke(); } g.fillStyle = '#c6b99f'; star(a.x, a.z, 8, 1.08, 0.36, 0.2); g.fillStyle = C.zebra; star(a.x, a.z, 4, 0.62, 0.34, 0.2); }
  return cv;
}

/** all ground in world space */
export function pave(plots: { x: number; z: number }[]): Paving {
  const R = new Rng('paviour'), kerbs = new Geo(); kerbs.c = [];
  // ---- the sheet: whole squares where it is flat, half squares where something happens
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], ids = new Map<number, number>(), H = 0.5, vert = (i: number, j: number): number => { const k = j * 1000 + i, old = ids.get(k); if (old !== undefined) return old; const x = i * H - HX, z = j * H - HZ, e = 0.12, dx = topY(x + e, z) - topY(x - e, z), dz = topY(x, z + e) - topY(x, z - e), q = 1 / Math.hypot(dx, 2 * e, dz); pos.push(x, topY(x, z), z); nor.push(-dx * q, 2 * e * q, -dz * q); const n = pos.length / 3 - 1; ids.set(k, n); return n; };
  const quad = (i: number, j: number, w: number): void => { const a = vert(i, j), b = vert(i, j + w), c = vert(i + w, j + w), d = vert(i + w, j); idx.push(a, b, c, a, c, d); }, open = (x: number, z: number): boolean => (canalSd(x, z) >= 0.02 || onBridge(x, z, 0)) && houseD(x, z) > -0.4, inSlab = (x: number, z: number): boolean => { const qx = Math.abs(x) - (HX - CR), qz = Math.abs(z) - (HZ - CR); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) < CR - 0.02; };
  for (let j = 0; j < 4 * HZ; j += 2) for (let i = 0; i < 4 * HX; i += 2) { const cell: [number, number][] = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]], ok = cell.map(([a, b]) => { const x = (a + 0.5) * H - HX, z = (b + 0.5) * H - HZ; return open(x, z) && inSlab(x, z); }); let lo = 9, hi = -9; for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) { const y = topY((i + a) * H - HX, (j + b) * H - HZ); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (ok.every(Boolean) && hi - lo < 0.002) quad(i, j, 2); else cell.forEach(([a, b], k) => { if (ok[k]) quad(a, b, 1); }); }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sheet.setIndex(idx);
  const paint = new THREE.CanvasTexture(picture(R)); paint.colorSpace = THREE.SRGBColorSpace; paint.flipY = false; paint.anisotropy = 8; paint.generateMipmaps = true; paint.minFilter = THREE.LinearMipmapLinearFilter; paint.wrapS = paint.wrapT = THREE.ClampToEdgeWrapping;
  // ---- r puddles and places to build · g street 1 … 0 · b nearness of a wall, 1 = at its foot
  const FX = 240, FZ = 208, d = new Uint8Array(FX * FZ * 4); for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) { const x = ((i + 0.5) / FX) * 2 * HX - HX, z = ((j + 0.5) / FZ) * 2 * HZ - HZ, o = (j * FX + i) * 4; d[o] = puddle(x, z, plots) * 255; d[o + 1] = smooth(2.1, 1.1, roadD(x, z)) * 255; d[o + 2] = clamp(1 - houseD(x, z) / 2, 0, 1) * 255; d[o + 3] = 255; /* a: the feet of what stands here, see feet() */ }
  const field = new THREE.DataTexture(d, FX, FZ); field.minFilter = field.magFilter = THREE.LinearFilter; field.needsUpdate = true;

  // ---- kerbs beside the streets
  const put = (c: P2[], top: number, dome = 0.12, tone: V3 = [1, 1, 1]): void => { const x = (c[0][0] + c[2][0]) / 2, z = (c[0][1] + c[2][1]) / 2; if (!inSlab(x, z)) return; for (const p of c) { p[0] = clamp(p[0], -HX, HX); p[1] = clamp(p[1], -HZ, HZ); } block(kerbs, c, top, R.pick(COPE).map((v, k) => v * tone[k]) as unknown as V3, dome); };
  const lineFree = (x: number, z: number): boolean => (canalSd(x, z) > 0.5 || onBridge(x, z, -0.25)) && houseD(x, z) > 0.02, q = { x: 0, z: 0, tx: 0, tz: 0 };
  paths.forEach((p, pi) => { const other = pi ? paths[0] : paths[1], clear = pi ? 1.95 : 1.6, at = (s: number, l: number): P2 => { p.at(Math.max(0, s), 0, q); const e = Math.min(0, s); return [q.x + q.tx * e - q.tz * l, q.z + q.tz * e + q.tx * l]; };
    for (const sd of [-1, 1]) { let s = 0.2; while (s < p.length - 0.2) { const L = R.range(1.5, 2.3), m = at(s + L / 2, sd * 1.74); let clash = false; for (let k = 0; k <= 2; k++) { const e = at(s + (L * k) / 2, sd * 1.74); if (other.nearest(e[0], e[1]).d < clear || railD(e[0], e[1]) < 1.25 || !lineFree(e[0], e[1]) || onBridge(e[0], e[1], 0.3)) clash = true; } if (!clash && m) { const l0 = sd * 1.6, l1 = sd * 1.92, n = 2; for (let k = 0; k < n; k++) { const a = s + (L * k) / n, e = s + (L * (k + (k === n - 1 ? 0.98 : 1))) / n; put([at(a, l0), at(e, l0), at(e, l1), at(a, l1)], 0.085, 0.12, KERB); } } s += L; } } });
  // ---- coping along the canal
  const cope = (a: P2, b: P2, n: P2): void => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let u = 0; while (u < L - 0.05) { let w = R.range(1.5, 2.4); if (L - u - w < 0.9) w = L - u; const m: P2 = [a[0] + tx * (u + w / 2) + n[0] * 0.25, a[1] + tz * (u + w / 2) + n[1] * 0.25]; if (!onBridge(m[0], m[1], 0.12)) { const at = (s: number, v: number): P2 => [a[0] + tx * s + n[0] * v, a[1] + tz * s + n[1] * v]; put([at(u, -0.08), at(u + w * 0.985, -0.08), at(u + w * 0.985, 0.56), at(u, 0.56)], 0.11, 0.1); } u += w; } };
  cope([-6.5, -3.5], [-6.5, 26], [1, 0]); cope([-12.5, 4.1], [-12.5, 26], [-1, 0]); cope([-30, 2.5], [-14.1, 2.5], [0, 1]);
  for (let k = 0; k < 3; k++) { const a0 = (k / 3) * (Math.PI / 2), a1 = ((k + 1) / 3) * (Math.PI / 2) - 0.012; const P = (a: number, r: number): P2 => [-14.1 + Math.sin(a) * r, 4.1 - Math.cos(a) * r]; put([P(a0, 1.68), P(a1, 1.68), P(a1, 1.04), P(a0, 1.04)], 0.11, 0.1); }

  // ---- grooved rails
  const rails = new Geo(); const prof: P2[] = [[-0.07, -0.12], [-0.07, 0.016], [-0.06, 0.026], [-0.005, 0.03], [0.005, 0.022], [0.012, -0.03], [0.034, -0.03], [0.04, 0.012], [0.05, 0.02], [0.06, 0.012], [0.065, -0.12]];
  for (const sd of [-1, 1]) { const base = rails.verts; let n = 0; for (let s = 44 - TRACK; s <= RAIL_LEN - 43.99 + TRACK; s += 0.6) { const q = railAt(s); prof.forEach(([a, y], k) => { const l = sd * (GAUGE / 2 - a); const x = clamp(q.x - q.tz * l, -TRACK, TRACK), z = q.z + q.tx * l; const p0 = prof[Math.max(0, k - 1)], p1 = prof[Math.min(prof.length - 1, k + 1)]; let na = -(p1[1] - p0[1]), ny = p1[0] - p0[0]; const L = Math.hypot(na, ny); na /= L; ny /= L; rails.v(x, topY(x, z) + y + 0.012, z, q.tz * sd * na * 1, ny, -q.tx * sd * na, s, a, y, 0, ny, na, 2); }); n++; }
    const w = prof.length; for (let k = 0; k < n - 1; k++) for (let j = 0; j < w - 1; j++) { const a = base + k * w + j; if (sd > 0) rails.quad(a, a + 1, a + w + 1, a + w); else rails.quad(a, a + w, a + w + 1, a + 1); } }
  return { sheet, paint, field, kerbs, rails };
}
/** Lamps, barrels, benches and doorsteps get a dark foot on the stone: how much sky each patch of paving keeps goes into the free channel of its field. Once, when everything stands. */
export function feet(def: LevelDef, root: THREE.Object3D, tex: THREE.DataTexture, skip: THREE.Object3D[]): void {
  const f = landOf(def), sky = contact(f, root, new Set(skip)), { data: d, width: w, height: h } = tex.image as { data: Uint8Array; width: number; height: number };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ((i + 0.5) / w) * 2 * HX - HX, z = ((j + 0.5) / h) * 2 * HZ - HZ; d[(j * w + i) * 4 + 3] = onBridge(x, z, -0.45) ? 255 : clamp(f.grid(sky, x, z), 0, 1) * 255; } tex.needsUpdate = true; // the quays under the bridge are not things on its road
}
