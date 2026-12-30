/**
 * Solids: boxes, planks, beams, wedges, extrusions, stones. Ordinary edges are sharp and get a drawn light or dark stroke from the shader (see `Geo.face`), which stays crisp at any distance and
 * costs no triangles. Only wide bevels (from SOFT up) are modelled: those are shapes, not edges.
 */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { bevelled, detail } from '@/core/detail';
import { Geo, type V2, type V3 } from './core';

const DEF = new Rng('kit-geo');
/** bevels from this width up are modelled */
export const SOFT = 0.055;
const soft = (r: number, side = 1e9): number => (r < SOFT && r < side * 0.22 ? 0 : bevelled(r, side));
export interface BoxOpts {
  /** chamfer width. Default 7 % of the thinnest side, 0.012–0.05 */
  bevel?: number;
  /** hand-made irregularity: every corner is off by up to this much */
  wobble?: number;
  /** which way the wood grain runs; default the longest side */
  grain?: 'x' | 'y' | 'z';
  /** leave out hidden faces to save triangles: any of 'x','-x','y','-y','z','-z' */
  skip?: string[];
  rng?: Rng;
  /** subdivisions along the grain (needed for bow/sag/bend) */
  seg?: number;
  /** cross-section scale at the far (+grain) end, [across1, across2] or one number */
  taper?: number | V2;
  /** middle is displaced by this much along +Y of the finished box (or +Z when grain is Y) */
  bow?: number;
}
const autoBevel = (a: number, b: number, c: number): number => Math.min(0.05, Math.max(0.012, Math.min(a, b, c) * 0.13), Math.min(a, b, c) * 0.32);

/**
 * Box centred on the origin, 12 triangles (less with `skip`; 44 with a bevel wide enough to be modelled). Grain follows the longest side and the ends show end-grain.
 */
export function box(w: number, h: number, d: number, o: BoxOpts = {}): Geo {
  const grain = o.grain ?? (w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z');
  // work in a frame where X is the grain: (len, a, b) → axes
  const len = grain === 'x' ? w : grain === 'y' ? h : d, A = grain === 'y' ? d : h, B = grain === 'x' ? d : w;
  // grain x: (x,y,z)=(L,a,b)   grain y: (x,y,z)=(b,L,a) even   grain z: (a? ) (x,y,z)=(b',a,L)→ use (−b,a,L)
  const put: (L: number, a: number, b: number) => V3 = grain === 'x' ? (L, a, b) => [L, a, b] : grain === 'y' ? (L, a, b) => [b, L, a] : (L, a, b) => [-b, a, L];
  const nameOf = (axis: 0 | 1 | 2, s: number): string => { const v = put(axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0); return v[0] ? (v[0] > 0 ? 'x' : '-x') : v[1] ? (v[1] > 0 ? 'y' : '-y') : v[2] > 0 ? 'z' : '-z'; };
  const sk = o.skip; const no = (axis: 0 | 1 | 2, s: number): boolean => !!sk && sk.includes(nameOf(axis, s));
  const r = soft(o.bevel ?? autoBevel(w, h, d), Math.min(w, h, d)), seg = Math.max(1, o.seg ?? (o.bow ? 6 : 1)), wob = o.wobble ?? 0, R = o.rng ?? DEF; const tp = o.taper === undefined ? [1, 1] : typeof o.taper === 'number' ? [o.taper, o.taper] : o.taper;
  const g = new Geo(); const ha = A / 2, hb = B / 2, hl = len / 2;
  // skip flags: +a -a +b -b (sides), +L -L (ends)
  const sa = no(1, 1), sA = no(1, -1), sb = no(2, 1), sB = no(2, -1), e1 = no(0, 1), e0 = no(0, -1);
  // corner jitter (4 long edges), interpolated along the length
  const J: number[] = []; for (let k = 0; k < 16; k++) J.push(wob ? (R.next() * 2 - 1) * wob : 0); const JL: number[] = []; for (let k = 0; k < 8; k++) JL.push(wob ? (R.next() * 2 - 1) * wob * 1.6 : 0);
  const S: V2[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // corners (a,b) going +a+b → +a-b → -a-b → -a+b
  const bowA = grain === 'y' ? 1 : 1;
  const vert = (t: number, L: number, ci: number, ia: number, ib: number, na: number, nb: number, nl: number, endL = 0): number => {
    const ka = 1 + (tp[0] - 1) * t, kb = 1 + (tp[1] - 1) * t; const [s0, s1] = S[ci]; const ja = J[ci] * (1 - t) + J[ci + 4] * t, jb = J[ci + 8] * (1 - t) + J[ci + 12] * t;
    const a = s0 * (ha * ka - ia) + ja + (o.bow ? o.bow * Math.sin(Math.PI * t) * bowA : 0), b = s1 * (hb * kb - ib) + jb; const x = L + endL; const P = put(x, a, b), N = put(nl, na, nb);
    return g.v(P[0], P[1], P[2], N[0], N[1], N[2], x, a, b, nl, na, nb);
  };
  if (r <= 0 && seg === 1) { // six flat faces
    const c = (e: number, ci: number, na: number, nb: number, nl: number): number => vert(e, e ? hl : -hl, ci, 0, 0, na, nb, nl, JL[ci + e * 4] * (e ? 1 : -1)); const q = (a: number, b: number, cc: number, d2: number): void => { g.face(); g.quad(a, b, cc, d2); };
    if (!sa) q(c(0, 0, 1, 0, 0), c(1, 0, 1, 0, 0), c(1, 1, 1, 0, 0), c(0, 1, 1, 0, 0)); if (!sB) q(c(0, 1, 0, -1, 0), c(1, 1, 0, -1, 0), c(1, 2, 0, -1, 0), c(0, 2, 0, -1, 0));
    if (!sA) q(c(0, 2, -1, 0, 0), c(1, 2, -1, 0, 0), c(1, 3, -1, 0, 0), c(0, 3, -1, 0, 0)); if (!sb) q(c(0, 3, 0, 1, 0), c(1, 3, 0, 1, 0), c(1, 0, 0, 1, 0), c(0, 0, 0, 1, 0));
    if (!e1) q(c(1, 0, 0, 0, 1), c(1, 3, 0, 0, 1), c(1, 2, 0, 0, 1), c(1, 1, 0, 0, 1)); if (!e0) q(c(0, 1, 0, 0, -1), c(0, 2, 0, 0, -1), c(0, 3, 0, 0, -1), c(0, 0, 0, 0, -1)); return g;
  }
  // side rings: for each corner two verts: one on the ±a face, one on the ±b face
  const rings: number[][] = []; const L0 = -hl + (e0 ? 0 : r), L1 = hl - (e1 ? 0 : r);
  for (let k = 0; k <= seg; k++) { const f = k / seg, L = L0 + (L1 - L0) * f, t = (L + hl) / len; const ring: number[] = []; for (let ci = 0; ci < 4; ci++) { const [s0, s1] = S[ci]; const aSk = s0 > 0 ? sa : sA, bSk = s1 > 0 ? sb : sB; ring.push(vert(t, L, ci, 0, bSk ? 0 : r, s0, 0, 0), vert(t, L, ci, aSk ? 0 : r, 0, 0, s1, 0)); } rings.push(ring); }
  // strips around: +a face (c0.a,c1.a), chamfer c1, -b face (c1.b,c2.b), chamfer c2, -a face, chamfer c3, +b face, chamfer c0
  const strips: [number, number, boolean][] = [[0, 2, sa], [2, 3, sa || sB], [3, 5, sB], [5, 4, sB || sA], [4, 6, sA], [6, 7, sA || sb], [7, 1, sb], [1, 0, sb || sa]];
  for (let k = 0; k < seg; k++) { const q = rings[k], s = rings[k + 1]; for (let e = 0; e < 8; e++) { const [a, b, skip] = strips[e]; if (!skip && (r > 0 || e % 2 === 0)) g.quad(q[a], s[a], s[b], q[b]); } }
  for (const end of [0, 1]) {
    if (end ? e1 : e0) continue; const ring = end ? rings[seg] : rings[0], sg = end ? 1 : -1, c: number[] = [];
    for (let ci = 0; ci < 4; ci++) { const [s0, s1] = S[ci]; c.push(vert(end, sg * hl, ci, (s0 > 0 ? sa : sA) ? 0 : r, (s1 > 0 ? sb : sB) ? 0 : r, 0, 0, sg, JL[ci + end * 4] * sg)); }
    const f = (a: number, b: number, d2: number, e: number): void => { if (end) g.quad(a, b, d2, e); else g.quad(e, d2, b, a); }; const tr = (a: number, b: number, d2: number): void => { if (end) g.tri(a, b, d2); else g.tri(d2, b, a); };
    f(c[0], c[3], c[2], c[1]); if (r <= 0) continue;
    if (!sa) f(ring[0], c[0], c[1], ring[2]); if (!sB) f(ring[3], c[1], c[2], ring[5]); if (!sA) f(ring[4], c[2], c[3], ring[6]); if (!sb) f(ring[7], c[3], c[0], ring[1]);
    if (!(sa || sB)) tr(ring[2], c[1], ring[3]); if (!(sB || sA)) tr(ring[5], c[2], ring[4]); if (!(sA || sb)) tr(ring[6], c[3], ring[7]); if (!(sb || sa)) tr(ring[1], c[0], ring[0]);
  }
  return g;
}

/** A plank lying along X: length × width (Z) × thickness (Y), slightly uneven by default. */
export function plank(len: number, width: number, thick: number, o: BoxOpts = {}): Geo { return box(len, thick, width, { grain: 'x', wobble: Math.min(0.02, width * 0.06), ...o }); }

const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3();
/** Matrix that puts X along from→to, centred between them; `up` hints where +Y goes. */
export function alignX(from: V3, to: V3, up: V3 = [0, 1, 0], out = new THREE.Matrix4()): THREE.Matrix4 {
  _x.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize(); _y.set(...up); if (Math.abs(_x.dot(_y)) > 0.999) _y.set(0, 0, 1); _z.crossVectors(_x, _y).normalize(); _y.crossVectors(_z, _x);
  return out.makeBasis(_x, _y, _z).setPosition(_p.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2));
}
/** Squared beam between two points. w = horizontal thickness, h = vertical. */
export function beam(from: V3, to: V3, w: number, h = w, o: BoxOpts & { up?: V3 } = {}): Geo {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]); return box(len, h, w, { grain: 'x', wobble: Math.min(w, h) * 0.05, ...o }).apply(alignX(from, to, o.up, _m));
}

/**
 * Bevel any convex solid. verts + faces (counter-clockwise from outside, planar). Good for wedges, voussoirs, hexagonal columns, slanted gable planks, anvils.
 */
export function convex(verts: V3[], faces: number[][], o: { bevel?: number; grain?: 'x' | 'y' | 'z'; skip?: number[] } = {}): Geo {
  const g = new Geo(); const r = soft(o.bevel ?? 0.03); const ax = o.grain ?? 'x'; const L = (p: V3): V3 => (ax === 'x' ? p : ax === 'y' ? [p[1], p[0], p[2]] : [p[2], p[1], p[0]]);
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const nrm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }; const crs = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const at = new Map<string, number>(); const nor: V3[] = [];
  faces.forEach((f, fi) => {
    if (r <= 0 && o.skip?.includes(fi)) return; let n: V3 = [0, 0, 0]; for (let k = 0; k < f.length; k++) { const c = crs(verts[f[k]], verts[f[(k + 1) % f.length]]); n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]]; } n = nrm(n); nor.push(n); const ln = L(n); const idx: number[] = [];
    for (let k = 0; k < f.length; k++) { const p = verts[f[k]], a = nrm(sub(verts[f[(k + 1) % f.length]], p)), b = nrm(sub(verts[f[(k + f.length - 1) % f.length]], p)); const s = Math.max(0.35, Math.hypot(...crs(a, b))); const q: V3 = [p[0] + ((a[0] + b[0]) * r) / s, p[1] + ((a[1] + b[1]) * r) / s, p[2] + ((a[2] + b[2]) * r) / s]; const l = L(q); const id = g.v(...q, ...n, ...l, ...ln); at.set(fi + ':' + f[k], id); idx.push(id); }
    if (r <= 0 && (f.length === 4 || f.length === 3)) { if (f.length === 3) { const q = verts[f[2]]; g.v(...q, ...n, ...L(q), ...ln); } g.face(); }
    if (!o.skip?.includes(fi)) for (let k = 1; k < idx.length - 1; k++) g.tri(idx[0], idx[k], idx[k + 1]);
  });
  if (r > 0) {
    const edge = new Map<string, number>(); faces.forEach((f, fi) => f.forEach((a, k) => edge.set(a + '>' + f[(k + 1) % f.length], fi)));
    faces.forEach((f, fi) => f.forEach((a, k) => { const b = f[(k + 1) % f.length]; if (a > b) return; const fj = edge.get(b + '>' + a); if (fj === undefined) return; g.quad(at.get(fi + ':' + b)!, at.get(fi + ':' + a)!, at.get(fj + ':' + a)!, at.get(fj + ':' + b)!); }));
    verts.forEach((_, vi) => { const start = faces.findIndex((f) => f.includes(vi)); if (start < 0) return; const loop: number[] = []; let fi = start; for (let guard = 0; guard < 12; guard++) { loop.push(at.get(fi + ':' + vi)!); const f = faces[fi], prev = f[(f.indexOf(vi) + f.length - 1) % f.length]; const nx = edge.get(vi + '>' + prev); if (nx === undefined || nx === start) break; fi = nx; } for (let k = 1; k < loop.length - 1; k++) g.tri(loop[0], loop[k], loop[k + 1]); });
  }
  return g;
}
const HEXA = [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]];
/** Bevelled hexahedron from 8 corners: front face 0-3 (counter-clockwise seen from outside), back face 4-7 behind them. */
export function hexa(c: V3[], o: { bevel?: number; grain?: 'x' | 'y' | 'z'; /** faces to leave out, by number: see HEXA */ skip?: number[] } = {}): Geo { return convex(c, HEXA, o); }
/** Upright prism from a convex polygon in XZ (counter-clockwise seen from above is handled either way), y from 0 to h; `top` scales the upper outline. */
export function prism(poly: V2[], h: number, o: { bevel?: number; top?: number; grain?: 'x' | 'y' | 'z' } = {}): Geo {
  let area = 0; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }); const P = area > 0 ? [...poly].reverse() : poly; const n = P.length, k = o.top ?? 1;
  const v: V3[] = [...P.map((p): V3 => [p[0], 0, p[1]]), ...P.map((p): V3 => [p[0] * k, h, p[1] * k])]; const f: number[][] = [P.map((_, a) => n - 1 - a), P.map((_, a) => n + a)]; for (let a = 0; a < n; a++) { const b = (a + 1) % n; f.push([a, b, n + b, n + a]); } return convex(v, f, { grain: 'y', ...o });
}

export interface ExtrudeOpts { bevel?: number; /** faces meeting under this angle (deg) shade smooth */ smooth?: number; holes?: V2[][]; grain?: 'x' | 'y'; /** no back face */ skipBack?: boolean }
/**
 * Extrude a (possibly concave) outline in the XY plane along Z, centred on z=0, with bevelled rims. Carved ornaments, brackets, bargeboards, signs, gears.
 */
export function extrude(outline: V2[], depth: number, o: ExtrudeOpts = {}): Geo {
  const g = new Geo(), r = bevelled(Math.min(o.bevel ?? 0.025, depth * 0.45)), hz = depth / 2, cs = Math.cos(((o.smooth ?? 40) * Math.PI) / 180); const gy = o.grain === 'y';
  const add = (x: number, y: number, z: number, nx: number, ny: number, nz: number): number => (gy ? g.v(x, y, z, nx, ny, nz, y, x, z, ny, nx, nz) : g.v(x, y, z, nx, ny, nz, x, y, z, nx, ny, nz));
  const clean = (q: V2[]): V2[] => q.filter((p, k) => { const s = q[(k + 1) % q.length]; return Math.hypot(p[0] - s[0], p[1] - s[1]) > 1e-4; });
  const ar = (q: V2[]): number => q.reduce((s, p, k) => { const t = q[(k + 1) % q.length]; return s + p[0] * t[1] - t[0] * p[1]; }, 0);
  const rings = [clean(outline), ...(o.holes ?? []).map(clean)].map((q, k) => ((ar(q) > 0) === (k === 0) ? q : [...q].reverse())); const inset: V2[][] = [];
  for (const q of rings) {
    const n = q.length; const en: V2[] = q.map((p, k) => { const s = q[(k + 1) % n]; const dx = s[0] - p[0], dy = s[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const ins: V2[] = q.map((p, k) => { const a = en[(k + n - 1) % n], b = en[k]; let mx = a[0] + b[0], my = a[1] + b[1]; const l = Math.hypot(mx, my) || 1; mx /= l; my /= l; const kk = Math.min(1.8, 1 / Math.max(0.25, mx * b[0] + my * b[1])); return [p[0] - mx * r * kk, p[1] - my * r * kk]; }); inset.push(ins);
    for (const s of [1, -1]) { if (s < 0 && o.skipBack) continue; const id = ins.map((p) => add(p[0], p[1], s * hz, 0, 0, s)); (ins as unknown as { ids: number[][] }).ids = [...((ins as unknown as { ids?: number[][] }).ids ?? []), id]; }
    // rim: per edge two verts each side unless smooth
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n, a = q[k], b = q[k2], N = en[k], pN = en[(k + n - 1) % n], nN = en[k2]; const na: V2 = N[0] * pN[0] + N[1] * pN[1] > cs ? nz2(N, pN) : N, nb: V2 = N[0] * nN[0] + N[1] * nN[1] > cs ? nz2(N, nN) : N; const z = hz - r;
      const f0 = add(a[0], a[1], z, na[0], na[1], 0), f1 = add(b[0], b[1], z, nb[0], nb[1], 0), b0 = add(a[0], a[1], -z, na[0], na[1], 0), b1 = add(b[0], b[1], -z, nb[0], nb[1], 0); g.quad(b0, b1, f1, f0); if (r <= 0) continue;
      const ids = (ins as unknown as { ids: number[][] }).ids; g.quad(f0, f1, ids[0][k2], ids[0][k]); if (ids[1]) g.quad(b1, b0, ids[1][k], ids[1][k2]);
    }
  }
  const tv = (q: V2[]): THREE.Vector2[] => q.map((p) => new THREE.Vector2(p[0], p[1])); const faces = THREE.ShapeUtils.triangulateShape(tv(inset[0]), inset.slice(1).map(tv)); const flat = (s: number): number[] => inset.flatMap((q) => (q as unknown as { ids: number[][] }).ids[s]);
  const F = flat(0); for (const t of faces) g.tri(F[t[0]], F[t[1]], F[t[2]]); if (!o.skipBack) { const B = flat(1); for (const t of faces) g.tri(B[t[2]], B[t[1]], B[t[0]]); } return g;
}
const nz2 = (a: V2, b: V2): V2 => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

export interface StoneOpts { rng?: Rng; /** 0 = brick-like … 1 = pebble */ round?: number; /** lumpiness, fraction of size */ rough?: number; /** 2 = 48 tris, 3 = 108 */ detail?: number; /** number of chiselled flats */ cuts?: number; skip?: string[] }
/** One irregular stone filling a w×h×d box: rounded, lumpy, with a few chiselled flats. */
export function stone(w: number, h: number, d: number, o: StoneOpts = {}): Geo {
  const R = o.rng ?? DEF, n = Math.max(w, h, d) < detail.cast ? Math.min(o.detail ?? 2, detail.thin ? 1 : 2) : o.detail ?? 2, rd = o.round ?? 0.45, rg = o.rough ?? 0.08, g = new Geo(); const S: V3 = [w / 2, h / 2, d / 2], mn = Math.min(w, h, d) / 2;
  const cuts: [V3, number][] = []; for (let k = 0; k < (o.cuts ?? 4); k++) { const a = R.range(0, 6.283), y = R.range(-0.5, 0.9), c = Math.sqrt(1 - y * y); cuts.push([[Math.cos(a) * c, y, Math.sin(a) * c], R.range(0.72, 0.95)]); }
  const off: V3 = [R.range(0, 9), R.range(0, 9), R.range(0, 9)]; const sn = (x: number, y: number, z: number): number => Math.sin(x * 2.3 + off[0] + Math.sin(y * 1.9 + off[1])) * 0.5 + Math.sin(y * 2.7 + off[2] + Math.sin(z * 2.1 + off[0])) * 0.5 + Math.sin(z * 2.5 + off[1] + x) * 0.4;
  const shape = (x: number, y: number, z: number): V3 => {
    // rounded box: blend cube and sphere in normalised space
    const L = Math.hypot(x, y, z), p = Math.pow(Math.pow(Math.abs(x), 2.6) + Math.pow(Math.abs(y), 2.6) + Math.pow(Math.abs(z), 2.6), 1 / 2.6); const k = 1 + (1 / p - 1) * rd * 1.0; let X = x * k, Y = y * k, Z = z * k; void L;
    for (const [c, dd] of cuts) { const e = X * c[0] + Y * c[1] + Z * c[2] - dd * (1.15 + 0.35 * (1 - rd)); if (e > 0) { X -= c[0] * e; Y -= c[1] * e; Z -= c[2] * e; } }
    const q = 1 + rg * sn(x, y, z); return [X * S[0] * q, Y * S[1] * q, Z * S[2] * q];
  };
  const F: [string, V3, V3, V3][] = [['z', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['-z', [0, 0, -1], [-1, 0, 0], [0, 1, 0]], ['x', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['-x', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['y', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['-y', [0, -1, 0], [1, 0, 0], [0, 0, 1]]];
  const seen = new Map<string, number>(); const inner = 1 - Math.min(0.5, (0.35 + rd * 0.25) * mn / Math.max(...S) + 0.12); const gl = (k: number): number => { const t = (k / n) * 2 - 1; return n === 2 ? t : n === 3 ? (Math.abs(t) < 0.99 ? Math.sign(t) * inner : t) : t; };
  for (const [nm, c, u, v] of F) { if (o.skip?.includes(nm)) continue; const id: number[] = []; for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const s = gl(a), t = gl(b); const q: V3 = [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t, c[2] + u[2] * s + v[2] * t]; const key = q.map((e) => Math.round(e * 100)).join(); let vi = seen.get(key); if (vi === undefined) { const p = shape(...q); vi = g.v(...p, 0, 1, 0, ...p); seen.set(key, vi); } id.push(vi); }
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * (n + 1) + a; if ((a + b) % 2) g.quad(id[k], id[k + 1], id[k + n + 2], id[k + n + 1]); else { g.tri(id[k], id[k + 1], id[k + n + 1]); g.tri(id[k + 1], id[k + n + 2], id[k + n + 1]); } } }
  g.smooth(); for (let k = 0; k < g.n.length; k++) g.ln[k] = g.n[k]; return g;
}

/**
 * Wall stone: a flat, slightly crooked face with a broad sloping rim that catches light above and shade below, looking toward +Z; no back. 10–22 triangles.
 * Use it for masonry seen from one side, `stone()` for loose stones. `cut` 0 = squared … 1 = polygonal rubble.
 */
export function faceStone(w: number, h: number, d: number, o: { rng?: Rng; cut?: number; bevel?: number; bulge?: number } = {}): Geo {
  const R = o.rng ?? DEF, g = new Geo(), c = o.cut ?? 0.5, m = Math.min(w, h), bv = Math.min(o.bevel ?? 0.05, m * 0.24), P: V2[] = [];
  for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]] as V2[]) { const x = sx * (w / 2 - m * c * R.range(0, 0.07)), y = sy * (h / 2 - m * c * R.range(0, 0.07)); if (R.next() < 0.12 + c * 0.45) { const a = m * R.range(0.1, 0.18 + 0.26 * c), e = m * R.range(0.1, 0.18 + 0.26 * c) * Math.min(1.7, w / h); const A: V2 = [x, y - sy * a], B: V2 = [x - sx * e, y]; P.push(...(sx * sy < 0 ? [B, A] : [A, B])); } else P.push([x, y]); }
  const n = P.length, z = d / 2, zb = Math.max(-z, z - Math.max(0.13, bv * 2.4)), tilt = [R.range(-0.12, 0.12) * c, R.range(-0.12, 0.12) * c]; const zz = (x: number, y: number): number => z + x * tilt[0] * 0.5 + y * tilt[1] * 0.5, F: number[] = [], I: V2[] = [];
  for (let k = 0; k < n; k++) { const p = P[(k + n - 1) % n], q = P[k], r = P[(k + 1) % n]; const l1 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, l2 = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; let nx = (q[1] - p[1]) / l1 + (r[1] - q[1]) / l2, ny = -(q[0] - p[0]) / l1 - (r[0] - q[0]) / l2; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const k2 = bv * Math.min(1.5, 2 / l); I.push([q[0] - nx * k2, q[1] - ny * k2]); }
  I.forEach(([x, y]) => F.push(g.v(x, y, zz(x, y), 0, 0, 1, x, y, z, 0, 0, 1))); if (n === 4) g.face(); for (let k = 1; k < n - 1; k++) g.tri(F[0], F[k], F[k + 1]);
  for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = I[k], b = I[q], e = P[k], f = P[q], ex = f[0] - e[0], ey = f[1] - e[1], l = Math.hypot(ex, ey) || 1, nx = (ey / l) * 0.8, ny = (-ex / l) * 0.8, v = (p: V2, zc: number): number => g.v(p[0], p[1], zc, nx, ny, 0.6, p[0], p[1], zc, 0, 0, 1); g.quad(v(a, zz(...a)), v(e, zb), v(f, zb), v(b, zz(...b))); }
  return g;
}
