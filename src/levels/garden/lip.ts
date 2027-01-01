/**
 * Where the pond goes over the edge: a sill of water-worn stone, rounded over like the rim of a bowl, with moss under the water and a wet front. It hides the broken stones of the island behind it, and it follows the edge, so that the fall leaves in a curve.
 * Geometry for the same mesh as the borrowed mountain (mountain.ts).
 */
import * as THREE from 'three';
import { lerp, noise2, smooth } from '@/core/math';
import { R, WATER_Y, ground } from './land';

type V3 = [number, number, number];
/** boulders that stand in the lip and part the water: x, z, radius, height/radius. The first and the last hold the ends */
export const LIP_STONES: [number, number, number, number][] = [[-14.55, 25.0, 1.15, 0.95], [-13.95, 26.3, 0.62, 0.8], [-11.0, 26.95, 0.74, 0.8], [-10.2, 27.75, 0.36, 0.7], [-7.05, 28.15, 0.58, 0.9], [-4.45, 28.55, 1.05, 1.0], [-4.9, 29.45, 0.55, 0.8]];
/** the falls between them, left to right */
export const LIP_FALLS = [{ x: -12.6, z: 26.12, width: 2.9, flow: 0.9, speed: 0.95 }, { x: -9.05, z: 27.55, width: 4.3, flow: 1.15, speed: 1.1 }, { x: -5.75, z: 28.42, width: 2.3, flow: 0.9, speed: 0.95 }];
export function lip(P: number[], N: number[], C: number[], H: number[], rocks: (x: number, z: number) => number | null): void {
  const a0 = Math.atan2(-15.2, 24.7), a1 = Math.atan2(-3.9, 28.75), NU = 84, wet = new THREE.Color('#4f7f86'), moss = new THREE.Color('#5f9a6c'), dry = new THREE.Color('#9aa3c4'), deep = new THREE.Color('#6a74a8'), c = new THREE.Color();
  // from the bed of the pond up to the sill, over, and back under itself: a hand thick, or from outside it is a wall
  const prof: [number, number][] = [[-7.4, -9], [-6.2, -9], [-5.0, -9], [-3.9, -1.25], [-2.8, -0.95], [-1.7, -0.52], [-0.8, -0.30], [-0.2, -0.20], [0.20, -0.24], [0.48, -0.42], [0.56, -0.70], [0.34, -1.02], [-0.5, -1.25]], M = prof.length;
  const at = (i: number, j: number): V3 => { const t = i / NU, a = lerp(a0, a1, t), lump = noise2(a * 9.5 + 4, 2.3) - 0.5, fine = noise2(a * 31, j * 0.6) - 0.5, chip = noise2(Math.floor(a * 17) * 3.1, 5.5) - 0.5, [d, y] = prof[j], e = smooth(6, 9, j), r = R + d + (0.50 * lump + 0.22 * fine + 0.34 * chip) * e, x = Math.sin(a) * r, z = Math.cos(a) * r; if (j > 7) return [x, WATER_Y + y + 0.13 * lump + 0.07 * fine - (j > 9 ? 0.5 * Math.abs(chip) : 0), z]; const top = rocks(x, z), low = ground(x, z) + (j ? 0.05 : -0.1), lid = top !== null && top > low - 0.1 && top < WATER_Y + 0.05 ? top + 0.12 : low; return [x, Math.min(WATER_Y - 0.12, Math.max(lid, WATER_Y + y + 0.10 * lump * smooth(3, 6, j))), z]; };
  const grid = Array.from({ length: NU + 1 }, (_, i) => Array.from({ length: M }, (_, j) => at(i, j))), nor = (i: number, j: number): V3 => { const u0 = grid[Math.max(0, i - 1)][j], u1 = grid[Math.min(NU, i + 1)][j], v0 = grid[i][Math.max(0, j - 1)], v1 = grid[i][Math.min(M - 1, j + 1)], a = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]], b = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]], n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1, s = n[1] * 2 + (n[0] * v1[0] + n[2] * v1[2]) / R < 0 ? -1 / l : 1 / l; return [n[0] * s, n[1] * s, n[2] * s]; };
  const put = (i: number, j: number): void => { const p = grid[i][j], n = nor(i, j), m = smooth(0.46, 0.54, noise2(p[0] * 0.9 + 3, p[2] * 0.9 + p[1])); c.copy(wet).lerp(moss, m * smooth(9, 7, j)).lerp(dry, smooth(8, 9.5, j) * 0.85).lerp(deep, smooth(10, 12, j) * 0.8); P.push(...p); N.push(...n); C.push(c.r, c.g, c.b, 0); H.push(0, 1); };
  for (let i = 0; i < NU; i++) for (let j = 0; j + 1 < M; j++) for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) put(i + u, j + v);
}
