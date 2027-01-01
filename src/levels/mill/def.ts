/** 2 · The Mill / Kornmølla — gameplay half. The land itself lives in land.ts. */
import type { Collider, LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { BOUNDS, BRIDGE, CART, FENCES, LAMP, LOFT, MILL, PLACES as Q, PLANKS, STAURS, TREES, WATER_Y, blocked, height, paths, plots, type Deck } from './land';
import { wonders } from './places';

const side = (B: Deck, v: number): Collider => ({ c: [B.x + B.tz * v, B.z - B.tx * v], h: [0.22, B.half - 0.2], rot: B.rot });
const colliders: Collider[] = [
  { c: [MILL.x, MILL.z], r: MILL.r },
  side(BRIDGE, BRIDGE.w), side(BRIDGE, -BRIDGE.w), side(PLANKS, PLANKS.w), side(PLANKS, -PLANKS.w),
  { c: [Q.kvern.x, Q.kvern.z], h: [Q.kvern.hx, Q.kvern.hz], rot: Q.kvern.rot },
  { c: [Q.wheel.x, Q.wheel.z], h: [Q.wheel.r, Q.wheel.w / 2 + 0.15], rot: 0 },
  { c: [Q.house.x, Q.house.z], h: [Q.house.hx, Q.house.hz], rot: Q.house.rot },
  { c: [Q.barn.x, Q.barn.z], h: [Q.barn.hx, Q.barn.hz], rot: Q.barn.rot },
  { c: [Q.privy.x, Q.privy.z], h: [Q.privy.hx, Q.privy.hz], rot: Q.privy.rot },
  { c: [CART.x, CART.z], h: [1.45, 0.75], rot: CART.rot },
  ...TREES.map(([, x, z, , , r]): Collider => ({ c: [x, z], r })), ...STAURS.map(([x, z]): Collider => ({ c: [x, z], r: 0.32 })),
  ...wonders,
  ...FENCES.flatMap(({ pts }) => pts.slice(1).map(([x, z], i): Collider => { const [a, c] = pts[i], dx = x - a, dz = z - c, l = Math.hypot(dx, dz); return { c: [(x + a) / 2, (z + c) / 2], h: [l / 2, 0.12], rot: Math.atan2(-dz, dx) }; })),
];

export const def: LevelDef = {
  id: 'mill', index: 2,
  name: { en: 'The Mill', no: 'Kornmølla' },
  place: { en: 'Where the wind is kept', no: 'Der vinden bor' },
  blurb: {
    en: 'Two brothers, two mills. One got the wind and the other got the brook. Now the monsters want the bread, and the brothers have started talking again.',
    no: 'To brødre, to møller. Den ene fikk vinden og den andre bekken. Nå vil monstrene ha brødet, og brødrene har begynt å snakke sammen igjen.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    // out of the hollow willow, down the brook, low over the wheat
    { pts: [[29.44, 2.12], [Q.willow.x, Q.willow.z], [24.4, 5.6], [18.4, 9.2], [10.8, 8.8], [4.6, 3.2], [LAMP.x, LAMP.z]], width: 4, gate: { s: 2.6, style: 'hollow', w: 1.6, h: 1.7, y: height(Q.willow.x, Q.willow.z) + 2.7 } },
    // out of the hayloft, over the stubble and the bridge
    { pts: [[LOFT.x - LOFT.ox * 2.6, LOFT.z - LOFT.oz * 2.6], [LOFT.x + LOFT.ox * 3.4, LOFT.z + LOFT.oz * 3.4], [-14.4, 18.4], [-9.2, 10.4], [-5.2, 1.8], [-0.6, -3.6], [LAMP.x, LAMP.z]], width: 4, gate: { s: 2.6, style: 'loft', w: 1.5, h: 1.4, y: LOFT.y } },
  ],
  plots, lamp: LAMP, spawn: { x: -4.2, z: 5.4 },
  mechs: [{
    id: 'gust', name: { en: 'Wake the Wind', no: 'Vekk vinden' },
    desc: { en: 'The wind sleeps in the mill. Pull the rope, and it wakes in a bad mood and blows everything back the way it came.', no: 'Vinden sover i mølla. Dra i tauet, så våkner den i dårlig humør og blåser alt tilbake dit det kom fra.' },
    kind: 'interact', x: Q.brake.x, z: Q.brake.z, cd: 42, warn: 1.1, dur: 4,
    shapes: ['all'], effect: { push: 3.4, slow: 0.35 },
  }],
  ...CAMPAIGN.mill,
  camera: { yaw: 0, pitch: 46, dist: 51 },
};
