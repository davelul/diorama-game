/**
 * Long things made of many bones: necks, tails, serpents. And what lies on them: a row of armour along the back, a banded belly.
 *
 *   const N = chain([[0, 0, 0.4], [0, 0.5, 0.9], [0, 0.9, 1.1]], firstBone, 4, parentBone);      // a curve, and how many bones share it
 *   s.loft({ path: N.path, sec, … }, { …, bone: N.bone });                                        // skin: weights flow from bone to bone
 *   belly(s, N.path, sec, { … });  plates(s, N.path, sec, [0.1, 0.4, 0.7], { … bone: N.bone });   // dressed (only for curves that stay in the plane x = 0)
 *   pose: N.bend(r, (i, t) => [pitch, yaw, roll]);                                                // each joint relative to the one before
 */
import { clamp01, lerp } from '@/core/math';
import type { Rig } from './rig';
import { curve, DETAIL, PAT, vec, type BoneW, type Col, type Sculpt, type Skin, type V3 } from './sculpt';

export interface Chain { path(t: number): V3; first: number; n: number; parent: number; /** weights for a loft along the whole chain */ bone(p: { v: number }): BoneW; /** the bone at t, for things that sit on it */ at(t: number): number; bend(r: Rig, f: (i: number, t: number) => V3): void; last: number }
export function chain(pts: V3[], first: number, n: number, parent: number): Chain {
  const path = curve(pts), J = Array.from({ length: n }, (_, i) => path(i / n));
  return {
    path, first, n, parent, last: first + n - 1, at: (t) => first + Math.min(n - 1, Math.max(0, Math.floor(t * n))),
    bone: (p) => { const q = clamp01(p.v) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i; return f < 0.5 ? [first + i, i ? first + i - 1 : parent, 0.5 - f] : [first + i, first + Math.min(n - 1, i + 1), f - 0.5]; },
    bend: (r, f) => { for (let i = 0; i < n; i++) { const a = f(i, i / (n - 1)), j = J[i]; r.joint(first + i, i ? first + i - 1 : parent, j[0], j[1], j[2], a[0], a[1], a[2]); } },
  };
}
type Sec = (t: number) => [number, number] | [number, number, number];
/** point, along, out of the back (up for something that lies level) at t */
export function frame(path: (t: number) => V3, t: number): { p: V3; d: V3; n: V3 } { const a = path(Math.max(0, t - 0.01)), b = path(Math.min(1, t + 0.01)), d = vec.norm(vec.sub(b, a)), q = d[2] < 0 ? -1 : 1; return { p: path(t), d, n: vec.norm([0, d[2] * q, -d[1] * q]) }; }
/** A light belly in broad bands, lying on the under side of a loft. `wide` = how far round, radians from the middle. */
export function belly(s: Sculpt, path: (t: number) => V3, sec: Sec, o: { from: number; to: number; wide?: number | ((t: number) => number); bands: number; col: Col; line: Col; bone: Skin['bone']; nu?: number; nv: number; out?: number; skin?: Partial<Skin> }): void {
  const f = (u: number, v: number): V3 => { const t = lerp(o.from, o.to, v), F = frame(path, t), S = sec(t), W = typeof o.wide === 'function' ? o.wide(t) : o.wide ?? 0.9, a = (u - 0.5) * 2 * W, out = o.out ?? (DETAIL.q < 1.3 ? 0.028 : 0.016), x = Math.sin(a) * (S[0] + out), y = -Math.cos(a) * ((S[2] ?? S[1]) + out); return [F.p[0] + x, F.p[1] + F.n[1] * y, F.p[2] + F.n[2] * y]; };
  const b = o.bone; s.film(f, o.nu ?? 4, o.nv, { col: o.col, col2: o.line, pat: PAT.stripe, a2: 0.13, uv: (p) => [0, lerp(0, o.bands, p.v) + Math.abs(p.u - 0.5) * 0.5], ...o.skin, bone: typeof b === 'function' ? (p) => b({ ...p, v: lerp(o.from, o.to, p.v) }) : b }, path(1)[2] < path(0)[2]);
}
/** One piece of armour: a pointed shield, arched over what it lies on, with a raised rim of metal. */
export function plate(s: Sculpt, at: V3, along: V3, up: V3, o: { l: number; w: number; /** radius of what it lies on: it bends round that */ round: number; /** how far the point stands off */ flare?: number; col: Skin['col']; rim: Col; under: Col; bone: Skin['bone']; rimW?: number; nu?: number; nv?: number; /** 0 pointed … 1 square */ blunt?: number; gloss?: number; /** lies close to the skin: nobody sees its under side from the play camera */ flat?: boolean }): void {
  const D = vec.norm(along), X = vec.norm(vec.cross(up, D)), U = vec.cross(D, X), fl = o.flare ?? 0.18, bl = o.blunt ?? 0.0;
  const f = (k: number) => (u: number, v: number): V3 => { const q = (u - 0.5) * 2, w = o.w * (0.74 + 0.9 * v * (1 - v) * 1.6) * lerp(1 - v ** 3.2, 1, bl), an = (q * w) / o.round, R = o.round * (1 + 0.16 * v), x = Math.sin(an) * R, tip = v * (1 - Math.abs(q) * 0.42 * (1 - bl) * (1 - v ** 3)), l = tip * o.l, h = (Math.cos(an) - 1) * R + fl * o.l * v * v - k; return [0, 1, 2].map((i) => at[i] + D[i] * l + X[i] * x + U[i] * h) as V3; };
  const nu = o.nu ?? 4, nv = o.nv ?? 3; s.film(f(0), nu, nv, { col: o.col, col2: o.rim, pat: PAT.trim, a2: 1 - (o.rimW ?? 0.26), uv: (p) => [0, Math.max(Math.abs(p.u - 0.5) * 2, p.v)], gloss: o.gloss ?? 0.35, bone: o.bone }, true); if (!o.flat || DETAIL.q > 1.3) s.film(f(0.010), nu, nv, { col: o.under, shade: 0.7, bone: o.bone }); /* same grid as above: a coarser one cuts through it and leaves dark splinters */
}
