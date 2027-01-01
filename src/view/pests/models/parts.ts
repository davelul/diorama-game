/** Anatomy shared by many: faces, bowed legs, feelers, the crown of a fine specimen. */
import { Peg } from '../rig';
import { hex, PAT, type Col, type Sculpt, type Skin, type V3 } from '../sculpt';

export const IVORY = hex('#fff8ea'), GOLD = hex('#ffc02e'), INK = hex('#231a2e');
/** point, and the way out, on an ellipsoid at yaw (towards +x) and pitch (up) */
export function onHead(c: V3, R: V3, yaw: number, pitch: number, sink = 0.92): { p: V3; yaw: number; pitch: number } {
  const d: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], n: V3 = [d[0] / R[0], d[1] / R[1], d[2] / R[2]], l = Math.hypot(...n);
  return { p: [c[0] + d[0] * R[0] * sink, c[1] + d[1] * R[1] * sink, c[2] + d[2] * R[2] * sink], yaw: Math.atan2(n[0], n[2]), pitch: Math.asin(n[1] / l) };
}
export interface EyeOpts { yaw: number; pitch: number; r: [number, number]; bulge?: number; iris: Col; /** colour of the lid: the skin around the eye */ lid: Col; /** how angry it was born, 0..1 */ slant?: number; kind?: number; /** 0 ivory white … 1 dark white */ dark?: number; bone: number; roll?: number; n?: number; /** overrides the way the lens looks */ up?: number; out?: number }
/** A pair of drawn eyes on a head. */
export function eyePair(s: Sculpt, c: V3, R: V3, o: EyeOpts): void {
  for (const d of [1, -1]) { const h = onHead(c, R, o.yaw * d, o.pitch); s.lens(h.p, [o.r[0], o.r[1], o.bulge ?? o.r[0] * 0.55], o.out !== undefined ? o.out * d : h.yaw, o.up ?? h.pitch, { col: o.iris, col2: o.lid, a2: o.dark ?? 0, gloss: Math.max(0.02, o.slant ?? 0.2) * d, pat: o.kind ?? PAT.eye, bone: o.bone }, o.n ?? 14, 2, (o.roll ?? 0) * d); }
}
/** The drawn mouth. fang 0.5 = one, 1 = two */
export function mouth(s: Sculpt, c: V3, R: V3, o: { pitch: number; r: [number, number]; skin: Col; fang?: number; bone: number; yaw?: number; sink?: number }): void {
  const h = onHead(c, R, o.yaw ?? 0, o.pitch, o.sink ?? 0.95); s.lens(h.p, [o.r[0], o.r[1], o.r[1] * 0.35], h.yaw, h.pitch, { col: o.skin, a2: o.fang ?? 0.5, pat: PAT.mouth, bone: o.bone }, 12, 1);
}
/** A mirrored pair of short bowed legs. Tripod phase: left = ph, right = ph + 0.5. Returns the next free bone. */
export function pegPair(s: Sculpt, legs: Peg[], bone: number, ph: number, o: { hip: V3; knee: V3; foot: V3; r: [number, number, number]; skin: Skin; /** colour of the foot */ sock?: Col; n?: number; m?: number }): number {
  for (const d of [1, -1]) {
    const f = (p: V3): V3 => [p[0] * d, p[1], p[2]], h = f(o.hip), k = f(o.knee), t = f(o.foot), end: V3 = [t[0], t[1] + o.r[2] * 0.7, t[2]];
    s.tube([h, k, end, [t[0] + d * o.r[2] * 0.9, t[1] + o.r[2] * 0.35, t[2] + o.r[2] * 1.1]], [o.r[0], o.r[1], o.r[2], o.r[2] * 0.75], { pat: o.sock ? PAT.trim : PAT.plain, a2: 0.58, col2: o.sock, ...o.skin, bone }, o.n ?? 6, o.m ?? 6);
    legs.push(new Peg({ hip: h, knee: k, foot: t, bone, ph: (ph + (d > 0 ? 0 : 0.5)) % 1 })); bone++;
  }
  return bone;
}
/** Thick feelers with a bobble at the end. */
export function feelers(s: Sculpt, pts: V3[], r: [number, number], bob: number, a: Skin, b: Skin, bones: [number, number], m = 5): void {
  for (const d of [1, -1]) { const q = pts.map((p) => [p[0] * d, p[1], p[2]] as V3), bone = d > 0 ? bones[0] : bones[1]; s.tube(q, [r[0], r[1]], { ...a, bone }, 5, m); if (bob) s.ball(q[q.length - 1], bob, { ...b, bone }, 8, 6); }
}
/** THE sign of a fine specimen, the same on everybody: a crown of deep gold that stands free in the air above the head. `c` = the highest point of the silhouette there (hair, hood, crest included), `r` = half width of the head. Folded away on all others. */
export function crown(s: Sculpt, c: V3, r: number, bone: number, tilt = 0.10): void {
  const N = 10, R0 = Math.max(0.10, r * 1.05), h = R0 * 1.05, y0 = c[1] + R0 * 0.42, skin: Skin = { col: hex('#f0a41c'), col2: hex('#fff0b0'), gloss: 1, pat: PAT.crown, bone }, v0 = s.count;
  const f = (u: number, v: number): V3 => { const a = u * Math.PI * 2, k = Math.round(u * N) % 2, y = v * (k ? 0.46 : 1), R = R0 * (0.84 + 0.34 * v * (k ? 0.4 : 1)); return [c[0] + Math.sin(a) * R, y0 + y * h, c[2] + Math.cos(a) * R]; };
  s.film(f, -N, -1, skin); s.film(f, -N, -1, { ...skin, col: hex('#a85a12'), col2: hex('#f0a41c') }, true); for (let i = v0; i < s.count; i++) { const x = s.pos[i * 3] - c[0], y = s.pos[i * 3 + 1] - y0; s.pos[i * 3] = c[0] + x * Math.cos(tilt) + y * Math.sin(tilt); s.pos[i * 3 + 1] = y0 + y * Math.cos(tilt) - x * Math.sin(tilt); }
}
/** Weight along a chain of bones whose joints sit at z positions (front → back, descending z). */
export const spine = (z: number[], first: number, soft = 0.5) => (p: { z: number }): [number, number, number] => {
  let i = 0; while (i < z.length - 1 && p.z < z[i + 1]) i++;
  const next = z[i + 1], span = i < z.length - 1 ? z[i] - next : 1; const dn = i < z.length - 1 ? (p.z - next) / span : 1, up = i > 0 ? (z[i] - p.z) / (z[i - 1] - z[i]) : 1;
  if (dn < soft) return [first + i, first + i + 1, 0.5 * (1 - dn / soft)];
  if (up < soft) return [first + i, first + i - 1, 0.5 * (1 - up / soft)];
  return [first + i, first + i, 0];
};
