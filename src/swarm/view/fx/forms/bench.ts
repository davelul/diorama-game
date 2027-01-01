/**
 * The bench all solid things of the night are made on. Long things point +Z, flat ones lie in XZ, standing ones have their foot at y = 0.
 * A thing is seen at about 35 pixels a unit, from above: one clear outline, two or three tones, nothing thinner than .06, gold only as an edge.
 */
import * as THREE from 'three';
import { ShapeBuilder, type Look } from '@/view/fx/solids';
import { GLYPHS } from '@/view/hearth/crystal';

export type V2 = readonly [number, number];
export type V3 = [number, number, number];
export type Tri = readonly [V3, V3, V3];
export const TAU = Math.PI * 2, H = Math.PI / 2;

/** The batch of the tower game knows glow 0 or 1 per part. Here it is counted in tenths, and everything shines a little by itself: small things have to be seen in the darkest hour. */
export class Shape extends ShapeBuilder {
  constructor(private readonly least: number) { super(); }
  override add(g: THREE.BufferGeometry, look: Look, pos?: V3, rot?: V3, scale?: number | V3, flat?: boolean): this { super.add(g, { ...look, glow: Math.round(Math.max(this.least, look.glow ?? 0) * 10) }, pos, rot, scale, flat); g.dispose(); return this; }
  /** facets straight from their corners, seen from the side they run round counter-clockwise */
  face(list: readonly Tri[], look: Look, pos?: V3, rot?: V3, scale?: number | V3): this { return this.add(facets(list), look, pos, rot, scale); }
  /** the same, seen from both sides */
  leaf(list: readonly Tri[], look: Look, pos?: V3, rot?: V3, scale?: number | V3): this { return this.add(facets([...list, ...list.map(([a, b, c]): Tri => [a, c, b])]), look, pos, rot, scale); }
  /** facets in tones that take turns: what makes a stone look cut */
  cut(list: readonly Tri[], looks: readonly Look[], pos?: V3, rot?: V3, scale?: number | V3): this { looks.forEach((l, i) => { const own = list.filter((_, k) => k % looks.length === i); if (own.length) this.face(own, l, pos, rot, scale); }); return this; }
}
/** a shape of the tower game, counted the same way */
export function lend(b: ShapeBuilder, min: number): ShapeBuilder { const v = b.v; for (let i = 11; i < v.length; i += 12) { const g = Math.floor(v[i] / 10 + 0.001), t = v[i] - g * 10; v[i] = t + 10 * Math.round(Math.max(min, g) * 10); } return b; }
export const glow = (l: Look, g: number): Look => ({ ...l, glow: g });

// ------------------------------------------------------------------ geometry
const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
export function facets(list: readonly Tri[]): THREE.BufferGeometry { const p: number[] = []; for (const t of list) for (const q of t) p.push(...q); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
export const box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d);
/** foot at 0, r1 on top */
export const cyl = (r0: number, r1: number, h: number, n: number, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(0, h / 2, 0);
/** along +Z, r1 in front */
export const rod = (r0: number, r1: number, l: number, n: number, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r0, l, n, 1, open).rotateX(H);
export const ball = (r: number, a = 8, b = 6): THREE.BufferGeometry => new THREE.SphereGeometry(r, a, b);
export const ring = (r: number, t: number, a = 4, b = 12): THREE.BufferGeometry => new THREE.TorusGeometry(r, t, a, b);
export const lump = (r: number, d = 0): THREE.BufferGeometry => new THREE.IcosahedronGeometry(r, d);
export const lathe = (p: readonly V2[], n: number, from = 0, all = TAU): THREE.BufferGeometry => new THREE.LatheGeometry(p.map(([x, y]) => V(x, y)), n, from, all);
/** a plate cut from an outline in XY, `th` thick about z = 0 */
export const slab = (pts: readonly V2[], th: number, bevel = 0): THREE.BufferGeometry => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => V(x, y))), { depth: th - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -th / 2 + bevel);
/** a bar whose outline in YZ is an octagon, lying along X: the plainest block that does not look like a box */
export const bar = (w: number, h: number, d: number, c = 0.28): THREE.BufferGeometry => { const y = h / 2, z = d / 2, k = Math.min(h, d) * c; return slab([[-z + k, -y], [z - k, -y], [z, -y + k], [z, y - k], [z - k, y], [-z + k, y], [-z, y - k], [-z, -y + k]], w).rotateY(-H); };

// ------------------------------------------------------------------ things that come back
/** A star in the XY plane, its face to +Z: `n` points of length r (and r2, taking turns), `waist` how deep it is cut, `th` half as thick as it is in the middle. 4 n facets, light and dark taking turns. */
export function star(n: number, r: number, waist: number, th: number, r2 = r, turn = 0): Tri[] {
  const P = (i: number): V3 => { const a = (i / (2 * n)) * TAU + turn, q = i % 2 ? waist : (i / 2) % 2 ? r2 : r; return [Math.sin(a) * q, Math.cos(a) * q, 0]; }, o: Tri[] = [];
  for (let i = 0; i < 2 * n; i++) o.push([[0, 0, th], P(i + 1), P(i)]); for (let i = 0; i < 2 * n; i++) o.push([[0, 0, -th], P(i), P(i + 1)]); return o;
}
/** A cut stone: point up, point down, a belt between them. Foot of nothing: its belt lies at y = 0 … belt. `flat` squeezes it in Z. */
export function gem(n: number, r: number, up: number, down: number, belt = 0, flat = 1, lean = 0): Tri[] {
  const P = (y: number, i: number, k = 1): V3 => { const a = ((i + 0.5) / n) * TAU; return [Math.sin(a) * r * k, y, Math.cos(a) * r * k * flat]; }, o: Tri[] = [];
  for (let i = 0; i < n; i++) { o.push([P(belt, i), P(belt, i + 1), [lean, belt + up, 0]]); if (belt > 0) o.push([P(0, i, 0.84), P(0, i + 1, 0.84), P(belt, i + 1)], [P(0, i, 0.84), P(belt, i + 1), P(belt, i)]); if (down > 0) o.push([P(0, i + 1, belt > 0 ? 0.84 : 1), P(0, i, belt > 0 ? 0.84 : 1), [0, -down, 0]]); }
  return o;
}
/** rings of corners joined to a skin, each ring [centre, half width, half height]; n-sided, square to +Z (or the way `aim` turns it). An empty ring (0, 0) is a point. */
export function hull(rings: readonly (readonly [V3, number, number])[], n = 4, turn = 0.5): Tri[] {
  const P = (k: number, i: number): V3 => { const [c, w, h] = rings[k], a = ((i + turn) / n) * TAU; return [c[0] + Math.sin(a) * w, c[1] + Math.cos(a) * h, c[2]]; }, o: Tri[] = [], none = (k: number): boolean => rings[k][1] < 1e-4 && rings[k][2] < 1e-4;
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const a = P(k, i), c = P(k + 1, i + 1); if (!none(k)) o.push([a, c, P(k, i + 1)]); if (!none(k + 1)) o.push([a, P(k + 1, i), c]); }
  return o;
}
/** quads along a path: corners given by `f(u 0..1, side -1 or 1)` */
export function band(m: number, f: (u: number, s: number) => V3): Tri[] { const o: Tri[] = []; for (let i = 0; i < m; i++) { const a = f(i / m, -1), b = f(i / m, 1), c = f((i + 1) / m, 1), d = f((i + 1) / m, -1); o.push([a, b, c], [a, c, d]); } return o; }
/** A sign of the star script, as strokes of width w. `at` puts a point of its flat box (about .7 × 1 times size) onto the thing. */
export function sign(i: number, size: number, w: number, at: (x: number, y: number) => V3): Tri[] {
  const o: Tri[] = []; for (const l of GLYPHS[i % GLYPHS.length]) for (let k = 0; k + 1 < l.length; k++) { const [ax, ay] = l[k], [bx, by] = l[k + 1], d = Math.hypot(bx - ax, by - ay) || 1, ux = ((bx - ax) / d) * w * 0.5, uy = ((by - ay) / d) * w * 0.5, A = [ax * size - ux, ay * size - uy], B = [bx * size + ux, by * size + uy]; const a = at(A[0] - uy, A[1] + ux), b = at(A[0] + uy, A[1] - ux), c = at(B[0] + uy, B[1] - ux), e = at(B[0] - uy, B[1] + ux); o.push([a, b, c], [a, c, e]); }
  return o;
}
/** a sickle lying in XZ, open toward +Z: outline radius R, thickest `th` at the back, reaching `A` radians to each side; a ridge `y` high runs along it. Returns the two slopes above and the one below. */
export function sickle(R: number, th: number, A: number, y: number, n: number): { edge: Tri[]; body: Tri[]; under: Tri[] } {
  const at = (u: number, k: number, h: number): V3 => { const a = (u * 2 - 1) * A, t = th * Math.pow(Math.max(0, Math.cos(((u * 2 - 1) * Math.PI) / 2)), 0.75), q = R - t * k; return [Math.sin(a) * q, h * (k > 0 && k < 1 ? t / th : 0), -Math.cos(a) * q]; };
  return { edge: band(n, (u, s) => at(u, s < 0 ? 0 : 0.42, y)), body: band(n, (u, s) => at(u, s < 0 ? 0.42 : 1, y)), under: band(n, (u, s) => at(u, s < 0 ? 1 : 0, 0)) };
}

// ------------------------------------------------------------------ materials
export const GOLD: Look = { color: '#e9b64e', rough: 0.3, metal: 0.5, glow: 0.3 }, GOLD_LIGHT: Look = { color: '#ffe6a0', rough: 0.3, metal: 0.3, glow: 0.5 }, GOLD_DEEP: Look = { color: '#b9783a', rough: 0.4, metal: 0.4 },
  WOOD: Look = { color: '#7a4b34', rough: 0.8 }, WOOD_PALE: Look = { color: '#c98f58', rough: 0.8 }, WOOD_DARK: Look = { color: '#4a2f33', rough: 0.8 }, IRON: Look = { color: '#343a5a', rough: 0.5, metal: 0.3 }, INK: Look = { color: '#1d1a3c', rough: 0.4 },
  STONE: Look = { color: '#c9cadf', rough: 0.95 }, STONE_DEEP: Look = { color: '#8f93b2', rough: 0.95 }, STONE_LIGHT: Look = { color: '#f1edf4', rough: 0.95 }, INLAY: Look = { color: '#31408c', rough: 0.6, glow: 0.3 }, MOSS: Look = { color: '#7fa83c', rough: 0.95 }, MOSS_DEEP: Look = { color: '#4f7f38', rough: 0.95 };
/** how to turn something that looks along +Z so that it looks along `d` */
export function outward(d: V3): V3 { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d).normalize())); return [e.x, e.y, e.z]; }
/** A horn: a tube along a path in the YZ plane, thick `w` to the sides and `h` across, `n`-sided. The last point may have no thickness. */
export function horn(path: readonly (readonly [number, number, number, number])[], n = 5): Tri[] {
  const P = (k: number, i: number): V3 => { const [z, y, w, h] = path[k], a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, t = ((i + 0.5) / n) * TAU; return [Math.sin(t) * w, y + ny * Math.cos(t) * h, z + nz * Math.cos(t) * h]; }, o: Tri[] = [];
  for (let k = 0; k + 1 < path.length; k++) for (let i = 0; i < n; i++) { const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i); if (path[k][2] > 1e-4) o.push([a, c, b]); if (path[k + 1][2] > 1e-4) o.push([a, d, c]); }
  return o;
}
