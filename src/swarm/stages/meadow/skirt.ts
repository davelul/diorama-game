/**
 * What both arenas change on the stone under them, in `dress` of kit/island. An arena is so wide that the kit's rule for the rim (a fifth of the width) gives it a saw of equally long teeth; here the rim is short, comes in crowds, and only the named points, the veins and the outcrops reach deep.
 * And a fall as wide as a beach leaves its bed inside the water, not at the stone in front of it.
 */
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import type { IslandKit, Peak } from '@/kit/island';

interface Stone { planes: number[]; c: [number, number, number]; moss: number }
/** `half`: half width of the arena · `keep`: places on the edge whose stone stays as long as it was (crystal runs there) · `short`: shortest and longest share of its length that is left elsewhere */
export function skirt(k: IslandKit, o: { half: number; peaks: Peak[]; keep: [number, number][]; short?: [number, number]; seed?: number }): void {
  const H = o.half, [s0, s1] = o.short ?? [0.34, 0.66], top = -1.6, sd = o.seed ?? 3, all = (k.rocks as unknown as { blocks?: Stone[] }).blocks ?? [];
  for (const b of all) { const [x, y, z] = b.c; if (y > -4.4 || b.moss === 1) continue; const ax = Math.abs(x), az = Math.abs(z), inl = H - Math.max(ax, az); if (inl > 17 || inl < -3) continue;
    let pk = 0; for (const p of o.peaks) { const q = 1 - Math.hypot(x - p.x, z - p.z) / (p.r * 1.25); if (q > 0) pk = Math.max(pk, p.h * Math.pow(q, 1.25)); } let near = smooth(0.55, 1.15, pk / (0.3 * H)); for (const p of o.keep) near = Math.max(near, smooth(9, 5, Math.hypot(p[0] - x, p[1] - z)));
    const wave = smooth(0.34, 0.68, noise2(x * 0.055 + sd, z * 0.055 + sd * 1.7)), s = lerp(lerp(s0, s1, wave), 1, near); if (s > 0.98) continue;
    // squeezed upward and stood up again: y' = top + s (y - top), and the lean it had over its old length is taken back with it
    const ix = ax > az ? -Math.sign(x) : 0, iz = ax > az ? 0 : -Math.sign(z), c = 0.62 - 0.5 * s, P = b.planes;
    for (let i = 0; i < P.length; i += 4) { const nx = P[i], ny = P[i + 1], nz = P[i + 2], m = (ny - c * (nx * ix + nz * iz)) / s, d = P[i + 3] - ny * top + m * top, l = Math.hypot(nx, m, nz); P[i] = nx / l; P[i + 1] = m / l; P[i + 2] = nz / l; P[i + 3] = d / l; }
    b.c[0] += ix * c * (y - top); b.c[2] += iz * c * (y - top); b.c[1] = top + s * (y - top); }
}

/** the i-th fall of the island starts `back` units inside the edge and a hand over the water, so that no stone of the lip shows through it; its foot is wrapped in `n` clouds */
export function pour(k: IslandKit, i: number, o: { back?: number; up?: number; n?: number; size?: number } = {}): void {
  const f = k.spill.falls[i]; if (!f) return; const b = 0.75 + (o.back ?? 0.5); f.x -= f.nx * b; f.z -= f.nz * b; f.y += o.up ?? 0.05; f.lead = 1.3;
  const n = o.n ?? Math.max(3, Math.round(f.width * 0.5)), v = f.speed ?? 1.3, H = f.y - f.bottomY; for (let j = 0; j < n; j++) { const u = ((j + 0.5) / n - 0.5) * (f.width + 3) + k.rng.range(-0.8, 0.8), q = 0.62 + 0.30 * clamp01(noise2(j * 0.9, i * 3.1) * 1.2), t = Math.sqrt((2 * H) / 6.5) * Math.sqrt(q), s = (o.size ?? 3.2) * k.rng.range(0.75, 1.25); k.air.mist(f.x + f.nx * (v * t + 0.8) - f.nz * u, f.y - H * q, f.z + f.nz * (v * t + 0.8) + f.nx * u, s, 0.95); }
}
