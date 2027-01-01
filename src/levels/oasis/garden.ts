/** Water and what lives off it: palms with their roots in the pool, barley beds, the rill, a shaduf. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { LevelDef } from '../types';
import type { Rng } from '@/core/rng';
import { createStream, type Stream } from '@/render/water';
import { plant } from '@/kit/flora';
import { buildGrass } from '@/kit/grass';
import { mask as m, scatter, type Mask, type Spot, type Terrain } from '@/kit/terrain';
import { rocks } from '@/kit/rocks';
import { Batch, box, lathe, log, ring, rope, sheet, tube, type V3 } from '@/kit';
import { bucket } from '@/kit';
import { lerp, noise2, smooth } from '@/core/math';
import { BEDS, ISLET, MOUTHS, PALMS, RILL, STALLS, WATER_Y, ground, pool, roads, rock } from './land';
import { cushion, jar } from './bazaar';
import { CAT, DOCK, MOSAIC, POST, WYRM } from './wonders';

export const bedMask: Mask = (x, z) => { let k = 0; for (const q of BEDS) k = Math.max(k, m.box(q.x, q.z, q.hx, q.hz, q.rot, 0.12)(x, z, 0, 0, null as never)); return k; };
/** nothing grows on the mosaic, through the ribs or round the feet of the cat */
const clear: Mask = (x, z) => ([[...MOSAIC, 0.25], [...CAT, 0.3], [...POST, 0.5], [...DOCK, 0.3], [...WYRM, -0.4]].some(([a, b, r, q]) => Math.hypot(x - a, z - b) < r + q) ? 0 : 1);
const spot = (x: number, z: number, rot: number, scale: number, r: number, y = ground(x, z)): Spot => ({ x, y, z, rot, scale, nx: 0, ny: 1, nz: 0, r });

export function plants(engine: Engine, def: LevelDef, rng: Rng, T: Terrain): THREE.Group {
  const g = new THREE.Group(), low = engine.quality.name === 'low'; const palms = PALMS.map(([x, z, rot, s], i) => spot(x, z, rot, s, ((i * 0.37) % 1)));
  // and a few young ones where the ground is damp
  palms.push(...[[-17.9, 11.0, 0.42], [-6.4, 10.6, 0.36], [-23.6, 12.6, 0.46], [-3.4, 16.6, 0.40], [-29.0, -7.6, 0.5]].map(([x, z, s], i) => spot(x, z, i * 2.1, s, i * 0.21))); g.add(plant(engine, 'datePalm', palms, { terrain: T, lod: low ? 2 : 1, variants: 2, leaf: '#6f9f48', leaf2: '#93b552' }));
  g.add(buildGrass(engine, def, { kind: 'barley', mask: bedMask, on: [], density: 1.15, height: 0.62, tip: '#d9c069', head: '#e6cc7c' }).group);
  g.add(buildGrass(engine, def, { kind: 'reeds', mask: m.all(m.shore(-0.35, 0.14, 0.08), m.patches(0.22, 0.42, 0.06, 6), (x, z) => (z < 24.6 && Math.hypot(x - ISLET.x, z - ISLET.z) > 2.2 ? 1 : 0)), on: [], density: 0.85, height: 0.8 }).group);
  g.add(buildGrass(engine, def, { kind: 'dune', mask: m.all(m.patches(0.10, 0.20, 0.03, 11), clear, /* nobody lets it grow between the jars and the vats */ m.not(m.any(...Object.values(STALLS).map((q) => m.box(q.x, q.z, q.hx + 0.1, q.hz + 0.45, q.rot, 0.1)))), (x, z) => (rock(x, z) < -1 && pool(x, z) > 1.25 ? 1 : 0), (x, z) => smooth(0.75, 0.4, Math.abs(ground(x + 0.4, z) - ground(x - 0.4, z)))), on: [], density: 0.5, height: 0.7, dryness: 0.6 }).group);
  g.add(buildGrass(engine, def, { kind: 'wild', mask: m.all((x, z) => smooth(1.42, 1.18, pool(x, z)), m.above(-0.24, 0.05), m.patches(0.3, 0.55, 0.08, 2)), on: [], density: 0.55, height: 0.5, dryness: 0.35 }).group);
  const free = { road: 0.4, plot: 0.4, collider: 0.25, edge: 0.5 };
  g.add(plant(engine, 'dryTuft', scatter({ def, rng: rng.fork('tuft'), count: low ? 14 : 22, radius: 0.8, avoid: free, cluster: { freq: 0.10, amount: 1, seed: 3 }, slope: 0.35, mask: (x, z) => (pool(x, z) > 1.3 && rock(x, z) < -0.8 ? clear(x, z, 0, 0, null as never) : 0), scale: [0.9, 1.5] }), { terrain: T, lod: low ? 2 : 1, variants: 1, castShadow: false }));
  g.add(plant(engine, 'agave', [[-19.4, 0.6, 0.8], [-18.6, 1.3, 0.6], [6.9, -14.2, 0.9], [8.9, -13.2, 0.7], [14.5, -15.6, 0.8], [18.75, -16.9, 1.0], [19.1, -16.1, 0.7], [19.35, -17.6, 0.7], [-2.3, -20.6, 0.9], [-1.9, -19.6, 0.6], [28.8, 9.8, 0.8], [-1.6, 13.6, 0.8]].map(([x, z, s], i) => spot(x, z, i * 1.7, s * 1.25, (i * 0.31) % 1)), { terrain: T, lod: 1, variants: 1 }));
  g.add(plant(engine, 'aloe', scatter({ def, rng: rng.fork('aloe'), count: 14, radius: 1.2, avoid: free, slope: 0.4, mask: (x, z) => smooth(1.75, 1.3, pool(x, z)) * (pool(x, z) > 1.15 ? 1 : 0), scale: [0.9, 1.3] }), { terrain: T, lod: 1, variants: 1, castShadow: false, flower: '#e0673a' }));
  const pad = [[-7.6, 13.4], [-6.9, 14.5], [-6.4, 16.2], [-16.6, 20.6], [-17.2, 22.1], [-7.0, 21.4], [-15.4, 13.2]].map(([x, z], i) => spot(x, z, i * 1.3, 0.72 + 0.12 * (i % 3), (i * 0.27) % 1, WATER_Y + 0.03));
  g.add(plant(engine, 'lilyPads', pad, { variants: 1, lod: 1, castShadow: false }));
  // stones: pale rounded ones at the water, chips along the road, a few big ones under the cliff
  const shore = scatter({ def, rng: rng.fork('shore'), count: 30, radius: 0.7, avoid: { road: 0.6, plot: 0.4, collider: 0.1, edge: 0.3 }, water: [-0.5, 0.35], cluster: { freq: 0.3, amount: 0.7, seed: 4 }, mask: (x, z) => (pool(x, z) > 0.86 && pool(x, z) < 1.12 ? 1 : 0), scale: [0.9, 2.1] });
  g.add(rocks(engine, 'stone', [...shore, ...kerb(rng.fork('kerb'))], { variants: 2, tex: 'sandstone', color: '#ecd0a6', top: 'sand', topAmount: 0.25, terrain: T }));
  g.add(rocks(engine, 'boulder', [[-28.4, -8.0, 0.9], [-24.9, -10.6, 0.75], [-8.2, -14.9, 0.85], [-7.0, -16.1, 1.15], [-9.4, -15.5, 0.7], [-24.0, -5.4, 0.8], [-18.7, -1.3, 0.6], [-23.8, -1.0, 0.75], [22.6, -8.2, 0.5], [12.1, -19.6, 0.7]].map(([x, z, s], i) => spot(x, z, i * 2.3, s, (i * 0.29) % 1)), { variants: 2, tex: 'sandstone', color: '#dc9f7c', top: 'sand', topAmount: 0.5, terrain: T }));
  return g;
}

/** Pale stones set on edge along both sides of every road, once each where roads share a stretch. */
function kerb(R: Rng): Spot[] {
  const out: Spot[] = []; roads.forEach((r, i) => { const other = roads.map((q) => Array.from({ length: Math.ceil(q.length / 0.7) }, (_, k) => q.at(k * 0.7)).map((p): [number, number] => [p.x, p.z])); for (const side of [-1, 1]) for (let s = MOUTHS[i].s + 1.2; s < r.length - 1.2; s += R.next() < 0.62 ? R.range(0.55, 0.95) : R.range(2.4, 5.2)) { const p = r.at(s); if (i && roads.slice(0, i).some((_q, k) => other[k].some(([x, z]) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.5))) continue; const o = side * (r.width / 2 + R.range(0.0, 0.2)), x = p.x + p.tz * o, z = p.z - p.tx * o; if (Math.abs(x) > 29.6 || Math.abs(z) > 25.6 || other.some((l, k) => k !== i && l.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 1.42 ** 2))) continue; out.push(spot(x, z, Math.atan2(p.tx, p.tz) + R.range(-0.25, 0.25), 0.95 + 0.9 * R.next() ** 1.5, R.next(), ground(x, z) - 0.04)); } }); return out;
}
/** Roots, the rill's stonework, bed edges, and the shaduf. */
export function gardenWork(b: Batch): void {
  const R = b.rng; const root = (x0: number, z0: number, a: number, L: number, r: number, isle: boolean): void => { const p: V3[] = []; for (let k = 0; k <= 7; k++) { const t = k / 7, d = 0.10 + t * L, w = Math.sin(t * 5 + a * 3) * 0.14 * t, x = x0 + Math.sin(a) * d + Math.cos(a) * w, z = z0 + Math.cos(a) * d - Math.sin(a) * w, y = ground(x, z); p.push([x, lerp(ground(x0, z0) + 0.22, y + 0.03 + 0.16 * Math.sin(t * 6.5 + a) * (1 - t) + (y < WATER_Y ? 0.10 * (1 - t) : 0), smooth(0, 0.35, t)), z]); } b.add(tube(p, (t) => r * (1 - 0.82 * t), { seg: isle ? 14 : 9, around: isle ? 7 : 6 }), 'bark', { color: '#8a6446' }); };
  PALMS.forEach(([x, z], i) => { const q = pool(x, z), isle = i < 2, near = isle || q < 1.22; const n = isle ? 7 : near ? 5 : 0; for (let k = 0; k < n; k++) { let a = (k / n) * 6.2832 + R.range(-0.25, 0.25); if (near && !isle && k < 6) { const dx = -11.6 - x, dz = 18.6 - z; a = Math.atan2(dx, dz) + (k - 2.5) * 0.34 + R.range(-0.1, 0.1); } root(x, z, a, (isle ? R.range(1.2, 2.3) : near && k < 6 ? R.range(1.1, 2.2) : R.range(0.4, 0.7)), isle ? 0.10 : 0.09, isle); } });
  // rill: two rows of dressed stones, sand heaped against them
  const pts = walkRill(0.62); pts.forEach((p, i) => { if (i % 1 === 0) for (const s of [-1, 1]) { const x = p.x + p.nx * s * 0.31, z = p.z + p.nz * s * 0.31; b.add(box(0.60, 0.24, 0.18, { bevel: 0.04, wobble: 0.025, rng: R, grain: 'x' }), 'sandstone', { at: [x, p.y + 0.02, z], rot: p.yaw + Math.PI / 2 + R.range(-0.05, 0.05), color: R.pick(['#d9a783', '#cf9672', '#e6c29c']) }); } b.add(box(0.56, 0.05, 0.70, { bevel: 0.01 }), 'sandstone', { at: [p.x, p.y - 0.10, p.z], rot: p.yaw, color: '#f0e4c8' }); });
  for (const [k, q] of [[0.30, 1], [0.56, -1], [0.74, 1]]) { const p = pts[Math.floor(k * pts.length)]; b.add(box(0.62, 0.07, 0.66, { bevel: 0.02, wobble: 0.02, rng: R }), 'sandstone', { at: [p.x, p.y + 0.18, p.z], rot: p.yaw + Math.PI / 2 * q, color: '#e0b890' }); }
  // little banks round the beds, patted up by hand
  for (const q of BEDS) { const c = Math.cos(q.rot), sn = Math.sin(q.rot), w = q.hx + 0.14, d = q.hz + 0.14, r = 0.32, n = 56, W = 0.17, H = 0.13; const P: { x: number; z: number; nx: number; nz: number }[] = [];
    for (let k = 0; k <= n; k++) { const a = ((k % n) / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 0.16, px = Math.sign(ca) * Math.abs(ca) ** e * w, pz = Math.sign(sa) * Math.abs(sa) ** e * d; P.push({ x: q.x + px * c + pz * sn, z: q.z - px * sn + pz * c, nx: ca * c + sa * sn, nz: -ca * sn + sa * c }); } void r;
    b.add(sheet(n, 6, (u, v) => { const k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, A = P[k], B = P[k + 1], x = lerp(A.x, B.x, f), z = lerp(A.z, B.z, f), nx = lerp(A.nx, B.nx, f), nz = lerp(A.nz, B.nz, f), l = Math.hypot(nx, nz) || 1, s = (0.5 - v) * 2, wob = 1 + 0.28 * (noise2(x * 2.3, z * 2.3) - 0.5), X = x + (nx / l) * s * W * wob, Z = z + (nz / l) * s * W * wob; return [X, ground(X, Z) - 0.02 + H * wob * (1 - s * s), Z]; }), 'plaster', { color: '#a27a50', bucket: 'solid' }); }
  // jars left to fill, a waterskin's worth of shade
  jar(b, 'water', 0.6, { at: [-18.1, ground(-18.1, 12.1), 12.1], color: '#b5623e', handles: true }); jar(b, 'water', 0.5, { at: [-17.5, ground(-17.5, 11.5), 11.5], color: '#d08a5a', handles: true, rot: 1 }); cushion(b, 0.5, 0.4, 0.12, [-3.6, ground(-3.6, 20.3), 20.3], 0.4, '#2c3f82'); void log; void ring; void lathe;
}
/** centre line of the rill with its water height, always falling */
export function walkRill(step: number): { x: number; y: number; z: number; nx: number; nz: number; yaw: number }[] {
  const c = new THREE.CatmullRomCurve3(RILL.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / step), P = c.getSpacedPoints(n); let y = ground(P[0].x, P[0].z) + 0.10; const ys = P.map((p) => ground(p.x, p.z) + 0.08); for (let q = 0; q < 6; q++) for (let i = 1; i < ys.length - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4;
  return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); y = Math.min(y - 0.004, Math.max(ys[i], i > P.length - 4 ? WATER_Y - 0.05 : -9)); return { x: p.x, y, z: p.z, nx: dz / l, nz: -dx / l, yaw: Math.atan2(dx, dz) }; });
}
export function rill(engine: Engine): Stream { const p = walkRill(0.9); return createStream(engine, { path: p.map((q): V3 => [q.x, q.y + 0.075, q.z]), width: 0.56, bed: (x, z) => { let d = 9, y = 0; for (const q of p) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; y = q.y; } } return y - 0.06; }, speed: 0.7, white: 0.06, kind: 'lagoon', steps: [0.036, 0.12, 0.3], clear: 0.15, fade: { start: 0.2, end: 0.5 } }); }

export const SHADUF: V3 = [-19.6, 0, 11.0];
/** The lever that lifts water into the rill: dips, fills, rises, tips. */
export function shaduf(b: Batch, onDip: (x: number, z: number) => void): void {
  const [x, , z] = SHADUF, y = ground(x, z), yaw = Math.atan2(-16.2 - x, 15.0 - z); b.at([x, y, z], yaw, () => {
    for (const s of [-1, 1]) b.add(lathe([[0.16, -0.2], [0.13, 0.8], [0.10, 1.5], [0.06, 1.62], [0, 1.62]], 10, { shape: (a) => 1 + 0.05 * Math.sin(a * 3) }), 'plaster', { at: [s * 0.42, 0, 0], color: '#c08a5e' }); b.add(tube([[-0.6, 1.55, 0], [0.6, 1.55, 0]], 0.04, { around: 7 }), 'wood.old');
    let was = 0; b.node('shaduf', [0, 1.6, 0], 0, (v) => { v.add(tube([[0, 0, -1.5], [0, 0.03, 0.4], [0, 0, 2.9]], (t) => 0.055 - 0.028 * t, { around: 7, seg: 10 }), 'wood', { color: '#9c7a52' }); v.add(lathe([[0, -0.30], [0.18, -0.25], [0.26, 0], [0.20, 0.22], [0, 0.28]], 12, { shape: (a) => 1 + 0.06 * Math.sin(a * 4) }), 'plaster', { at: [0, -0.02, -1.45], color: '#b07c52' }); for (const q of [-0.05, 0.05]) v.add(ring(0.075, 0.014, 12, 5).rot(Math.PI / 2, 0, 0), 'rope', { at: [0, 0.02, q] }); }, (o, t) => { const c = (t % 11) / 11, dip = smooth(0.06, 0.26, c) * (1 - smooth(0.36, 0.62, c)); o.rotation.x = lerp(-0.16, 0.34, dip); });
    b.node('skin', [0, 0, 0], 0, (v) => { v.add(rope([0, 0, 0], [0, -1.35, 0], 0.012), 'rope'); v.at([0, -1.72, 0], () => bucket(v, { h: 0.36, kind: 'wood', water: true, color: '#7b5638' })); }, (o, t) => { const c = (t % 11) / 11, dip = smooth(0.06, 0.26, c) * (1 - smooth(0.36, 0.62, c)), a = lerp(-0.16, 0.34, dip); o.position.set(x + Math.sin(yaw) * Math.cos(a) * 2.9, y + 1.6 - Math.sin(a) * 2.9, z + Math.cos(yaw) * Math.cos(a) * 2.9); o.rotation.set(0.05 * Math.sin(t * 2.1), yaw, 0.06 * Math.sin(t * 1.7)); if (dip > 0.93 && was <= 0.93) onDip(o.position.x, o.position.z); was = dip; });
  });
}
