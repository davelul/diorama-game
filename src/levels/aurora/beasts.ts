/**
 * Dragons and serpents, cut as a carver would: closed skins through a few rings, flat facets, one clear silhouette. Shared by everything in the fjord that has a neck (and by the sleeping dragon of the Moon Garden).
 *   loft(rings)            a skin through rings (place, half width, half height)
 *   dragonHead(b, c, o)    head with open jaws, looking along +x, the neck joins at the origin
 *   serpentBody(b, pts)    neck, tail or coil: back, pale belly, row of fins
 */
import * as THREE from 'three';
import { Geo, ball, tube, type Batch, type V3 } from '@/kit';
import { frames } from '@/kit/geo/round';
import { lerp } from '@/core/math';

const TAU = Math.PI * 2, lin = (c: string): V3 => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
/** place, half width, half height; flat = how much the underside is pressed flat (0..1); q > 1 = squarer */
export interface Ring { p: V3; w: number; h: number; flat?: number; q?: number }
/** a closed skin through rings, `n` corners round. tint(t along, a round: 0 = top, .5 = bottom) → colour */
export function loft(rings: Ring[], n = 10, o: { up?: V3; crease?: number; tint?: (t: number, a: number) => string; closed?: boolean } = {}): Geo {
  const g = new Geo(), N = rings.length, col: number[] = [], up = new THREE.Vector3(), side = new THREE.Vector3(), t = new THREE.Vector3(), U = new THREE.Vector3(...(o.up ?? [0, 1, 0]));
  rings.forEach((r, i) => { const a = rings[Math.max(0, i - 1)].p, b = rings[Math.min(N - 1, i + 1)].p; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); side.crossVectors(t, U).normalize(); if (side.lengthSq() < 0.5) side.set(0, 0, 1); up.crossVectors(side, t);
    for (let k = 0; k <= n; k++) { const an = (k / n) * TAU, e = 1 / (r.q ?? 1), c = Math.cos(an), s = Math.sin(an), v = Math.sign(c) * Math.abs(c) ** e * (c < 0 ? 1 - (r.flat ?? 0) : 1) * r.h, u = Math.sign(s) * Math.abs(s) ** e * r.w; const x = r.p[0] + up.x * v + side.x * u, y = r.p[1] + up.y * v + side.y * u, z = r.p[2] + up.z * v + side.z * u; g.v(x, y, z, up.x * c + side.x * s, up.y * c + side.y * s, up.z * c + side.z * s, x, y, z); if (o.tint) col.push(...lin(o.tint(i / (N - 1), k / n))); } });
  for (let i = 1; i < N; i++) for (let k = 0; k < n; k++) { const a = (i - 1) * (n + 1) + k, b = i * (n + 1) + k; g.quad(a, a + 1, b + 1, b); }
  if (!o.closed) for (const [i, f] of [[0, 1], [N - 1, 0]]) { const r = rings[i], c = g.v(...r.p, 0, 1, 0, ...r.p); if (o.tint) col.push(...lin(o.tint(i ? 1 : 0, 0))); for (let k = 0; k < n; k++) { const a = i * (n + 1) + k; if (f) g.tri(c, a + 1, a); else g.tri(c, a, a + 1); } }
  if (o.tint) g.c = col; return g.smooth(o.crease ?? 38);
}
/** a thin leaf with thickness: fins, ears, wing skin. Points run round its edge */
export function leaf(pts: V3[], thick: number, mid?: V3): Geo {
  const g = new Geo(), c: V3 = mid ?? (pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]) as V3), A = new THREE.Vector3(), B = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); B.set(q[0] - c[0], q[1] - c[1], q[2] - c[2]); n.add(A.cross(B)); } n.normalize();
  for (const s of [1, -1]) { const o = g.verts, h = (s * thick) / 2; g.v(c[0] + n.x * h, c[1] + n.y * h, c[2] + n.z * h, n.x * s, n.y * s, n.z * s, ...c); for (const p of pts) g.v(p[0] + n.x * h * 0.3, p[1] + n.y * h * 0.3, p[2] + n.z * h * 0.3, n.x * s, n.y * s, n.z * s, ...p); for (let i = 0; i < pts.length; i++) { const a = o + 1 + i, b = o + 1 + ((i + 1) % pts.length); if (s > 0) g.tri(o, a, b); else g.tri(o, b, a); } }
  const m = pts.length; for (let i = 0; i < m; i++) { const a = 1 + i, b = 1 + ((i + 1) % m), d = m + 1; g.tri(a, a + d, b + d); g.tri(a, b + d, b); } return g.smooth(25);
}
export interface BeastColours { back: string; belly: string; fin: string; trim: string; eye: string; horn: string; tooth?: string; tongue?: string; surface?: string; metal?: string; glow?: string; /** what lies on it: moss on a dragon of stone */ top?: 'moss' | 'snow'; topAmount?: number }
/** looking along +x, about 1.6 long at size 1; origin = where the neck ends. open = how wide the jaws stand, radians. asleep = eyes shut */
export function dragonHead(b: Batch, c: BeastColours, o: { open?: number; asleep?: boolean; horns?: number; whiskers?: boolean } = {}): void {
  const S = c.surface ?? 'matte', M = c.metal ?? 'gold', tooth = c.tooth ?? '#fff6e0', none = { top: c.top ?? ('none' as const), topAmount: c.topAmount ?? 0, jitter: 0.02 }, white = { ...none, color: '#ffffff' }, open = o.open ?? 0.42, two = (_t: number, a: number): string => (Math.abs(a - 0.5) < 0.17 ? c.belly : c.back);
  // the skull: cheeks, brow, a long bridge, nostrils that stand up
  b.add(loft([{ p: [-0.42, 0.0, 0], w: 0.30, h: 0.34 }, { p: [-0.18, 0.08, 0], w: 0.40, h: 0.38, flat: 0.1 }, { p: [0.12, 0.12, 0], w: 0.43, h: 0.38, flat: 0.25, q: 1.15 }, { p: [0.42, 0.10, 0], w: 0.34, h: 0.31, flat: 0.3, q: 1.2 }, { p: [0.72, 0.03, 0], w: 0.245, h: 0.20, flat: 0.25, q: 1.3 }, { p: [1.05, -0.01, 0], w: 0.215, h: 0.165, flat: 0.25, q: 1.3 }, { p: [1.28, 0.02, 0], w: 0.215, h: 0.185, flat: 0.3, q: 1.2 }, { p: [1.46, -0.02, 0], w: 0.12, h: 0.12, flat: 0.2 }], 10, { tint: (t, a) => (t > 0.3 ? c.back : two(t, a)) }), S, white);
  for (const s of [1, -1]) {
    b.add(ball(0.065, 7), S, { at: [1.33, 0.155, s * 0.12], color: c.back, ...none }); b.add(ball(0.03, 6), 'matte', { at: [1.385, 0.17, s * 0.13], color: '#1a1430', ...none });
    // brow: one gold bar, slanting down to the nose. It is what makes him look at you
    b.add(loft([{ p: [0.66, 0.235, s * 0.20], w: 0.03, h: 0.03 }, { p: [0.42, 0.335, s * 0.315], w: 0.065, h: 0.065 }, { p: [0.12, 0.42, s * 0.385], w: 0.07, h: 0.075 }, { p: [-0.22, 0.60, s * 0.45], w: 0.02, h: 0.02 }], 6), M, { color: c.trim, ...none });
    if (o.asleep) b.add(tube([[0.44, 0.19, s * 0.335], [0.32, 0.14, s * 0.395], [0.17, 0.17, s * 0.43]], 0.022, { around: 5 }), 'matte', { color: '#1a1430', ...none });
    else { b.add(ball(0.10, 9).scale(1.35, 0.85, 0.7), 'matte', { at: [0.30, 0.20, s * 0.335], rot: [0, s * -0.25, 0], color: '#1a1430', ...none }); b.add(ball(0.078, 9).scale(1.3, 0.8, 0.7), 'glow.always', { at: [0.315, 0.20, s * 0.362], rot: [0, s * -0.25, 0], color: c.eye, ...none }); b.add(ball(0.03, 6).scale(0.55, 1.7, 0.7), 'matte', { at: [0.335, 0.20, s * 0.412], color: '#1a1430', ...none }); }
    // horns: two big, swept back, and a small pair under them
    const k = o.horns ?? 1; b.add(tube([[-0.14, 0.34, s * 0.21], [-0.46, 0.60, s * 0.30], [-0.88, 0.70, s * 0.40], [-1.30 * k, 0.98 * k, s * 0.44]], (t) => lerp(0.095, 0.014, t ** 0.85), { around: 7, seg: 12 }), S, { color: c.horn, ...none }); b.add(tube([[-0.26, 0.18, s * 0.34], [-0.58, 0.24, s * 0.50], [-0.86, 0.40, s * 0.58]], (t) => lerp(0.06, 0.012, t), { around: 6, seg: 8 }), S, { color: c.horn, ...none }); b.add(tube([[-0.19, 0.38, s * 0.225], [-0.25, 0.43, s * 0.242]], 0.115, { around: 8, smooth: false }), M, { color: c.trim, ...none });
    // cheek fin of three rays
    b.add(leaf([[-0.16, 0.10, s * 0.36], [-0.56, 0.16, s * 0.66], [-0.50, -0.02, s * 0.58], [-0.72, -0.14, s * 0.66], [-0.46, -0.20, s * 0.50], [-0.52, -0.38, s * 0.50], [-0.14, -0.16, s * 0.34]], 0.05), S, { color: c.fin, ...none });
    // teeth of the upper jaw: small, small, and one that is not small
    for (const [x, l, w] of [[1.24, 0.24, 0.05], [1.05, 0.11, 0.035], [0.90, 0.12, 0.035], [0.74, 0.10, 0.035], [0.58, 0.09, 0.03]] as const) b.add(tube([[x, -0.10, s * (x > 1.1 ? 0.155 : 0.19)], [x - 0.02, -0.12 - l, s * (x > 1.1 ? 0.145 : 0.185)]], (t) => lerp(w, 0.006, t), { around: 5, smooth: false }), 'matte', { color: tooth, ...none });
    if (o.whiskers !== false) b.add(tube([[1.30, 0.04, s * 0.20], [1.42, 0.12, s * 0.42], [1.10, 0.02, s * 0.66], [0.66, 0.20, s * 0.80], [0.30, 0.10, s * 0.92]], (t) => lerp(0.035, 0.012, t), { around: 5, seg: 14 }), M, { color: c.trim, ...none });
  }
  // the lower jaw on its hinge, a tongue, a beard
  b.at([0.06, -0.10, 0], [0, 0, -open], () => {
    b.add(loft([{ p: [-0.22, 0.0, 0], w: 0.30, h: 0.13 }, { p: [0.12, -0.05, 0], w: 0.285, h: 0.12, flat: -0.2, q: 1.2 }, { p: [0.60, -0.05, 0], w: 0.20, h: 0.085, flat: -0.2, q: 1.3 }, { p: [0.98, -0.03, 0], w: 0.165, h: 0.075, q: 1.2 }, { p: [1.20, 0.02, 0], w: 0.09, h: 0.06 }], 10, { tint: (_t, a) => (Math.abs(a - 0.5) < 0.22 ? c.belly : c.back) }), S, white);
    b.add(loft([{ p: [0.0, 0.055, 0], w: 0.13, h: 0.03 }, { p: [0.55, 0.075, 0], w: 0.10, h: 0.03 }, { p: [0.95, 0.16, 0], w: 0.03, h: 0.02 }], 6), c.glow ? 'glow.always' : 'matte', { color: c.glow ?? c.tongue ?? '#f0607c', ...none });
    for (const s of [1, -1]) for (const [x, l] of [[1.07, 0.17], [0.88, 0.09], [0.70, 0.10], [0.52, 0.08]] as const) b.add(tube([[x, 0.02, s * (x > 1 ? 0.10 : 0.16)], [x, 0.03 + l, s * (x > 1 ? 0.10 : 0.155)]], (t) => lerp(0.035, 0.006, t), { around: 5, smooth: false }), 'matte', { color: tooth, ...none });
    for (const [x, z, l] of [[1.05, 0, 0.44], [0.80, 0.08, 0.32], [0.80, -0.08, 0.32]] as const) b.add(tube([[x, -0.06, z], [x - 0.10, -0.06 - l * 0.5, z * 1.5], [x - 0.30, -0.10 - l, z * 1.6]], (t) => lerp(0.06, 0.01, t), { around: 5, seg: 7 }), S, { color: c.fin, ...none });
  });
}
/** neck, tail or coil through points. `fin` = height of the crest in radii, 0 = none. up = where the back is */
export function serpentBody(b: Batch, pts: V3[], r: (t: number) => number, c: BeastColours, o: { n?: number; around?: number; fin?: number; up?: V3; every?: number; from?: number; to?: number; bands?: number; /** broad plates down the belly, each over the next */ plates?: boolean; /** rows of darker scales down both flanks, this colour */ scutes?: string } = {}): void {
  const n = o.n ?? 22, F = frames(pts, { seg: n }), S = c.surface ?? 'matte', none = { top: c.top ?? ('none' as const), topAmount: c.topAmount ?? 0, jitter: 0.02 }, white = { ...none, color: '#ffffff' }, ar = o.around ?? 10; const P = F.map((f) => f.p as V3);
  const U = new THREE.Vector3(...(o.up ?? [0, 1, 0])), T = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(); const frame = (i: number): void => { const a = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)]; T.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]).normalize(); side.crossVectors(T, U); if (side.lengthSq() < 1e-4) side.set(0, 0, 1); side.normalize(); up.crossVectors(side, T).normalize(); };
  b.add(loft(P.map((p, i) => { const t = i / (P.length - 1), q = r(t); return { p, w: q * 0.92, h: q }; }), ar, { up: o.up, crease: 42, tint: (_t, a) => (Math.abs(a - 0.5) < 0.15 ? c.belly : c.back) }), S, white);
  const e = o.every ?? 2; if (o.fin !== 0) for (let i = 1; i < P.length - 1; i += e) { const t = i / (P.length - 1); if (t < (o.from ?? 0) || t > (o.to ?? 1)) continue; frame(i); const q = r(t), h = q * (o.fin ?? 0.9), L = Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1], P[i + 1][2] - P[i - 1][2]) * 0.5 * e, at = (a: number, v: number): V3 => [P[i][0] + T.x * a + up.x * v, P[i][1] + T.y * a + up.y * v, P[i][2] + T.z * a + up.z * v]; b.add(leaf([at(L * 0.46, q * 0.86), at(-L * 0.35, q * 0.86 + h), at(-L * 0.42, q * 0.86)], Math.max(0.05, q * 0.22), at(-L * 0.10, q * 0.86 + h * 0.34)), S, { color: c.fin, ...none }); }
  if (o.scutes) for (let i = 1; i < P.length - 1; i++) { frame(i); const q = r(i / (P.length - 1)), L = Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1], P[i + 1][2] - P[i - 1][2]) * 0.5; for (const s of [-1, 1]) for (const g of i % 2 ? [0.62] : [0.22, 1.05]) { const A = (a: number, d: number, k = 1.0): V3 => { const e = s * (g + d), u = Math.sin(e) * k * q, v = Math.cos(e) * k * q; return [P[i][0] + T.x * a * L + side.x * u + up.x * v, P[i][1] + T.y * a * L + side.y * u + up.y * v, P[i][2] + T.z * a * L + side.z * u + up.z * v]; }; b.add(leaf([A(0.95, 0, 0.98), A(0.1, 0.30, 0.99), A(-0.85, 0, 1.02), A(0.1, -0.30, 0.99)], 0.05 * q, A(-0.1, 0, 1.07)), S, { color: o.scutes, ...none }); } }
  if (o.plates) for (let i = 1; i < P.length - 1; i++) { frame(i); const q = r(i / (P.length - 1)), L = Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1], P[i + 1][2] - P[i - 1][2]) * 0.5, A = (a: number, u: number, v: number): V3 => [P[i][0] + T.x * a * L + side.x * u * q + up.x * v * q, P[i][1] + T.y * a * L + side.y * u * q + up.y * v * q, P[i][2] + T.z * a * L + side.z * u * q + up.z * v * q]; b.add(leaf([A(0.55, -0.50, -0.84), A(0.55, 0.50, -0.84), A(-0.30, 0.56, -0.86), A(-0.66, 0, -1.10), A(-0.30, -0.56, -0.86)], 0.07 * q + 0.02, A(-0.05, 0, -1.07)), S, { color: c.belly, ...none }); }
  for (let k = 0; k < (o.bands ?? 0); k++) { const i = Math.round(((k + 0.5) / o.bands!) * (P.length - 2)) + 1; frame(i); const q = r(i / (P.length - 1)) * 1.06; b.add(loft([-0.07, 0.07].map((d) => ({ p: [P[i][0] + T.x * d, P[i][1] + T.y * d, P[i][2] + T.z * d] as V3, w: q * 0.94, h: q })), ar, { up: o.up, closed: true }), c.metal ?? 'gold', { color: c.trim, ...none }); }
}
