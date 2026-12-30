/**
 * The modelling language of the anime figures: few, big, clean surfaces with analytic normals, so that the cel edge runs smoothly over them.
 *   loft   a body of revolution that is not round: stacked rings with their own width, front and back depth
 *   lock   one lock of hair: a tapered, curved blade with a soft ridge
 *   sheet  anything thin with two sides: capes, hoods, ribbons, coat tails, petals
 * Counts follow LOD.k, so the same description also gives the coarse copy for shadows and afterimages.
 */
import * as THREE from 'three';

/** Global coarseness while a low-detail copy of a figure is being built (1 = as authored). */
export const LOD = { k: 1 };
export type P3 = readonly [number, number, number];
const n_ = (n: number, lo: number): number => (LOD.k === 1 ? n : Math.max(Math.min(n, lo), Math.round(n / LOD.k)));
const { sin, cos, abs, sign, pow, sqrt, PI, min, max } = Math;

export function geo(P: number[], N: number[], U: number[], I: number[]): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

/** Grid of a parametric surface with numeric normals. `flip` turns the outside around, `pole`: the first / last row shrinks to a point. */
function grid(f: (u: number, v: number, o: THREE.Vector3) => void, nu: number, nv: number, o: { flip?: boolean; pole?: [boolean, boolean] } = {}): { P: number[]; N: number[]; U: number[]; I: number[] } {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e = 1e-3, sg = o.flip ? -1 : 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv; f(u, v, p); P.push(p.x, p.y, p.z); U.push(u, v);
    // at a pole the ring has no width: look a little further in
    const vv = o.pole?.[0] && v < 0.004 ? 0.004 : o.pole?.[1] && v > 0.996 ? 0.996 : v; f(u - e, vv, a); f(u + e, vv, b); b.sub(a); f(u, max(0, vv - e), c); f(u, min(1, vv + e), d); d.sub(c); b.cross(d); if (b.lengthSq() < 1e-16) b.set(0, 1, 0); b.normalize().multiplyScalar(sg); N.push(b.x, b.y, b.z);
  }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * w + i; if (sg > 0) I.push(q, q + 1, q + w + 1, q, q + w + 1, q + w); else I.push(q, q + w + 1, q + 1, q, q + w, q + w + 1); }
  return { P, N, U, I };
}
const cr = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** One ring: height, half width, depth to the front, to the back, centre offset, squareness (2 = ellipse, 4 = nearly a box) */
export interface Ring { y: number; w: number; f?: number; b?: number; x?: number; z?: number; e?: number; /** corner: the profile breaks here instead of curving */ k?: boolean }
type RK = 'w' | 'f' | 'b' | 'x' | 'z' | 'e' | 'y';
export interface LoftOpts { seg?: number; sub?: number; /** close with a flat lid */ top?: boolean; bot?: boolean; /** show the inside too: wall thickness (skirts, sleeves, boots) */ wall?: number; /** last say about every point: (point, angle, 0..1 from the lowest ring to the highest) */ warp?: (p: THREE.Vector3, a: number, v: number) => void }
/** Stacked rings; u runs around (0 = back, 0.5 = front), v from the lowest ring to the highest. */
export function loft(rings: Ring[], o: LoftOpts = {}): THREE.BufferGeometry {
  if (rings[0].y > rings[rings.length - 1].y) rings = [...rings].reverse();
  const n = rings.length - 1, F = (r: Ring, k: RK): number => (k === 'f' ? r.f ?? r.w : k === 'b' ? r.b ?? r.f ?? r.w : k === 'e' ? r.e ?? 2 : r[k] ?? 0);
  const at = (k: RK, v: number): number => { const q = min(n - 1e-6, max(0, v * n)), i = Math.floor(q), t = q - i, B = rings[i], C = rings[i + 1], b = F(B, k), c = F(C, k); if (k === 'y') return b + (c - b) * t; const a = B.k || i === 0 ? 2 * b - c : F(rings[i - 1], k), d = C.k || i + 2 > n ? 2 * c - b : F(rings[i + 2], k); return cr(a, b, c, d, t); };
  const pt = (u: number, v: number, p: THREE.Vector3): void => { const a = u * PI * 2 + PI, s = sin(a), c = cos(a), e = 2 / max(1.2, at('e', v)), w = max(0, at('w', v)), dz = max(0, c > 0 ? at('f', v) : at('b', v)); p.set(at('x', v) + sign(s) * pow(abs(s), e) * w, at('y', v), at('z', v) + sign(c) * pow(abs(c), e) * dz); o.warp?.(p, a, v); };
  const seg = n_(o.seg ?? 16, 6), sub = n_(o.sub ?? 2, 1), nv = n * sub, p0 = F(rings[0], 'w') < 1e-4, p1 = F(rings[n], 'w') < 1e-4;
  const { P, N, U, I } = grid(pt, seg, nv, { pole: [p0, p1] });
  const lid = (v: number, up: number): void => { const b = P.length / 3, c = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < seg; i++) { pt(i / seg, v, q); c.addScaledVector(q, 1 / seg); } P.push(c.x, c.y, c.z); N.push(0, up, 0); U.push(0.5, v); for (let i = 0; i <= seg; i++) { pt(i / seg, v, q); P.push(q.x, q.y, q.z); N.push(0, up, 0); U.push(i / seg, v); } for (let i = 0; i < seg; i++) if (up > 0) I.push(b, b + 1 + i, b + 2 + i); else I.push(b, b + 2 + i, b + 1 + i); };
  if (o.bot && !p0) lid(0, -1); if (o.top && !p1) lid(1, 1);
  if (o.wall && LOD.k < 2) {
    const t = o.wall, b = P.length / 3, m = (seg + 1) * (nv + 1), i0 = seg * nv * 6; for (let i = 0; i < m; i++) { P.push(P[i * 3] - N[i * 3] * t, P[i * 3 + 1] - N[i * 3 + 1] * t, P[i * 3 + 2] - N[i * 3 + 2] * t); N.push(-N[i * 3], -N[i * 3 + 1], -N[i * 3 + 2]); U.push(U[i * 2], U[i * 2 + 1]); } for (let i = 0; i < i0; i += 3) I.push(I[i] + b, I[i + 2] + b, I[i + 1] + b);
    for (const e of [p0 || o.bot ? -1 : 0, p1 || o.top ? -1 : nv]) if (e >= 0) for (let i = 0; i < seg; i++) { const q = e * (seg + 1) + i; if (e === 0) I.push(q, q + b, q + 1, q + 1, q + b, q + b + 1); else I.push(q, q + 1, q + b, q + 1, q + b + 1, q + b); } // the rim
  }
  return geo(P, N, U, I);
}

export interface LockOpts { /** half width at its broadest */ w: number; /** thickness of the outer ridge as a share of w */ th?: number; /** width at the root, and where it is broadest (0..1) */ root?: number; belly?: number; /** how blunt the end is: 0 = needle, 1 = cut off straight */ blunt?: number; /** which way is out: away from a point inside the head */ from?: P3; /** or a fixed direction */ up?: P3; steps?: number; seg?: number; /** roll around its own axis along the way */ twist?: number }
/** One lock of hair from the root pts[0] to the tip. u across (−1..1 on the outside), v along. */
export function lock(pts: P3[], o: LockOpts): THREE.BufferGeometry {
  const steps = n_(o.steps ?? 7, 4), seg = n_(o.seg ?? 6, 4), th = o.th ?? 0.45, root = o.root ?? 0.7, belly = o.belly ?? 0.35, bl = o.blunt ?? 0, c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const from = o.from ? new THREE.Vector3(...o.from) : null, up = o.up ? new THREE.Vector3(...o.up).normalize() : null, C = new THREE.Vector3(), T = new THREE.Vector3(), O = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Vector3();
  const wd = (t: number): number => { const q = t < belly ? root + (1 - root) * sin((t / belly) * PI * 0.5) : pow(max(0, 1 - pow((t - belly) / (1 - belly), 1.7)), 0.85); return o.w * max(q, t > belly ? bl : 0); };
  const pt = (u: number, v: number, p: THREE.Vector3): void => {
    v = min(1, max(0, v)); c.getPoint(v, C); c.getTangent(v, T); if (from) O.copy(C).sub(from); else if (up) O.copy(up); else O.set(0, 0, 1); O.addScaledVector(T, -O.dot(T)).normalize(); S.crossVectors(T, O).normalize(); if (o.twist) { const a = o.twist * v, x = cos(a), y = sin(a); Q.copy(S); S.multiplyScalar(x).addScaledVector(O, y); O.multiplyScalar(x).addScaledVector(Q, -y); }
    const a = u * PI * 2, w = max(1e-4, wd(v)), y = sin(a); p.copy(C).addScaledVector(S, cos(a) * w).addScaledVector(O, (y > 0 ? y : y * 0.3) * w * th);
  };
  const { P, N, U, I } = grid(pt, seg, steps, { flip: true, pole: [false, bl < 0.02] }); for (let i = 0; i < U.length; i += 2) U[i] = cos(U[i] * PI * 2);
  if (bl >= 0.02) { const b = P.length / 3, w = seg + 1, q = steps * w; c.getPoint(1, C); c.getTangent(1, T); P.push(C.x, C.y, C.z); N.push(T.x, T.y, T.z); U.push(0, 1); for (let i = 0; i <= seg; i++) { P.push(P[(q + i) * 3], P[(q + i) * 3 + 1], P[(q + i) * 3 + 2]); N.push(T.x, T.y, T.z); U.push(U[(q + i) * 2], 1); } for (let i = 0; i < seg; i++) I.push(b, b + 2 + i, b + 1 + i); }
  return geo(P, N, U, I);
}

export interface SheetOpts { thick?: number; /** leave the back out */ single?: boolean; flip?: boolean }
/** A thin thing. f(u, v): u across 0..1, v along 0..1. The front is the side from which u runs to the right while v runs down. */
export function sheet(f: (u: number, v: number, o: THREE.Vector3) => void, nu: number, nv: number, o: SheetOpts = {}): THREE.BufferGeometry {
  nu = n_(nu, 1); nv = n_(nv, 3); const t = (o.thick ?? 0.012) / 2, { P, N, U, I } = grid(f, nu, nv, { flip: !o.flip }), m = P.length / 3, w = nu + 1, i0 = I.length, Q = P.slice();
  for (let i = 0; i < m * 3; i++) P[i] += N[i] * t; if (o.single) return geo(P, N, U, I);
  for (let i = 0; i < m; i++) { P.push(Q[i * 3] - N[i * 3] * t, Q[i * 3 + 1] - N[i * 3 + 1] * t, Q[i * 3 + 2] - N[i * 3 + 2] * t); N.push(-N[i * 3], -N[i * 3 + 1], -N[i * 3 + 2]); U.push(U[i * 2], U[i * 2 + 1]); }
  for (let i = 0; i < i0; i += 3) I.push(I[i] + m, I[i + 2] + m, I[i + 1] + m);
  if (t > 0.002 && LOD.k < 2) { // rim with its own normals, so that the edge draws a clean line
    const loop: number[] = []; for (let j = 0; j < nv; j++) loop.push(j * w); for (let i = 0; i < nu; i++) loop.push(nv * w + i); for (let j = nv; j > 0; j--) loop.push(j * w + nu); for (let i = nu; i > 0; i--) loop.push(i);
    const b = P.length / 3, L = loop.length, E = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), G = new THREE.Vector3();
    for (let k = 0; k < L; k++) { const q = loop[k], a = loop[(k + L - 1) % L], d = loop[(k + 1) % L]; A.fromArray(Q, a * 3); D.fromArray(Q, d * 3).sub(A); G.fromArray(N, q * 3); E.crossVectors(D, G).normalize(); /* away from the middle of the sheet */ const i = q % w, j = Math.floor(q / w), c = ((j < nv / 2 ? j + 1 : j - 1) * w + (i < nu / 2 ? i + (nu > 1 ? 1 : nu) : i - (nu > 1 ? 1 : nu))) * 3; A.fromArray(Q, q * 3).sub(D.fromArray(Q, c)); if (E.dot(A) < 0) E.negate(); for (const s of [0, m]) { P.push(P[(q + s) * 3], P[(q + s) * 3 + 1], P[(q + s) * 3 + 2]); N.push(E.x, E.y, E.z); U.push(U[q * 2], U[q * 2 + 1]); } }
    for (let i = 0; i < L; i++) { const a = b + i * 2, d = b + ((i + 1) % L) * 2; A.fromArray(P, a * 3); D.fromArray(P, d * 3).sub(A); G.fromArray(P, (a + 1) * 3).sub(A); E.crossVectors(D, G); if (E.x * N[a * 3] + E.y * N[a * 3 + 1] + E.z * N[a * 3 + 2] > 0) I.push(a, d, a + 1, d, d + 1, a + 1); else I.push(a, a + 1, d, d, a + 1, d + 1); }
  }
  return geo(P, N, U, I);
}
/** Smooth curve through points as a function 0..1. */
export function path(pts: P3[]): (t: number, o: THREE.Vector3) => THREE.Vector3 { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return (t, o) => c.getPoint(min(1, max(0, t)), o); }
export { n_ as lodCount };
