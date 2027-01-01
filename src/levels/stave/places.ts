/** Where the wonders of the Stave Wood stand. Numbers only: land.ts takes its colliders from here, the art files everything else. */
import type { Collider } from '../types';

/** seven stones and one that will not lie down */
export const CIRCLE = { x: 4.5, z: 21.3, r: 1.95 };
export const SHROOMS = { x: -10.2, z: 22.2 }, SKULL = { x: 19.4, z: 19.5, yaw: -1.0 }, WISPS = { x: -11, z: 17 }, RUNEWALL = { x: -13.3, z: -15.1 }, CRYSTAL = { x: 18.8, z: -19.9 };
export const BEAR = { x: -3.6, z: -15.2 }, OWL = { x: 18.8, z: -11.3 };
/** three trunks that grew into one. Older than the giants, and lived in */
export const ELDER = { x: -16.3, z: -19.3, h: 13 };
/** the islet the brook comes from */
export const SPRING = { x: 19.2, y: 6, z: -31.5, r: 2.8 };

export const wonders: Collider[] = [
  { c: [CIRCLE.x, CIRCLE.z], r: 2.5 }, { c: [SHROOMS.x, SHROOMS.z], r: 1.5 }, { c: [SKULL.x, SKULL.z], r: 2.1 }, { c: [WISPS.x, WISPS.z], r: 0.85 }, { c: [RUNEWALL.x, RUNEWALL.z], h: [1.3, 0.45], rot: 0.12 }, { c: [CRYSTAL.x, CRYSTAL.z], r: 1.0 }, { c: [BEAR.x, BEAR.z], r: 0.5 }, { c: [OWL.x, OWL.z], r: 0.5 }, { c: [ELDER.x, ELDER.z], r: 1.7 },
];
