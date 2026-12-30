/**
 * The Pines: where everything stands. Pure numbers, shared by the rules (def.ts) and the picture.
 * A glade with a rune stone in the middle. North the stave church, east the tarn, west the charcoal burner, and between them trunks. The crowns are far above the figures and open over them.
 */
import { fbm2, smooth } from '@/core/math';
import { Rng } from '@/core/rng';
import { gridHeight } from '@/levels/helpers';
import type { Collider, PathDef } from '@/levels/types';
import { Path, type P2 } from '@/sim/path';

export const HALF = 56, WATER_Y = 0;
export const RUNE = { x: 0, z: -3.2 }, SPAWN = { x: 0, z: 4.5 };
export const CHURCH = { x: -3, z: -36.5, hx: 3.7, hz: 5.4 }, KILN = { x: -37, z: 21, r: 4.3 }, HUT = { x: -47.4, z: 10.4, hx: 3.1, hz: 2.4 }, STORE = { x: 48.4, z: -14.6, hx: 2.5, hz: 2.3 }, TARN = { x: 34, z: 20, rx: 14.5, rz: 9.6 };
export const TROLL = { x: -43.6, z: 45.6, r: 3.6 }, ANTS = { x: -44, z: -38.5, r: 3.1 }, STRUCK = { x: -15.5, z: 47.5, r: 0.9 }, LANDING = { x: 17.5, z: 45.4, hx: 4.6, hz: 1.7 }, JETTY = { x: 21.6, z: 20.6, len: 4.6 };
/** the fallen giant: it lies in two pieces, and the road goes between them */
export const TRUNK = { a: [[13.6, -19.4], [27.2, -25.6]] as [P2, P2], b: [[31.8, -27.7], [46.4, -34.4]] as [P2, P2], r: 1.5, root: [47.6, -35] as P2 };
/** broken-off stones on the way to the church, and boulders the ice forgot: x, z, radius */
export const BOULDERS: [number, number, number][] = [[-24.6, -8.4, 1.5], [24.6, 3.4, 1.3], [-20.4, 34.6, 1.6], [30.6, -45.8, 1.7], [-30.6, -20.4, 1.2], [44.6, 40.4, 1.8], [-51.4, -20.8, 1.5], [6.4, 26.6, 1.2]];
export const STONES: [number, number, number][] = [[-5.4, -22.4, 0.3], [2.6, -23.2, -0.35]];
export const PLACES = { church: [10, -29.5], kiln: [-28.6, 14.6], trunk: [36.6, -20.6], tarn: [15.6, 27.6], store: [45.6, -5], ants: [-36.4, -33], struck: [-11.6, 40], scales: [-46.4, -8.6], well: [-19.6, -31.4], spring: [47.4, 33.6], stall: [6, 41.4], troll: [-32.6, 43.6] } as const;
const FLAT: [number, number, number, number][] = [[RUNE.x, RUNE.z, 6, 6], [CHURCH.x, CHURCH.z, 8, 5], [KILN.x, KILN.z, 5.4, 4], [HUT.x, HUT.z, 4, 3], [STORE.x, STORE.z, 3.6, 3], [LANDING.x, LANDING.z, 5, 3], ...Object.values(PLACES).map(([x, z]): [number, number, number, number] => [x, z, 3.7, 3])];

/** distance to the bank of the tarn: < 0 in the water */
export const bank = (x: number, z: number): number => { const dx = (x - TARN.x) / TARN.rx, dz = (z - TARN.z) / TARN.rz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz); return (d - 1 - 0.07 * Math.sin(a * 3 + 1) - 0.05 * Math.sin(a * 5 + 2)) * (TARN.rx + TARN.rz) * 0.5; };
const lie = (x: number, z: number): number => {
  const far = Math.hypot(x - RUNE.x, z - RUNE.z), k = smooth(13, 32, far), b = bank(x, z), hill = 1.35 + 0.02 * (20 - z) + 1.5 * smooth(-22, -56, z) + 1.1 * smooth(-36, -56, x) + k * fbm2(x * 0.06 + 11, z * 0.06, 3) * 1.7;
  const h = Math.max(hill, 0.5); return b > 7 ? h : b > 0 ? 0.12 + (h - 0.12) * smooth(0, 7, b) + 0.05 * Math.min(b, 1) : 0.12 + b * 0.62 * smooth(0.6, -2.4, b) - 0.5 * smooth(-1.4, -5, b);
};
const FLATS = FLAT.map(([x, z, r, f]) => ({ x, z, r, f, h: Math.max(0.55, lie(x, z)) }));
export const ground = gridHeight((x, z) => { let h = Math.max(lie(x, z), -2.6); const b = bank(x, z); for (const q of FLATS) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + q.f) h += (q.h - h) * smooth(q.r + q.f, q.r, d) * smooth(-0.5, 1.5, b); } return h; }, HALF, HALF, 0.25);
export const JETTY_Y = 0.55;
export function height(x: number, z: number): number { const h = ground(x, z); return Math.abs(z - JETTY.z) < 0.95 && x > JETTY.x - 0.2 && x < JETTY.x + JETTY.len ? Math.max(h, JETTY_Y) : h; }
export const blocked = (x: number, z: number): boolean => bank(x, z) < 0 && ground(x, z) < WATER_Y - 0.5 && height(x, z) < 0;

/** Three ways through the wood, and none of them goes to the stone: from the landing to the church, from the kiln to the giant, and a short one down to the boat. */
export const TRAILS: PathDef[] = ([
  [[5.6, 37.6], [2.6, 31], [-3.6, 24.4], [-8.4, 15.4], [-9.4, 5.6], [-8, -4], [-7, -12.4], [-3.8, -20], [-3, -28.6]],
  [[-28.4, 28], [-29, 20], [-24.6, 12.8], [-17.6, 9], [-9.4, 6.4]], [[-7.6, -6.6], [1, -11.6], [10, -11], [17.4, -11.4], [24.4, -17], [30.4, -24], [33.6, -36.6]],
  [[18.4, -11.6], [28, -8.4], [40, -6.6]], [[-2.6, 25], [4.4, 21.6], [11, 22.2], [16.8, 24.8]],
] as P2[][]).map((pts) => ({ pts, width: 1.6 }));
/** lamps: trail, how far along, side */
const LAMPS: [number, number, 1 | -1][] = [[0, 12, 1], [0, 28, -1], [0, 45, 1], [0, 59, -1], [0, 65, 1], [1, 16, 1], [2, 12, -1], [2, 28, 1], [3, 12, -1], [4, 10, 1]];
/** and those that stand on their own, so that no clearing is without a warm light in sight */
const STRAY: P2[] = [[-41, -13.4], [-24.6, -11.4], [-14.6, -34.6], [-47.6, -28.6], [-49.6, 31], [-27.4, 47.6], [12.4, -34.8], [50.6, -37.4], [50.6, 9.6], [26.4, 7.4], [44.4, 29.4], [28.4, 37], [-22.4, -46.4], [24.4, -49], [-4.4, 50.4], [-52.4, 13.6]];
export const lampPosts: P2[] = LAMPS.map(([i, at, side]) => { const o = new Path(TRAILS[i].pts, TRAILS[i].width, i).at(at, side * 1.8); return [o.x, o.z] as P2; }).concat(STRAY);
/** Five groves, and light between them: x, z, half width, half depth. */
const GROVES: [number, number, number, number][] = [[-31, -21, 13, 8], [19, -42, 9, 11], [38, 4, 13, 6], [-24, 33, 11, 9.5], [35, 41, 14, 7.5], [-51, 0, 5, 15]];
/** 1 deep in a grove, 0 at its edge, negative in the clearings */
export const grove = (x: number, z: number): number => { let v = -3; for (const [a, b, u, w] of GROVES) v = Math.max(v, 1 - Math.hypot((x - a) / u, (z - b) / w)); return v + 0.16 * Math.sin(x * 0.31 + z * 0.12) * Math.cos(z * 0.27 - x * 0.09); };

const long = ([[ax, az], [bx, bz]]: [P2, P2], t: number): Collider => ({ c: [(ax + bx) / 2, (az + bz) / 2], h: [Math.hypot(bx - ax, bz - az) / 2, t], rot: Math.atan2(-(bz - az), bx - ax) });
const SOLID: Collider[] = [
  { c: [RUNE.x, RUNE.z], r: 0.95 }, { c: [CHURCH.x, CHURCH.z], h: [CHURCH.hx, CHURCH.hz], rot: 0 }, { c: [KILN.x, KILN.z], r: KILN.r }, { c: [HUT.x, HUT.z], h: [HUT.hx, HUT.hz], rot: 0.12 }, { c: [STORE.x, STORE.z], h: [STORE.hx, STORE.hz], rot: 0 }, { c: [TROLL.x, TROLL.z], r: TROLL.r }, { c: [ANTS.x, ANTS.z], r: ANTS.r * 0.86 }, { c: [STRUCK.x, STRUCK.z], r: STRUCK.r }, { c: [LANDING.x, LANDING.z], h: [LANDING.hx, LANDING.hz], rot: 0 },
  long(TRUNK.a, TRUNK.r), long(TRUNK.b, TRUNK.r), { c: TRUNK.root, r: 2.2 }, ...BOULDERS.map(([x, z, r]): Collider => ({ c: [x, z], r })), ...STONES.map(([x, z]): Collider => ({ c: [x, z], r: 0.5 })),
];
const gap = (x: number, z: number): number => { let d = 1e9; for (const k of SOLID) { const dx = x - k.c[0], dz = z - k.c[1]; if ('r' in k) d = Math.min(d, Math.hypot(dx, dz) - k.r); else { const c = Math.cos(k.rot ?? 0), s = Math.sin(k.rot ?? 0), u = Math.abs(dx * c - dz * s) - k.h[0], v = Math.abs(dx * s + dz * c) - k.h[1]; d = Math.min(d, Math.hypot(Math.max(u, 0), Math.max(v, 0))); } } return d; };
export interface Tree { x: number; z: number; s: number; r: number; kind: 'pine' | 'spruce' }
/** The forest, planted once by a careful forester: nothing in the glade, nothing on a trail, always room for a beetle between two trunks. Toward the rim it closes. */
export const TREES: Tree[] = (() => {
  const R = new Rng('pines:trees'), out: Tree[] = [], roads = TRAILS.map((t) => new Path(t.pts, t.width)), onRoad = (x: number, z: number): number => { let d = 1e9; for (const p of roads) for (let s = 0; s < p.length; s += 1) { const a = p.at(s); d = Math.min(d, Math.hypot(a.x - x, a.z - z)); } return d; };
  for (let k = 0; k < 9000 && out.length < 128; k++) {
    const x = R.range(-HALF + 1.6, HALF - 1.6), z = R.range(-HALF + 1.6, HALF - 1.6), far = Math.hypot(x - RUNE.x, z - RUNE.z), rim = Math.max(Math.abs(x), Math.abs(z)); if (far < 21) continue;
    const g = grove(x, z), hem = rim > 50 && z < 30 && Math.sin(x * 0.11 + z * 0.13 + 0.6) > -0.25; if (g < 0.02 && !hem) continue; if (bank(x, z) < 1.4 || gap(x, z) < 3.1) continue;
    if (Object.values(PLACES).some(([a, b]) => Math.hypot(a - x, b - z) < 5.4)) continue; if (onRoad(x, z) < 2.4) continue; const min = g > 0.02 ? 4.2 : 4.8; if (out.some((t) => Math.hypot(t.x - x, t.z - z) < min)) continue;
    if (z > -31 && z < -14 && Math.abs(x - CHURCH.x) < 7) continue; /* the way to the church stays open to the eye */ const spruce = rim > 44 && R.next() < 0.4; out.push({ x, z, s: (spruce ? 1.15 : 1.45) * R.range(0.86, 1.14), r: R.next(), kind: spruce ? 'spruce' : 'pine' });
  } return out;
})();
export const COLLIDERS: Collider[] = [...SOLID, ...TREES.map((t): Collider => ({ c: [t.x, t.z], r: t.kind === 'pine' ? 0.42 * (t.s / 1.45) + 0.06 : 0.5 }))];
export const at3 = (x: number, z: number, y = 0): [number, number, number] => [x, ground(x, z) + y, z];
