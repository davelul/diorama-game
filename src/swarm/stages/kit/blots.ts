/**
 * Large painted shapes on the ground of an arena: a few big ones with little ones beside them, their edges drawn out by the wind (bare heath, blue ice, sulphur, cooled lava). Pure numbers.
 *   const heath = blots([[x, z, half length, half width, turn], …], seed, { ragged: 0.8 });   heath(x, z) > 0 = on it, about 1 in the middle
 *   mask: soft(heath)                       the same as a coat of paint, 0..1: a ramp of a quarter of a unit on either side of the line, however steep the numbers run there. The ground keeps its paint on a grid of an eighth of a unit: a mask that jumps from 0 to 1 is a staircase in the picture, a ramp is a line drawn with a brush
 */
import { fbm2, smooth } from '@/core/math';
export type Blot = [number, number, number, number, number];
export interface BlotLook { /** how far the edge strays, 0 round … 1 torn */ ragged?: number; /** how fast the edge changes along and across the wind, per unit */ along?: number; across?: number; /** 0 = whole, 0.6 = with long gaps inside */ gaps?: number }
export function blots(list: Blot[], seed: number, o: BlotLook = {}): (x: number, z: number) => number {
  const R = o.ragged ?? 0.55, A = o.along ?? 0.16, C = o.across ?? 0.34, G = o.gaps ?? 0, L = list.map(([x, z, a, b, t]) => ({ x, z, a, b, c: Math.cos(t), s: Math.sin(t), r: Math.max(a, b) * (1 + R) }));
  return (x, z) => {
    let d = -9; for (const q of L) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.r || Math.abs(dz) > q.r) continue; d = Math.max(d, 1 - Math.hypot((dx * q.c + dz * q.s) / q.a, (-dx * q.s + dz * q.c) / q.b)); }
    if (d < -R) return d; d += R * fbm2(x * A + seed, z * C + seed * 0.7, 2); if (G > 0 && d > 0) d = Math.min(d, 1.1 - G - 1.5 * fbm2(x * A * 1.3 + seed + 40, z * C * 1.5, 2)); return d;
  };
}

type Field = (x: number, z: number) => number;
export const soft = (f: Field, at = 0, half = 0.26): Field => (x, z) => { const v = f(x, z) - at; if (v < -0.7) return 0; if (v > 0.7) return 1; const e = 0.2, g = Math.hypot(f(x + e, z) - f(x - e, z), f(x, z + e) - f(x, z - e)) / (2 * e); return smooth(-half, half, v / Math.max(0.1, g)); };
