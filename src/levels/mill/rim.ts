/**
 * The seam between the ground of a level and the rock of its island, drawn over: tongues of turf that creep in over the land, stones that lie half in and half out, tussocks between them. Where there is nothing of that the edge shows, never for more than two or three units.
 * Everything goes into the meshes of the island kit (no draw call). Used by mill and stave.
 */
import { noise2, smooth } from '@/core/math';
import type { V3 } from '@/kit';
import type { IslandKit } from '@/kit/island';

export interface Seam {
  /** half sizes of the land, radius of its corners */ hx: number; hz: number; r: number; ground: (x: number, z: number) => number;
  colors: [string, string]; bloom?: string[];
  /** 0..1: how much may grow at a place on the edge (0 over falls and in gates) */ free: (x: number, z: number) => number;
  /** units between two tongues, on average */ gap?: number; lite?: boolean; /** tussocks as well as tongues */ tall?: [string, string];
}
/** distance to the edge, positive inside */
export const inside = (s: { hx: number; hz: number; r: number }, x: number, z: number): number => { const qx = Math.abs(x) - (s.hx - s.r), qz = Math.abs(z) - (s.hz - s.r); return s.r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0); };
/** 0 at the edge, 1 a few units in, along a shore of uneven bays */
export const inland = (s: { hx: number; hz: number; r: number }, x: number, z: number, near = 0.9, far = 2.6): number => { const w = near + (far - near) * smooth(0.3, 0.72, noise2(x * 0.19 + 3.7, z * 0.19 + 7.1)) + 0.5 * (noise2(x * 0.8, z * 0.8 + 5) - 0.5); return smooth(w - 0.18, w + 0.18, inside(s, x, z)); };

export function seam(k: IslandKit, s: Seam): void {
  const R = k.rng.fork('seam'), side: [number, number, number, number, number][] = [[-1, 1, 1, 1, 0], [1, 1, 1, -1, 1], [1, -1, -1, -1, 0], [-1, -1, -1, 1, 1]], gap = (s.gap ?? 3.6) * (s.lite ? 1.5 : 1); k.paint.bob = 0; k.rocks.mass(3, 8);
  const clip = (q: number, h: number): number => Math.max(-h, Math.min(h, q));
  const H = (x: number, z: number): number => { const d = inside(s, x, z); if (d >= 0) return s.ground(x, z) + 0.07; const g = s.ground(clip(x, s.hx), clip(z, s.hz)) + 0.07, t = k.rocks.top(x, z); return t !== null && t > g - 1.3 ? g + (Math.min(g + 0.25, t + 0.07) - g) * smooth(0, 0.7, -d) : g + d * 0.6; };
  for (const [ax, az, bx, bz, v] of side) { const x0 = ax * s.hx, z0 = az * s.hz, x1 = bx * s.hx, z1 = bz * s.hz, L = Math.hypot(x1 - x0, z1 - z0), nx = v ? ax : 0, nz = v ? 0 : az; let d = s.r + R.range(0, gap * 0.6), i = 0;
    while (d < L - s.r) {
      const t = d / L, out = R.range(-0.7, 0.15), x = x0 + (x1 - x0) * t + nx * out, z = z0 + (z1 - z0) * t + nz * out, f = s.free(x, z), big = i % 3 === 0, r = (big ? R.range(1.5, 2.3) : R.range(0.75, 1.25)) * (0.5 + 0.5 * f), ph = R.next() * 20, long = R.range(1.05, 1.5);
      if (f > 0.35) {
        const edge = (a: number): number => { const u = v ? Math.sin(a) : Math.cos(a), w = v ? Math.cos(a) : Math.sin(a); let l = (r / Math.hypot(u / long, w * long)) * (0.72 + 0.56 * noise2(Math.cos(a) * 1.5 + ph, Math.sin(a) * 1.5 + ph)); while (l > 0.2 && inside(s, x + Math.cos(a) * l, z + Math.sin(a) * l) < -0.1 && k.rocks.top(x + Math.cos(a) * l, z + Math.sin(a) * l) === null) l -= 0.1; return l / r; };
        k.paint.cap({ at: [x, 0, z], r, colors: s.colors, seg: s.lite ? 10 : big ? 20 : 14, y: H, out: edge, hang: 0.3, hem: (a) => (Math.cos(a) * nx + Math.sin(a) * nz > 0.2 ? 1 : 0) });
        const n = Math.round(r * (s.lite ? 3 : 7)), spots: V3[] = []; for (let j = 0; j < n; j++) { const a = j * 2.39996 + ph, l = Math.sqrt((j + 0.6) / n) * edge(a) * r * 1.02, px = x + Math.cos(a) * l, pz = z + Math.sin(a) * l; spots.push([px, H(px, pz) - 0.02, pz]); } k.paint.tufts(spots, 0.44, s.tall && i % 2 ? s.tall : s.colors, s.bloom);
      }
      // a stone or two between this tongue and the next, sunk into the seam
      if (f > 0.2 && R.chance(0.72)) { const q = R.range(0.28, 0.62), e = d + (r * long + R.range(0.1, 0.5)), sx = x0 + (x1 - x0) * (e / L) + nx * R.range(-0.25, 0.3), sz = z0 + (z1 - z0) * (e / L) + nz * R.range(-0.25, 0.3); if (s.free(sx, sz) > 0.35) { const g = H(sx, sz); for (const [o, m] of [[0, 1], [q * 1.25, 0.55]] as const) k.rocks.shard({ x: sx + (v ? 0 : o), z: sz + (v ? o : 0), top: g + q * m * R.range(0.35, 0.7), r: q * m, long: R.range(1, 1.5), turn: R.next() * 3, depth: q * m * 2.6, girth: 1.02, waist: 0.5, moss: 0.35, chisel: 0.9, sides: 6, tilt: 0.25 }); } }
      d += r * long + gap * R.range(0.45, 1.25) * (big ? 1.15 : 0.8); i++;
    }
    // and the last row of the meadow, tall and in clumps, right on the lip: the edge of the ground is never a line, whatever lies beyond it
    const row: V3[] = [], high: V3[] = []; for (let e = s.r + 0.3; e < L - s.r; e += s.lite ? 1.1 : 0.42) { const t = e / L, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, q = noise2(e * 0.33 + (v ? 9 : 3) + ax, az * 7 + 2); if (q < 0.36 || s.free(x, z) < 0.3) continue; for (let n = 0; n < (s.lite ? 1 : q > 0.55 ? 3 : 2); n++) { const o = R.range(-0.42, 0.12), c = R.range(-0.25, 0.25), px = x + nx * o + (v ? 0 : c), pz = z + nz * o + (v ? c : 0); (q > 0.58 && n ? high : row).push([px, H(px, pz) - 0.06, pz]); } }
    // where a ledge of turf goes on beyond it, so does the meadow: in tongues of its own that thin out after two or three units
    let sewn = 0; const on: V3[] = [], tall: V3[] = []; for (let e = s.r; e < L - s.r; e += s.lite ? 1.3 : 0.3) { const t = e / L, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, far = 0.4 + 3.1 * smooth(0.4, 0.68, noise2(e * 0.24 + (v ? 31 : 17) + ax, az * 5 + 8)); if (s.free(x, z) < 0.3) continue;
      // the crack between ground and ledge is sewn shut with small turfs, or it would draw a straight line of bare stone
      const ledge = k.rocks.top(x + nx * 0.4, z + nz * 0.4); if (e >= sewn && ledge !== null && ledge - s.ground(x, z) < 0.5 && ledge - s.ground(x, z) > -1.3 /* its turf lies up to a unit over its stone */) { const q = R.range(0.5, 0.85), ph = R.next() * 20, px = x + nx * R.range(-0.05, 0.2), pz = z + nz * R.range(-0.05, 0.2); k.paint.cap({ at: [px, 0, pz], r: q, colors: s.colors, seg: s.lite ? 7 : 11, y: (X, Z) => H(X, Z) + 0.015, out: (a) => { const u = v ? Math.sin(a) : Math.cos(a), w = v ? Math.cos(a) : Math.sin(a); return (0.75 + 0.5 * noise2(Math.cos(a) * 1.4 + ph, Math.sin(a) * 1.4 + ph)) / Math.hypot(u / 1.7, w); }, hang: 0.02, hem: () => 0 }); sewn = e + q * 1.9; } for (let n = 0; n < (s.lite ? 1 : 3); n++) { const q = R.next(), o = q * q * far + 0.1, px = x + nx * o + (v ? 0 : R.range(-0.3, 0.3)), pz = z + nz * o + (v ? R.range(-0.3, 0.3) : 0), h = k.rocks.top(px, pz), g = s.ground(x, z); if (h !== null && Math.abs(h - g) < 0.5) (n === 1 && o < 1.4 ? tall : on).push([px, H(px, pz) - 0.06, pz]); } }
    k.paint.tufts(on, 0.46, s.colors) /* no flowers: they would stand in a row */; k.paint.tufts(tall, 0.72, s.tall ?? s.colors);
    k.paint.tufts(row, 0.5, s.colors, s.bloom); k.paint.tufts(high, 0.78, s.tall ?? s.colors);
  }
}
