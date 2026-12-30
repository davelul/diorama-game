/** Turned and swept shapes: cylinders, lathes, tubes, ropes, chains, mouldings, curved sheets. */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { bevelled, detail, keepRows, sides } from '@/core/detail';
import { Geo, type V2, type V3 } from './core';

const TAU = Math.PI * 2;
export interface LatheOpts { /** as modelled at every quality: for lenses, where the light bends along the facets */ exact?: boolean;
  /** 'tri' (default: no seams, grain/brushing runs vertically) or 'uv' (texture wraps: u up the profile, v around, metric) */
  map?: 'tri' | 'uv';
  /** chamfer sharp corners of the profile by this much (default 0.02; 0 = keep) */
  bevel?: number;
  /** corners sharper than this (deg) stay creased after bevelling */
  crease?: number;
  /** partial turn, radians */
  arc?: number; start?: number;
  /** radius multiplier by angle (radians) and height 0..1 — fluting, dents, squareness */
  shape?: (ang: number, t: number) => number;
  /** closed loop profile (torus-like) */
  loop?: boolean;
}
/** Chamfer sharp corners of an open polyline. */
export function chamfer(pts: V2[], r: number, minAngle = 30): V2[] {
  if (r <= 0) return pts; const out: V2[] = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const a = pts[k - 1], b = pts[k], c = pts[k + 1]; const u: V2 = [a[0] - b[0], a[1] - b[1]], v: V2 = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (lu < 1e-6 || lv < 1e-6) continue;
    const turn = 180 - (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / lu / lv))) * 180) / Math.PI; if (turn < minAngle) { out.push(b); continue; } const q = Math.min(r, lu * 0.45, lv * 0.45); out.push([b[0] + (u[0] / lu) * q, b[1] + (u[1] / lu) * q], [b[0] + (v[0] / lv) * q, b[1] + (v[1] / lv) * q]);
  }
  out.push(pts[pts.length - 1]); return out;
}
/** leaves out points of a polyline that lie on the way between their neighbours */
const thinLine = (P: V2[]): V2[] => { if (!detail.thin || P.length < 4) return P; return keepRows(P.length, (a, k, b) => { const x = P[b][0] - P[a][0], y = P[b][1] - P[a][1], l = Math.hypot(x, y) || 1, u = P[k][0] - P[a][0], v = P[k][1] - P[a][1]; return Math.max(Math.abs(u * y - v * x) / l, -(u * x + v * y), u * x + v * y - l * l); }).map((k) => P[k]); };
/** Revolve a profile [[radius, y], …] (bottom → top on the outside) around Y. Corners are bevelled and shaded as soft edges. */
export function lathe(profile: V2[], seg = 16, o: LatheOpts = {}): Geo {
  const arc = o.arc ?? TAU, cr = o.crease ?? 62; if (!o.shape && !o.exact) seg = sides(seg, Math.max(...profile.map((p) => p[0])), arc);
  const g = new Geo(), fine = chamfer(profile, cr > 80 || o.exact ? o.bevel ?? 0.02 : bevelled(o.bevel ?? 0.02)), pf = o.exact ? fine : thinLine(fine), n = pf.length, st = o.start ?? 0, uv = o.map === 'uv', ccos = Math.cos((cr * Math.PI) / 180);
  // segment normals; at creases duplicate the ring
  const sn: V2[] = []; for (let k = 0; k < n - 1; k++) { const dx = pf[k + 1][0] - pf[k][0], dy = pf[k + 1][1] - pf[k][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
  const len = pf.map((p, k) => (k ? Math.hypot(p[0] - pf[k - 1][0], p[1] - pf[k - 1][1]) : 0)); const rMax = Math.max(...pf.map((p) => p[0])); const y0 = pf[0][1], yh = pf[n - 1][1] - y0 || 1;
  // face-weighted normals keep big flats flat and put the whole turn into the chamfer
  const rows: { r: number; y: number; nr: number; ny: number; s: number }[] = []; const strips: [number, number][] = []; let s = 0, prev = -1;
  for (let k = 0; k < n; k++) {
    s += len[k]; const a = k > 0 ? sn[k - 1] : null, b = k < n - 1 ? sn[k] : null; const mk = (N: V2): number => rows.push({ r: pf[k][0], y: pf[k][1], nr: N[0], ny: N[1], s }) - 1;
    if (a && b && a[0] * b[0] + a[1] * b[1] < ccos) { const i0 = mk(a); strips.push([prev, i0]); prev = mk(b); } else { let N: V2; if (a && b) { const wa = Math.min(len[k], 1) ** 1.5 + 1e-5, wb = Math.min(len[k + 1], 1) ** 1.5 + 1e-5; N = [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb]; const l = Math.hypot(...N) || 1; N = [N[0] / l, N[1] / l]; } else N = (a ?? b)!; const i0 = mk(N); if (prev >= 0) strips.push([prev, i0]); prev = i0; }
  }
  const base: number[] = [];
  for (const q of rows) { base.push(g.verts); for (let k = 0; k <= seg; k++) { const a = st + (arc * k) / seg, sa = Math.sin(a), ca = Math.cos(a), r = q.r * (o.shape ? o.shape(a, (q.y - y0) / yh) : 1); const x = sa * r, z = ca * r; if (uv) g.v(x, q.y, z, sa * q.nr, q.ny, ca * q.nr, q.s, a * rMax, 0, 0, 1, 0, 1); else g.v(x, q.y, z, sa * q.nr, q.ny, ca * q.nr, q.y, x, z, q.ny, sa * q.nr, ca * q.nr, 2); } }
  for (const [a, b] of strips) for (let k = 0; k < seg; k++) { const A = base[a] + k, B = base[b] + k; if (rows[a].r > 1e-6) g.tri(A, A + 1, B + 1); if (rows[b].r > 1e-6) g.tri(A, B + 1, B); }
  if (o.shape) g.smooth(o.crease ?? 62); return g;
}
/** Cylinder/cone standing on y=0 with bevelled rims and capped ends. For logs/posts use `log`. */
export function cyl(r0: number, r1: number, h: number, seg = 14, o: LatheOpts = {}): Geo { return lathe([[0, 0], [r0, 0], [r1, h], [0, h]], seg, { bevel: Math.min(0.03, Math.min(r0, r1 || r0) * 0.25), ...o }); }
/** Ball (y-stretched by ky), flattened at the bottom if `flat` > 0. */
export function ball(r: number, seg = 14, ky = 1): Geo { const p: V2[] = []; seg = sides(seg, r * Math.max(1, ky)); const n = Math.max(3, Math.round(seg / 2), detail.chord ? 0 : 4); for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + (Math.PI * k) / n; p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * ky]); } p[0][0] = p[n][0] = 0; return lathe(p, seg, { bevel: 0, crease: 180 }); }
/** Torus/ring lying flat, main radius R, tube r. */
export function ring(R: number, r: number, seg = 20, tseg = 8, arc = TAU): Geo { seg = sides(seg, R + r, arc); tseg = sides(tseg, r); const g = new Geo(); for (let k = 0; k <= seg; k++) { const a = (arc * k) / seg, sa = Math.sin(a), ca = Math.cos(a); for (let j = 0; j <= tseg; j++) { const b = (TAU * j) / tseg, rr = R + Math.cos(b) * r; g.v(sa * rr, Math.sin(b) * r, ca * rr, sa * Math.cos(b), Math.sin(b), ca * Math.cos(b), a * R, (b / TAU) * r * TAU, 0, 0, 1, 0, 1); } } const w = tseg + 1; for (let k = 0; k < seg; k++) for (let j = 0; j < tseg; j++) { const a = k * w + j; g.quad(a, a + w, a + w + 1, a + 1); } return g; }

export interface Frame { p: V3; t: V3; r: V3; u: V3 }
/** Points → smooth curve samples with parallel-transported frames (t = tangent, r = right, u = up-ish). */
export function frames(pts: V3[], o: { seg?: number; closed?: boolean; smooth?: boolean; up?: V3 } = {}): Frame[] {
  let P: THREE.Vector3[]; const v = pts.map((p) => new THREE.Vector3(...p)); if (o.smooth === false || pts.length < 3) { P = []; const n = o.seg ?? Math.max(1, pts.length - 1); if (o.seg && pts.length === 2) for (let k = 0; k <= n; k++) P.push(v[0].clone().lerp(v[1], k / n)); else P = v; } else { const c = new THREE.CatmullRomCurve3(v, !!o.closed, 'centripetal'); P = c.getSpacedPoints(o.seg ?? pts.length * 4); }
  const out: Frame[] = []; let u = new THREE.Vector3(...(o.up ?? [0, 1, 0])); const n = P.length;
  for (let k = 0; k < n; k++) { const a = P[o.closed && k === 0 ? n - 2 : Math.max(0, k - 1)], b = P[o.closed && k === n - 1 ? 1 : Math.min(n - 1, k + 1)]; const t = b.clone().sub(a).normalize(); if (Math.abs(t.dot(u)) > 0.995) u = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); const r = u.clone().cross(t).normalize(); u = t.clone().cross(r).normalize(); out.push({ p: P[k].toArray() as V3, t: t.toArray() as V3, r: r.toArray() as V3, u: u.toArray() as V3 }); }
  return out;
}
export interface TubeOpts { seg?: number; around?: number; closed?: boolean; smooth?: boolean; caps?: boolean; /** strand texture: one turn = one repeat (use with surface 'rope') */ rope?: boolean; map?: 'uv' | 'tri' }
/** Round tube along points; radius can vary: r(t 0..1). Pipes, branches, handles, tentacles, cables. */
export function tube(pts: V3[], r: number | ((t: number) => number), o: TubeOpts = {}): Geo {
  const F = frames(pts, { seg: o.seg, closed: o.closed, smooth: o.smooth }), n = F.length, g = new Geo(), rf = typeof r === 'number' ? () => r : r; let s = 0; const r0 = rf(0.5), straight = pts.length === 2 && !!o.seg;
  const m = detail.chord ? sides(o.around ?? 8, Math.max(...F.map((_, k) => rf(k / (n - 1))))) : o.around ?? 8;
  // rows that lie on the way between others are left out (a straight tube with segments is going to be bent: leave it alone)
  const K = o.closed || straight ? null : keepRows(n, (a, k, b) => { const A = F[a].p, B = F[b].p, P = F[k].p, x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], l2 = x * x + y * y + z * z || 1e-9, t = ((P[0] - A[0]) * x + (P[1] - A[1]) * y + (P[2] - A[2]) * z) / l2, ra = rf(a / (n - 1)), rb = rf(b / (n - 1)); return Math.max(Math.hypot(P[0] - A[0] - x * t, P[1] - A[1] - y * t, P[2] - A[2] - z * t), Math.abs(rf(k / (n - 1)) - ra - (rb - ra) * t)); }), N = K ? K.length : n, on = K && N < n ? new Set(K) : null;
  for (let k = 0; k < n; k++) { const f = F[k], rr = rf(k / (n - 1)); if (k) s += Math.hypot(f.p[0] - F[k - 1].p[0], f.p[1] - F[k - 1].p[1], f.p[2] - F[k - 1].p[2]); const kp = F[Math.max(0, k - 1)], kn = F[Math.min(n - 1, k + 1)], dl = Math.hypot(kn.p[0] - kp.p[0], kn.p[1] - kp.p[1], kn.p[2] - kp.p[2]) || 1, sl = -(rf(Math.min(1, (k + 1) / (n - 1))) - rf(Math.max(0, (k - 1) / (n - 1)))) / dl; if (on && !on.has(k)) continue;
    for (let j = 0; j <= m; j++) { const a = (TAU * j) / m, c = Math.cos(a), d = Math.sin(a); const x = f.r[0] * c + f.u[0] * d, y = f.r[1] * c + f.u[1] * d, z = f.r[2] * c + f.u[2] * d; const nx = x + f.t[0] * sl, ny = y + f.t[1] * sl, nz = z + f.t[2] * sl, nl = Math.hypot(nx, ny, nz) || 1; const px = f.p[0] + x * rr, py = f.p[1] + y * rr, pz = f.p[2] + z * rr;
      if (o.map === 'tri') g.v(px, py, pz, nx / nl, ny / nl, nz / nl, s, d * rr, c * rr, 0, d, c, 2); else g.v(px, py, pz, nx / nl, ny / nl, nz / nl, o.rope ? (s * 0.5) / (r0 * 7) : s, o.rope ? (j / m) * 0.5 : a * r0, 0, 0, 1, 0, 1); } }
  const w = m + 1; for (let k = 0; k < N - 1; k++) for (let j = 0; j < m; j++) { const a = k * w + j; g.quad(a, a + 1, a + w + 1, a + w); }
  if (o.caps !== false && !o.closed) for (const e of [0, 1]) { const f = F[e ? n - 1 : 0], rr = rf(e), sg = e ? 1 : -1; if (rr < 1e-4) continue; const c0 = g.v(...f.p, f.t[0] * sg, f.t[1] * sg, f.t[2] * sg, 0, 0, 0, sg, 0, 0, 3); const id: number[] = []; for (let j = 0; j <= m; j++) { const a = (TAU * j) / m, c = Math.cos(a) * rr, d = Math.sin(a) * rr; id.push(g.v(f.p[0] + f.r[0] * c + f.u[0] * d, f.p[1] + f.r[1] * c + f.u[1] * d, f.p[2] + f.r[2] * c + f.u[2] * d, f.t[0] * sg, f.t[1] * sg, f.t[2] * sg, 0, d, c, sg, 0, 0, 3)); } for (let j = 0; j < m; j++) if (e) g.tri(c0, id[j], id[j + 1]); else g.tri(c0, id[j + 1], id[j]); }
  return g;
}
/** Points of a hanging line between two ends. sag = drop at the middle. */
export function catenary(a: V3, b: V3, sag: number, n = 10): V3[] { const out: V3[] = []; for (let k = 0; k <= n; k++) { const t = k / n; const d = (Math.cosh((t - 0.5) * 2.4) - Math.cosh(1.2)) / (1 - Math.cosh(1.2)); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * d, a[2] + (b[2] - a[2]) * t]); } return out; }
/** Rope between two points with sag. Use with surface 'rope'. */
export function rope(a: V3, b: V3, r = 0.035, sag = 0, o: TubeOpts = {}): Geo { return tube(sag ? catenary(a, b, sag, o.seg ?? 10) : [a, b], r, { around: 6, rope: true, smooth: false, caps: false, ...o }); }
/** Coil of rope lying on the ground. */
export function coil(R = 0.28, r = 0.04, turns = 3, layers = 2): Geo { const p: V3[] = []; const N = 14; for (let l = 0; l < layers; l++) for (let k = 0; k < turns * N; k++) { const q = l % 2 ? turns * N - k : k; const a = (q / N) * TAU, rr = R - (q / N) * r * 1.9; p.push([Math.sin(a) * rr, r + l * r * 1.75, Math.cos(a) * rr]); } p.push([R * 1.1, r, R * 0.9], [R * 1.5, r * 0.9, R * 1.2]); return tube(p, r, { rope: true, around: 6, smooth: false, caps: false }); }
/** Chain of real links between two points. */
export function chain(a: V3, b: V3, o: { link?: number; r?: number; sag?: number } = {}): Geo {
  const L = o.link ?? 0.16, r = o.r ?? L * 0.14; const pts = catenary(a, b, o.sag ?? 0, 24); const g = new Geo(); let tot = 0; const cum = pts.map((p, k) => (k ? (tot += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2])) : 0)); const n = Math.max(1, Math.round(tot / (L * 0.72))); let j = 0;
  const lk: V3[] = []; for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU + TAU / 16; lk.push([Math.cos(q) * L * 0.2 + Math.sign(Math.cos(q)) * L * 0.22, Math.sin(q) * L * 0.26, 0]); }
  for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * tot; while (j < cum.length - 2 && cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), p = pts[j], q = pts[j + 1]; const c: V3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d)).multiply(new THREE.Matrix4().makeRotationX(k % 2 ? Math.PI / 2 : 0)).setPosition(...c); g.merge(tube([...lk, lk[0]], r, { around: 5, smooth: false, closed: true, caps: false }).apply(m)); }
  return g;
}

export interface SweepOpts { closed?: boolean; smooth?: boolean; seg?: number; up?: V3; /** corners of the profile sharper than this stay sharp */ crease?: number; caps?: boolean; scale?: (t: number) => number | V2; roll?: (t: number) => number }
/** Sweep a closed 2D profile ([right, up], counter-clockwise seen from the end) along points. Mouldings, rails, gutters, curved beams, hull strakes. Bevel the profile with `chamfer`/`rrect`. */
export function sweep(profile: V2[], pts: V3[], o: SweepOpts = {}): Geo {
  const F = frames(pts, o), n = F.length, g = new Geo(), pn = profile.length, cc = Math.cos(((o.crease ?? 50) * Math.PI) / 180); const en = profile.map((p, k) => { const q = profile[(k + 1) % pn], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l, l] as [number, number, number]; });
  // each profile edge contributes two verts; normals are length-weighted so chamfers round off
  const ev: { a: V2; na: V2; s: number }[] = []; let per = 0; profile.forEach((p, k) => { const N = en[k], pN = en[(k + pn - 1) % pn], q = (k + 1) % pn, nN = en[q]; const avg = (A: [number, number, number], B: [number, number, number]): V2 => { if (A[0] * B[0] + A[1] * B[1] < cc) return [A[0], A[1]]; const x = A[0] * A[2] ** 1.5 + B[0] * B[2] ** 1.5, y = A[1] * A[2] ** 1.5 + B[1] * B[2] ** 1.5, l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; ev.push({ a: p, na: avg(N, pN), s: per }); per += N[2]; ev.push({ a: profile[q], na: avg(N, nN), s: per }); });
  let s = 0; for (let k = 0; k < n; k++) { const f = F[k], t = k / (n - 1); if (k) s += Math.hypot(f.p[0] - F[k - 1].p[0], f.p[1] - F[k - 1].p[1], f.p[2] - F[k - 1].p[2]); const sc = o.scale?.(t) ?? 1, sx = typeof sc === 'number' ? sc : sc[0], sy = typeof sc === 'number' ? sc : sc[1], ro = o.roll?.(t) ?? 0, cr = Math.cos(ro), sr = Math.sin(ro); const mix = (x: number, y: number): V3 => { const X = x * cr - y * sr, Y = x * sr + y * cr; return [f.r[0] * X + f.u[0] * Y, f.r[1] * X + f.u[1] * Y, f.r[2] * X + f.u[2] * Y]; };
    for (const e of ev) { const p = mix(e.a[0] * sx, e.a[1] * sy), N = mix(e.na[0], e.na[1]); g.v(f.p[0] + p[0], f.p[1] + p[1], f.p[2] + p[2], ...N, s, e.a[1] * sy, e.a[0] * sx, 0, e.na[1], e.na[0], 2); } }
  const w = ev.length; for (let k = 0; k < n - 1; k++) for (let j = 0; j < w; j += 2) { const a = k * w + j; g.quad(a, a + 1, a + 1 + w, a + w); }
  if (o.caps !== false && !o.closed) { const tris = THREE.ShapeUtils.triangulateShape(profile.map((p) => new THREE.Vector2(...p)), []); for (const e of [0, 1]) { const f = F[e ? n - 1 : 0], sg = e ? 1 : -1, k = e ? n - 1 : 0, id = profile.map((p, j) => { const vi = (k * w + j * 2) * 3; return g.v(g.p[vi], g.p[vi + 1], g.p[vi + 2], f.t[0] * sg, f.t[1] * sg, f.t[2] * sg, 0, p[1], p[0], sg, 0, 0, 2); }); for (const t of tris) if (e) g.tri(id[t[0]], id[t[1]], id[t[2]]); else g.tri(id[t[2]], id[t[1]], id[t[0]]); } }
  return g;
}
/** Rounded/chamfered rectangle profile for `sweep`, counter-clockwise. */
export function rrect(w: number, h: number, r = Math.min(w, h) * 0.18): V2[] { const a = w / 2, b = h / 2; return [[a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r], [-a + r, -b]]; }

/**
 * Curved sheet: fn(u,v) → position for u,v in 0..1. Smooth normals, metric uv (or triplanar). `thick` > 0 adds a back side and rim. Sails, cloth, hull skins, snow caps, thatch masses.
 */
export function sheet(nu: number, nv: number, fn: (u: number, v: number) => V3, o: { thick?: number; map?: 'uv' | 'tri'; /** cloth: wave direction & amplitude and freedom per vertex */ sway?: (u: number, v: number) => [number, number, number, number]; closedU?: boolean } = {}): Geo {
  const g = new Geo(); const W = nu + 1; const P: V3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv)); const len = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const mid = Math.floor(nv / 2) * W; let U = 0; const us = [0]; for (let i = 1; i <= nu; i++) us.push((U += len(P[mid + i], P[mid + i - 1]))); let V = 0; const vs = [0], mu = Math.floor(nu / 2); for (let j = 1; j <= nv; j++) vs.push((V += len(P[j * W + mu], P[(j - 1) * W + mu])));
  const uvm = o.map !== 'tri'; P.forEach((p, k) => g.v(...p, 0, 1, 0, uvm ? us[k % W] : p[0], uvm ? vs[(k / W) | 0] : p[1], uvm ? 0 : p[2], 0, 1, 0, uvm ? 1 : 2)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; g.quad(a, a + 1, a + W + 1, a + W); }
  g.smooth(); if (!uvm) for (let k = 0; k < g.n.length; k++) g.ln[k] = g.n[k]; if (o.sway) { g.sway = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.sway.push(...o.sway(i / nu, j / nv)); }
  if (o.thick) { const t = o.thick, N = g.verts; for (let k = 0; k < N; k++) { const q = k * 3; g.v(g.p[q] - g.n[q] * t, g.p[q + 1] - g.n[q + 1] * t, g.p[q + 2] - g.n[q + 2] * t, -g.n[q], -g.n[q + 1], -g.n[q + 2], g.l[q], g.l[q + 1], g.l[q + 2], -g.ln[q], -g.ln[q + 1], -g.ln[q + 2], g.m[k] as 1 | 2); } const T = g.i.length; for (let k = 0; k < T; k += 3) g.tri(g.i[k + 2] + N, g.i[k + 1] + N, g.i[k] + N);
    const rim: number[] = []; for (let i = 0; i < nu; i++) rim.push(i); for (let j = 0; j < nv; j++) rim.push(j * W + nu); for (let i = nu; i > 0; i--) rim.push(nv * W + i); for (let j = nv; j > 0; j--) rim.push(j * W); for (let k = 0; k < rim.length; k++) { const a = rim[k], b = rim[(k + 1) % rim.length]; const pa = g.p.slice(a * 3, a * 3 + 3), pb = g.p.slice(b * 3, b * 3 + 3), na = g.n.slice(a * 3, a * 3 + 3); const e = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]]; const x = e[1] * na[2] - e[2] * na[1], y = e[2] * na[0] - e[0] * na[2], z = e[0] * na[1] - e[1] * na[0], l = Math.hypot(x, y, z) || 1; const m = (v: number): number => !uvm ? g.v(g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2], x / l, y / l, z / l, g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2], x / l, y / l, z / l, 2) : g.v(g.p[v * 3], g.p[v * 3 + 1], g.p[v * 3 + 2], x / l, y / l, z / l, g.l[(v % N) * 3], g.l[(v % N) * 3 + 1] + (v >= N ? t : 0), g.l[(v % N) * 3 + 2], g.ln[(v % N) * 3], g.ln[(v % N) * 3 + 1], g.ln[(v % N) * 3 + 2], g.m[v] as 1 | 2); g.quad(m(a + N), m(b + N), m(b), m(a)); } if (g.sway) g.sway = null; }
  return g;
}
/** Round timber lying along X, both ends sawn (rings visible). bark/log surfaces wrap around it. `wob` = waviness. */
export function log(len: number, r0: number, r1 = r0 * 0.9, o: { seg?: number; around?: number; wob?: number; rng?: Rng; flat?: number } = {}): Geo {
  const n = o.seg ?? Math.max(2, Math.round(len / 1.2)), R = o.rng ?? new Rng(Math.round(len * 1000 + r0 * 77777)), w = o.wob ?? r0 * 0.12; const ph = R.range(0, 9), p: V3[] = []; for (let k = 0; k <= n; k++) { const t = k / n; p.push([(t - 0.5) * len, Math.sin(t * 5 + ph) * w * 0.5, Math.sin(t * 4 + ph * 2) * w]); }
  const bv = Math.min(0.05, r0 * 0.2), h = len / 2; const pts: V3[] = [[-h, p[0][1], p[0][2]], [-h + bv, p[0][1], p[0][2]], ...p.slice(1, -1), [h - bv, p[n][1], p[n][2]], [h, p[n][1], p[n][2]]]; const N = pts.length - 1; const rad = (k: number): number => { const t = k / N; const r = r0 + (r1 - r0) * t; return k === 0 || k === N ? r - bv : r; };
  const g = tube(pts, (t) => rad(Math.round(t * N)), { smooth: false, around: o.around ?? 9 }); return o.flat ? g.warp((q) => { q[1] = Math.max(q[1], -r0 * (1 - o.flat!)); }).smooth(50) : g;
}
