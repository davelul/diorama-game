/** 7 · The Oasis — shape of the ground, roads, plots and where things stand. Pure data and maths; shared by def.ts and the art. */
import type { Bounds, PathDef, PlotDef } from '../types';
import { gridHeight, pathPlot, shapeGround } from '../helpers';
import { clamp, clamp01, fbm2, noise2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
export const WATER_Y = -0.3;
/** Where the desert wind goes: in over the big dunes at the back right, out over the pool at the front left. */
export const WIND_DEG = -53, WIND: P2 = [Math.sin((WIND_DEG * Math.PI) / 180), Math.cos((WIND_DEG * Math.PI) / 180)];

// ---------------------------------------------------------------- roads
/** all three roads share this last stretch: bazaar → pool → cliff court → dovecote */
const HOME: P2[] = [[4, 4], [-4, 4.9], [-11.4, 3.2], [-16.4, -1.8], [-15.2, -7.8], [-8.6, -10.6], [-1.4, -10.4], [3.4, -12.2]];
const HUB: P2 = [11, 4.6];
export const paths: PathDef[] = [
  { pts: [[30.5, -17.2], [24.2, -15.4], [18.6, -10.6], [21.4, -4], [18.2, 1.6], HUB, ...HOME], width: 3 },    // over the dune pass
  { pts: [[30.5, 6.6], [25, 8.6], [19.6, 12], [14.6, 9.9], HUB, ...HOME], width: 3 },                          // along the caravan camp
  { pts: [[12.4, 26.5], [9, 20.6], [4.2, 15.2], [8.2, 10.2], HUB, ...HOME], width: 3 },                        // up from the south, past the pool
];
export const roads = paths.map((p, i) => new Path(p.pts, p.width, i));

// ---------------------------------------------------------------- places
export interface Site { x: number; z: number; hx: number; hz: number; rot: number }
export const LAMP = { x: 4.7, z: -15.7, y: 9.1 };
export const DOVECOTE = { x: LAMP.x, z: LAMP.z, r: 2.35 };
/** the carved front: middle of its foot, yaw toward the court, half width */
export const FACADE = { x: -16.9, z: -15.4, rot: 0.17, hw: 6.9, h: 9.2 };
export const HOUSES: Record<'saffron' | 'dyer' | 'well' | 'back1' | 'back2' | 'swallowed', Site> = {
  saffron: { x: 1.1, z: -1.7, hx: 2.5, hz: 1.9, rot: 0.06 },          // north side of the main street
  dyer: { x: 9.7, z: -3.9, hx: 2.2, hz: 1.7, rot: -0.08 },
  well: { x: -3.2, z: -3.3, hx: 1.25, hz: 1.25, rot: 0.1 },            // the wind tower over the cistern
  back1: { x: 11.4, z: -16.8, hx: 2.3, hz: 1.9, rot: -0.12 },
  back2: { x: 16.2, z: -18.6, hx: 1.9, hz: 1.7, rot: 0.14 },
  swallowed: { x: 27.0, z: -4.4, hx: 1.8, hz: 1.7, rot: -0.42 },       // the dune is moving in
};
export const POOL = { x: -11.6, z: 18.6, rx: 8.4, rz: 8.6 };
export const COIN = { x: 26.6, z: 1.9, r: 1.55 };
/** resting camels: x, z, heading, pose */
export const CAMELS: { x: number; z: number; rot: number; pose: 'sit' | 'stand' | 'calf' }[] = [
  { x: 19.2, z: 17.6, rot: 0.5, pose: 'sit' }, { x: 23.4, z: 16.9, rot: -0.35, pose: 'sit' }, { x: 25.9, z: 19.8, rot: -1.25, pose: 'stand' }, { x: 17.4, z: 21.4, rot: 1.35, pose: 'sit' }, { x: 21.9, z: 23.2, rot: 2.75, pose: 'sit' }, { x: 26.6, z: 22.6, rot: -1.7, pose: 'calf' },
];
export const FIRE = { x: 21.4, z: 20.1 };

export const plots: PlotDef[] = [
  // the bazaar: where the three roads become one
  { x: 16.3, z: 6.4, kind: 'std' }, { x: 6.3, z: 8.2, kind: 'std' }, { x: 5.6, z: 0.3, kind: 'std' }, { x: 14.2, z: -0.7, kind: 'std' },
  // the dune pass
  { x: 25.0, z: -10.6, kind: 'std', bonus: 'high' }, { x: 14.6, z: -9.6, kind: 'std' }, { x: 17.2, z: -14.7, kind: 'std' },
  // caravan side
  { x: 24.8, z: 12.5, kind: 'std' }, { x: 13.6, z: 14.1, kind: 'std' }, { x: 13.4, z: 20.6, kind: 'std' },
  // pool and palm garden
  { x: -0.8, z: 9.0, kind: 'std' }, { x: -7.7, z: -0.9, kind: 'std' }, { x: -14.6, z: 6.6, kind: 'std' }, { x: -21.2, z: -3.4, kind: 'std', bonus: 'high' },
  // the court under the cliff
  { x: -11.3, z: -5.0, kind: 'std' }, { x: -4.6, z: -6.7, kind: 'std' }, { x: -3.2, z: -14.7, kind: 'std', bonus: 'high' },
  pathPlot(paths, 0, 13.6), pathPlot(paths, 2, 41.5), pathPlot(paths, 0, 69),
];

// ---------------------------------------------------------------- dunes
/** A dune is its crest line: [x, z, height]. Upwind it climbs gently, downwind it falls at the angle of repose. */
interface Dune { crest: [number, number, number][]; /** length of the windward slope per unit of height */ long: number }
const DUNES: Dune[] = [
  { long: 3.6, crest: [[9.5, -27.5, 2.6], [14.6, -24.6, 4.6], [18.7, -23.7, 5.9], [21.6, -21.0, 6.0], [25.2, -20.6, 4.6], [28.4, -21.9, 2.8], [31.5, -21.4, 2.2]] },      // the great one
  { long: 3.4, crest: [[22.6, -13.2, 0], [23.6, -11.6, 1.7], [24.2, -8.6, 2.9], [23.6, -5.6, 3.3], [25.3, -2.6, 2.9], [28.2, -0.8, 1.9], [31.4, 0.6, 1.2]] },             // eating the house
  { long: 3.4, crest: [[-4.2, -27, 1.6], [-0.4, -23.9, 2.7], [4.4, -22.5, 3.3], [8.6, -21.4, 2.6], [11.6, -21.6, 0.6]] },                                                      // behind the dovecote
  { long: 3.6, crest: [[27.2, 11.6, 0], [27.6, 14.2, 1.1], [29.0, 17.2, 1.5], [28.8, 21.4, 1.3], [30.6, 25.6, 0.7]] },                                                       // at the camels' backs
  { long: 3.4, crest: [[-31, 8.2, 1.1], [-27.6, 9.8, 1.5], [-25.4, 13.0, 1.7], [-25.7, 17.0, 1.4], [-24.2, 20.6, 0.9], [-24.6, 24.0, 0.2]] },                                  // west of the pool
];
interface Seg { ax: number; az: number; bx: number; bz: number; ha: number; hb: number }
/** centripetal-ish spline through the crest, cut into short straight pieces */
const curve = (c: [number, number, number][], n = 9): [number, number, number][] => { const out: [number, number, number][] = []; const at = (i: number): [number, number, number] => c[clamp(i, 0, c.length - 1)]; for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); const f = (q: number): number => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); out.push([f(0), f(1), Math.max(0, f(2))]); } out.push(c[c.length - 1]); return out; };
export const CRESTS = DUNES.map((d) => curve(d.crest));
const DUNE_SEGS = CRESTS.map((c, i) => { const segs: Seg[] = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < c.length - 1; k++) { const a = c[k], b = c[k + 1]; segs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], ha: a[2], hb: b[2] }); const r = Math.max(a[2], b[2]) * DUNES[i].long + 0.5; for (const p of [a, b]) { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); z0 = Math.min(z0, p[1] - r); z1 = Math.max(z1, p[1] + r); } } return { segs, x0, z0, x1, z1, long: DUNES[i].long }; });
export const REPOSE = 0.6;
/** height of the dunes over the flat, and how far from the nearest crest (signed: + = lee) */
export function dune(x: number, z: number): number {
  let best = 0;
  for (const D of DUNE_SEGS) {
    if (x < D.x0 || x > D.x1 || z < D.z0 || z > D.z1) continue; let d2 = 1e9, H = 0, side = 1;
    for (const s of D.segs) { const ux = s.bx - s.ax, uz = s.bz - s.az, px = x - s.ax, pz = z - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t, q = dx * dx + dz * dz; if (q < d2) { d2 = q; H = s.ha + (s.hb - s.ha) * t; side = ux * pz - uz * px; } }
    // seen from above with the crest running left → right, the lee is in front
    const d = Math.sqrt(d2); if (H <= 0) continue; let h: number; if (side > 0) h = H - REPOSE * d; else { const L = H * D.long, u = d / L; h = u >= 1 ? 0 : H * (1 - u) * (1 - u) * (1 + 1.25 * u); }
    if (h > best) best = h;
  }
  return best;
}

// ---------------------------------------------------------------- cliff
/** foot of the rock face, left to right as seen from the court; rock lies behind it */
export const CLIFF: P2[] = [[-31.5, -9.6], [-28.2, -10.6], [-25.6, -12.6], [-23.9, -14.2], [-10.1, -16.6], [-8.2, -17.6], [-6.9, -19.8], [-6.6, -22.6], [-5.2, -27.5]];
/** signed distance to the rock face, + = inside the rock */
export function rock(x: number, z: number): number {
  let d2 = 1e9, side = 0; for (let k = 0; k < CLIFF.length - 1; k++) { const [ax, az] = CLIFF[k], [bx, bz] = CLIFF[k + 1], ux = bx - ax, uz = bz - az, px = x - ax, pz = z - az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t, q = dx * dx + dz * dz; if (q < d2 - 1e-9) { d2 = q; side = uz * px - ux * pz; } }
  return Math.sqrt(d2) * (side > 0 ? 1 : -1);
}
/** rounded sandstone domes with gullies between them */
export function rockTop(x: number, z: number): number {
  const w = fbm2(x * 0.11 + 3, z * 0.11, 3) * 1.4; const dome = (cx: number, cz: number, rx: number, rz: number, h: number): number => h * Math.sqrt(Math.max(0, 1 - ((x - cx + w) / rx) ** 2 - ((z - cz + w * 0.5) / rz) ** 2));
  return 7.4 + Math.max(dome(-24.5, -21.5, 6.6, 7.4, 3.4), dome(-15.6, -22.4, 7.0, 7.0, 4.6), dome(-8.8, -23.8, 3.9, 6.2, 2.3)) + fbm2(x * 0.3, z * 0.3, 3) * 0.45;
}

// ---------------------------------------------------------------- pool
/** < 1 inside the pool; the shore wobbles a little */
const poolR = (x: number, z: number): number => { const dx = (x - POOL.x) / POOL.rx, dz = (z - POOL.z) / POOL.rz, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) / (1 + 0.055 * Math.sin(a * 3 + 1.1) + 0.045 * Math.sin(a * 5 + 0.4) + 0.05 * fbm2(x * 0.35, z * 0.35, 2)); };
/** deepest at the spring near the front cut, so the slab's edge shows the whole depth */
const poolBed = (x: number, z: number, h: number): number => { const q = poolR(x, z); if (q > 1.35) return h; const deep = -2.55 + 0.35 * fbm2(x * 0.25 + 7, z * 0.25, 2); const bowl = deep + (WATER_Y - deep) * smooth(0.32, 1.02, q) ** 1.15; return q < 1 ? Math.min(bowl, h) : WATER_Y + (h - WATER_Y) * smooth(1, 1.35, q); };

// ---------------------------------------------------------------- ground
function open(x: number, z: number): number {
  let h = 0.42 + 0.3 * fbm2(x * 0.055 + 2, z * 0.055, 3) + 0.9 * smooth(6, -20, z) + 0.12 * fbm2(x * 0.21, z * 0.21 + 5, 2);
  h += 1.25 * smooth(4.6, 1.8, Math.hypot(x + 21.2, z + 3.4)) + 0.5 * smooth(4.2, 1.9, Math.hypot(x + 3.2, z + 14.7));     // two rock terraces that carry plots
  h += 0.55 * smooth(3.2, -4.5, -rock(x, z)) * smooth(-9, -13, z);                                                             // court rises to the façade
  h = smax(h, h + dune(x, z) - 0.05, 0.12); return poolBed(x, z, h);
}
function terrain(x: number, z: number): number { const h = open(x, z), r = rock(x, z); return r <= -0.1 ? h : h + (rockTop(x, z) - h) * smooth(-0.1, 0.75, r); }
/** exact ground: used by the art (crisp crests). `height` is the same thing baked for the game. */
export const ground = shapeGround(terrain, paths, plots, { lift: 0.02, shoulder: 2.3, padFade: 1.5 });
export const height = gridHeight(ground, 30, 26);
/** half-buried house, coin and so on want the sand itself */
export const isRock = (x: number, z: number): boolean => rock(x, z) > -0.25;
export const blocked = (x: number, z: number): boolean => Math.abs(x) > 29.2 || Math.abs(z) > 25.2 || rock(x, z) > -0.35 || (poolR(x, z) < 1 && height(x, z) < WATER_Y - 0.6);
export const pool = poolR;
void noise2;
