/** 4 · Aurora Fjord — the lie of the land, pure maths: shoreline, fjord ice, leads, roads, plots, the ship's berth. Shared by def.ts (gameplay) and every art file. */
import { clamp01, fbm2, noise2, smooth } from '@/core/math';
import { Path } from '@/sim/path';
import type { Bounds, Collider, PathDef, PlotDef } from '../types';
import { gridHeight, pathPlot, shapeGround } from '../helpers';

type P2 = [number, number];
export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
/** top of the clean ice; the black water in the leads; underside of the ice; the fjord's bed */
export const ICE_Y = 0, WATER_Y = -0.3, ICE_BOTTOM = -1.75, BED_Y = -4.3;

// ------------------------------------------------------------------ signed distances
const seg = (x: number, z: number, a: P2, b: P2): number => { const bx = b[0] - a[0], bz = b[1] - a[1], t = clamp01(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-9)); return Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t); };
/** signed distance to a polygon, positive inside */
function poly(pts: P2[]): (x: number, z: number) => number {
  return (x, z) => { let d = 1e9, inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; d = Math.min(d, seg(x, z, a, b)); if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside; } return inside ? d : -d; };
}
const line = (pts: P2[]) => (x: number, z: number): number => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, seg(x, z, pts[i], pts[i + 1])); return d; };

/** the shore: hamlet and forest at the back left, the glacier's foot at the back right */
const SHORE: P2[] = [[-36, 4.5], [-30, 3.2], [-25.5, 1.6], [-20, -3.2], [-14, -3.6], [-8, -8.6], [-4.5, -13.5], [-1.5, -18.6], [3, -22], [10, -23.6], [17, -21.2], [21.5, -17], [25, -14.4], [36, -12], [40, -40], [-40, -40]];
const mainland = poly(SHORE);
export const SKERRY = { x: 5.2, z: 6.9, r: 4.1 };
/** >0 on land (mainland or skerry), <0 out on the ice. Units ≈ distance to the waterline */
export const landD = (x: number, z: number): number => { const n = (fbm2(x * 0.17 + 3, z * 0.17 - 8, 3)) * 1.5; const s = SKERRY.r + 0.9 * (noise2(x * 0.5 + 7, z * 0.5) - 0.5) - Math.hypot((x - SKERRY.x) * 0.92, z - SKERRY.z); return Math.max(mainland(x, z) + n, s); };
export const skerryD = (x: number, z: number): number => SKERRY.r - Math.hypot((x - SKERRY.x) * 0.92, z - SKERRY.z);

/** open water: the bay in the front right corner */
const BAY = poly([[9.5, 30], [11.6, 24.2], [16.2, 21.6], [19.4, 17.8], [23.2, 14.6], [27, 14.9], [34, 13.4], [36, 32]]);
const bayG = gridHeight((x, z) => Math.max(-9, BAY(x, z) + (noise2(x * 0.55, z * 0.55) - 0.5) * 1.1 + (noise2(x * 1.7 + 4, z * 1.7) - 0.5) * 0.4), 30, 26, 0.25);
export const bayD = (x: number, z: number): number => x < 7 || z < 11 ? -9 : bayG(x, z);
/** the tide crack: it follows the shore under the road, crosses to the skerry and goes on into the bay, so both roads run on top of it for a good while. The ship's crew saw it open with the ice saw (mechanism). */
export const CRACK: P2[][] = [
  [[-25.6, 9.8], [-22.4, 6.2], [-19.0, 3.2], [-15.0, 1.9], [-11.7, 0.2], [-10.2, -3.6]],                   // the shore, under the first road
  [[-15.0, 1.9], [-11.4, 3.4], [-8.4, 5.4], [-4.4, 6.4], [-0.6, 6.5]],                                     // past the saw, under the last stretch both roads share
  [[8.6, 3.4], [10.6, -0.4], [15.0, -2.2], [21.2, 0.8], [22.6, 5.4], [23.4, 10.4], [24.2, 14.6]],           // under the second road, out into the bay
];
export const CRACK_HALF = 1.65;
const crackL = CRACK.map(line);
/** signed distance to the seam, positive inside */
export const crackD = (x: number, z: number): number => { const c = Math.max(...crackL.map((f) => CRACK_HALF * smooth(-25.6, -22, x) * smooth(-4.6, -2.4, x < -8 && z < 0 ? z : 0) - f(x, z))) + (noise2(x * 0.9 + 9, z * 0.9) - 0.5) * 0.5; return c > -0.6 ? Math.min(c, 0.05 - landD(x, z)) : c; /* the crack ends at the shore, never under it */ };

// ------------------------------------------------------------------ the ship
/** centre, heading (bow toward −X, a little toward the camera), length and beam at the rail, deck height */
export const SHIP = { x: 8.6, z: -11.4, th: (21 * Math.PI) / 180, L: 19.5, B: 6.0, deck: 2.3, roll: 0.045, trim: 0.018 };
const ct = Math.cos(SHIP.th), st = Math.sin(SHIP.th);
/** world → ship: [along (bow +), abeam (toward the camera +)] */
export const toShip = (x: number, z: number): P2 => { const dx = x - SHIP.x, dz = z - SHIP.z; return [-dx * ct + dz * st, dx * st + dz * ct]; };
export const fromShip = (a: number, b: number): P2 => [SHIP.x - a * ct + b * st, SHIP.z + a * st + b * ct];
/** half beam at the rail for s = −1 (stern) … 1 (bow) */
export const hullHalf = (s: number): number => { const a = Math.min(1, Math.abs(s)); return (SHIP.B / 2) * Math.max(0, 1 - a ** (s > 0 ? 2.5 : 3.1)) ** (s > 0 ? 0.62 : 0.55); };
/** deck height in world units at ship coordinates */
export const deckY = (a: number, b: number): number => { const s = a / (SHIP.L / 2); return SHIP.deck + 0.55 * s * s + (s > 0 ? 0.25 * s * s : 0) + a * SHIP.trim - b * SHIP.roll; };
export const GANG = { a: 1.0, half: 0.95, b0: 2.75, b1: 7.7 };
export const LAMP = (() => { const p = fromShip(SHIP.L / 2 + 0.95, 0.15); return { x: p[0], z: p[1], y: 3.3 }; })();
/** positive inside the hull outline */
export const hullD = (x: number, z: number): number => { const [a, b] = toShip(x, z), s = a / (SHIP.L / 2); return Math.abs(s) >= 1 ? -Math.hypot(b, Math.abs(a) - SHIP.L / 2) : hullHalf(s) - Math.abs(b); };
const onGang = (a: number, b: number): boolean => Math.abs(a - GANG.a) < GANG.half + 0.25 && b > 1.6 && b < GANG.b1;
/** deck and gangway, or null */
function deckAt(x: number, z: number): number | null {
  const [a, b] = toShip(x, z); if (Math.abs(a) > SHIP.L / 2 + 1 || b > GANG.b1 + 0.1 || b < -4) return null;
  if (b > GANG.b0 && Math.abs(a - GANG.a) < GANG.half + 0.2) { const t = (b - GANG.b0) / (GANG.b1 - GANG.b0); return deckY(a, GANG.b0) * (1 - t) + 0.12 * t; }
  return hullD(x, z) > 0.05 ? deckY(a, b) : null;
}

// ------------------------------------------------------------------ where they come from
export const HUTS = [
  { id: 'lodge', x: -25.6, z: -15.6, hx: 2.7, hz: 1.9, rot: 0.1 }, { id: 'station', x: -12.6, z: -15.8, hx: 2.3, hz: 1.7, rot: -0.24 }, { id: 'sauna', x: -28, z: -0.2, hx: 1.35, hz: 1.2, rot: 0.5 },
];
/** the dormer on the lodge, where the moths winter: middle of its opening, and the way it faces */
export const LOFT = (() => { const h = HUTS[0], s = Math.sin(h.rot), c = Math.cos(h.rot), lx = -0.85, lz = 1.05; return { x: h.x + lx * c + lz * s, z: h.z - lx * s + lz * c, sx: s, sz: c, up: 3.42, w: 1.3, h: 1.1 }; })();
/** the cowl on the ship's poop deck: it breathes out what lives in the hold. Ship coordinates, and the way it looks */
export const COWL = (() => { const p = fromShip(-8.5, 0.65), a = 0.42; return { x: p[0], z: p[1], sx: Math.sin(a), sz: Math.cos(a), up: 1.62, w: 1.4, h: 1.4 }; })();
const outOf = (g: { x: number; z: number; sx: number; sz: number }, d: number): P2 => [g.x + d * g.sx, g.z + d * g.sz];

// ------------------------------------------------------------------ roads and plots
export const MOUTH = 3;
/** One comes out of the ice cave under the mountain and down the village street, one out of the glacier; they meet at the tide crack and go up to the ship together. */
export const paths: PathDef[] = [
  { pts: [[-19.2, -23.4], [-19.2, -19.4], [-19.0, -15.2], [-17.2, -10.8], [-10.4, -7.0], [-11.8, 0], [-19.4, 3.2], [-23.4, 10], [-18.2, 17], [-10.4, 16.6], [-5.6, 11], [-4, 3], [-1.6, -4.7]], width: 3, gate: { s: MOUTH, style: 'ice', w: 2.9, h: 2.5 } },
  { pts: [[25.9, -18.6], [24.8, -14.7], [23.9, -10.4], [24.9, -4.6], [21.6, 0.8], [15.0, -2.4], [9.6, 1], [12.6, 8.4], [8.8, 15], [0.8, 16.6], [-5.6, 11], [-4, 3], [-1.6, -4.7]], width: 3, gate: { s: MOUTH, style: 'ice', w: 2.9, h: 2.5 } },
];
export const airPaths: PathDef[] = [
  { pts: [outOf(COWL, -3), outOf(COWL, 0), outOf(COWL, 1.4), [20.2, -5.4], [18, 3], [10.4, 7.6], [2.2, 8.2], [-3.4, 3.8], [-3.6, -2.4], [LAMP.x, LAMP.z]], width: 4, gate: { s: MOUTH, style: 'vent', w: COWL.w, h: COWL.h, y: deckY(-8.5, 0.65) + COWL.up } },
  { pts: [outOf(LOFT, -3), outOf(LOFT, 0), outOf(LOFT, 1.4), [-24.2, -6.4], [-20.8, 1.2], [-14.2, 6.2], [-7.6, 4.4], [-4.6, -1.8], [LAMP.x, LAMP.z]], width: 4, gate: { s: MOUTH, style: 'loft', w: LOFT.w, h: LOFT.h } },
];
export const roads = paths.map((p, i) => new Path(p.pts, p.width, i));
/** arc lengths where road `i` runs over the tide crack: what the ice saw opens under it */
export const CROSSINGS: { path: number; from: number; to: number }[] = roads.flatMap((q, path) => { const o: { path: number; from: number; to: number }[] = []; let on = -1; for (let s = 0; s <= q.length; s += 0.1) { const c = q.at(s), w = crackD(c.x, c.z) > 0.1; if (w && on < 0) on = s; else if (!w && on >= 0) { if (s - on > 1) o.push({ path, from: on, to: s }); on = -1; } } return o; });
export const plots: PlotDef[] = [
  // the hamlet
  { x: -22.4, z: -9.2, kind: 'std' }, { x: -9.4, z: -11.4, kind: 'std', bonus: 'high' }, { x: -16.6, z: -5.6, kind: 'std' }, { x: -5.6, z: -7.4, kind: 'std' },
  // out on the ice, to the left of the crack
  { x: -17.4, z: 7.6, kind: 'std' }, { x: -14.6, z: 12.8, kind: 'std' }, { x: -27.2, z: 8.6, kind: 'std' }, { x: -9.4, z: 10.8, kind: 'std' }, { x: -0.6, z: 11.8, kind: 'std' },
  // the skerry, the middle, the right
  { x: 6.4, z: 6.4, kind: 'std', bonus: 'high' }, { x: -0.2, z: 1.8, kind: 'std' }, { x: 16.4, z: 2.6, kind: 'std' }, { x: 26.0, z: 2.6, kind: 'std' }, { x: -7.2, z: 1.6, kind: 'std' }, { x: 14.4, z: 14.2, kind: 'std' }, { x: 3.6, z: 20.4, kind: 'std' }, { x: 19.4, z: -5.2, kind: 'std' },
  // on the road; the second and third hold up the queue on the ice that is going to break
  pathPlot(paths, 0, 18.5), pathPlot(paths, 0, CROSSINGS[0].to + 1.2), pathPlot(paths, 1, CROSSINGS.find((c) => c.path === 1)!.to + 1.2), pathPlot(paths, 0, roads[0].length - 0.8),
];

// ------------------------------------------------------------------ heights
/** wind-blown drifts, combed by a wind from the north-west (they trail toward +X, a little toward +Z) */
export const driftAt = (x: number, z: number): number => { const u = x * 0.93 + z * 0.37, v = -x * 0.37 + z * 0.93; const n = fbm2(u * 0.07 + 2.1, v * 0.17 + 5, 2) * 0.5 + 0.5, m = noise2(u * 0.24, v * 0.66 + 40); return clamp01(smooth(0.42, 0.78, n * 0.85 + m * 0.18)); };
function mountain(x: number, z: number, d: number): number {
  const back = smooth(-15.5, -25.5, z) * smooth(2.4, 4.4, Math.abs(x + 19.2) + Math.max(0, -19.4 - z) * 2), left = smooth(-23, -30, x) * smooth(4, -6, z) * 0.5, r = 1 - Math.abs(fbm2(x * 0.11 + 5, z * 0.11, 4));
  return smooth(4, 13, d) * (back * 5.6 * (0.45 + 0.75 * r) * (0.75 + 0.5 * noise2(x * 0.16 + 3, 7.7)) + left * 2.2);
}
/** raw surface before roads and pads: snow on land, drifts on the ice */
function terrain(x: number, z: number): number {
  const d = landD(x, z), sk = skerryD(x, z); let h = 0.22 * driftAt(x, z) + 0.03 * (noise2(x * 0.8, z * 0.8) - 0.5);
  if (d > -1.2) {
    const land = 0.34 * smooth(-1.2, 1.2, d) + (sk > -1 ? 1.0 * smooth(-0.6, 2.9, sk) : 0.95 * smooth(1, 7, d) + mountain(x, z, d)) + 0.3 * (fbm2(x * 0.21, z * 0.21 + 9, 3) + 0.3) * smooth(0, 3, d);
    h = h * smooth(1.5, -1.2, d) + land;
  }
  return h;
}
/** only the road one sees is cut into the snow; behind the mouths the hill goes on */
const FROM = MOUTH - 0.8, daylight: PathDef[] = roads.map((q) => ({ width: q.width, pts: Array.from({ length: Math.ceil((q.length - FROM) / 2) + 1 }, (_, i): P2 => { const c = q.at(Math.min(q.length, FROM + i * 2)); return [c.x, c.z]; }) }));
const top = shapeGround(terrain, daylight, plots, { lift: 0.0, shoulder: 1.7, pad: 1.55, padFade: 1.3, profile: (p, s, h) => (p === 0 && s < 12 ? Math.min(h, 1.7 - 0.05 * s) : h) });
/** visible surface: snow and ice, without ship and gangway; open water is not in here (use bayD) */
export const surface = gridHeight(top, 30, 26, 0.2);
/** rock and sea bed under the ice; equals the land surface on shore. Drives the cut face of the slab. */
export const bed = gridHeight((x, z) => {
  const d = landD(x, z), deep = BED_Y + 0.55 * (fbm2(x * 0.16, z * 0.16, 3) + 0.2) + 0.25 * noise2(x * 0.7, z * 0.7), k = smooth(0.4, -5.5, d);
  return d > 0.4 ? top(x, z) : (0.1 - 0.35 * smooth(0.4, -0.6, d)) * (1 - k) + deep * k;
}, 30, 26, 0.25);
/** behind a mouth the floor stays level with its threshold */
const MOUTHS = roads.map((q) => { const c = q.at(MOUTH); return { ...c, y: surface(c.x, c.z) }; });
const inTunnel = (x: number, z: number): number | null => { if (z > -14) return null; for (const m of MOUTHS) { const dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz; if (d < 0 && d > -5 && Math.abs(dx * m.tz - dz * m.tx) < 1.7) return m.y; } return null; };
/** the snow as it is drawn: hollowed out inside the caves, so that nothing stands above the painted floor of the dark */
export const drawn = (x: number, z: number): number => { const y = surface(x, z); if (z > -14) return y; for (const m of MOUTHS) { const dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz, lat = Math.abs(dx * m.tz - dz * m.tx), k = smooth(-0.55, -1.15, d) * smooth(-4.5, -3.9, d) * smooth(2.4, 1.8, lat); if (k > 0) return y - k * Math.max(0, y - m.y + 0.6); } return y; };
export const height = (x: number, z: number): number => { const t = inTunnel(x, z); if (t !== null) return t; const k = deckAt(x, z); if (k !== null) return k; const b = bayD(x, z); return b > 0 ? -1 : surface(x, z); };

// ------------------------------------------------------------------ things that stand in the way
/** pressure ridges: polylines of piled-up blocks, half width, height */
export const RIDGES: { pts: P2[]; w: number; h: number }[] = [
  { pts: [fromShip(-10.5, 0.8), fromShip(-8.6, 3.0), fromShip(-5, 3.9), fromShip(-1.9, 3.9)], w: 0.85, h: 1.15 },
  { pts: [fromShip(3.4, 3.6), fromShip(6.4, 3.0), fromShip(8.8, 1.7)], w: 0.6, h: 0.75 },
  { pts: [fromShip(-10, -1.4), fromShip(-7, -3.6), fromShip(-1, -4.3), fromShip(5, -3.9), fromShip(9, -2)], w: 1.0, h: 1.5 },
  { pts: [[28.4, -11.4], [28.0, -8.0], [28.6, -4.4], [30.5, -2.2]], w: 0.95, h: 1.35 },
  { pts: [[-30.5, 13.8], [-27.6, 14.6], [-25.2, 17.4], [-24.4, 20]], w: 0.75, h: 0.95 },
  { pts: [[18.6, 6], [17.6, 8.2]], w: 0.55, h: 0.7 },
];
const ridgeL = RIDGES.map((r) => line(r.pts));
export const ridgeD = (x: number, z: number): number => { let d = -99; for (let i = 0; i < RIDGES.length; i++) d = Math.max(d, RIDGES[i].w - ridgeL[i](x, z)); return d; };
/** foot of the glacier, back right */
const GLAC = poly([[13.5, -30], [15.5, -23.6], [19.5, -20.6], [22.4, -16.6], [26, -14.2], [34, -12.4], [36, -32]]);
const ICECAVE = (() => { const c = roads[1].at(MOUTH); return { ...c }; })();
/** the way out of the glacier, positive inside: the wide bay in front of the gate and the tunnel behind it */
export const cleftD = (x: number, z: number): number => { const dx = x - ICECAVE.x, dz = z - ICECAVE.z, out = dx * ICECAVE.tx + dz * ICECAVE.tz, lat = Math.abs(dx * ICECAVE.tz - dz * ICECAVE.tx); return Math.max(Math.min(3.0 - lat, out + 0.9), Math.min(1.75 - lat, out + 3.6)); };
export const glacierD = (x: number, z: number): number => Math.min(GLAC(x, z) + (noise2(x * 0.4, z * 0.4) - 0.5) * 0.9, 0.2 - cleftD(x, z));
export const SAW = { x: -8.4, z: 7.2 };
export const colliders: Collider[] = [
  ...HUTS.map((h): Collider => ({ c: [h.x, h.z], h: [h.hx + 0.1, h.hz + 0.1], rot: h.rot })),
  { c: [-21.6, -4.7], h: [1.7, 0.75], rot: 0.55 },                 // stockfish rack
  { c: [-25.6, 0.9], r: 0.95 },                                     // hot tub
  { c: [-27.4, 20.6], r: 1.35 },                                    // expedition tent
  { c: fromShip(2.9, 0), r: 0.3 }, { c: fromShip(-1.35, -1.25), r: 0.55 }, // foremast, star compass
  { c: [-1, -18.6], r: 4.2 },                                       // the dragon in the ice
  { c: [11.5, -20.2], r: 2.6 }, { c: [19, -21.3], r: 1.8 },         // spires of ice
  ...[0.25, 1.45, 2.75, 3.95, 5.15].map((a): Collider => ({ c: [-5 + Math.sin(a) * 1.85, 21.3 + Math.cos(a) * 1.85], r: 0.4 })), // sky stones: one may walk in between them
  { c: [-20, -1.5], r: 0.9 },                                       // snow knight
  { c: [-26.5, -6], r: 1.2 },                                       // frost shrine
];
/** where heroes may not go: open water, hull sides (except the gangway), the after deck, ice ridges, the glacier, steep mountain */
export function blocked(x: number, z: number): boolean {
  if (bayD(x, z) > -0.35 || ridgeD(x, z) > 0.05 || glacierD(x, z) > -0.3) return true;
  const [a, b] = toShip(x, z), h = hullD(x, z);
  if (h > -0.75) { if (onGang(a, b)) return Math.abs(a - GANG.a) > GANG.half - 0.15; return h < 0.6 || a < -2.3 || a > 7.6; }
  if (b > 0 && b < GANG.b1 && Math.abs(Math.abs(a - GANG.a) - GANG.half) < 0.22) return true;
  return z < -19.4 && landD(x, z) > 6 || (landD(x, z) > 5 && z < -17.5 && surface(x, z) > 3.4);
}
