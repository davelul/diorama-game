/** Plane-cut stone: a convex block is chiselled out of a box by half-spaces, then every arris gets a soft bevel. Crisp facets for few triangles. */
import type { Rng } from '@/core/rng';
import { lerp, smooth } from '@/core/math';
import { add, anyPerp, cross, dot, len, norm, sub, type V3 } from '../flora/sculpt';

export type Plane = [number, number, number, number];
interface Face { n: V3; p: V3[] }
export interface Block { planes: Plane[]; faces: Face[]; bevel: number; tone: number }
const EPS = 1e-5;
const clip = (f: Face, q: Plane, cut: V3[]): Face | null => { const o: V3[] = [], P = f.p, d = P.map((p) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - q[3]); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = d[i], b = d[j]; if (a <= EPS) o.push(P[i]); if ((a > EPS && b < -EPS) || (a < -EPS && b > EPS)) { const t = a / (a - b), x: V3 = [lerp(P[i][0], P[j][0], t), lerp(P[i][1], P[j][1], t), lerp(P[i][2], P[j][2], t)]; o.push(x); cut.push(x); } else if (Math.abs(a) <= EPS) cut.push(P[i]); } return o.length >= 3 ? { n: f.n, p: o } : null; };
/** box centred at c with half extents e, minus everything outside `planes` (n·(x−c) ≤ h) */
export function block(c: V3, e: V3, planes: Plane[], bevel: number, tone = 0.5): Block {
  let F: Face[] = []; const all: Plane[] = []; const B = 1.0; for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const n: V3 = [0, 0, 0]; n[ax] = s; const u: V3 = [0, 0, 0], v: V3 = [0, 0, 0]; u[(ax + 1) % 3] = e[(ax + 1) % 3]; v[(ax + 2) % 3] = e[(ax + 2) % 3]; const o = add(c, n, e[ax] * B), k = s > 0 ? 1 : -1; F.push({ n, p: [add(add(o, u, -1), v, -k), add(add(o, u, 1), v, -k), add(add(o, u, 1), v, k), add(add(o, u, -1), v, k)] }); all.push([n[0], n[1], n[2], dot(n, o)]); }
  for (const q0 of planes) { const n = norm([q0[0], q0[1], q0[2]]), q: Plane = [n[0], n[1], n[2], q0[3] + dot(n, c)]; const cut: V3[] = []; let hit = false; const G: Face[] = []; for (const f of F) { const g = clip(f, q, cut); if (!g || g.p.length !== f.p.length || g.p.some((x, i) => x !== f.p[i])) hit = true; if (g) G.push(g); } if (!hit) continue; const U: V3[] = []; for (const x of cut) if (!U.some((y) => len(sub(x, y)) < 1e-3)) U.push(x); if (U.length >= 3) { const m = U.reduce((a, x) => add(a, x, 1 / U.length), [0, 0, 0] as V3), t = anyPerp(n), b = cross(n, t); U.sort((x, y) => Math.atan2(dot(sub(x, m), b), dot(sub(x, m), t)) - Math.atan2(dot(sub(y, m), b), dot(sub(y, m), t))); G.push({ n, p: U }); } F = G; all.push(q); }
  for (const f of F) { const o: V3[] = []; for (const x of f.p) if (!o.length || (len(sub(x, o[o.length - 1])) > 1e-3 && len(sub(x, o[0])) > 1e-3)) o.push(x); f.p = o; } return { planes: all, faces: F.filter((f) => f.p.length >= 3), bevel, tone };
}
export const inside = (b: Block, p: V3): number => { let m = -1e9; for (const q of b.planes) m = Math.max(m, p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - q[3]); return m; };

export interface RockMesh { p: number[]; n: number[]; a: number[]; idx: number[] }
/** Mesh a pile of blocks: buried faces dropped, contact shading between blocks baked. a = (ao, edge, tone) */
export function meshBlocks(blocks: Block[], o: { r: Rng; soft?: number; floor?: number; aoH?: number; centre?: boolean }): RockMesh {
  const M: RockMesh = { p: [], n: [], a: [], idx: [] }; const { r } = o, soft = o.soft ?? 0.16, aoH = o.aoH ?? 0.6, y0 = o.floor ?? 0;
  blocks.forEach((b, bi) => {
    const near = blocks.filter((_, i) => i !== bi); let c: V3 = [0, 0, 0], k = 0; for (const f of b.faces) for (const x of f.p) { c = add(c, x); k++; } c = [c[0] / k, c[1] / k, c[2] / k];
    const ao = (x: V3, n: V3): number => { let q = lerp(0.38, 1, smooth(-0.1, aoH, x[1] - y0)); const y = add(x, n, 0.05); for (const w of near) { const d = inside(w, y); if (d < 0.4) q *= lerp(0.36, 1, smooth(-0.05, 0.4, d)); } return q; };
    const V = (x: V3, n: V3, edge: number): number => { const s = norm(sub(x, c)), m = norm([lerp(n[0], s[0], soft), lerp(n[1], s[1], soft), lerp(n[2], s[2], soft)]); M.p.push(...x); M.n.push(...m); M.a.push(ao(x, n), edge, b.tone); return M.p.length / 3 - 1; };
    const verts: { x: V3; f: number[]; w: number[] }[] = []; const vid = (x: V3): number => { let i = verts.findIndex((v) => len(sub(v.x, x)) < 2e-3); if (i < 0) { i = verts.length; verts.push({ x, f: [], w: [] }); } return i; }; const edges = new Map<string, [number, number, number]>();
    b.faces.forEach((f, fi) => {
      const P = f.p, m = P.reduce((a, x) => add(a, x, 1 / P.length), [0, 0, 0] as V3); const hidden = near.some((w) => P.every((x) => inside(w, x) < -0.004)) || (f.n[1] < -0.9 && P.every((x) => x[1] < y0 + 0.02)); const ids: number[] = [], vi = P.map(vid);
      P.forEach((x, i) => { const a = norm(sub(P[(i + P.length - 1) % P.length], x)), e = norm(sub(P[(i + 1) % P.length], x)); let q = add(a, e); const s = Math.max(0.35, len(cross(a, e)) / 1.0); q = norm(q); const D = len(sub(m, x)); let in_ = add(x, q, Math.min(D * 0.42, (b.bevel * 1.15) / Math.sqrt(s))); if (dot(sub(in_, x), sub(m, x)) < 0) in_ = add(x, sub(m, x), 0.2); ids.push(V(in_, f.n, 0)); });
      if (!hidden) { if (P.length === 3) M.idx.push(ids[0], ids[1], ids[2]); else if (o.centre !== false && P.length > 4) { const cI = V(add(m, f.n, b.bevel * r.range(-0.55, 0.35)), f.n, -0.35); for (let i = 0; i < P.length; i++) M.idx.push(cI, ids[i], ids[(i + 1) % P.length]); } else for (let i = 1; i < P.length - 1; i++) M.idx.push(ids[0], ids[i], ids[i + 1]); }
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, u = vi[i], v = vi[j]; verts[u].f.push(ids[i]); verts[u].w.push(hidden ? 1 : 0); if (u === v) continue; const e = edges.get(`${v}_${u}`); if (e) { if (!(hidden && e[2])) { const [a, bb] = e, A = [ids[i], ids[j], a, bb]; const mk = (q: number): number => { M.a[q * 3 + 1] = Math.max(M.a[q * 3 + 1], 0.55); return q; }; const [q0, q1, q2, q3] = A.map(mk); M.idx.push(q1, q0, q3, q1, q3, q2); } } else edges.set(`${u}_${v}`, [ids[i], ids[j], hidden ? 1 : 0]); } void fi;
    });
    for (const v of verts) { if (v.f.length < 3 || v.w.every((q) => q)) continue; let n: V3 = [0, 0, 0]; for (const i of v.f) n = add(n, [M.n[i * 3], M.n[i * 3 + 1], M.n[i * 3 + 2]]); n = norm(n); const t = anyPerp(n), w = cross(n, t), at = (i: number): V3 => [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]]; let g: V3 = [0, 0, 0]; for (const i of v.f) g = add(g, at(i), 1 / v.f.length); const S = [...v.f].sort((a, bb) => Math.atan2(dot(sub(at(a), g), w), dot(sub(at(a), g), t)) - Math.atan2(dot(sub(at(bb), g), w), dot(sub(at(bb), g), t))); for (let i = 1; i < S.length - 1; i++) M.idx.push(S[0], S[i], S[i + 1]); }
  });
  const at = (a: number[], i: number): V3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]; for (let i = 0; i < M.idx.length; i += 3) { const [a, b, c] = [M.idx[i], M.idx[i + 1], M.idx[i + 2]], p0 = at(M.p, a), q = cross(sub(at(M.p, b), p0), sub(at(M.p, c), p0)); if (dot(q, add(add(at(M.n, a), at(M.n, b)), at(M.n, c))) < 0) { M.idx[i + 1] = c; M.idx[i + 2] = b; } }
  return M;
}
/** chisel planes for an ellipsoid-ish boulder. up = share of near-horizontal bedding cuts */
export function chisel(r: Rng, e: V3, n: number, lo = 0.74, hi = 0.98, bed = 0.25): Plane[] { const o: Plane[] = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n + r.range(-0.12, 0.12), a = i * 2.39996 + r.range(-0.35, 0.35), q = Math.sqrt(Math.max(0, 1 - y * y)); let d: V3 = norm([Math.cos(a) * q, y, Math.sin(a) * q]); if (r.next() < bed) d = Math.abs(d[1]) > 0.55 ? norm([d[0] * 0.3, d[1], d[2] * 0.3]) : norm([d[0], d[1] * 0.25, d[2]]); o.push([d[0], d[1], d[2], Math.hypot(d[0] * e[0], d[1] * e[1], d[2] * e[2]) * r.range(lo, hi)]); } return o; }
