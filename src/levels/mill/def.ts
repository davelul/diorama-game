/** 2 · The Mill / Kornmølla — gameplay half. The land itself lives in land.ts. */
import type { Collider, LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { BOUNDS, BRIDGE, CART, FENCES, LAMP, MILL, PLACES as Q, STAURS, TREES, WATER_Y, blocked, height, paths, plots } from './land';

const side = (v: number): Collider => ({ c: [BRIDGE.x + BRIDGE.tz * v, BRIDGE.z - BRIDGE.tx * v], h: [0.22, BRIDGE.half - 0.2], rot: BRIDGE.rot });
const colliders: Collider[] = [
  { c: [MILL.x, MILL.z], r: MILL.r },
  side(BRIDGE.w), side(-BRIDGE.w),
  { c: [Q.kvern.x, Q.kvern.z], h: [Q.kvern.hx, Q.kvern.hz], rot: Q.kvern.rot },
  { c: [Q.wheel.x, Q.wheel.z], h: [Q.wheel.r, Q.wheel.w / 2 + 0.15], rot: 0 },
  { c: [Q.house.x, Q.house.z], h: [Q.house.hx, Q.house.hz], rot: Q.house.rot },
  { c: [Q.barn.x, Q.barn.z], h: [Q.barn.hx, Q.barn.hz], rot: Q.barn.rot },
  { c: [Q.privy.x, Q.privy.z], h: [Q.privy.hx, Q.privy.hz], rot: Q.privy.rot },
  { c: [CART.x, CART.z], h: [1.45, 0.75], rot: CART.rot },
  ...TREES.map(([, x, z, , , r]): Collider => ({ c: [x, z], r })), ...STAURS.map(([x, z]): Collider => ({ c: [x, z], r: 0.32 })),
  ...FENCES.flatMap(({ pts }) => pts.slice(1).map(([x, z], i): Collider => { const [a, c] = pts[i], dx = x - a, dz = z - c, l = Math.hypot(dx, dz); return { c: [(x + a) / 2, (z + c) / 2], h: [l / 2, 0.12], rot: Math.atan2(-dz, dx) }; })),
];

export const def: LevelDef = {
  id: 'mill', index: 2,
  name: { en: 'The Mill', no: 'Kornmølla' },
  place: { en: 'Fig. 2 — Inland, last week of August, 1:87', no: 'Fig. 2 — Innlandet, siste uke i august, 1:87' },
  blurb: {
    en: 'Two brothers, two mills. One got the wind, the other got the brook. They have not spoken since 1887, but both grind until late.',
    no: 'To brødre, to møller. Den ene fikk vinden, den andre fikk bekken. De har ikke snakket sammen siden 1887, men begge maler til langt på kveld.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[30.6, 11], [22, 9], [13, 3.5], [8.5, -4], [LAMP.x, LAMP.z]], width: 4 },          // over the wheat, past the water wheel
    { pts: [[-30.6, 6], [-20, 7], [-9, 0], [-1, -6], [LAMP.x, LAMP.z]], width: 4 },             // over the farmyard and the bridge
  ],
  plots, lamp: LAMP, spawn: { x: -4.2, z: 5.4 },
  mechs: [{
    id: 'gust', name: { en: 'Let Go the Brake', no: 'Slipp bremsen' },
    desc: { en: 'The brake rope hangs from the cap. Let it go, and the mill blows everything back the way it came.', no: 'Bremsetauet henger ned fra hatten. Slipp det, så blåser mølla alt tilbake dit det kom fra.' },
    kind: 'interact', x: Q.brake.x, z: Q.brake.z, cd: 48, warn: 1.1, dur: 4,
    shapes: ['all'], effect: { push: 3.4, slow: 0.35 },
  }],
  ...CAMPAIGN.mill,
  camera: { yaw: 0, pitch: 46, dist: 51 },
};
