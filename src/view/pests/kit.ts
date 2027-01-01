/**
 * Parts for the monsters of Skyhearth: what several of them wear, grow or carry. Everything goes into the Sculpt it is given and hangs on the bone you name.
 * Faces, legs and crowns are in models/parts.ts, bodies that walk on two legs in folk.ts, wings in wings.ts, jelly in jelly.ts.
 *
 *   crystal(s, [0, 0.6, -0.1], [0.1, 1, -0.3], 0.34, 0.075, SKIN.star(), bone);      splinter of a star, cut flat
 *   horn(s, [[…], […], […]], 0.05, { col: BONE, … }, bone);                           tapers to a point, ringed if you like
 *   paw(s, [0.16, -0.14, 0.19], [0, -0.3, 1], 0.045, dark, claw, bone);                small dark hand or foot with three pointed claws; never a coloured ball
 */
import { DETAIL, far, hex, PAT, type Col, type Pt, type Sculpt, type Skin, type V3, vec } from './sculpt';

/** The colours of the world under the clouds. Few and saturated; every monster takes two of them, one metal and ONE light. */
export const SKY = {
  /** the light they have stolen */ star: hex('#ffc23a'), starDeep: hex('#e2571c'), ice: hex('#7df3ff'), iceDeep: hex('#2a6fe0'), rose: hex('#ff6ab8'), roseDeep: hex('#8a2bc4'),
  /** the ONE trim gold of the world (island, towers, Hearth and monsters): always a thin edge, never a solid piece */ gold: hex('#e9b64e'), goldDeep: hex('#b9783a'), goldLight: hex('#ffe6a0'), steel: hex('#c4d2ea'), steelDeep: hex('#4a5a8a'), bone: hex('#fff0d2'), boneDeep: hex('#c99a72'),
  leather: hex('#9a5a34'), leatherDeep: hex('#5a2c26'), rope: hex('#e8c283'), wood: hex('#b9783f'), woodDeep: hex('#6a3a2c'), ink: hex('#1d1a3c'),
} as const;
export const SKIN = {
  /** crystals: light, deep, glow. Glow 1 = a burning lamp, for the ONE piece that marks its bearer in a crowd; 0.5-0.8 for everything else */ star: (glow = 0.55): Skin => ({ col: SKY.star, col2: SKY.starDeep, pat: PAT.crystal, a2: glow }), ice: (glow = 0.55): Skin => ({ col: SKY.ice, col2: SKY.iceDeep, pat: PAT.crystal, a2: glow }), rose: (glow = 0.55): Skin => ({ col: SKY.rose, col2: SKY.roseDeep, pat: PAT.crystal, a2: glow }),
  gold: (): Skin => ({ col: SKY.gold, col2: SKY.goldDeep, pat: PAT.metal, gloss: 0.8 }), steel: (): Skin => ({ col: SKY.steel, col2: SKY.steelDeep, pat: PAT.metal, gloss: 0.9 }),
} as const;
/** painted gradient between two heights (or any axis): warm and light above, cooler below */
export const fade = (lo: Col, hi: Col, y0: number, y1: number, axis: 0 | 1 | 2 = 1) => (p: Pt): Col => { const q = axis === 0 ? p.x : axis === 1 ? p.y : p.z, t = Math.min(1, Math.max(0, (q - y0) / (y1 - y0))), k = t * t * (3 - 2 * t); return [lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k]; };

/** A cut crystal from `at` along `dir`: a prism that swells a little and ends in a slanting point. */
export function crystal(s: Sculpt, at: V3, dir: V3, len: number, r: number, skin: Skin, bone: Skin['bone'], o: { sides?: number; turn?: number; /** where the point begins */ cut?: number; flat?: number; tilt?: number } = {}): void {
  const n = o.sides ?? 5, D = vec.norm(dir), X = vec.norm(vec.cross(D, Math.abs(D[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Y = vec.cross(D, X), cut = o.cut ?? 0.62, pts: V3[] = [], v: number[] = [], faces: number[][] = [];
  const put = (t: number, k: number, a: number, h = 0): void => { const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k * (o.flat ?? 1), l = t * len + h; pts.push([0, 1, 2].map((i) => at[i] + D[i] * l + X[i] * x + Y[i] * y) as V3); v.push(t); };
  for (const [t, k] of [[0, 0.72], [cut, 1]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318 + (o.turn ?? 0.3); put(t, k, a, t > 0 ? Math.cos(a) * r * (o.tilt ?? 0.55) : 0); } put(1, 0.10, 2.2);
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; faces.push([i, k, n + k, n + i], [n + i, n + k, 2 * n]); } s.facets(pts, faces, v, { ...skin, bone });
}
/** Horn, claw, thorn, tooth: a bent cone. */
export function horn(s: Sculpt, path: V3[], r: number, skin: Skin, bone: Skin['bone'], o: { n?: number; m?: number; flat?: number; pow?: number } = {}): void {
  s.loft({ path, sec: (t) => { const q = r * Math.pow(Math.max(0, 1 - t), o.pow ?? 0.8) * (t < 0.04 ? 0.9 : 1); return [q, q * (o.flat ?? 1)]; }, n: o.n ?? 6, m: o.m ?? 6, ts: 'lin' }, { ...skin, bone });
}
/** A ring of metal round a neck, an arm, a tail: `dir` = which way the limb runs. Flat like a band when `tall` > 1. */
export function collar(s: Sculpt, at: V3, dir: V3, rx: number, ry: number, r: number, skin: Skin, bone: number, o: { n?: number; tall?: number } = {}): void {
  const D = vec.norm(dir), X = vec.norm(vec.cross(Math.abs(D[1]) < 0.95 ? [0, 1, 0] : [0, 0, -1], D)), Y = vec.cross(D, X), v0 = s.count, k = o.tall ?? 1; s.ring([0, 0, 0], 1, 1, { ...skin, bone }, o.n ?? 12, 4);
  for (let i = v0; i < s.count; i++) { const q = i * 3, x = s.pos[q], y = s.pos[q + 1], z = s.pos[q + 2], l = Math.hypot(x, y) || 1, c = x / l, n = y / l, out = (l - 1) * r, a = c * (rx + out), b = n * (ry + out), h = z * r * k, N = [s.nrm[q], s.nrm[q + 1], s.nrm[q + 2] / k]; for (let j = 0; j < 3; j++) { s.pos[q + j] = at[j] + X[j] * a + Y[j] * b + D[j] * h; s.nrm[q + j] = X[j] * N[0] + Y[j] * N[1] + D[j] * N[2]; } }
}

/** A small hand or foot for beasts and imps: a dark palm and three pointed claws that spread. `dir` = where the claws point, `curl` = how far they hook down. Keep it small: about a fifth of the head. */
export function paw(s: Sculpt, at: V3, dir: V3, size: number, skin: Skin, claw: Skin, bone: number, o: { curl?: number; spread?: number; claws?: number } = {}): void {
  const D = vec.norm(dir), X = vec.norm(vec.cross(Math.abs(D[1]) < 0.9 ? [0, 1, 0] : [0, 0, -1], D)), k = size, c = o.curl ?? 0.55, sp = o.spread ?? 0.42, n = o.claws ?? 3; s.ball([at[0] + D[0] * k * 0.25, at[1] + D[1] * k * 0.25, at[2] + D[2] * k * 0.25], [k * 0.52, k * 0.44, k * 0.60], { ...skin, bone }, 5, 4);
  if (far()) { horn(s, [[at[0] + D[0] * k * 0.5, at[1] + D[1] * k * 0.5, at[2] + D[2] * k * 0.5], [at[0] + D[0] * k * 1.5, at[1] + D[1] * k * 1.5 - k * c * 0.6, at[2] + D[2] * k * 1.5]], k * 0.42, claw, bone, { n: -3, m: -2, flat: 0.6 }); return; }
  for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * sp, E = vec.norm([D[0] + X[0] * q, D[1] + X[1] * q, D[2] + X[2] * q]), p = (a: number, down: number): V3 => [at[0] + X[0] * q * k * 0.55 + E[0] * k * a, at[1] + X[1] * q * k * 0.55 + E[1] * k * a - down * k, at[2] + X[2] * q * k * 0.55 + E[2] * k * a]; horn(s, [p(0.45, 0), p(1.10, -0.10), p(1.62, c)], k * 0.25, claw, bone, DETAIL.q > 1.3 ? { n: -5, m: -4, pow: 0.7 } : { n: -3, m: -2, pow: 0.7 }); }
}
