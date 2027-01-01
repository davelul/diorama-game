/** Shingles, split by hand and laid one at a time. Each is a thin wedge with a dry-brushed edge; old ones go silver near the ridge and green near the eaves. */
import * as THREE from 'three';
import { Batch, Geo, type Slope, type V3 } from '@/kit';
import { lerp, noise2, smooth } from '@/core/math';
import { detail } from '@/core/detail';

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lin = (h: string): V3 => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }; const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const TARRED = lin('#34271f'), WORN = lin('#6b5540'), SILVER = lin('#8a7e6e'), GREEN = lin('#3d5f40'), LIME = lin('#567f4a');

export interface ShingleOpts { w?: number; l?: number; /** 0 = round butts, 1 = pointed like scales on a dragon */ point?: number; /** 0..1 how green the lower half has become */ moss?: number; /** 0..1 how silver the upper half has become */ bleach?: number; pads?: boolean; seg?: number }
export function shingle(b: Batch, s: Slope, o: ShingleOpts = {}): void {
  const R = b.rng, big = detail.name === 'low' ? 1.45 : detail.name === 'medium' ? 1.2 : 1, W = (o.w ?? 0.33) * 1.28 * big, E = (o.l ?? 0.3) * 1.28 * (big > 1 ? 1.3 : 1) /* drawn a size too big: from across the room a shingle has to read as a shingle, not as grain */, rows = Math.max(1, Math.round((s.L - 0.03) / E)), ex = s.L / rows, th = 0.07, m = detail.name === 'low' ? 3 : o.seg ?? 6, g = new Geo(), C: number[] = [], pt = o.point ?? 0.35, moss = o.moss ?? 0.3, bleach = o.bleach ?? 0.5, ns = R.range(0, 40), pads: { p: V3; n: V3; x: V3; r: number }[] = [];
  const put = (p: V3, n: V3, l: V3, ln: V3, c: V3, k: number): number => { C.push(Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], l[0], l[1], l[2], ln[0], ln[1], ln[2], 2); };
  for (let r = 0; r < rows; r++) {
    const v0 = r * ex, hw = s.half(v0 + ex * 0.4); if (hw < 0.05) continue; const n = Math.max(1, Math.round((hw * 2) / W)), w = (hw * 2) / n, off = r % 2 ? 0.5 : 0, cnt = s.radial ? n : n + (off ? 1 : 0);
    for (let i = 0; i < cnt; i++) {
      const uc = (i - off + 0.5) * w - hw, len = ex * 1.55, slip = R.next() < 0.02 ? ex * 0.3 * R.next() : 0, vb = v0 - slip + (R.next() - 0.5) * ex * 0.1, skew = (R.next() - 0.5) * 0.05, hk = th * R.range(0.8, 1.25), ww = (w * 0.955) / 2; if (!s.radial && (uc + ww < -hw + 0.03 || uc - ww > hw - 0.03)) continue;
      const cu = s.radial ? uc : Math.max(-hw, Math.min(hw, uc)), vm = Math.min(s.L, vb + len * 0.4), P0 = s.P(cu, vm), e = 0.05, X = nrm(sub(s.P(cu + e, vm), s.P(cu - e, vm))), V = nrm(sub(s.P(cu, Math.min(s.L, vm + e)), s.P(cu, vm - e))); let N = nrm(cross(V, X)); if (N[1] < 0) N = [-N[0], -N[1], -N[2]];
      const at = (x: number, q: number, h: number): V3 => { const v = vb + q * len, vc = Math.max(-0.12, Math.min(s.L, v)), hv = s.half(Math.max(0, vc)), k = s.radial ? hv / Math.max(0.03, hw) : 1; let u = uc * k + x * ww * (s.radial ? Math.min(1, k * 1.02) : 1) + skew * q * w; if (!s.radial) u = Math.max(-hv, Math.min(hv, u)); const p = s.P(u, vc), lift = 0.012 + h + hk * (1 - q) * 0.75; return [p[0] + N[0] * lift, p[1] + N[1] * lift, p[2] + N[2] * lift]; };
      // colour: tar below, weather above, moss wherever the noise says the damp sits
      const t = vm / s.L, d = noise2(P0[0] * 0.55 + ns, P0[1] * 0.9 + P0[2] * 0.55) * 0.65 + noise2(P0[0] * 1.7 - ns, P0[2] * 1.7 + P0[1]) * 0.35, gr = smooth(0.62 - moss * 0.42, 0.86 - moss * 0.42, d + 0.18 * (1 - t) - 0.06); let c = mix(TARRED, WORN, R.next() ** 1.4 * 0.5); c = mix(c, SILVER, bleach * smooth(0.25, 1, t + (R.next() - 0.5) * 0.3) * R.range(0.5, 0.75)); c = mix(c, mix(GREEN, LIME, smooth(0.5, 0.8, d)), smooth(0.5, 0.75, gr) * 0.8); const k = R.range(0.92, 1.08);
      const ox = R.next() * 7, oy = R.next() * 7, UP: V3 = [0, 1, 0]; const pts: [number, number][] = []; for (let j = 0; j < m; j++) { const a = (j / (m - 1)) * Math.PI, x = -Math.cos(a); pts.push([x, lerp((1 - Math.sin(a)) * 0.2, Math.abs(x) * 0.24, pt)]); }
      const T = (x: number, q: number): V3 => [ox + q * len, 0, oy + x * ww], mid = put(at(0, 0.42, hk * 0.5), N, T(0, 0.42), UP, c, k * 0.94), ring: number[] = pts.map(([x, q]) => put(at(x, q, hk * 0.36), nrm([N[0] - V[0] * 0.28 + X[0] * x * 0.3, N[1] - V[1] * 0.28 + X[1] * x * 0.3, N[2] - V[2] * 0.28 + X[2] * x * 0.3]), T(x, q), UP, c, k * (q < 0.17 ? 1.32 : 1.1))); ring.push(put(at(1, 1, hk * 0.3), N, T(1, 1), UP, c, k * 0.4), put(at(-1, 1, hk * 0.3), N, T(-1, 1), UP, c, k * 0.4));
      for (let j = 0; j < ring.length; j++) g.tri(mid, ring[j], ring[(j + 1) % ring.length]);
      let pa = -1, pb = -1; pts.forEach(([x, q], j) => { const D: V3 = nrm([-V[0] + X[0] * x * 0.9, -V[1] + X[1] * x * 0.9, -V[2] + X[2] * x * 0.9]), a = put(at(x, q, hk * 0.36), D, [ox + q * len, 0.05, oy + x * ww], [1, 0, 0], c, k * 1.05), z = put(at(x, q + 0.02, -hk * 0.62), D, [ox + q * len, 0, oy + x * ww], [1, 0, 0], c, k * 0.42); if (j) { g.tri(pa, pb, z); g.tri(pa, z, a); } pa = a; pb = z; });
      if (o.pads !== false && gr > 0.55 && R.next() < 0.13 * gr) pads.push({ p: at(R.range(-0.5, 0.5), 0.12, hk * 0.4), n: N, x: X, r: R.range(0.12, 0.3) });
    }
  }
  // winding: make every face agree with its normal, whichever way the slope was handed to us
  const { p, n: nn, i: id } = g; for (let f = 0; f < id.length; f += 3) { const a = id[f] * 3, c = id[f + 1] * 3, d = id[f + 2] * 3, u = sub([p[c], p[c + 1], p[c + 2]], [p[a], p[a + 1], p[a + 2]]), v = sub([p[d], p[d + 1], p[d + 2]], [p[a], p[a + 1], p[a + 2]]), q = cross(u, v); if (q[0] * nn[a] + q[1] * nn[a + 1] + q[2] * nn[a + 2] < 0) { const t = id[f + 1]; id[f + 1] = id[f + 2]; id[f + 2] = t; } }
  g.c = C; b.add(g, 'shingle.tar', { color: '#ffffff', jitter: 0 }); for (const q of pads) pad(b, q.p, q.n, q.x, q.r);
}
/** a cushion of moss, 24 triangles of comfort */
export function pad(b: Batch, p: V3, n: V3, x: V3, r: number, color = '#5f8a45'): void {
  const R = b.rng, g = new Geo(), z = cross(n, x), S = 8, at = (a: number, d: number, h: number): V3 => [p[0] + (x[0] * Math.cos(a) + z[0] * Math.sin(a)) * d + n[0] * h, p[1] + (x[1] * Math.cos(a) + z[1] * Math.sin(a)) * d + n[1] * h, p[2] + (x[2] * Math.cos(a) + z[2] * Math.sin(a)) * d + n[2] * h], dir = (a: number, k: number): V3 => nrm([n[0] * (1 - k) + (x[0] * Math.cos(a) + z[0] * Math.sin(a)) * k, n[1] * (1 - k) + (x[1] * Math.cos(a) + z[1] * Math.sin(a)) * k, n[2] * (1 - k) + (x[2] * Math.cos(a) + z[2] * Math.sin(a)) * k]);
  const V = (q: V3, k: V3): number => g.v(q[0], q[1], q[2], k[0], k[1], k[2], q[0], q[1], q[2], k[0], k[1], k[2], 2), top = V(at(0, 0, r * 0.36), n), A: number[] = [], B: number[] = []; for (let i = 0; i < S; i++) { const a = (i / S) * 6.283, q = R.range(0.85, 1.2); A.push(V(at(a, r * 0.62 * q, r * 0.26), dir(a, 0.4))); B.push(V(at(a, r * q, -r * 0.12), dir(a, 0.75))); } for (let i = 0; i < S; i++) { const j = (i + 1) % S; g.tri(top, A[j], A[i]); g.quad(A[i], A[j], B[j], B[i]); }
  const { p: P, n: M, i: id } = g; for (let f = 0; f < id.length; f += 3) { const a = id[f] * 3, c = id[f + 1] * 3, d = id[f + 2] * 3, q = cross(sub([P[c], P[c + 1], P[c + 2]], [P[a], P[a + 1], P[a + 2]]), sub([P[d], P[d + 1], P[d + 2]], [P[a], P[a + 1], P[a + 2]])); if (q[0] * M[a] + q[1] * M[a + 1] + q[2] * M[a + 2] < 0) { const t = id[f + 1]; id[f + 1] = id[f + 2]; id[f + 2] = t; } } b.add(g, 'moss', { color, jitter: 0.12 });
}
