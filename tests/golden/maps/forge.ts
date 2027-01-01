/** FROZEN. The gameplay half of `forge` as it was in release 3.2, so that nobody who works on the islands can move the measure (tests/golden.test.ts). Never edit this file. */
/**
 * The lie of the land under the mountain: lava, terraces, decks, the plane that cuts the mountain open, and where everything stands.
 * Pure maths, no three.js. def.ts (gameplay) and the art files read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, noise2, smax, smin, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import type { EnemyId } from '@/sim/types';
import { gridHeight, shapeGround } from '@/levels/helpers';
import type { Bounds, Collider, LevelDef, PathDef, PlotDef } from '@/levels/types';

const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
/** surface of the melt */
const LAVA_Y = -1.15;

// ---------------------------------------------------------------- roads
/** Out of the old mine in the west wall, down the bank, over the first bridge, past the anvil, up to the furnace. */
const ROAD_A: P2[] = [[-29.2, -9.6], [-27.1, -6.2], [-26.4, -4.9], [-24.9, 0.2], [-24.5, 6], [-24.6, 11.6], [-19, 15.6], [-12.6, 12.6], [-10.6, 6.6], [-8.6, 0.6], [-3.2, -2.7], [3.4, -2.9], [8.6, -5.2], [14, -7.9], [20, -8.4], [22.8, -12.4], [19.6, -15.9], [15.4, -15.2]];
/** Out of the old slag furnace by the front, across the second bridge, round the slag field, and in at the anvil from the other side. */
const ROAD_B: P2[] = [[-27.9, 15.7], [-25.6, 18.6], [-24.5, 20.0], [-21.4, 21.9], [-16.2, 21.8], [-9.4, 19.6], [-3.2, 17.4], [4.2, 17.4], [11.6, 18.6], [18.6, 18.5], [23.4, 13.5], [21.4, 7.2], [15.2, 3.7], [8.2, 3.4], [4.4, 0.2], [8.6, -5.2], [14, -7.9], [20, -8.4], [22.8, -12.4], [19.6, -15.9], [15.4, -15.2]];
const ROAD_W = 3;
const paths: PathDef[] = [{ pts: ROAD_A, width: ROAD_W, gate: { s: 3, style: 'mine', w: 2.8, h: 2.35 } }, { pts: ROAD_B, width: ROAD_W, gate: { s: 3, style: 'furnace', w: 2.7, h: 2.2, depth: 3.4 } }];
const roads = paths.map((p, i) => new Path(p.pts, p.width, i));

// ---------------------------------------------------------------- the melt
const segD = (x: number, z: number, a: P2, b: P2): [number, number] => { const bx = b[0] - a[0], bz = b[1] - a[1], t = clamp01(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-6)); return [Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t), t]; };
/** river: x, z, half width */
const RIVER: [number, number, number][] = [[-18.4, -17.4, 2.5], [-14.4, -14.9, 4.2], [-18.4, -9.6, 2.5], [-19.4, -4.6, 1.75], [-18.2, 0.4, 1.7], [-14.4, 4.6, 1.75], [-9.8, 6.9, 1.8], [-5.6, 8.6, 3.0], [-0.6, 9.4, 4.1], [3.0, 12.4, 2.5], [4.4, 16.4, 1.75], [4.6, 21, 1.8], [3.4, 28, 2.5]];
/** a spring under the east wall, fed by a drip */
const SPRING = { x: 25.8, z: 1.9, r: 2.15 };
/** signed distance to the edge of the melt, ignoring the causeway: negative = molten */
const melt = gridHeight(meltExact, 34, 30, 0.25);
function meltExact(x: number, z: number): number {
  let d = Math.hypot((x - SPRING.x) * 0.9, z - SPRING.z) - SPRING.r; for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i], b = RIVER[i + 1]; const [q, t] = segD(x, z, [a[0], a[1]], [b[0], b[1]]); d = smin(d, q - (a[2] + (b[2] - a[2]) * t), 0.8); }
  return d + (noise2(x * 0.62 + 4, z * 0.62) - 0.5) * 0.9 + (noise2(x * 1.7, z * 1.7 + 9) - 0.5) * 0.35;
}
/** the way across for people with steady feet: columns standing in the lake */
const CAUSEWAY: P2[] = [[-5.6, 13.6], [-4.4, 11], [-2.4, 8.4], [-1.6, 5.2], [-2.2, 3]];
const causeway = (x: number, z: number): number => { let d = 1e9; for (let i = 0; i < CAUSEWAY.length - 1; i++) d = Math.min(d, segD(x, z, CAUSEWAY[i], CAUSEWAY[i + 1])[0]); return d - 1.05; };
/** signed distance to walkable-ground edge at the melt (causeway counts as ground) */
const shoreD = (x: number, z: number): number => smax(melt(x, z), -causeway(x, z), 0.25);

// ---------------------------------------------------------------- the geode
/** foot of the cavity wall, from the front left round the back to the front right */
const FOOT: P2[] = [[-31.5, 17], [-29.2, 13], [-28.4, 6], [-28.2, -1], [-28, -8], [-26.6, -14], [-23, -18.6], [-17, -21.2], [-9, -21.8], [0, -21.9], [9, -21.8], [17.6, -21], [23.4, -18], [26.6, -12.6], [27.9, -5.6], [28.2, 2], [28.8, 8], [29.4, 12], [31.5, 16]];
const cat = (p: P2[], per: number): P2[] => { const o: P2[] = [], n = p.length; for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)]; for (let k = 0; k < per; k++) { const t = k / per, u = t * t, v = u * t; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)) as P2); } } o.push(p[n - 1]); return o; };
const FOOTLINE = cat(FOOT, 6);
/** distance from the foot of the wall, + inside the cavity */
const wallD = gridHeight(wallExact, 34, 30, 0.5);
function wallExact(x: number, z: number): number { let d = 1e9, side = 1; for (let i = 0; i < FOOTLINE.length - 1; i++) { const a = FOOTLINE[i], b = FOOTLINE[i + 1]; const [q] = segD(x, z, a, b); if (q < d) { d = q; side = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); } } return side > 0 ? d : -d; }
/** the plane the saw took: height of the cut at z */
const cutY = (z: number): number => 5.0 - 0.5 * z;
/** the opening the moon comes in by: centre x, half width, sill height */
const CLEFT = { x: -4.6, w: 3.6, sill: 7.4 };
/** the mouths of the two roads: x, z of the threshold and the way out */
const MOUTHS = roads.map((p) => { const q = p.at(3); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz }; });
/** inside the mountain behind a mouth (or on its threshold) */
const inside = (x: number, z: number, i = 0, pad = 0): boolean => { const M = MOUTHS[i], dx = x - M.x, dz = z - M.z, d = dx * M.tx + dz * M.tz; return d < pad && d > -5.4 && Math.abs(dx * M.tz - dz * M.tx) < 1.75 + pad; };
/** vents of the two air routes: the bellows' intake high on the back wall, the flue by the slag field */
const INTAKE = { x: -8.4, y: 6.6, z: -19.9 }, FLUE = { x: 25.9, y: 3.9, z: 17.0 };

// ---------------------------------------------------------------- where things stand
const PLACES = {
  /** cam shaft of the trip hammer (runs along Z), the wheel sits behind on the same shaft */
  shaft: { x: -14.2, y: 5.5 }, wheelZ: -12.4, plane: -8.0,
  /** trunnions of the helve */ pivot: { x: -6.4, y: 5.3 },
  anvil: { x: 3.4, z: -8.0, y: 1.0 },
  lever: { x: -1.6, z: -5.3 },
  furnace: { x: 15.2, z: -19.6, rot: -0.1 },
  bench: { x: 26.0, z: -5.4, rot: -Math.PI / 2 },
  camp: { x: -9.4, z: 10.9 },
  knoll: { x: 9.2, z: -10.6 },
};
const LAMP = { x: 14.92, y: 5.12, z: -16.62 };

const plots: PlotDef[] = [
  // the west bank
  { x: -21.2, z: 2.6, kind: 'std' }, { x: -20.4, z: 8.6, kind: 'std', bonus: 'high' }, { x: -15.4, z: 10.0, kind: 'std' }, { x: -13.8, z: 17.6, kind: 'std' },
  // round the lake
  { x: -7.2, z: 15.8, kind: 'std' }, { x: -5.6, z: 22.2, kind: 'std' }, { x: -0.2, z: 21.6, kind: 'std' }, { x: 8.6, z: 14.4, kind: 'std' }, { x: -5.6, z: 1.9, kind: 'std' },
  // the slag field
  { x: 13.8, z: 22.6, kind: 'std' }, { x: 14.6, z: 14.4, kind: 'std' }, { x: 18.6, z: 11.8, kind: 'std', bonus: 'high' }, { x: 15.0, z: 8.0, kind: 'std' },
  // at the anvil
  { x: 10.6, z: -0.7, kind: 'std' }, { x: 18.4, z: -4.0, kind: 'std' }, { x: -13.0, z: -2.2, kind: 'std' },
  // under the furnace
  { x: 18.4, z: -12.2, kind: 'std' }, { x: PLACES.knoll.x, z: PLACES.knoll.z, kind: 'std', bonus: 'high' },
  ...([[0, 0.36], [0, 0.785], [1, 0.42]] as const).map(([p, k]): PlotDef => { const s = roads[p].length * k; const q = roads[p].at(s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }; }),
];

const bump = (x: number, z: number, cx: number, cz: number, r: number): number => Math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / (r * r)) * 1.6);
const flatDisc = (x: number, z: number, cx: number, cz: number, r: number, soft: number): number => 1 - smooth(r - soft * 0.5, r + soft, Math.hypot(x - cx, z - cz));
/** the cavity floor before the melt ate its way through */
function floor(x: number, z: number): number {
  let h = 0.75 + fbm2(x * 0.09, z * 0.09, 3) * 0.35;
  h += 0.5 * smooth(6, -4, z) + 0.35 * smooth(-16, -24, x);
  h += 1.25 * smooth(-10.5, -15.5, z) * smooth(8, 14, x);                                              // the furnace terrace
  h += 1.5 * flatDisc(x, z, PLACES.knoll.x, PLACES.knoll.z, 2.2, 1.7);                                  // knoll between anvil and furnace
  h += 1.2 * flatDisc(x, z, -20.4, 8.6, 2.0, 1.2);                                                      // the island of slag inside the first bend
  h += 1.15 * flatDisc(x, z, 18.6, 11.8, 2.2, 1.5);                                                      // slag heap, levelled
  h += 0.7 * bump(x, z, 12, 23, 5) + 0.6 * bump(x, z, 26, 20, 5) + 0.5 * bump(x, z, -26, 22, 5);
  const w = wallD(x, z); h += 1.5 * smooth(2.4, -0.6, w) * (0.6 + 0.6 * noise2(x * 0.5, z * 0.5));      // talus at the foot of the wall
  return h;
}
/** roads and plot pads pressed into the floor, still without lava */
const dry = gridHeight(shapeGround(floor, paths, plots, { shoulder: 1.6 }), 33, 29);
const MOUTH_Y = MOUTHS.map((q) => dry(q.x, q.z));
/** the talus is dug out where the old mine runs in, so that its dark floor lies on top */
const dug = (x: number, z: number, h: number): number => { const M = MOUTHS[0], dx = x - M.x, dz = z - M.z, d = dx * M.tx + dz * M.tz, k = smooth(-0.1, -0.6, d) * smooth(-4.8, -4.1, d) * smooth(1.9, 1.45, Math.abs(dx * M.tz - dz * M.tx)); return k > 0 ? h + (Math.min(h, MOUTH_Y[0] - 0.3) - h) * k : h; };
/** what the terrain mesh and the melt's bed show */
const ground = gridHeight((x, z) => {
  const s = shoreD(x, z), h = dug(x, z, dry(x, z)); if (s > 1.2) return h;
  const bed = -2.9 + 0.35 * noise2(x * 0.8, z * 0.8), cw = causeway(x, z); let top = h; if (cw < 1) top = Math.min(h, h + (0.15 - h) * smooth(1, -0.4, cw) * smooth(1.2, -0.6, melt(x, z)));
  return bed + (top - bed) * smooth(-0.55, 0.5, s);
}, 33, 29, 0.2);

/** Iron bridges: where a road meets the melt. a..b = arc length of the deck, the deck cambers a little. */
interface Bridge { path: number; a: number; b: number; rise: number }
const span = (path: number, from: number, to: number, rise: number): Bridge => { const P = roads[path]; let a = 1e9, b = -1e9; for (let s = from; s <= to; s += 0.1) { const q = P.at(s); if (melt(q.x, q.z) < 0.35) { a = Math.min(a, s); b = Math.max(b, s); } } return { path, a: a - 0.7, b: b + 0.7, rise }; };
const BRIDGES: Bridge[] = [span(0, 36, 70, 0.42), span(1, 24, 50, 0.42)];
const bridgeAt = (x: number, z: number, pad = 0): { b: Bridge; s: number; d: number } | null => { for (const b of BRIDGES) { const n = roads[b.path].nearest(x, z); if (n.d < ROAD_W / 2 + 0.12 + pad && n.s > b.a - pad && n.s < b.b + pad) return { b, s: n.s, d: n.d }; } return null; };
const deckY = (b: Bridge, s: number): number => { const P = roads[b.path], A = P.at(b.a), B = P.at(b.b), t = clamp01((s - b.a) / (b.b - b.a)); const ha = dry(A.x, A.z), hb = dry(B.x, B.z); return ha + (hb - ha) * t + 0.06 + b.rise * (1 - (2 * t - 1) ** 2); };
// decks baked into two little grids each: signed distance to the deck's edge, and its height carried on past the edge
const decks = BRIDGES.map((b) => {
  const P = roads[b.path], m = P.at((b.a + b.b) / 2), r = (b.b - b.a) / 2 + 2.2, at = (f: (x: number, z: number) => number) => { const g = gridHeight((u, v) => f(u + m.x, v + m.z), r, r, 0.15); return (x: number, z: number): number => g(x - m.x, z - m.z); };
  return { x: m.x, z: m.z, r: r - 0.2, edge: at((x, z) => { const n = P.nearest(x, z); return Math.max(n.d - ROAD_W / 2 - 0.12, b.a - n.s, n.s - b.b); }), y: at((x, z) => deckY(b, P.nearest(x, z).s)) };
});
function height(x: number, z: number): number {
  if (x < -22) for (let i = 0; i < 2; i++) if (inside(x, z, i, 0.3)) return MOUTH_Y[i];
  let h = ground(x, z); for (const n of decks) if (Math.abs(x - n.x) < n.r && Math.abs(z - n.z) < n.r && n.edge(x, z) <= 0) h = Math.max(h, n.y(x, z));
  return h;
}
/** rock wall, melt, and everything past the edge */
const solid = gridHeight((x, z) => Math.min(wallD(x, z) - 0.75, shoreD(x, z) - 0.42), 33, 29, 0.25);
function blocked(x: number, z: number): boolean {
  if (x < -22 && (inside(x, z, 0) || inside(x, z, 1))) return true;
  if (Math.abs(x) > 29.3 || Math.abs(z) > 25.3) return true;
  if (solid(x, z) > 0) return false;
  return !bridgeAt(x, z, -0.05);
}
const colliders: Collider[] = [
  { c: [PLACES.anvil.x, PLACES.anvil.z], h: [2.3, 1.25], rot: 0 },
  // hammer frame: two trestles, cam bearing
  { c: [PLACES.pivot.x, PLACES.plane - 1.75], h: [1.2, 0.6], rot: 0 }, { c: [PLACES.pivot.x, PLACES.plane + 1.75], h: [1.2, 0.6], rot: 0 },
  { c: [PLACES.shaft.x, PLACES.plane + 1.55], h: [1.3, 0.6], rot: 0 }, { c: [PLACES.shaft.x + 0.4, PLACES.plane - 1.4], h: [1.7, 1.3], rot: 0 },
  { c: [PLACES.furnace.x, PLACES.furnace.z], h: [4.2, 2.35], rot: PLACES.furnace.rot },
  { c: [PLACES.bench.x, PLACES.bench.z], h: [1.6, 0.6], rot: PLACES.bench.rot }, { c: [23.8, -17.0], h: [1.4, 0.25], rot: -0.35 },
  // ingots, crates, the big crystals, somebody's camp chair
  ...([[20.9, -17.9, 0.8], [23.4, -3.8, 0.8], [24.0, -1.6, 0.8], [-10.2, -5.2, 0.8], [-9.6, 23.6, 0.8], [-20.0, -1.6, 0.6], [27.4, 22.4, 0.65], [26.2, 23.2, 0.55], [6.9, -9.0, 0.7], [-9.4, 10.9, 0.65], [22.6, -18.2, 1.1], [6.4, -20.6, 1.0], [-25.2, -15.2, 0.9], [27.6, 9.6, 0.7]] as const).map(([x, z, r]): Collider => ({ c: [x, z], r })),
];

// ---------- def.ts ----------
const P = PLACES;
const I = (...a: [EnemyId, number, number][]): LevelDef['roster']['intro'] => a.map(([enemy, wave, weight]) => ({ enemy, wave, weight }));
export const def: LevelDef = {
  id: 'forge', index: 9,
  name: { en: 'The Forge', no: 'Smia' },
  place: { en: 'Fig. 9 — Beneath the mountain, 1:60', no: 'Fig. 9 — Under fjellet, 1:60' },
  blurb: {
    en: 'The fire has been burning since the diorama was built. The insurance company has been informed. Production: buttons, one at a time.',
    no: 'Ilden har brent siden dioramaet ble bygget. Forsikringsselskapet er informert. Produksjon: knapper, én om gangen.',
  },
  bounds: BOUNDS, height, waterY: null, blocked, colliders, paths,
  airPaths: [
    // out of the bellows' intake high on the back wall, over the hammer and the lake
    { pts: [[INTAKE.x - 0.5, INTAKE.z - 2.96], [INTAKE.x, INTAKE.z], [INTAKE.x + 0.2, INTAKE.z + 1.4], [-10.6, -8], [-13, 1], [-7, 10], [2, 11.6], [12, 6], [16, -4], [15.2, -15.6]], width: 4, gate: { s: 3, style: 'vent', w: 1.7, h: 1.7, y: INTAKE.y } },
    // down the flue by the slag field
    { pts: [[FLUE.x + 1.1, FLUE.z - 2.8], [FLUE.x, FLUE.z], [FLUE.x - 0.6, FLUE.z + 1.5], [21.6, 20.6], [12.6, 14.4], [2, 7], [2, -4], [9, -10], [15.2, -15.6]], width: 4, gate: { s: 3, style: 'vent', w: 1.6, h: 1.6, y: FLUE.y } },
  ],
  plots, lamp: LAMP, spawn: { x: 6.6, z: -1.6 },
  mechs: [{
    id: 'hammer', name: { en: 'The Trip-Hammer', no: 'Stanghammeren' },
    desc: { en: 'Eleven tonnes, once. Whatever is standing at the anvil will be made into something flatter.', no: 'Elleve tonn, én gang. Det som måtte stå ved ambolten, blir til noe flatere.' },
    kind: 'interact', x: P.lever.x, z: P.lever.z, cd: 24, warn: 1.25, dur: 0.9,
    shapes: [{ x: P.anvil.x + 0.6, z: P.anvil.z + 4.4, r: 8.2 }],
    effect: { burst: 80, stun: 2.4 },
  }],
  waveCount: 12, startGold: 240, roster: { threat: 9, intro: I(['beetle', 1, 1], ['pillbug', 2, 0.9], ['weevil', 4, 0.6], ['woodworm', 5, 0.5], ['hornet', 7, 0.5], ['stag', 8, 0.45]), miniboss: { enemy: 'stag', wave: 6, count: 2, with: [{ enemy: 'hornet', count: 3 }] }, boss: { enemy: 'centipede', with: [{ enemy: 'stag', count: 3 }] } },
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
