/** Where the wonders of Windmill Hill stand. Numbers only: def.ts takes its colliders from here, the art files everything else. */
import type { Collider } from '../types';

type V3 = [number, number, number];
/** one who lay down here before there were mills. `back` = the domes of his body in the world: x, y of the middle, z, radius x, height, radius z */
export const GIANT = { x: -4.2, y: 1.9, z: -19.4, yaw: 0.98, back: [[-3.27, 2.85, -20.85, 1.15, 1.72, 1.15], [-4.2, 2.72, -19.5, 1.2, 1.32, 1.2], [-4.95, 2.95, -18.25, 0.85, 1.2, 0.85]] as [number, number, number, number, number, number][] };
export const RUNE = { x: -13.5, z: -8.5 }, HARP = { x: 26.9, z: -2.0 }, KNIGHT = { x: 19, z: 9.3 }, MAST = { x: -26.5, z: -11 }, RING = { x: 9.3, z: -21.6, r: 1.85 }, WINDSHRINE = { x: 28, z: -9.4 }, CRYSTAL = { x: 24.5, z: -21.5 };
/** the islet the brook comes from, and the one with the little mill */
export const SPRING = { x: -9, y: 6.5, z: -31.5, r: 3.2 }, HILL = { x: 13, y: -3.5, z: -38, r: 5.4, tree: 1 };
/** three kites on one mast, outside the rim where the wind is */
export const KITES: V3[] = [[-33.4, 11.2, -8.6], [-35.6, 14.6, -12.6], [-32.8, 16.8, -16.4]];

export const wonders: Collider[] = [
  { c: [-4.4, -19.4], r: 2.9 }, { c: [HARP.x, HARP.z], r: 1.7 }, { c: [KNIGHT.x, KNIGHT.z], r: 0.8 }, { c: [CRYSTAL.x, CRYSTAL.z], r: 1.8 }, { c: [RUNE.x, RUNE.z], r: 0.8 }, { c: [MAST.x, MAST.z], r: 0.6 }, { c: [RING.x, RING.z], r: 2.2 }, { c: [WINDSHRINE.x, WINDSHRINE.z], r: 1.1 },
];
