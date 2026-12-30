/** 8 · Rain City — the town plan. Pure numbers shared by the rules (def.ts) and the model (art.ts and friends). No three.js here. */
import { clamp, smooth } from '@/core/math';
import type { PathDef } from '../types';

export const HX = 30, HZ = 26, R = 1.4;
/** still water in the canal, canal bed */
export const WATER_Y = -1.15, BED_Y = -2.75;
/** upper town lies this much higher */
export const UPPER = 1.2;

// ---------- canal: comes in from the left, turns the corner of the island and leaves through the front edge
export const CANAL = { x0: -12.5, x1: -6.5, z0: -3.5, z1: 2.5, corner: 1.6 };
/** signed distance to the quay edge, negative in the water */
export function canalSd(x: number, z: number): number {
  const a = Math.max(x - CANAL.x1, CANAL.z0 - z, z - CANAL.z1); // west arm (endless to the left)
  const b = Math.max(x - CANAL.x1, CANAL.x0 - x, CANAL.z0 - z); // south arm (endless to the front)
  // soften the island's corner
  const c = CANAL.corner, cx = CANAL.x0 - c, cz = CANAL.z1 + c; let d = Math.min(a, b);
  if (x > cx && z < cz && x < CANAL.x0 + 0.01 && z > CANAL.z1 - 0.01) d = Math.min(d, c - Math.hypot(x - cx, z - cz));
  return d;
}
// ---------- humpbacked bridge over the south arm
export const BRIDGE = { z: 14, x: -9.5, half: 5.4, w: 4.4, rise: 1.35 };
export const deckY = (x: number): number => { const t = clamp(Math.abs(x - BRIDGE.x) / BRIDGE.half, 0, 1); return BRIDGE.rise * (1 - smooth(0, 1, t)) ; };
export const onBridge = (x: number, z: number, m = 0): boolean => Math.abs(z - BRIDGE.z) < BRIDGE.w / 2 + m && Math.abs(x - BRIDGE.x) < BRIDGE.half + m;

// ---------- raised places you can walk onto
export interface Terrace { x: number; z: number; hx: number; hz: number; y: number; /** stair: runs from the given side */ stair: { x: number; z: number; w: number; len: number; dir: 'x' | '-x' | 'z' | '-z' } }
/** roof of the fish hall in the bend of the tramline, and the old bastion on the island: both in the thick of it, well away from every gate */
export const TERRACES: Terrace[] = [
  { x: 1.95, z: 2.65, hx: 2.35, hz: 2.05, y: 1.9, stair: { x: 3.2, z: 0.6, w: 1.9, len: 3.0, dir: '-z' } },
  { x: -16.3, z: 18.7, hx: 2.5, hz: 2.3, y: 1.35, stair: { x: -14.9, z: 21.0, w: 1.9, len: 2.1, dir: 'z' } },
];
const street = (z: number): number => UPPER * smooth(-1.5, -10.5, z);
/** Pavement level, without canal, bridge and terraces. Smooth everywhere. */
export const pavement = (_x: number, z: number): number => street(z);
/** Ground including the canal bed (what the water sees). */
export const ground = (x: number, z: number): number => { const d = canalSd(x, z); return d < 0 ? BED_Y : pavement(x, z); };
/** Walking height: pavement, bridge deck, terraces with their stairs. */
export function height(x: number, z: number): number {
  let h = pavement(x, z);
  for (const t of TERRACES) {
    if (Math.abs(x - t.x) <= t.hx && Math.abs(z - t.z) <= t.hz) return t.y;
    const s = t.stair, u = s.dir === 'z' ? z - s.z : s.dir === '-z' ? s.z - z : s.dir === 'x' ? x - s.x : s.x - x, v = s.dir === 'z' || s.dir === '-z' ? x - s.x : z - s.z;
    if (u >= 0 && u <= s.len && Math.abs(v) <= s.w / 2) return h + (t.y - h) * (1 - u / s.len);
  }
  if (Math.abs(z - BRIDGE.z) < BRIDGE.w / 2 && Math.abs(x - BRIDGE.x) < BRIDGE.half) return h + deckY(x);
  if (canalSd(x, z) < 0) h = BED_Y; return h;
}

// ---------- roads
const MERGED: [number, number][] = [[9.5, 16], [18, 14.8], [21.6, 9], [21.6, -1], [18.6, -9.2], [12.8, -13], [9.6, -17.3]];
/** Up out of the storm drain in the old town wall, along the upper street, down the tramline. */
const WALL_DRAIN: [number, number][] = [[-28.26, -14.72], [-25.8, -13.0], [-24.9, -12.5], [-22.2, -12.1], [-16.6, -12.9], [-9.4, -13.0], [-4.7, -10.3], [-3, -5.2], [-3, 1], [-2.4, 9.5], [2.2, 15]];
/** Out of the cellar at the end of the row of wooden houses, round the island and over the humpback bridge. */
const CELLAR: [number, number][] = [[-27.5, 17.5], [-27.5, 20.5], [-27.35, 21.5], [-25.5, 23.7], [-22.5, 23.3], [-21, 19.9], [-23.7, 15.6], [-24.3, 11.2], [-21.7, 7.5], [-17.4, 7.4], [-15.4, 11.4], [-13.4, 14], [-9.5, 14], [-5, 14.1], [1.4, 15.4]];
export const PATHS: PathDef[] = [
  { width: 3, pts: [...WALL_DRAIN, ...MERGED], gate: { s: 3, style: 'drain', w: 2.8, h: 2.15 } },
  { width: 3, pts: [...CELLAR, ...MERGED], gate: { s: 3, style: 'hatch', w: 2.7, h: 2.05, depth: 3.3 } },
];
/** the two attics the moths have moved into: a dormer on the second wharf house, and one on the smokehouse by the front */
export const ATTIC = { x: -23.0, y: 4.35, z: -3.95 }, SMOKE = { x: 27.0, y: 3.95, z: 18.35 };
export const AIR: PathDef[] = [
  { width: 4, pts: [[ATTIC.x, ATTIC.z - 3], [ATTIC.x, ATTIC.z], [ATTIC.x + 0.4, ATTIC.z + 1.6], [-19.4, 3.4], [-9, 5.6], [1, 7.8], [12, 7.8], [17.4, -2], [9.6, -17]], gate: { s: 3, style: 'loft', w: 1.5, h: 1.3, y: ATTIC.y } },
  { width: 4, pts: [[SMOKE.x + 0.6, SMOKE.z - 2.94], [SMOKE.x, SMOKE.z], [SMOKE.x - 0.5, SMOKE.z + 1.7], [22.6, 21.6], [13, 19.4], [-1, 12], [-1, -4], [4, -11], [9.6, -17]], gate: { s: 3, style: 'loft', w: 1.5, h: 1.3, y: SMOKE.y } },
];

// ---------- tram line 9
export const RAIL_Z = 7.5, RAIL_X = -3, RAIL_N = -18.6, RAIL_R = 6;
export const GAUGE = 1.05, TRAM_LEN = 7.6;
/** centre line of the track, east portal → west portal */
export const RAILS: [number, number][] = (() => {
  const p: [number, number][] = []; const arc = (cx: number, cz: number, a0: number, a1: number): void => { const n = 14; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * RAIL_R, cz + Math.sin(a) * RAIL_R]); } };
  p.push([44, RAIL_Z]); for (let x = 30; x > RAIL_X + RAIL_R + 0.6; x -= 1.5) p.push([x, RAIL_Z]);
  arc(RAIL_X + RAIL_R, RAIL_Z - RAIL_R, Math.PI / 2, Math.PI);           // west → north
  for (let z = RAIL_Z - RAIL_R - 1.2; z > RAIL_N + RAIL_R + 0.5; z -= 1.5) p.push([RAIL_X, z]);
  arc(RAIL_X - RAIL_R, RAIL_N + RAIL_R, 0, -Math.PI / 2);                // north → west
  for (let x = RAIL_X - RAIL_R - 1.2; x > -30; x -= 1.5) p.push([x, RAIL_N]); p.push([-44, RAIL_N]); return p;
})();
const cum: number[] = [0]; for (let i = 1; i < RAILS.length; i++) cum.push(cum[i - 1] + Math.hypot(RAILS[i][0] - RAILS[i - 1][0], RAILS[i][1] - RAILS[i - 1][1]));
export const RAIL_LEN = cum[cum.length - 1];
export function railAt(s: number, out: { x: number; z: number; tx: number; tz: number } = { x: 0, z: 0, tx: 0, tz: 0 }): { x: number; z: number; tx: number; tz: number } {
  s = clamp(s, 0, RAIL_LEN - 1e-3); let a = 0, b = cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= s) a = m; else b = m; }
  const l = cum[b] - cum[a], f = (s - cum[a]) / l; out.x = RAILS[a][0] + (RAILS[b][0] - RAILS[a][0]) * f; out.z = RAILS[a][1] + (RAILS[b][1] - RAILS[a][1]) * f; out.tx = (RAILS[b][0] - RAILS[a][0]) / l; out.tz = (RAILS[b][1] - RAILS[a][1]) / l; return out;
}
export function railNear(x: number, z: number): { d: number; s: number } { let d = 1e9, s = 0; for (let i = 1; i < RAILS.length; i++) { const [ax, az] = RAILS[i - 1], [bx, bz] = RAILS[i]; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1); const e = Math.hypot(x - ax - dx * t, z - az - dz * t); if (e < d) { d = e; s = cum[i - 1] + Math.sqrt(l2) * t; } } return { d, s }; }

/**
 * Timetable. Between runs Number 9 waits at the stop in front of the corner house. TRAM_T seconds pass from the first bell until the next car stands there:
 * doors close, it leaves west and north and disappears into the west portal; the next car comes in from the east portal, crosses the road and brakes.
 */
export const STOP_X = 9.4, TRAM_T = 12.6, TRAM_GO = 1.3;
/** the fenced piece of track at the stop, half sizes round (STOP_X, RAIL_Z): nobody walks here, tram or no tram */
export const STOP = { hx: 4.15, hz: 1.12 };
/** arc length of the nose when parked, and of both portals' far ends */
export const S_STOP = 44 - (STOP_X - TRAM_LEN / 2), S_OUT = RAIL_LEN - 14 + TRAM_LEN + 0.5, S_IN = 13.6;
const ACC = 4.6, VMAX = 10.6, BRAKE = 5.4;
const T_OUT = ((): number => { const t1 = VMAX / ACC, d1 = 0.5 * ACC * t1 * t1; return t1 + (S_OUT - S_STOP - d1) / VMAX; })();
const T_IN = ((): number => { const t2 = VMAX / BRAKE, d2 = 0.5 * BRAKE * t2 * t2; return t2 + (S_STOP - S_IN - d2) / VMAX; })();
/** nose position by seconds since the first bell; `leaving` until it is out of sight, then `arriving` */
export function tramS(t: number): { s: number; leg: 'wait' | 'leaving' | 'away' | 'arriving'; v: number } {
  const u = t - TRAM_GO; if (u <= 0 || t >= TRAM_T) return { s: S_STOP, leg: 'wait', v: 0 };
  if (u < T_OUT) { const t1 = VMAX / ACC; return u < t1 ? { s: S_STOP + 0.5 * ACC * u * u, leg: 'leaving', v: ACC * u } : { s: S_STOP + 0.5 * ACC * t1 * t1 + VMAX * (u - t1), leg: 'leaving', v: VMAX }; }
  const left = TRAM_T - t; if (left > T_IN) return { s: S_OUT, leg: 'away', v: 0 }; const t2 = VMAX / BRAKE;
  return left < t2 ? { s: S_STOP - 0.5 * BRAKE * left * left, leg: 'arriving', v: BRAKE * left } : { s: S_STOP - 0.5 * BRAKE * t2 * t2 - VMAX * (left - t2), leg: 'arriving', v: VMAX };
}
/** when does the nose reach arc length s */
export function tramTime(s: number): number { const out = s >= S_STOP; let a = out ? TRAM_GO : TRAM_T - T_IN, b = out ? TRAM_GO + T_OUT : TRAM_T; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (tramS(m).s < s) a = m; else b = m; } return (a + b) / 2; }

// ---------- houses
export interface House {
  id: string; x: number; z: number; w: number; d: number; /** front faces: 0 = +Z (camera), PI/2 = +X, -PI/2 = −X */ rot: number;
  /** wall height above its own ground, ridge above that */ h: number; roof: number;
}
const F = -21.2; // building line of the upper street
export const HOUSES: House[] = [];
const row = (list: [string, number, number, number][], x0: number, zf: number, d: number, gap = 0.04): void => { let x = x0; for (const [id, w, h, roof] of list) { HOUSES.push({ id, x: x + w / 2, z: zf - d / 2, w: w - gap, d, rot: 0, h, roof }); x += w; } };
// upper street, back row, west → east; the clock tower stands in the gap
row([['attic', 4.9, 7.4, 2.9], ['tailor', 4.2, 8.6, 2.6], ['sisters', 5.0, 6.8, 3.2], ['violin', 4.4, 9.2, 2.5], ['captain', 4.8, 7.6, 3.0], ['student', 4.1, 9.8, 2.6], ['doctor', 5.2, 8.2, 3.0]], -29.6, F, 4.6);
row([['hall', 6.4, 8.4, 3.0], ['widow', 4.6, 9.6, 2.6], ['pharm', 5.0, 7.8, 3.0]], 13.4, F, 4.6);
// wharf houses, straight out of the canal. Low and shallow: the whole upper street has to be seen over their roofs
row([['w1', 4.4, 3.0, 1.8], ['w2', 4.4, 3.2, 2.0], ['w3', 4.5, 3.9, 1.8], ['w4', 3.6, 4.4, 1.6], ['w5', 4.3, 3.8, 1.9]], -29.6, CANAL.z0, 3.8);
// the corner house: books, clocks and bread
export const CORNER = { x: 11.6, z: -1.6, w: 10.8, d: 6.8, h: 5.0 };
HOUSES.push({ id: 'corner', x: CORNER.x, z: CORNER.z, w: CORNER.w, d: CORNER.d, rot: 0, h: CORNER.h, roof: 1.9 });
// east side, facing the street
for (const [id, z, w, h, roof] of [['e1', -17.6, 4.6, 8.4, 2.4], ['e2', -13.2, 4.2, 6.6, 2.6], ['e3', -8.9, 4.4, 7.4, 2.4], ['e4', -4.6, 4.2, 5.6, 2.4], ['e5', -0.2, 4.6, 5.0, 2.2]] as [string, number, number, number, number][]) HOUSES.push({ id, x: 28.5, z, w: w - 0.04, d: 2.6, rot: -Math.PI / 2, h, roof });
// the smokehouse by the front, facing the audience
HOUSES.push({ id: 'smoke', x: 27.0, z: 16.7, w: 5.2, d: 4.6, rot: 0, h: 2.75, roof: 2.0 });
// three small wooden houses along the island's edge
for (const [id, z, w, h] of [['s1', 5.2, 3.6, 2.3], ['s2', 9.4, 3.5, 2.1], ['s3', 13.5, 3.5, 2.3]] as [string, number, number, number][]) HOUSES.push({ id, x: -28.6, z, w, d: 2.3, rot: Math.PI / 2, h, roof: 1.2 });

/** the clock tower. Its luminous dial is the Lamp. */
export const TOWER = { x: 9.6, z: -21.4, w: 5.0, top: 15.4, dial: 7.5 };
/** tram portals */
export const GATE_E = { x: 28.5, z: RAIL_Z, hx: 1.5, hz: 1.95 }, GATE_W = { x: -28.7, z: RAIL_N, hx: 1.3, hz: 1.85 };
