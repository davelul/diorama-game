/**
 * The line where the land ends and the hanging rock begins, and what lies over it so that nobody sees a line: cushions of moss (or drifts of sand), tufts, stones that have come loose. Now wide, now narrow, half on the land, half on the shelf.
 * And the shelves themselves (the outcrops of kit/island): no bare lawn on any of them. Everything goes into the island's own meshes and costs no draw call. Used by the temple and by the oasis.
 */
import type { IslandKit, IslandOpts } from '@/kit/island';
import { noise2, smooth } from '@/core/math';
import type { V3 } from '@/kit';

export interface SeamOpts {
  /** half the width and half the depth of the land */ hx: number; hz: number; ground: (x: number, z: number) => number;
  /** is this spot on the edge free: dry, no road, no gate? */ free: (x: number, z: number) => boolean;
  /** pairs [shade, sun] the cushions are made of */ pads: [string, string][]; /** two colours of the short tufts and of the long ones */ short: [string, string]; long: [string, string]; bloom?: string[];
  /** how far a cushion stands up and hangs over, default 1 */ puff?: number; /** distance between two of them, default 1 */ gap?: number; /** tufts per cushion, default 1 */ grass?: number;
  outcrops: NonNullable<IslandOpts['outcrops']>; /** which of them get something on top */ on?: (x: number, z: number) => boolean; /** colour of the cracks that run in over the shelves from the edge; none if left out */ crack?: string; stones?: boolean;
}
export function seam(k: IslandKit, o: SeamOpts): void {
  const R = k.rng.fork('seam'), X = o.hx, Z = o.hz, puffs = o.puff ?? 1, most = o.grass ?? 1, sides: [number, number, number, number, number, number, number][] = [[-X, -Z + 2, -X, Z, -1, 0, 1], [-X, Z, X, Z, 0, 1, 1], [X, Z, X, -Z + 2, 1, 0, 1], [X, -Z, -X, -Z, 0, -1, 1.7]], spots: V3[] = [], reeds: V3[] = [];
  for (const [ax, az, bx, bz, nx, nz, gap] of sides) { const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L; for (let s = 0.4; s < L; s += R.range(0.75, 1.25) * gap * (o.gap ?? 1)) {
    const ex = ax + tx * s, ez = az + tz * s; if (!o.free(ex - nx * 0.5, ez - nz * 0.5)) continue; const base = o.ground(ex - nx * 0.4, ez - nz * 0.4);
    const wide = 0.55 + 0.75 * noise2(s * 0.21 + nx * 7, 3 + nz * 5), v = R.range(-0.55, 0.75) * (0.5 + wide), cx = ex + nx * v, cz = ez + nz * v, out = (x: number, z: number): number => (x - ex) * nx + (z - ez) * nz;
    const under = (x: number, z: number): number | null => { const g = out(x, z) < 0.06 ? o.ground(x, z) : null, t = k.rocks.top(x, z), y = g === null ? t : t === null ? g : Math.max(g, t); return y === null || y < base - 1.5 || y > base + 1.9 ? null : y; }; const mid = under(cx, cz); if (mid === null) continue;
    const r = wide * R.range(0.72, 1.15), ph = R.next() * 9, puff = R.range(0.10, 0.26) * Math.min(1, r) * puffs, /* a cushion lies; where the stone leaps up or falls away it does not follow */ y = (x: number, z: number): number => Math.min(mid + 0.8, Math.max(mid - 0.8, under(x, z) ?? mid - 0.35)) + 0.035 + puff * Math.max(0, 1 - ((x - cx) ** 2 + (z - cz) ** 2) / (r * r)) ** 0.7;
    k.paint.cap({ at: [cx, mid, cz], r, colors: R.pick(o.pads), seg: 9, hang: 0.22 * puffs, y, hem: (a) => 0.35 + 0.65 * smooth(-0.1, 0.5, Math.cos(a) * nx + Math.sin(a) * nz), out: (a) => { const c = Math.cos(a), q = Math.sin(a); let l = r * (0.72 + 0.62 * noise2(c * 1.5 + ph, q * 1.5 + ph)) * (1 + 0.35 * Math.abs(c * tx + q * tz)); for (let p = 0.25; p < l; p += 0.16) { const t = under(cx + c * p, cz + q * p); if (t === null || Math.abs(t - mid) > 0.85) { l = p; break; } } return l / r; } });
    for (let i = 0, n = Math.round(R.range(2, 4) * most); i < n; i++) { const a = R.next() * 6.28, q = r * R.range(0.2, 1.05), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, h = under(x, z); if (h !== null) (R.chance(0.2) ? reeds : spots).push([x, y(x, z) - 0.03, z]); }
  } }
  k.paint.tufts(spots, 0.46, o.short, o.bloom); k.paint.tufts(reeds, 0.78, o.long);
  for (const c of o.outcrops) { if (o.on && !o.on(c.x, c.z)) continue; const [nx, nz] = Math.abs(c.x) >= X ? [Math.sign(c.x), 0] : [0, Math.sign(c.z)], n = Math.round(c.w * c.out * 0.16) + 2, long: V3[] = [], at = (u: number, v: number): [number, number] => [c.x + nx * v - nz * u, c.z + nz * v + nx * u];
    for (let i = 0; i < n; i++) { const [x, z] = at((((i + R.range(0.2, 0.8)) / n) - 0.5) * c.w * 0.72, c.out * R.range(0.12, 0.72)), h = k.rocks.top(x, z); if (h === null || h < -1.6) continue; const r = R.range(0.5, 1.05), ph = R.next() * 9;
      const y = (a: number, b: number): number => Math.min(h + 0.45, Math.max(h - 0.45, k.rocks.top(a, b) ?? h - 0.3)) + 0.11 + 0.16 * puffs * Math.max(0, 1 - ((a - x) ** 2 + (b - z) ** 2) / (r * r)); k.paint.cap({ at: [x, h, z], r, colors: o.pads[i % o.pads.length], seg: 9, hang: 0.14, y, out: (a) => { const c0 = Math.cos(a), q0 = Math.sin(a); let l = r * (0.68 + 0.66 * noise2(c0 * 1.6 + ph, q0 * 1.6 + ph)) * (1 + 0.5 * Math.abs(c0 * nz + q0 * nx)); for (let p = 0.2; p < l; p += 0.16) { const t = k.rocks.top(x + c0 * p, z + q0 * p); if (t === null || Math.abs(t - h) > 0.5) { l = p; break; } } return l / r; } });
      if (i % 3 === 1 && o.stones !== false) { const q = R.range(0.22, 0.42); k.rocks.spire({ x: x + 0.3, z: z - 0.1, foot: h - 0.05, r: q, h: q * R.range(1.3, 2.3), lean: [R.range(-0.2, 0.2), R.range(-0.2, 0.2)], moss: 0.5, sides: 5 }); }
      for (let j = 0, m = Math.round(4 * most); j < m; j++) { const a = R.next() * 6.28, q = r * R.range(0.5, 1.2), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, t = k.rocks.top(px, pz); if (t !== null && t > h - 0.4) long.push([px, t + 0.06, pz]); } }
    k.paint.tufts(long, 0.62, o.long, o.bloom?.slice(1));
    if (o.crack) for (let i = 0; i < Math.round(c.w / 4); i++) { let u = c.w * R.range(-0.32, 0.32), v = c.out * R.range(0.74, 0.92); const pts: V3[] = []; for (let j = 0; j < 6; j++) { const [x, z] = at(u, v), h = k.rocks.top(x, z); if (h !== null && h > -2) pts.push([x, h + 0.105, z]); u += R.range(-0.45, 0.45); v -= c.out * R.range(0.07, 0.15); } if (pts.length > 3) k.paint.tube(pts, 0.065, 0.012, o.crack, { sides: 4 }); } }
}
