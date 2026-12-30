/** 7 · The Oasis — shape of the ground, roads, plots and where things stand. Pure data and maths; shared by def.ts and the art. */
import type { Bounds, PathDef, PlotDef } from '../types';
import { gridHeight, pathPlot } from '../helpers';
import { clamp, clamp01, fbm2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
export const WATER_Y = -0.3;
/** Where the desert wind goes: in over the big dunes at the back right, out over the pool at the front left. */
export const WIND_DEG = -53, WIND: P2 = [Math.sin((WIND_DEG * Math.PI) / 180), Math.cos((WIND_DEG * Math.PI) / 180)];

// ---------------------------------------------------------------- roads
/** all three roads share this last stretch: bazaar → pool → cliff court → dovecote */
const HOME: P2[] = [[4, 4], [-4, 4.9], [-11.4, 3.2], [-16.4, -1.8], [-15.2, -7.8], [-8.6, -10.6], [-1.4, -10.4], [3.4, -12.2]];
const HUB: P2 = [11, 4.6];
/** where they come out: `at` = threshold, `out` = the way out (degrees, 0 = toward the camera), `s` = how far in they start */
const mouth = (at: P2, deg: number, s: number, on: number): { at: P2; out: P2; deg: number; s: number; pts: P2[] } => { const a = (deg * Math.PI) / 180, out: P2 = [Math.sin(a), Math.cos(a)]; return { at, out, deg, s, pts: [[at[0] - out[0] * s, at[1] - out[1] * s], [at[0] + out[0] * on, at[1] + out[1] * on]] }; };
export const MOUTHS = [
  mouth([26.2, -17.0], -46, 3.4, 1.4),      // a gallery through the ridge; the great dune is closing it from behind
  mouth([26.3, 6.9], -50, 3.4, 1.2),        // an oil jar the size of a house, where the last caravan let it roll
  mouth([1.9, 15.4], 14, 3.0, 1.2),         // the cellar over the old water tunnel, in the middle of the market
];
/** the two in the air: pigeon towers with new tenants. y = middle of the opening */
export const AIR = [{ ...mouth([26.85, -3.3], -26, 3, 1), y: 5.75 }, { ...mouth([-27.0, 12.6], 40, 3, 1), y: 4.7 }];
export const paths: PathDef[] = [
  { pts: [...MOUTHS[0].pts, [18.6, -10.6], [21.4, -4], [18.2, 1.6], HUB, ...HOME], width: 3, gate: { s: MOUTHS[0].s, style: 'tunnel', w: 2.9, h: 2.4 } },    // over the dune pass
  { pts: [...MOUTHS[1].pts, [19.6, 12], [14.6, 9.9], HUB, ...HOME], width: 3, gate: { s: MOUTHS[1].s, style: 'jar', w: 2.9, h: 2.4, depth: 4.2 } },                      // along the caravan camp
  { pts: [...MOUTHS[2].pts, [3.4, 19.2], [6.8, 21.2], [9.8, 18.4], [9.0, 13.4], [8.5, 10.0], HUB, ...HOME], width: 3, gate: { s: MOUTHS[2].s, style: 'hatch', w: 2.8, h: 2.2, depth: 3.5 } },   // up out of the ground, once round the basket makers
];
export const roads = paths.map((p, i) => new Path(p.pts, p.width, i));
const by = (i: number, x: number, z: number): number => roads[i].nearest(x, z).s;

// ---------------------------------------------------------------- places
export interface Site { x: number; z: number; hx: number; hz: number; rot: number }
export const LAMP = { x: 4.7, z: -15.7, y: 9.1 };
export const DOVECOTE = { x: LAMP.x, z: LAMP.z, r: 2.35 };
/** the carved front: middle of its foot, yaw toward the court, half width */
export const FACADE = { x: -16.9, z: -15.4, rot: 0.17, hw: 6.3, h: 9.0 };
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

/** market stalls: middle, half size, yaw, k = size of everything in it. Everything on this list blocks the way. */
export interface Stall extends Site { k: number }
const stall = (x: number, z: number, hx: number, hz: number, rot: number, k = 1.32): Stall => ({ x, z, hx: hx * k, hz: hz * k, rot, k });
export const STALLS: Record<'spice' | 'fruit' | 'pots' | 'rugs' | 'brass' | 'dyer' | 'melons' | 'grain' | 'baskets', Stall> = {
  spice: stall(9.7, 0.05, 1.55, 0.95, 0.06), fruit: stall(2.7, 9.9, 1.25, 0.8, -0.12), pots: stall(21.1, 6.7, 1.6, 0.95, 0.2), rugs: stall(22.6, 2.3, 1.75, 0.85, -0.1),
  brass: stall(5.9, 16.6, 1.2, 0.85, 0.1), dyer: stall(16.0, -5.0, 1.75, 1.2, 0.1, 1), melons: stall(-3.4, 12.7, 0.95, 0.75, 0.3, 1.2),
  grain: stall(11.9, 11.0, 1.35, 1.35, 0, 1), baskets: stall(13.5, 17.3, 1.1, 0.8, -0.2, 1.1),                                         // the round tent in the fork of the roads, and the basket maker
};

export const plots: PlotDef[] = [
  // the bazaar: where the three roads become one
  { x: 16.3, z: 6.4, kind: 'std' }, { x: 6.3, z: 8.2, kind: 'std' }, { x: 5.6, z: 0.3, kind: 'std' }, { x: 14.2, z: -0.7, kind: 'std' },
  // the dune pass
  { x: 24.5, z: -8.4, kind: 'std', bonus: 'high' }, { x: 14.6, z: -9.6, kind: 'std' }, { x: 17.2, z: -14.7, kind: 'std' },
  // caravan side
  { x: 22.9, z: 14.2, kind: 'std' }, { x: 13.6, z: 14.1, kind: 'std' }, { x: 13.4, z: 20.6, kind: 'std' },
  // pool and palm garden
  { x: -0.8, z: 9.0, kind: 'std' }, { x: -7.7, z: -0.9, kind: 'std' }, { x: -14.6, z: 6.6, kind: 'std' }, { x: -21.2, z: -3.4, kind: 'std', bonus: 'high' },
  // the court under the cliff
  { x: -11.3, z: -5.0, kind: 'std' }, { x: -4.6, z: -6.7, kind: 'std' }, { x: -3.2, z: -14.7, kind: 'std', bonus: 'high' },
  pathPlot(paths, 0, by(0, 19.0, -9.4)), pathPlot(paths, 2, by(2, -3.8, 4.9)), pathPlot(paths, 0, by(0, -5.4, -10.6)),
];

// ---------------------------------------------------------------- dunes
/** A dune is its crest line: [x, z, height]. Upwind it climbs gently, downwind it falls at the angle of repose. */
interface Dune { crest: [number, number, number][]; /** length of the windward slope per unit of height */ long: number }
const DUNES: Dune[] = [
  { long: 3.6, crest: [[9.5, -27.5, 2.6], [14.6, -24.6, 4.6], [18.7, -23.7, 5.9], [21.6, -21.0, 6.0], [25.2, -20.6, 4.6], [28.4, -21.9, 2.8], [31.5, -21.4, 2.2]] },      // the great one
  { long: 3.4, crest: [[22.6, -13.2, 0], [23.6, -11.6, 1.7], [24.2, -8.6, 2.9], [23.6, -5.6, 3.3], [25.3, -2.6, 2.9], [28.2, -0.8, 1.9], [31.4, 0.6, 1.2]] },             // eating the house
  { long: 3.4, crest: [[-4.2, -27, 1.6], [-0.4, -23.9, 2.7], [4.4, -22.5, 3.3], [8.6, -21.4, 2.6], [11.6, -21.6, 0.6]] },                                                      // behind the dovecote
  { long: 3.6, crest: [[27.2, 11.6, 0], [27.6, 14.2, 1.1], [29.0, 17.2, 1.5], [28.8, 21.4, 1.3], [30.6, 25.6, 0.7]] },                                                       // at the camels' backs
  { long: 3.0, crest: [[-1.4, 25.9, 0.7], [-0.2, 24.6, 1.2], [1.4, 23.6, 1.3], [3.2, 23.4, 0.9], [4.8, 23.9, 0]] },                                                         // three small ones that got left behind: by the south road,
  { long: 3.0, crest: [[12.4, 26.0, 0.6], [14.6, 24.7, 1.1], [17.2, 24.5, 1.0], [19.4, 25.4, 0.2]] },                                                                       // at the front edge, so the cut shows one in section,
  { long: 3.6, crest: [[-11.3, -2.6, 0], [-12.3, -1.2, 0.9], [-12.1, 0.4, 1.05], [-10.6, 1.7, 0]] },                                                     // and in the middle of the loop
  // long low ones drawn across the empty places, so that there is always a clean line to look at
  { long: 3.4, crest: [[-18.0, -1.0, 0], [-18.7, 1.6, 1.0], [-18.5, 4.4, 1.4], [-17.6, 7.0, 1.1], [-16.2, 9.6, 0]] },
  { long: 3.4, crest: [[13.4, -13.6, 0], [11.2, -12.0, 1.2], [9.6, -9.6, 1.5], [8.8, -7.4, 0.9], [9.0, -6.2, 0]] },
  { long: 3.4, crest: [[-31, 8.2, 1.1], [-27.6, 9.8, 1.5], [-25.4, 13.0, 1.7], [-25.7, 17.0, 1.4], [-24.2, 20.6, 0.9], [-24.6, 24.0, 0.2]] },                                  // west of the pool
];
interface Seg { ax: number; az: number; bx: number; bz: number; ha: number; hb: number; t: number; d2: number }
/** centripetal-ish spline through the crest, cut into short straight pieces */
const curve = (c: [number, number, number][], n = 9): [number, number, number][] => { const out: [number, number, number][] = []; const at = (i: number): [number, number, number] => c[clamp(i, 0, c.length - 1)]; for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); const f = (q: number): number => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); out.push([f(0), f(1), Math.max(0, f(2))]); } out.push(c[c.length - 1]); return out; };
export const CRESTS = DUNES.map((d) => curve(d.crest));
const DUNE_SEGS = CRESTS.map((c, i) => { const segs: Seg[] = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < c.length - 1; k++) { const a = c[k], b = c[k + 1]; segs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], ha: a[2], hb: b[2], t: 0, d2: 0 }); const r = Math.max(a[2], b[2]) * DUNES[i].long + 0.5; for (const p of [a, b]) { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); z0 = Math.min(z0, p[1] - r); z1 = Math.max(z1, p[1] + r); } } return { segs, x0, z0, x1, z1, long: DUNES[i].long }; });
export const REPOSE = 0.6;
/** height of the dunes over the flat. Every bit of crest near by has a say, so the long slopes have no seams; right at the crest only the nearest counts and the edge stays sharp. */
export function dune(x: number, z: number): number {
  let best = 0;
  for (const D of DUNE_SEGS) {
    if (x < D.x0 || x > D.x1 || z < D.z0 || z > D.z1) continue; let near = 1e9, side = 1;
    for (const s of D.segs) { const ux = s.bx - s.ax, uz = s.bz - s.az, px = x - s.ax, pz = z - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t; s.t = t; s.d2 = dx * dx + dz * dz; if (s.d2 < near) { near = s.d2; side = ux * pz - uz * px; } }
    let S = 0, W = 0; const lim = near * 6 + 0.5;
    for (const s of D.segs) { if (s.d2 > lim) continue; const H = s.ha + (s.hb - s.ha) * s.t, d = Math.sqrt(s.d2), q = 1 / (s.d2 + 0.004), w = q * q * q; let h = 0; if (H > 0) { if (side > 0) h = H - REPOSE * d; else { const u = d / (H * D.long); h = u >= 1 ? 0 : H * (1 - u) * (1 - u) * (1 + 1.25 * u); } } S += h * w; W += w; }
    if (S / W > best) best = S / W;                                                         // seen from above with the crest running left → right, the lee is in front
  }
  return best;
}
/** the falling side of the dunes, drawn: > 0 on it, 0 along its outline (crest above, foot below), in units */
export function lee(x: number, z: number): number {
  let v = -1; for (const D of DUNE_SEGS) { if (x < D.x0 || x > D.x1 || z < D.z0 || z > D.z1) continue; let near = 1e9, side = 1, H = 0; for (const s of D.segs) { const ux = s.bx - s.ax, uz = s.bz - s.az, px = x - s.ax, pz = z - s.az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t, d2 = dx * dx + dz * dz; if (d2 < near) { near = d2; side = ux * pz - uz * px; H = s.ha + (s.hb - s.ha) * t; } } const q = Math.sqrt(near); v = Math.max(v, side > 0 ? Math.min(q + 0.02, (H / REPOSE) * 0.94 - q) : -q); }
  return v;
}

// ---------------------------------------------------------------- cliff
/** foot of the rock face, left to right as seen from the court; rock lies behind it */
export const CLIFF: P2[] = [[-31.5, -9.6], [-28.2, -10.6], [-25.6, -12.6], [-23.9, -14.2], [-10.1, -16.6], [-8.2, -17.6], [-6.9, -19.8], [-6.6, -22.6], [-5.2, -27.5]];
/** signed distance to the rock face, + = inside the rock */
let rx = 1e9, rz = 0, rv = 0;
export function rock(x: number, z: number): number {
  if (z > -4.4 || x > 0.2) return -5.2; if (x === rx && z === rz) return rv; rx = x; rz = z;                                          // far out on the sand; or asked again for the same spot
  let d2 = 1e9, side = 0; for (let k = 0; k < CLIFF.length - 1; k++) { const [ax, az] = CLIFF[k], [bx, bz] = CLIFF[k + 1], ux = bx - ax, uz = bz - az, px = x - ax, pz = z - az, t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz)), dx = px - ux * t, dz = pz - uz * t, q = dx * dx + dz * dz; if (q < d2 - 1e-9) { d2 = q; side = uz * px - ux * pz; } }
  return (rv = Math.max(-5.2, Math.sqrt(d2) * (side > 0 ? 1 : -1)));
}
/** rounded sandstone domes with gullies between them */
export function rockTop(x: number, z: number): number {
  const w = fbm2(x * 0.11 + 3, z * 0.11, 3) * 1.3; const dome = (cx: number, cz: number, rx: number, rz: number, h: number, p = 2): number => h * Math.sqrt(Math.max(0, 1 - Math.abs((x - cx + w) / rx) ** p - Math.abs((z - cz + w * 0.5) / rz) ** p));
  return 6.6 + Math.max(dome(-17.4, -21.4, 10.0, 7.6, 7.0, 4), dome(-27.4, -19.6, 6.4, 8.4, 3.6, 2.6), dome(-7.9, -24.0, 4.2, 6.4, 2.6, 2.6)) + fbm2(x * 0.3, z * 0.3, 3) * 0.4;
}
/** how deep the carved front is cut into the rock, and where (1 = behind the façade) */
export const CUT = 2.0;
const FS = Math.sin(FACADE.rot), FC = Math.cos(FACADE.rot);
const niche = (x: number, z: number): number => { const dx = x - FACADE.x, dz = z - FACADE.z, u = Math.abs(dx * FC - dz * FS), v = dx * FS + dz * FC; return v < -5 || v > 3 ? 0 : smooth(6.75, 6.45, u); };

// ---------------------------------------------------------------- pool
/** < 1 inside the pool; the shore wobbles a little */
let px0 = 1e9, pz0 = 0, pv = 0;
const poolR = (x: number, z: number): number => { if (x === px0 && z === pz0) return pv; px0 = x; pz0 = z; const dx = (x - POOL.x) / POOL.rx, dz = (z - POOL.z) / POOL.rz, r = Math.hypot(dx, dz); if (r > 2.6) return (pv = r); const a = Math.atan2(dz, dx); return (pv = r / (1 + 0.055 * Math.sin(a * 3 + 1.1) + 0.045 * Math.sin(a * 5 + 0.4) + 0.05 * fbm2(x * 0.35, z * 0.35, 2))); };
/** a spoonful of sand that two palms are holding together */
export const ISLET = { x: -13.4, z: 17.6, r: 1.25 };
/** deepest at the spring near the front cut, so the slab's edge shows the whole depth */
const poolBed = (x: number, z: number, h: number): number => { const q = poolR(x, z); if (q > 1.35) return h; const deep = -2.55 + 0.35 * fbm2(x * 0.25 + 7, z * 0.25, 2); const bowl = deep + (WATER_Y - deep) * smooth(0.32, 1.02, q) ** 1.15; const i = Math.hypot(x - ISLET.x, (z - ISLET.z) * 1.12) / ISLET.r, isle = i < 2.6 ? WATER_Y + 0.42 * (1 - i * i) - 0.55 * Math.max(0, i - 1) ** 1.3 : -9; return q < 1 ? Math.max(Math.min(bowl, h), isle) : WATER_Y + (h - WATER_Y) * smooth(1, 1.35, q); };

/** the falaj: spring under the cliff → beds → pool, [x, z] */
export const RILL: P2[] = [[-27.6, -9.9], [-26.9, -7.2], [-26.0, -4.2], [-25.6, -0.8], [-24.6, 1.6], [-24.5, 5.0], [-24.3, 8.2], [-22.4, 10.4], [-19.9, 12.2], [-18.6, 13.1]];
const RILL_Y = [9, 9, 9, 9, 0.52, 0.42, 0.33, 0.20, 0.02, -0.34];
/** where the channel runs through the toe of the dune somebody has shovelled it open */
const dig = (x: number, z: number, h: number): number => { if (x < -27.5 || x > -16.5 || z < 1.4 || z > 15) return h; let d = 1e9, y = 0; for (let k = 4; k < RILL.length - 1; k++) { const [ax, az] = RILL[k], ux = RILL[k + 1][0] - ax, uz = RILL[k + 1][1] - az, t = clamp01(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)), q = Math.hypot(x - ax - ux * t, z - az - uz * t); if (q < d) { d = q; y = RILL_Y[k] + (RILL_Y[k + 1] - RILL_Y[k]) * t; } } return -smax(-h, -(y + 0.62 * Math.max(0, d - 0.42)), 0.10); };
// ---------------------------------------------------------------- ground
/** carpets laid out on the sand: design, x, z, width, length, rotation */
export const LAID: [number, number, number, number, number, number][] = [[5, 19.9, 0.2, 1.3, 2.3, 0.5], [2, 25.3, 4.0, 1.25, 2.1, -0.9], [0, 23.4, 4.6, 1.2, 2.0, 1.35], [3, 13.0, 1.9, 1.25, 2.1, 1.45], [4, 6.2, 13.7, 1.25, 2.1, 0.2], [1, 4.9, 12.6, 1.2, 2.0, -0.4], [3, 20.1, 19.2, 1.0, 1.7, 0.9], [1, 22.7, 20.9, 1.0, 1.7, -1.1]];
function open(x: number, z: number): number {
  let h = 0.42 + 0.3 * fbm2(x * 0.055 + 2, z * 0.055, 3) + 0.9 * smooth(6, -20, z) + 0.12 * fbm2(x * 0.21, z * 0.21 + 5, 2);
  h += 1.25 * smooth(4.6, 1.8, Math.hypot(x + 21.2, z + 3.4)) + 0.5 * smooth(4.2, 1.9, Math.hypot(x + 3.2, z + 14.7));     // two rock terraces that carry plots
  h += 0.55 * smooth(3.2, -4.5, -rock(x, z)) * smooth(-9, -13, z);                                                             // court rises to the façade
  const dn = dune(x, z); h = dig(x, z, smax(h, h + dn - 0.05, 0.12)); return poolBed(x, z, h);
}
function terrain(x: number, z: number): number { const h = open(x, z), r = rock(x, z) - 1.05 - (CUT - 1.05) * niche(x, z); return r <= -0.1 ? h : h + (rockTop(x, z) - h) * smooth(-0.1, 0.75, r); }
/** exact ground: used by the art (crisp crests). `height` is the same thing baked for the game. */
export const ground = shape(terrain);
/** Roads and pads let into the land: the same recipe as helpers.shapeGround, but it projects onto the road instead of snapping to the nearest sample (on a slope that made little terraces) and looks coarsely first. */
function shape(land: (x: number, z: number) => number): (x: number, z: number) => number {
  const SH = 2.3, HALF = 1.5, PAD = 1.5, FADE = 1.5, STEP = 0.25, SKIP = 8;
  const R = roads.map((r) => { const n = Math.floor(r.length / STEP) + 1, i0 = r.id === 0 ? Math.floor((MOUTHS[0].s - 0.8) / STEP) : 0, X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n); const raw = Array.from({ length: Math.ceil(r.length) + 1 }, (_, i) => { const p = r.at(i); return land(p.x, p.z) + 0.02; }), m = MOUTHS[r.id].s; { const k = Math.min(raw.length - 1, Math.ceil(m + 1.6)); for (let i = 0; i < k; i++) raw[i] = raw[k]; } const prof = raw.map((_, i) => { let q = 0, w = 0; for (let k = -4; k <= 4; k++) { const g = 5 - Math.abs(k); q += raw[clamp(i + k, 0, raw.length - 1)] * g; w += g; } return q / w; }); prof.fill(prof[Math.floor(m)], 0, Math.floor(m) + 1); for (let i = 0; i < n; i++) { const p = r.at(i * STEP), f = Math.min(prof.length - 1.001, i * STEP), k = f | 0; X[i] = p.x; Z[i] = p.z; Y[i] = prof[k] + (prof[k + 1] - prof[k]) * (f - k); } return { n, i0, X, Z, Y }; });
  const road = (x: number, z: number): number => {
    let h = land(x, z), W = 0, S = 0, K = 0;
    for (const { n, i0, X, Z, Y } of R) {
      let best = 1e9, b = i0; for (let i = i0; i < n; i += SKIP) { const q = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (q < best) { best = q; b = i; } } if (best > (HALF + SH + SKIP * STEP) ** 2) continue;
      const lo = Math.max(i0, b - SKIP), hi = Math.min(n - 1, b + SKIP); for (let i = lo; i <= hi; i++) { const q = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (q < best) { best = q; b = i; } }
      const p = Math.max(0, b - 1), q = Math.min(n - 1, b + 1), tx = X[q] - X[p], tz = Z[q] - Z[p], u = clamp(((x - X[p]) * tx + (z - Z[p]) * tz) / (tx * tx + tz * tz), 0, 1), y = u < 0.5 ? Y[p] + (Y[b] - Y[p]) * u * 2 : Y[b] + (Y[q] - Y[b]) * (u * 2 - 1), k = smooth(HALF + SH, HALF - 0.1, Math.sqrt(best)); if (k > 0) { const w = k * k + 1e-6; W += w; S += y * w; K = Math.max(K, k); }
    }
    return W > 0 ? h + (S / W - h) * K : h;
  };
  const pads = plots.filter((p) => p.kind === 'std').map((p) => ({ x: p.x, z: p.z, h: road(p.x, p.z) }));
  return (x, z) => { let h = road(x, z); for (const p of pads) { const dx = x - p.x, dz = z - p.z; if (dx > 3 || dx < -3 || dz > 3 || dz < -3) continue; const d = Math.hypot(dx, dz); if (d < PAD + FADE) h += (p.h - h) * smooth(PAD + FADE, PAD, d); } return h; };
}
const solid = gridHeight(ground, 30, 26), SILL = MOUTHS.map((m) => ground(m.at[0] + m.out[0] * 0.3, m.at[1] + m.out[1] * 0.3));
/** inside the gates the floor stays level, whatever the dune above does */
export function height(x: number, z: number): number { for (let i = 0; i < 3; i++) { const { at: [mx, mz], out: [ox, oz] } = MOUTHS[i], d = (x - mx) * ox + (z - mz) * oz; if (d < 0.05 && d > -4.6 && Math.abs((x - mx) * oz - (z - mz) * ox) < 1.7) return SILL[i]; } return solid(x, z); }
/** the land as the terrain shows it: hollow where a gate runs into it, so that no sand stands in the dark. Under the gate's own mass, never outside it */
export function bored(x: number, z: number): number { let h = ground(x, z); for (let i = 0; i < MOUTHS.length; i++) { const { at: [mx, mz], out: [ox, oz] } = MOUTHS[i], d = (x - mx) * ox + (z - mz) * oz; if (d > 0.3 || d < -3.85) continue; const v = Math.abs((x - mx) * oz - (z - mz) * ox), k = smooth(0.3, 0.05, d) * smooth(-3.85, -3.45, d) * smooth(i === 1 ? 2.3 : 1.95, i === 1 ? 2.0 : 1.62, v) * smooth(0.12, 0.3, 30 - Math.abs(x)); if (k > 0) h += (Math.min(h, SILL[i] - 0.16) - h) * k; } return h; }
/** half-buried house, coin and so on want the sand itself */
export const isRock = (x: number, z: number): boolean => rock(x, z) > -0.25;
export const blocked = (x: number, z: number): boolean => Math.abs(x) > 29.2 || Math.abs(z) > 25.2 || rock(x, z) > -0.35 || (poolR(x, z) < 1 && height(x, z) < WATER_Y - 0.6);
export const pool = poolR;
/** barley beds between the cliff and the pool: middle, half size, yaw */
export const BEDS: Site[] = [{ x: -26.3, z: 3.2, hx: 1.5, hz: 1.05, rot: 0.08 }, { x: -22.6, z: 3.5, hx: 1.5, hz: 1.05, rot: 0.08 }, { x: -26.4, z: 6.2, hx: 1.5, hz: 1.05, rot: 0.08 }, { x: -22.7, z: 6.5, hx: 1.5, hz: 1.05, rot: 0.08 }];
/** palms: x, z, lean direction, size */
export const PALMS: [number, number, number, number][] = [
  [-13.9, 17.2, -1.3, 1.08], [-12.9, 17.9, 1.2, 0.86],                                                      // the islet
  [-20.6, 14.4, 1.5, 1.02], [-21.5, 17.6, 1.2, 1.14], [-20.7, 20.8, 1.7, 0.94], [-22.4, 23.0, 0.4, 1.0], [-19.6, 23.9, 2.0, 0.84],
  [-2.3, 19.4, -1.4, 0.98], [-1.2, 21.7, -0.9, 1.12], [-2.7, 23.8, -1.9, 0.86],
  [-28.3, 0.4, 0.8, 0.96], [-28.6, 8.3, 1.1, 0.9], [-24.5, -6.0, 1.9, 0.86], [-27.9, -4.6, 0.6, 1.02],     // garden and spring
  [0.6, -20.2, 0.4, 0.96], [8.0, -13.4, 0.9, 0.80], [6.2, -4.2, 0.6, 0.84], [28.9, 3.7, -1.0, 0.86], [28.5, 23.4, -1.2, 1.1], [27.2, 25.0, -0.6, 0.82], [28.9, 15.8, -1.5, 0.92], [27.4, -19.7, -0.5, 0.8], [11.9, -7.3, 2.4, 0.78],
];
