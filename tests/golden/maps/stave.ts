/** FROZEN. The gameplay half of `stave` as it was in release 3.2, so that nobody who works on the islands can move the measure (tests/golden.test.ts). Never edit this file. */
/**
 * The lie of the land: ground, tarn, brook, roads and where everything stands. Pure maths, no three.js.
 * def.ts (gameplay) and art.ts (looks) both read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, noise2, smin, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, shapeGround } from '@/levels/helpers';
import type { Bounds, Collider, LevelDef, PathDef, PlotDef } from '@/levels/types';

const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
const WATER_Y = 0;

/** A: out of the den under the knoll at the front left, through an S in the old forest. B: out of the hollow giant at the back right, round the tarn. Both squeeze through the lychgate. */
const LAST: P2[] = [[-8.4, -4.4], [-4.6, -3.9], [-1.35, -4.5], [-0.35, -6.4]];
const ROAD_A: P2[] = [[-28.4, 11.1], [-27.06, 13.78], [-26.5, 14.9], [-23.9, 18.2], [-19.4, 18.8], [-15.4, 15.6], [-15.9, 8.8], [-23, 4.6], [-25.6, -3], [-22.4, -10.6], [-15.6, -11.6], [-12.6, -6.2], ...LAST];
const ROAD_B: P2[] = [[28.3, -20.3], [27.4, -17.44], [27.04, -16.3], [25.2, -12.6], [21.8, -9.4], [20.3, -4.4], [23, 2.6], [21, 10.6], [13.6, 15.6], [5, 15.7], [-3.4, 13], [-9.2, 7.2], [-11.8, 0.6], [-10.6, -3.4], ...LAST];
/** how far along each road the opening stands */
const MOUTH = 3;
const paths: PathDef[] = [{ pts: ROAD_A, width: 3, gate: { s: MOUTH, style: 'burrow', w: 2.8, h: 2.3, depth: 3.6 } }, { pts: ROAD_B, width: 3, gate: { s: MOUTH, style: 'log', w: 2.9, h: 2.4, depth: 4 } }];
const roads = paths.map((p, i) => new Path(p.pts, p.width, i));

/** Church: local +Z is the portal, X across. Everything about it hangs on these four numbers. */
const CHURCH = { x: 2.7, z: -12.6, rot: -0.42, y: 2.15 };
const cs = Math.sin(CHURCH.rot), cc = Math.cos(CHURCH.rot);
/** church-local (x across, z toward the portal) → world */
const churchPt = (x: number, z: number): P2 => [CHURCH.x + x * cc + z * cs, CHURCH.z - x * cs + z * cc];
const churchLocal = (x: number, z: number): P2 => { const dx = x - CHURCH.x, dz = z - CHURCH.z; return [dx * cc - dz * cs, dx * cs + dz * cc]; };
/** the flame hangs in the mouth of the porch */
const lp = churchPt(0, 5.75);
const LAMP = { x: lp[0], y: CHURCH.y + 2.35, z: lp[1] };

/** Freestanding bell tower: this is where the rope is. */
const BELFRY = { x: 13.4, z: -9.6, rot: -0.2 };
const ROPE = { x: 12.6, z: -6.6 };
const GATE = { x: -8.1, z: -4.4, rot: Math.PI / 2 - 0.02 };
const STABBUR = { x: 27.0, z: -1.9, rot: -0.55 };
/** the wasps' nest that has grown out of the stabbur's loft: middle of its opening, and which way it looks */
const NEST = { x: STABBUR.x + Math.sin(STABBUR.rot) * 3.6, z: STABBUR.z + Math.cos(STABBUR.rot) * 3.6, up: 3.95, ox: Math.sin(STABBUR.rot), oz: Math.cos(STABBUR.rot) };
/** the dead giant somebody lives in */
const HOLLOW = { x: -27.4, z: -7.6, up: 3.0 };
const TROLL = { x: 17.2, z: 2.0, rot: -0.55 };
const RUNE = { x: -15.3, z: -2.4, rot: 0.35 };
/** the plank bridge where road B crosses the outlet */
const BRIDGE = { s: 0, x: 0, z: 0, rot: 0, y: 0.98, hx: 1.75, hz: 2.5 };
{ const q = roads[1].nearest(7.6, 16); const p = roads[1].at(q.s); BRIDGE.s = q.s; BRIDGE.x = p.x; BRIDGE.z = p.z; BRIDGE.rot = Math.atan2(p.tx, p.tz); }

/** Dry-stone wall round the churchyard, in stretches; it has been under repair since 1954. */
const WALLS: P2[][] = [
  [[-9.5, -7.5], [-10.4, -10.4], [-9.9, -14.2], [-8, -18], [-5.2, -20.6]],
  [[-7.3, -1.7], [-6.0, -1.0]],
  [[13.6, -14], [13.2, -17.6], [11.6, -20.8]],
];

const segD = (x: number, z: number, a: P2, b: P2): number => { const bx = b[0] - a[0], bz = b[1] - a[1], t = clamp01(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1e-6)); return Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t); };
const lineD = (x: number, z: number, l: P2[]): number => { let d = 1e9; for (let i = 0; i < l.length - 1; i++) d = Math.min(d, segD(x, z, l[i], l[i + 1])); return d; };

/** Tarn: a kidney of brown water. Signed distance to the bank, + on land. */
function tarnD(x: number, z: number): number {
  const w = (noise2(x * 0.45 + 4, z * 0.45) - 0.5) * 1.5 + (noise2(x * 1.4, z * 1.4 + 9) - 0.5) * 0.4;
  const e = (cx: number, cz: number, rx: number, rz: number, a: number): number => { const s = Math.sin(a), c = Math.cos(a), u = ((x - cx) * c - (z - cz) * s) / rx, v = ((x - cx) * s + (z - cz) * c) / rz, k = Math.hypot(u, v); return (k - 1) * Math.min(rx, rz); };
  return smin(e(7.4, 4.8, 5.6, 4.1, 0.25), e(12.6, 4.6, 3.9, 4.6, -0.3), 2.2) + w * 0.55;
}
/** Outlet: from the tarn, under the bridge and over the front edge. */
const OUTLET: P2[] = [[8.2, 7], [7.4, 11], [8.2, 14.2], [7.4, 17.6], [9.2, 21], [8.2, 24], [8.4, 30]];
/** Inlet: the brook comes down between the giants, behind the bell tower. */
const BROOK: P2[] = [[19.2, -26.6], [18.7, -22.4], [16.9, -18.4], [17.6, -14.2], [16.6, -10.2], [17.4, -6.4], [15.2, -3.2], [13.8, 0.6]];

const plots: PlotDef[] = [
  // the S in the old forest
  { x: -19.4, z: 12.4, kind: 'std' }, { x: -19.8, z: 0.0, kind: 'std' }, { x: -18.6, z: -6.6, kind: 'std' }, { x: -27.7, z: 1.4, kind: 'std', bonus: 'high' },
  // the fork between the two roads
  { x: -10.6, z: 12.6, kind: 'std' }, { x: -15.4, z: 3.4, kind: 'std' }, { x: -7.4, z: 2.2, kind: 'std' }, { x: -3.2, z: 8.6, kind: 'std' },
  // round the tarn
  { x: -0.6, z: 18.4, kind: 'std' }, { x: 13.4, z: 20, kind: 'std' }, { x: 16.2, z: 9.9, kind: 'std' }, { x: 26.6, z: 7.8, kind: 'std', bonus: 'high' }, { x: 24.7, z: -6.3, kind: 'std' },
  // churchyard
  { x: -4.3, z: 0.2, kind: 'std' }, { x: -7.1, z: -9.2, kind: 'std', bonus: 'high' }, { x: 2.4, z: -2.0, kind: 'std' }, { x: 19.2, z: -15.4, kind: 'std' },
  ...([[0, -15.2, 14.4], [0, -23.4, -9.4], [1, 1.4, 15.4]] as const).map(([p, x, z]): PlotDef => { const q = roads[p].at(roads[p].nearest(x, z).s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }; }),
];

const bump = (x: number, z: number, cx: number, cz: number, r: number): number => Math.exp(-1.6 * (((x - cx) ** 2 + (z - cz) ** 2) / (r * r)));
/** the ground as the ice sheet left it */
function terrain(x: number, z: number): number {
  const n = fbm2(x * 0.085 + 3, z * 0.085, 4), m = fbm2(x * 0.27, z * 0.27 + 7, 3);
  let h = 1.0 + n * 0.75 + m * 0.2;
  h += 1.7 * smooth(-10, -24, x) * smooth(16, 0, z);                       // the old forest climbs to the left
  h += 2.6 * smooth(-15, -25, z + noise2(x * 0.22, 3) * 3);                // and to the back
  h += 0.9 * smooth(20, 28, x) * smooth(8, -2, z);
  h += 2.7 * bump(x, z, -29, 9.4, 4.6) + 0.7 * bump(x, z, -28, 1.4, 4) + 1.35 * bump(x, z, 27.4, 8, 4) + 1.2 * bump(x, z, 29, -21.5, 5);    // the knoll with the den in it, two with a view, and the bed the hollow giant fell into
  // hummocks: boulders and roots under a hundred years of moss
  const k = noise2(x * 0.62 + 11, z * 0.62); h += 0.38 * k * k * smooth(1, 3, h);
  // churchyard: a level terrace somebody carried up in baskets
  const [lx, lz] = churchLocal(x, z); const q = Math.max(Math.abs(lx) - 5.0, Math.abs(lz + 1.8) - 9.2), yard = smooth(6.2, 0.4, Math.hypot(Math.max(q, 0), 0)); h += (CHURCH.y - h) * yard;
  // tarn: a bank, a shelf, then brown depth
  const d = tarnD(x, z); const bank = smooth(5, 0.6, d); h += (0.42 + 0.1 * m - h) * bank * 0.92; if (d < 1.2) { const wet = d > 0 ? 0.42 * smooth(0, 1.2, d) : -0.45 * smooth(0, -1.1, d) - 1.55 * smooth(-0.6, -3.6, d); h += (wet - h) * smooth(1.2, 0.35, d); }
  return h;
}
const brookD = (x: number, z: number): number => lineD(x, z, BROOK) + (noise2(x * 1.3, z * 1.3) - 0.5) * 0.35;
const outletD = (x: number, z: number): number => lineD(x, z, OUTLET) + (noise2(x * 1.1 + 5, z * 1.1) - 0.5) * 0.7;
/** only the part of a road that sees daylight is cut into the hill; the floor inside is flat */
const FROM = MOUTH - 0.8, SILL = [1.5, 3.3], daylight = roads.map((p, i): PathDef => ({ width: paths[i].width, pts: Array.from({ length: Math.ceil((p.length - FROM) / 2) + 1 }, (_, k): P2 => { const q = p.at(Math.min(p.length, FROM + k * 2)); return [q.x, q.z]; }) }));
const roadProfile = (p: number, s0: number, h: number): number => { const s = s0 + FROM; h += (SILL[p] - h) * smooth(12, 5, s); const g = p === 1 ? Math.exp(-(((s - BRIDGE.s) / 5.5) ** 2)) : 0; return h + (BRIDGE.y - 0.04 - h) * g; };
const shaped = shapeGround(terrain, daylight, plots, { profile: roadProfile, shoulder: 1.7, pad: 1.55, padFade: 1.3 });
const MOUTHS = roads.map((p) => p.at(MOUTH));
/** the hill is hollow where a tunnel runs: under the gate's own mound the ground lies below its floor, so that no turf looks in */
const hollow = (x: number, z: number, h: number): number => { for (let i = 0; i < 2; i++) { const m = MOUTHS[i], g = paths[i].gate!, dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz, D = Math.min(g.depth! + 0.15, 4), W = g.w! / 2 - 0.2 * i; if (d > 0 || d < -D) continue; const k = smooth(-0.1, -0.4, d) * smooth(-D, -D + 0.4, d) * smooth(W + 0.3, W - 0.05, Math.abs(dx * m.tz - dz * m.tx)); if (k > 0) h += (Math.min(h, SILL[i] - 0.14) - h) * k; } return h; };
/** the ground without the bridge: what the terrain mesh and the bed of the water show */
const ground = gridHeight((x, z) => {
  let h = hollow(x, z, shaped(x, z));
  const o = outletD(x, z); if (o < 2.6 && z > 7) h += (Math.min(h, -0.72 + 0.12 * Math.abs(o)) - h) * smooth(1.9, 0.75, o) * smooth(7, 9, z);
  const b = brookD(x, z); if (b < 1.5 && z < 1) h -= 0.42 * smooth(1.15, 0.35, b) * smooth(0.6, 1.2, h);
  return h;
}, 33, 29);

const onBridge = (x: number, z: number): boolean => { const dx = x - BRIDGE.x, dz = z - BRIDGE.z, s = Math.sin(BRIDGE.rot), c = Math.cos(BRIDGE.rot); return Math.abs(dx * c - dz * s) < BRIDGE.hx && Math.abs(dx * s + dz * c) < BRIDGE.hz; };
const sill = (x: number, z: number): number => { for (let i = 0; i < 2; i++) { const m = MOUTHS[i], dx = x - m.x, dz = z - m.z, d = dx * m.tx + dz * m.tz; if (d < 0.05 && d > -4.4 && Math.abs(dx * m.tz - dz * m.tx) < 1.7) return SILL[i]; } return NaN; };
/** what you walk on, bridge and dens included */
function height(x: number, z: number): number { const f = sill(x, z); if (f === f) return f; const h = ground(x, z); return onBridge(x, z) ? Math.max(h, BRIDGE.y) : h; }
function blocked(x: number, z: number): boolean {
  if (Math.abs(x) > 29.3 || Math.abs(z) > 25.3) return true;
  const h = height(x, z); if (h < WATER_Y - 0.6) return true; if (h < 1.8) return false;
  const e = 0.4; return Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e) > 1.15;
}

/** The giants at the back: x, z, trunk radius, height. They were here before the church, and say so. */
const GIANTS: { x: number; z: number; r: number; h: number; lean: number }[] = [
  { x: -27.2, z: -22.6, r: 1.25, h: 19, lean: 0.03 }, { x: -21.4, z: -19.2, r: 1.05, h: 17.5, lean: -0.02 }, { x: -15.6, z: -22.9, r: 1.35, h: 20, lean: 0.02 }, { x: -9.8, z: -21.6, r: 0.95, h: 17, lean: 0.05 },
  { x: -3.2, z: -23.6, r: 1.2, h: 19.5, lean: -0.03 }, { x: 1.6, z: -21.6, r: 0.8, h: 16, lean: -0.05 }, { x: 13.6, z: -23.8, r: 1.3, h: 20, lean: 0.02 }, { x: 21.6, z: -22.2, r: 1.15, h: 18.5, lean: -0.04 }, { x: 25.2, z: -24.0, r: 1.0, h: 17.5, lean: 0.03 }, { x: 28.9, z: -11.8, r: 0.9, h: 16, lean: 0.05 }, { x: -28.2, z: -14.2, r: 1.1, h: 17.5, lean: -0.05 },
];
/** Sized spruces with a trunk you can bump into: x, z, scale of a 7.5 u tree. */
const SPRUCES: [number, number, number][] = [
  [-28.9, -11.2, 0.8], [-29, -2.6, 0.74], [-29, 5.4, 0.55], [-24.4, -15.4, 1.0], [-18.4, -16.2, 0.95], [-12.6, -16.8, 0.88], [-23.4, -24, 0.9], [-18.6, -24.4, 0.85], [-12.2, -24.6, 0.9], [-6.6, -24.7, 0.82], [9.4, -24.9, 0.8],
  [16.2, -21.6, 0.9], [23.4, -19.6, 0.9], [22.0, -17.2, 0.62], [18.6, -24.8, 0.8], [28.5, -24.2, 0.86], [28.9, -7.8, 0.72], [29, 2.6, 0.78], [29.1, 12.4, 0.62], [28.2, 16.2, 0.66], [25.6, 19.4, 0.6], [28.4, 21.8, 0.55], [23.2, 23.4, 0.46], [-28.4, 23.2, 0.52], [-24.2, 24.2, 0.4],
];
const BOULDERS: { x: number; z: number; r: number }[] = [
  { x: -21.6, z: -14.6, r: 1.3 }, { x: -11.6, z: -19.4, r: 1.1 }, { x: -21.8, z: 9.4, r: 0.8 }, { x: -6.6, z: 18.8, r: 0.95 }, { x: 24.8, z: 14.6, r: 1.1 }, { x: 10.6, z: -3.2, r: 0.7 }, { x: 20.8, z: -19.4, r: 1.2 }, { x: -14, z: -19.6, r: 0.9 }, { x: 17.8, z: 23.2, r: 0.8 }, { x: -22.4, z: 15.2, r: 0.7 }, { x: 14.8, z: -0.9, r: 0.6 },
];

/** Loose things you bump into: x, z, r. They are drawn in buildings.ts. */
const LOOSE: [number, number, number][] = [
  [-5.9, -13.0, 0.2], [-7.6, -13.7, 0.35], [-6.4, -15.6, 0.2], [-8.5, -11.9, 0.3], [-4.7, -17.2, 0.25], [-6.7, -17.5, 0.35], [-3.4, -19.4, 0.2], [10.2, -15.8, 0.2], [11.6, -17.4, 0.3], [9.7, -18.2, 0.25], [11.9, -14.8, 0.35], [6.9, -4.7, 0.2], [8.3, -5.6, 0.3], [9.9, -4.9, 0.25],   // graves
  [-19.4, 21.5, 0.5], [-3.8, 21.4, 0.55], [24.4, 11.2, 0.42], [-26.6, -10.6, 0.45], [12.2, -13.4, 0.4],   // stumps
  [-7.0, -0.2, 0.65], [-5.4, -1.9, 0.5], [-14.4, 19.4, 0.4], [-13.4, 19.15, 0.4], [-8.2, -7.0, 0.45], [15.8, 6.7, 0.35], [15.1, 6.45, 0.35], [-4.4, 22.6, 0.15],   // stone pile, wheelbarrow, mailboxes, roof fund, drowned spruce, birdhouse
];
const FALLEN: [number, number, number, number, number][] = [[-24.4, -19.6, 0.5, 5.6, 0.42], [-13.2, -23.0, -0.3, 4.2, 0.34], [20.2, -23.6, 0.8, 4.8, 0.38], [26.2, 11.6, 1.1, 3.0, 0.26], [-27.2, 21.8, 0.3, 3.2, 0.3], [23.6, 21.0, 0.25, 3.4, 0.28]];

const wallColliders = (): Collider[] => { const o: Collider[] = []; for (const w of WALLS) for (let i = 0; i < w.length - 1; i++) { const [a, b] = [w[i], w[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); o.push({ c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h: [0.32, l / 2], rot: Math.atan2(dx, dz) }); } return o; };
const boxAt = (lx: number, lz: number, hx: number, hz: number): Collider => ({ c: churchPt(lx, lz), h: [hx, hz], rot: CHURCH.rot });
const colliders: Collider[] = [
  boxAt(0, -0.2, 4.2, 4.9), boxAt(0, -7.2, 3.1, 2.6), { c: churchPt(0, -9.8), r: 2.9 }, boxAt(-1.75, 5.4, 0.35, 0.9), boxAt(1.75, 5.4, 0.35, 0.9),
  { c: [BELFRY.x, BELFRY.z], h: [1.75, 1.75], rot: BELFRY.rot }, { c: [STABBUR.x, STABBUR.z], h: [1.7, 1.9], rot: STABBUR.rot },
  { c: [GATE.x, GATE.z - 2.15], r: 0.42 }, { c: [GATE.x, GATE.z + 2.15], r: 0.42 },
  { c: [TROLL.x, TROLL.z], r: 1.45 }, { c: [RUNE.x, RUNE.z], r: 0.5 },
  ...GIANTS.map((g): Collider => ({ c: [g.x, g.z], r: g.r * 1.25 })), ...SPRUCES.map(([x, z, s]): Collider => ({ c: [x, z], r: 0.42 * s })), ...BOULDERS.map((b): Collider => ({ c: [b.x, b.z], r: b.r * 0.95 })),
  ...LOOSE.map(([x, z, r]): Collider => ({ c: [x, z], r })), ...FALLEN.map(([x, z, yaw, l, r]): Collider => ({ c: [x, z], h: [l / 2, r], rot: yaw })), { c: churchPt(-3.1, 6.2), h: [0.95, 0.24], rot: CHURCH.rot - 0.42 }, { c: churchPt(4.9, 6.0), r: 0.36 },
  ...wallColliders(),
];

// ---------- def.ts ----------
const H = HOLLOW;
const N = NEST;
const L = [LAMP.x, LAMP.z] as [number, number];
export const def: LevelDef = {
  id: 'stave', index: 3,
  name: { en: 'Stave Church Pines', no: 'Stavkirkeskogen' },
  place: { en: 'Fig. 3 — Upper Valdres, 1:87', no: 'Fig. 3 — Øvre Valdres, 1:87' },
  blurb: {
    en: 'Stave church, raised about 1180 and tarred every other summer since. The dragons on the roof are there to keep evil out. They have made no mention of moths.',
    no: 'Stavkirke, reist omkring 1180 og tjæret annenhver sommer siden. Dragene på taket skal holde det onde ute. Om møll har de ikke sagt noe.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    // out of the dead giant on the left, over the fork between the roads
    { pts: [[H.x - 2.13, H.z - 1.49], [H.x, H.z], [H.x + 3.6, H.z + 2.5], [-17.6, 0.8], [-11, 5.4], [-4.2, 2.8], L], width: 4, gate: { s: 2.6, style: 'hollow', w: 1.6, h: 1.8, y: height(H.x, H.z) + H.up } },
    // out of the nest in the stabbur's loft, low over the tarn
    { pts: [[N.x - N.ox * 2.6, N.z - N.oz * 2.6], [N.x, N.z], [N.x + N.ox * 1.4, N.z + N.oz * 1.4], [20.4, 6.8], [13.6, 8.2], [7.4, 4.4], [2.6, -1.6], L], width: 4, gate: { s: 2.6, style: 'nest', w: 1.3, h: 1.3, y: height(STABBUR.x, STABBUR.z) + N.up } },
  ],
  plots, lamp: LAMP, spawn: { x: -1.2, z: 3.2 },
  mechs: [{
    id: 'bell', name: { en: 'Ring the Bell', no: 'Ring med klokka' },
    desc: { en: 'One pull on the rope. Everything with too many legs forgets what it was doing, and every bird in the forest remembers.', no: 'Ett drag i tauet. Alt som har for mange bein, glemmer hva det holdt på med, og hver fugl i skogen kommer på noe.' },
    kind: 'interact', x: ROPE.x, z: ROPE.z, cd: 42, warn: 0.7, dur: 2.5, shapes: ['all'], effect: { stun: 2.5 },
  }],
  roster: {
    intro: [{ enemy: 'silverfish', wave: 1, weight: 0.8 }, { enemy: 'beetle', wave: 1, weight: 1 }, { enemy: 'woodworm', wave: 2, weight: 0.8 }, { enemy: 'moth', wave: 3, weight: 0.5 }, { enemy: 'larva', wave: 4, weight: 0.8 }, { enemy: 'mold', wave: 6, weight: 0.5 }, { enemy: 'dustbunny', wave: 8, weight: 0.5 }],
    miniboss: { enemy: 'spider', wave: 6 }, boss: { enemy: 'centipede' }, threat: 3,
  },
  waveCount: 12, startGold: 210,
  camera: { yaw: 0, pitch: 38, dist: 46, fov: 35, turn: 110 },   // lower and wider than its neighbours: the roofs are the reason to be here
};
