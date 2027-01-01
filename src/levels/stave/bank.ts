/** The brook's banks: where the water line runs, the stones that break it, and where fern and rush have their feet wet. */
import type { Rng } from '@/core/rng';
import { lerp } from '@/core/math';
import { stone, type Batch } from '@/kit';
import { BROOK, ground, lineD, plots, roads, tarnD } from './land';

/** depth of the stream over its bed in the middle; art.ts gives the water the same */
export const BROOK_DEPTH = 0.2;
export interface BankPoint { x: number; z: number; /** away from the water */ nx: number; nz: number; /** along the brook, in units */ s: number; side: 1 | -1 }
/** the water line, found on the ground itself, every `step` units on both sides */
export function waterline(step: number): BankPoint[] {
  const out: BankPoint[] = []; let s = 0; for (let k = 0; k < BROOK.length - 1; k++) { const [ax, az] = BROOK[k], [bx, bz] = BROOK[k + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L; for (let d = 0; d < L; d += step) { const cx = ax + tx * d, cz = az + tz * d, y = ground(cx, cz) + BROOK_DEPTH; for (const side of [1, -1] as const) { const nx = tz * side, nz = -tx * side; let w = 0.3; while (w < 1.15 && ground(cx + nx * w, cz + nz * w) < y) w += 0.05; const x = cx + nx * w, z = cz + nz * w; if (z < -25.3 || tarnD(x, z) < 0.25) continue; out.push({ x, z, nx, nz, s: s + d, side }); } } s += L; } return out;
}
/** nothing of the bank may reach a road or a plot */
export const clearOf = (x: number, z: number, r: number): boolean => roads.every((p) => Math.abs(p.nearest(x, z).d) > p.width / 2 + 0.25 + r) && plots.every((p) => Math.hypot(p.x - x, p.z - z) > 1.7 + r);
/** Stones at uneven intervals, in twos and threes, some with a foot in the water: behind them the foam line stops and begins again. Gives back those the current has to go round. */
export function bankStones(b: Batch, R: Rng, low: boolean): { x: number; z: number; r: number }[] {
  const wet: { x: number; z: number; r: number }[] = [], line = waterline(0.25), put = (x: number, z: number, r: number, flat: number, dip: number, dark: boolean): void => { if (!clearOf(x, z, r)) return; b.add(stone(r * 2, r * 1.35 * flat, r * 1.75, { rng: b.rng, round: 0.45, rough: 0.07, cuts: 6, detail: r > 0.24 ? 3 : 2 }), 'rock', { at: [x, ground(x, z) + r * (0.34 * flat - dip), z], rot: [R.range(-0.12, 0.12), R.next() * 6, R.range(-0.12, 0.12)], color: dark ? '#62676f' : R.chance(0.4) ? '#8d8a86' : '#7b7e82', top: 'moss', topAmount: dark ? 0.15 : 0.55 }); };
  for (const side of [1, -1]) { let next = R.range(0, 1); for (const p of line.filter((q) => q.side === side)) { if (p.s < next) continue; const big = R.chance(0.3), r = big ? R.range(0.3, 0.46) : R.range(0.15, 0.27), o = R.range(-0.14, 0.12); next = p.s + (R.chance(0.55) ? R.range(0.45, 0.9) : R.range(1.3, 2.5)) * (low ? 1.5 : 1);
    const x = p.x + p.nx * o, z = p.z + p.nz * o; put(x, z, r, R.range(0.7, 1.1), 0.05, o < -0.05); if (o < 0 && r > 0.22) wet.push({ x, z, r: r * 0.8 });
    for (let k = big ? R.int(1, 3) : R.int(0, 1); k > 0; k--) { const a = R.next() * 6.28, d = r + R.range(0.08, 0.2); put(x + Math.cos(a) * d, z + Math.sin(a) * d, R.range(0.09, 0.17), 0.9, 0.05, R.chance(0.4)); } } }
  // a few in the middle of the current, where a child would step
  for (const t of [0.22, 0.47, 0.58, 0.81]) { const k = Math.min(BROOK.length - 2, Math.floor(t * (BROOK.length - 1))), f = t * (BROOK.length - 1) - k, x = lerp(BROOK[k][0], BROOK[k + 1][0], f) + R.range(-0.3, 0.3), z = lerp(BROOK[k][1], BROOK[k + 1][1], f), r = R.range(0.26, 0.36); if (tarnD(x, z) < 0.4) continue; put(x, z, r, 0.95, -0.1, true); wet.push({ x, z, r }); }
  return wet;
}
