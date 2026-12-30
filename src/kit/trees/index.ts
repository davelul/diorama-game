/** Trees, modelled the way a diorama builder would: wire skeleton, bark, then foliage laid on in clumps. Registered as plants: `plant(engine, 'spruce', spots)`. */
import type { Rng } from '@/core/rng';
import { clamp01, lerp, smooth } from '@/core/math';
import { definePlants, type Brush } from '../flora/plant';
import { add, anyPerp, cross, dot, len, mixV, norm, randDir, rotAxis, sub, type Sculpt, type V3 } from '../flora/sculpt';
import type { SprayName } from '../flora/sprays';
import type { LayerName } from '../terrain/layers';

const TAU = Math.PI * 2; const UP: V3 = [0, 1, 0]; const pick = <T>(l: number, a: [T, T, T]): T => a[l];
/** gently wandering path from a to b */
export function limb(r: Rng, a: V3, b: V3, n: number, wob: number, sag = 0): V3[] { const d = sub(b, a), L = len(d), p = anyPerp(norm(d)), q = cross(norm(d), p); const a1 = r.range(-1, 1), a2 = r.range(-1, 1), b1 = r.range(-1, 1), b2 = r.range(-1, 1); const o: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * t), k1 = (a1 * e + a2 * Math.sin(TAU * t) * 0.6) * wob * L, k2 = (b1 * e + b2 * Math.sin(TAU * t) * 0.6) * wob * L; o.push([a[0] + d[0] * t + p[0] * k1 + q[0] * k2, a[1] + d[1] * t + p[1] * k1 + q[1] * k2 - sag * e * L, a[2] + d[2] * t + p[2] * k1 + q[2] * k2]); } return o; }
const shift = (c: V3, k: number, hue = 0): V3 => [c[0] * k * (1 + hue), c[1] * k, c[2] * k * (1 - hue)];

export interface Clump { c: V3; r: V3 }
/** Leaves laid like shingles over a set of ellipsoid clumps, shaded as soft volumes with occlusion between clumps. */
export function foliage(s: Sculpt, r: Rng, cl: Clump[], o: { spray: SprayName; cards: number; size: number; centre: V3; radius: V3; leaf: V3; leaf2: V3; droop?: number; upright?: number; segs?: number; fold?: number; shell?: number; soft?: number; under?: number; aspect?: number; flutter?: number; trans?: number; ragged?: number }): void {
  s.use({ spray: o.spray }); s.flutter = o.flutter ?? 0.05; s.trans = o.trans ?? 0.8; s.rough = 0.62; const soft = o.soft ?? 0.62; const area = cl.reduce((a, c) => a + (c.r[0] * c.r[1] + c.r[1] * c.r[2] + c.r[0] * c.r[2]), 0);
  cl.forEach((k, ki) => {
    const m = Math.max(6, Math.round((o.cards * (k.r[0] * k.r[1] + k.r[1] * k.r[2] + k.r[0] * k.r[2])) / area)); const out = norm(sub(k.c, o.centre)); const tone = 0.86 + 0.28 * r.next(), tint0 = mixV(o.leaf, o.leaf2, r.next()); s.phase = ki * 1.7 + r.next(); s.branch = 0.045 + 0.02 * r.next(); const ph = r.next() * TAU;
    for (let i = 0; i < m; i++) {
      const y = 1 - (2 * (i + 0.5)) / m, a = i * 2.39996 + ph, q = Math.sqrt(1 - y * y); let d: V3 = norm([Math.cos(a) * q + r.range(-0.2, 0.2), y + r.range(-0.2, 0.2), Math.sin(a) * q + r.range(-0.2, 0.2)]); if (dot(d, out) < -0.45 && r.next() < 0.8) d = norm(add(d, out, 1.1)); if (d[1] < -0.35 && r.next() < 0.6 - (o.under ?? 0)) d = [d[0], -d[1] * 0.5, d[2]];
      const sh = (o.shell ?? 0.74) * (1 + (r.next() - 0.5) * (o.ragged ?? 0.3)); const p: V3 = [k.c[0] + d[0] * k.r[0] * sh, k.c[1] + d[1] * k.r[1] * sh, k.c[2] + d[2] * k.r[2] * sh]; let g = randDir(r); g = norm(sub(g, [d[0] * dot(g, d), d[1] * dot(g, d), d[2] * dot(g, d)])); g = norm([g[0] + d[0] * 0.62, g[1] + d[1] * 0.62 + (o.upright ?? 0.25) - (o.droop ?? 0), g[2] + d[2] * 0.62]);
      const sz = o.size * r.range(0.78, 1.22); const nf = (v: V3): V3 => { const n1 = norm([(v[0] - k.c[0]) / k.r[0], (v[1] - k.c[1]) / k.r[1], (v[2] - k.c[2]) / k.r[2]]), n2 = norm([(v[0] - o.centre[0]) / o.radius[0], (v[1] - o.centre[1]) / o.radius[1], (v[2] - o.centre[2]) / o.radius[2]]); return norm([n1[0] * soft + n2[0] * (1 - soft) + d[0] * 0.15, n1[1] * soft + n2[1] * (1 - soft) + 0.12, n1[2] * soft + n2[2] * (1 - soft) + d[2] * 0.15]); };
      const af = (v: V3): number => { const e = Math.hypot((v[0] - o.centre[0]) / o.radius[0], (v[1] - o.centre[1]) / o.radius[1], (v[2] - o.centre[2]) / o.radius[2]); let w = lerp(0.30, 1, smooth(0.35, 1.02, e)); const ny = (v[1] - k.c[1]) / k.r[1]; w *= lerp(0.58, 1, smooth(-1.0, 0.35, ny)); for (const c of cl) { if (c === k) continue; const q2 = Math.hypot((v[0] - c.c[0]) / c.r[0], (v[1] - c.c[1]) / c.r[1], (v[2] - c.c[2]) / c.r[2]); if (q2 < 1) w *= lerp(0.52, 1, q2 * q2); } return w; };
      const l = tone * r.range(0.86, 1.14) * lerp(0.88, 1.12, smooth(-0.6, 0.9, d[1])); const t0 = shift(tint0, l, r.range(-0.05, 0.05)); s.card(p, g, norm(add(d, randDir(r), 0.35)), sz * (o.aspect ?? 1), sz, { segs: o.segs ?? 1, fold: o.fold ?? 0.28, bend: 0.35 + (o.droop ?? 0), nrm: nf, aoFn: af, tint: t0 });
    }
  });
}
/** trunk plus limbs to every clump */
function skeleton(s: Sculpt, r: Rng, cl: Clump[], o: { bark: LayerName; size: number; tint: V3; base: V3; fork: number; r0: number; r1: number; sides: number; lobes?: number; lobe?: number; wob?: number; top: V3; limbs?: number; limbR?: number; lump?: number }): V3[] {
  s.use({ bark: o.bark, size: o.size }); s.tint = o.tint; s.trans = 0; s.flutter = 0; s.rough = 0.9; s.branch = 0; const path = limb(r, o.base, o.top, 9, o.wob ?? 0.03); const H = len(sub(o.top, o.base));
  s.tube(path, (t) => lerp(o.r0, o.r1, Math.pow(t, 0.8)) + o.r0 * 0.75 * Math.exp((-t * H) / (o.r0 * 1.7)), { sides: o.sides, lump: o.lump ?? 0.05, rng: r, lobes: o.lobes ?? 5, lobeAmt: (t) => (o.lobe ?? 0.35) * Math.exp((-t * H) / (o.r0 * 2.4)), aoFn: (t) => lerp(0.55, 1, smooth(0, 0.08, t)) * lerp(1, 0.55, smooth(o.fork * 0.9, 1, t)) });
  const n = Math.min(cl.length, o.limbs ?? cl.length); for (let i = 0; i < n; i++) { const c = cl[i]; const t = lerp(o.fork, 0.96, clamp01((c.c[1] - path[Math.floor(o.fork * 9)][1]) / Math.max(0.1, o.top[1] - path[Math.floor(o.fork * 9)][1])) * 0.75 + r.range(-0.05, 0.05)), q = clamp01(t) * 9, qi = Math.min(8, Math.floor(q)), a = mixV(path[qi], path[qi + 1], q - qi); const L = len(sub(c.c, a)), rr = Math.max(0.02, lerp(o.r0, o.r1, t) * (o.limbR ?? 0.55)); s.branch = 0.03; s.phase = i * 1.7; s.tube(limb(r, a, add(c.c, [0, c.r[1] * 0.2, 0]), 5, 0.09, L > 1.2 ? 0.05 : 0), (u) => rr * lerp(1, 0.28, u), { sides: Math.max(4, o.sides - 3), aoFn: (u) => lerp(0.8, 0.45, u), branchFn: (u) => u }); }
  s.branch = 0; return path;
}
/** clumps arranged on a crown ellipsoid by golden spiral, biggest in the middle */
function crownClumps(r: Rng, n: number, c: V3, R: V3, k: number, yMin = -0.35, core = true): Clump[] { const o: Clump[] = []; const ph = r.next() * TAU; for (let i = 0; i < n; i++) { const y = lerp(1, yMin, (i + 0.35) / n) + r.range(-0.07, 0.07), a = i * 2.39996 + ph + r.range(-0.25, 0.25), q = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))), sh = r.range(0.56, 0.72), rr = k * r.range(0.82, 1.2); o.push({ c: [c[0] + Math.cos(a) * q * R[0] * sh, c[1] + y * R[1] * sh, c[2] + Math.sin(a) * q * R[2] * sh], r: [R[0] * rr, R[1] * rr * 0.92, R[2] * rr] }); } if (core) o.push({ c, r: [R[0] * k * 1.15, R[1] * k * 1.1, R[2] * k * 1.15] }); return o; }

function spruce(b: Brush, o: { slim?: number; h?: [number, number]; bare?: number; young?: boolean } = {}): void {
  const { s, r, lod } = b; const H = r.range(...(o.h ?? [6.4, 8.4])), R = H * 0.215 * (o.slim ?? 1) * r.range(0.92, 1.1), leaf = b.col('leaf', '#4d6a3c'), leaf2 = b.col('leaf2', '#86a05a'); s.swayTop = H; s.swayAmt = H * 0.045;
  const top: V3 = [r.range(-0.12, 0.12), H * 0.965, r.range(-0.12, 0.12)]; const bare = o.bare ?? r.range(0.05, 0.13); s.use({ bark: 'barkPine', size: 1.7 }); s.tint = b.col('bark', '#c8b4a4'); s.rough = 0.9; const path = limb(r, [0, -0.15, 0], top, 10, 0.012); const r0 = 0.16 * (H / 7); s.tube(path, (t) => r0 * (1 - t * 0.93) + r0 * 0.9 * Math.exp((-t * H) / (r0 * 1.8)), { sides: pick(lod, [11, 8, 6]), lump: 0.05, rng: r, lobes: 5, lobeAmt: (t) => 0.3 * Math.exp((-t * H) / 0.4), aoFn: (t) => lerp(0.95, 0.3, smooth(bare * 0.6, bare + 0.12, t)) });
  s.use({ spray: 'spruce' }); s.trans = 0.42; s.flutter = 0.018; s.rough = 0.66; const layers = pick(lod, [21, 14, 9]), dens = pick(lod, [1, 0.8, 0.72]); const lob = r.next() * TAU;
  const at = (y: number): V3 => { const q = clamp01((y + 0.15) / (top[1] + 0.15)) * 10, i = Math.min(9, Math.floor(q)); return mixV(path[i], path[i + 1], q - i); };
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1), y = H * lerp(bare + 0.05, 0.945, Math.pow(t, 0.9)), env = Math.pow(1 - t, 0.80) * R * (1 + 0.10 * Math.sin(i * 2.1 + lob)) * (1 - 0.28 * smooth(0.12, 0, t)) + 0.20 * (H / 7), n = Math.max(4, Math.round(lerp(10, 4.5, t) * dens)), c = at(y), off = i * 1.23;
    for (let k = 0; k < n; k++) {
      const a = off + (k / n) * TAU + r.range(-0.22, 0.22), L = env * r.range(0.84, 1.14), p = lerp(-0.34, 0.62, Math.pow(t, 1.4)) + r.range(-0.08, 0.08), ca = Math.cos(a), sa = Math.sin(a); const dir: V3 = [ca * Math.cos(p), Math.sin(p) + 0.18 * (1 - t), sa * Math.cos(p)], up: V3 = norm([-ca * Math.sin(p) * 0.6 + ca * 0.12, 1, -sa * Math.sin(p) * 0.6 + sa * 0.12]);
      s.phase = i * 0.9 + k * 2.1; s.branch = 0.035 * L; const lum = r.range(0.80, 1.16) * lerp(0.86, 1.12, t), hue = r.range(-0.06, 0.06); const rad = Math.max(env, 0.2);
      const nrm = (v: V3): V3 => norm([(v[0] - c[0]) / rad * 0.75, 0.62 + (v[1] - y) * 0.2, (v[2] - c[2]) / rad * 0.75]); const ao = (v: V3): number => lerp(0.26, 1, smooth(0.12, 0.95, Math.hypot(v[0] - c[0], v[2] - c[2]) / rad)) * lerp(0.8, 1, t);
      s.card(add([c[0], y, c[2]], [ca, 0, sa], 0.02), dir, up, L * r.range(0.82, 1.0), L * 1.04, { segs: pick(lod, [3, 2, 1]), fold: 0.42, bend: lerp(0.42, -0.15, t) , nrm, aoFn: ao, tint: shift(leaf, lum * 0.82, hue), tint1: shift(leaf2, lum, hue), taper: 0.12 });
      if (lod < 2 || k % 2 === 0) { s.trans = 0.3; s.card([c[0], y - 0.02 * H * (1 - t) - 0.03, c[2]], norm(add(dir, [0, -0.52 + 0.3 * t, 0])), up, L * 0.72, L * 0.86, { segs: pick(lod, [2, 1, 1]), fold: 0.5, bend: 0.35, nrm, aoFn: (v) => ao(v) * 0.62, tint: shift(leaf, lum * 0.62, hue), tint1: shift(leaf, lum * 0.95, hue) }); s.trans = 0.42; }
    }
  }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + lob; s.phase = k; s.branch = 0.01; s.card([top[0], H * 0.90, top[2]], norm([Math.cos(a) * 0.14, 1, Math.sin(a) * 0.14]), [Math.cos(a), 0.2, Math.sin(a)], 0.30 * (H / 7), H * 0.105, { nrm: () => norm([Math.cos(a), 0.9, Math.sin(a)]), tint: shift(leaf2, 1.0) }); }
}

export const TREES = definePlants({
  /** Norway spruce: layered drooping boughs. ~7.5 u */
  spruce: { variants: 5, h: 7.5, shade: [1.9, 0.55], floor: ['needles', 1.7], vary: 0.14, build: (b) => spruce(b) },
  /** young, dense, knee-high to house-high */
  sapling: { variants: 4, h: 2.6, shade: [0.8, 0.5], vary: 0.14, build: (b) => spruce(b, { h: [2.1, 3.1], slim: 1.45, bare: 0.02 }) },
});
void crossUnused; function crossUnused(): void { void rotAxis; void foliage; void skeleton; void crownClumps; }
