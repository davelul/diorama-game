/**
 * Batch — pour hundreds of little parts in, get a handful of draw calls out.
 *
 *   const b = new Batch({ seed: 'cabin', ground: def.height });
 *   b.at([4, 0, -3], 0.4, () => { b.add(box(2, 1, 1), 'wood.paint', { at: [0, 0.5, 0], color: '#a33' }); fence(b, …); });
 *   const built = b.build(); group.add(built.group); built.install(engine);   // lights
 *   // each frame: built.update(dt, t, night)
 *
 * All opaque surfaces end up in ONE mesh; cloth, windows and glass get one each. Ambient occlusion is baked per vertex on build().
 */
import * as THREE from 'three';
import { Rng } from '@/core/rng';
import { detail } from '@/core/detail';
import type { Engine } from '@/render/engine';
import type { LogicalLight } from '@/render/lights';
import { FACE, Geo, LIP, type V3 } from './geo/core';
import { EDGE_MAX, SURFACES, kitDepthMaterial, kitMaterial, surfaceId, toPalette, topId, variantLayer, type SurfaceDef, type SurfaceName, type TopKind, type Variant } from './materials';
import { bakeAO } from './ao';

export interface LightAnchor { x: number; y: number; z: number; color: string; intensity: number; radius: number; night: number; flicker: number; priority: number }
export interface PartOpts {
  at?: V3;
  /** [rx, ry, rz] radians applied Y·X·Z, or just a yaw */
  rot?: V3 | number;
  scale?: number | V3;
  /** full matrix instead of at/rot/scale */
  m?: THREE.Matrix4;
  /** tint; default = the surface's own colour */
  color?: THREE.ColorRepresentation;
  /** random lightness/warmth per part, 0..1. Default batch.jitter (0.07) */
  jitter?: number;
  /** more (+) or less (−) wear than the surface default, −1..1 */
  wear?: number;
  /** dusting on up-facing faces; default follows the world (setWorldTop). 'none' keeps it clean */
  top?: TopKind; topAmount?: number;
  /** texture size multiplier: 0.5 = twice as fine */
  tex?: number;
  /** keep texture space un-shifted (parts that must line up with each other) */
  aligned?: boolean;
  /** which bucket; default 'solid' ('sheet' if the geometry has sway data) */
  bucket?: Variant;
  /** for windows/glass: raw aSurf override */
  data?: [number, number, number, number]; // glass: [0, 1, 0, density 0..255] (1 = take the tint from color); window: see window()
}
export interface BatchOpts {
  seed?: string | number;
  /** ground height for contact AO, in the batch's own space. Default flat y=0; null = floating */
  ground?: ((x: number, z: number) => number) | null;
  jitter?: number;
  /** strength of baked ambient occlusion, 0..1 */
  ao?: number;
  castShadow?: boolean; receiveShadow?: boolean;
  /** 0..1 how much these things print into the contact shade of the ground: thin poles 0.3, whole things 1 */
  contact?: number;
}
export type NodeAnim = (o: THREE.Group, t: number, dt: number, night: number) => void;
export interface Built {
  group: THREE.Group;
  /** pivot groups made with batch.node(name) */
  nodes: Record<string, THREE.Group>;
  /** points of interest: b.anchor('smoke', …) → [[x,y,z], …] in the batch's space */
  anchors: Record<string, V3[]>;
  lights: LightAnchor[];
  tris: number;
  /** drives node animations; call every frame */
  update(dt: number, t: number, night?: number): void;
  /** register the lights with the engine (pass the matrix of the parent if the group is not at the origin) */
  install(engine: Engine, parent?: THREE.Matrix4): LogicalLight[];
  dispose(): void;
}

class Bucket {
  pos = new Float32Array(3072); nrm = new Int16Array(4096); loc = new Float32Array(3072); ln = new Int8Array(4096); col = new Uint8Array(4096); srf = new Uint8Array(4096); edge = new Uint16Array(4096); idx = new Uint32Array(8192); sway: Float32Array | null = null; n = 0; k = 0;
  /** index ranges [from, to) of parts too small to cast a shadow */ small: number[] = [];
  constructor(readonly variant: Variant) { if (variant === 'sheet' || variant === 'cut') this.sway = new Float32Array(4096); }
  reserve(v: number, i: number): void {
    const gr = <T extends Float32Array | Int16Array | Int8Array | Uint8Array | Uint16Array | Uint32Array>(a: T, need: number): T => { if (a.length >= need) return a; const b = new (a.constructor as new (n: number) => T)(Math.max(need, a.length * 2)); b.set(a as never); return b; };
    const N = this.n + v; if (N * 3 > this.pos.length) { this.pos = gr(this.pos, N * 3); this.loc = gr(this.loc, N * 3); this.nrm = gr(this.nrm, N * 4); this.ln = gr(this.ln, N * 4); this.col = gr(this.col, N * 4); this.srf = gr(this.srf, N * 4); this.edge = gr(this.edge, N * 4); if (this.sway) this.sway = gr(this.sway, N * 4); } this.idx = gr(this.idx, this.k + i);
  }
  /** Puts the small parts last, so that the shadow map can stop before them. Returns the number of indices that cast. */
  order(): number {
    const S = this.small; if (!S.length) return this.k; const A = this.idx, B = new Uint32Array(this.k); let k = 0, at = 0; for (let i = 0; i < S.length; i += 2) { B.set(A.subarray(at, S[i]), k); k += S[i] - at; at = S[i + 1]; } B.set(A.subarray(at, this.k), k); k += this.k - at;
    const cast = k; for (let i = 0; i < S.length; i += 2) { B.set(A.subarray(S[i], S[i + 1]), k); k += S[i + 1] - S[i]; } this.idx = B; this.small = []; return cast;
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.n; g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.slice(0, n * 4), 4, true)); g.setAttribute('aLoc', new THREE.BufferAttribute(this.loc.slice(0, n * 3), 3)); g.setAttribute('aLN', new THREE.BufferAttribute(this.ln.slice(0, n * 4), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('aSurf', new THREE.BufferAttribute(this.srf.slice(0, n * 4), 4, false)); g.setAttribute('aEdge', new THREE.BufferAttribute(this.edge.slice(0, n * 4), 4, true)); if (this.sway) g.setAttribute('aSway', new THREE.BufferAttribute(this.sway.slice(0, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.k)) : this.idx.slice(0, this.k), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _t = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3();
/** longest and middle side of a part as it is placed */
function sizes(g: Geo, m: THREE.Matrix4, grow: number, out: [number, number]): [number, number] {
  const p = g.p, e = m.elements; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const a = (x1 - x0) * Math.hypot(e[0], e[1], e[2]) * grow, b = (y1 - y0) * Math.hypot(e[4], e[5], e[6]) * grow, c = (z1 - z0) * Math.hypot(e[8], e[9], e[10]) * grow, hi = Math.max(a, b, c), lo = Math.min(a, b, c); out[0] = hi; out[1] = a + b + c - hi - lo; return out;
}
const _z: [number, number] = [0, 0]; const flat0 = (): number => 0;
/**
 * Distances from the four corners of a flat face (vertices n … n+3) to its edges, sorted by how a painter treats them: the upper edge gets a light stroke, the lower one a dark one,
 * the sides a hint of light. On floors and table tops the near edge (+z) is the light one. With a lip (shingles) the light runs along the foot and one side is dark: the joint to the neighbour, drawn, since a real gap that narrow would flicker. Linear over the face, so the stroke is equally wide everywhere.
 */
function edges(pos: Float32Array, nrm: Int16Array, out: Uint16Array, n: number, lip: boolean): void {
  const a = n * 3, cx = (pos[a] + pos[a + 3] + pos[a + 6] + pos[a + 9]) / 4, cy = (pos[a + 1] + pos[a + 4] + pos[a + 7] + pos[a + 10]) / 4, cz = (pos[a + 2] + pos[a + 5] + pos[a + 8] + pos[a + 11]) / 4; const ny = nrm[n * 4 + 1] / 32767, steep = Math.sqrt(Math.max(0, 1 - ny * ny)), lies = steep < 0.35; let sides = 0;
  for (let k = 0; k < 4; k++) {
    const p = a + k * 3, q = a + ((k + 1) % 4) * 3; let dx = pos[q] - pos[p], dy = pos[q + 1] - pos[p + 1], dz = pos[q + 2] - pos[p + 2]; const l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-4) continue; dx /= l; dy /= l; dz /= l;
    // outward = from the middle of the face to the nearest point of the edge's line
    const mx = pos[p] - cx, my = pos[p + 1] - cy, mz = pos[p + 2] - cz, t = mx * dx + my * dy + mz * dz, ox = mx - dx * t, oy = my - dy * t, oz = mz - dz * t, ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1; let u = lies ? (ny > 0 ? oz / ol : 0) : oy / ol / steep; if (lip) { u = -u; if (u < -0.6) continue; }
    if (lies && (ny < 0 || u < -0.6)) continue; const slot = u > 0.6 ? 0 : u < -0.6 ? 1 : lip ? 1 + (sides++ & 1) : 2 + (sides++ & 1);
    for (let j = 0; j < 4; j++) { const o = (n + j) * 4 + slot; let d = 0; if (j !== k && j !== (k + 1) % 4) { const r = a + j * 3, x = pos[r] - pos[p], y = pos[r + 1] - pos[p + 1], z = pos[r + 2] - pos[p + 2], h = x * dx + y * dy + z * dz; d = Math.sqrt(Math.max(0, x * x + y * y + z * z - h * h)); } const v = Math.min(65535, (d / EDGE_MAX) * 65535) | 0; if (v < out[o] || out[o] === 65535) out[o] = v; }
  }
}
/** at/rot/scale → matrix */
export function xform(at: V3 = [0, 0, 0], rot: V3 | number = 0, scale: number | V3 = 1, out = new THREE.Matrix4()): THREE.Matrix4 { if (typeof rot === 'number') _e.set(0, rot, 0, 'YXZ'); else _e.set(rot[0], rot[1], rot[2], 'YXZ'); if (typeof scale === 'number') _s.setScalar(scale); else _s.set(...scale); return out.compose(_t.set(...at), _q.setFromEuler(_e), _s); }

export class Batch {
  readonly rng: Rng; jitter: number; /** largest scale this batch is going to be placed with (instances) */ private grow = 1;
  private buckets = new Map<Variant, Bucket>(); private stack: THREE.Matrix4[] = []; private cur = new THREE.Matrix4();
  private kids: { name: string; b: Batch; m: THREE.Matrix4; anim?: NodeAnim }[] = []; private inst: { b: Batch; ms: THREE.Matrix4[] }[] = [];
  private lightList: LightAnchor[] = []; private anchorMap: Record<string, V3[]> = {};
  /** default dusting for everything added from now on (per-part options win) */
  top: TopKind | null = null; topAmount = 0.7;

  constructor(readonly opts: BatchOpts = {}) { this.rng = new Rng(opts.seed ?? 'batch'); this.jitter = opts.jitter ?? 0.07; }

  /** current transform (batch space) */
  get matrix(): THREE.Matrix4 { return this.cur.clone(); }
  /** Work inside a moved/rotated frame: `b.at([x,y,z], yaw, () => {...})`. Nestable. */
  at(pos: V3, rot: V3 | number, fn: () => void): this; at(pos: V3, fn: () => void): this;
  at(pos: V3, rot: V3 | number | (() => void), fn?: () => void): this { const f = typeof rot === 'function' ? rot : fn!; return this.within(xform(pos, typeof rot === 'function' ? 0 : rot), f); }
  within(m: THREE.Matrix4, fn: () => void): this { this.stack.push(this.cur); this.cur = this.cur.clone().multiply(m); try { fn(); } finally { this.cur = this.stack.pop()!; } return this; }
  /** local → batch-space point */
  point(p: V3): V3 { return new THREE.Vector3(...p).applyMatrix4(this.cur).toArray() as V3; }

  /** Add a part. `surface` is a preset name, or [name, overrides] for a derived one (use sparingly: ≤ 200 distinct). */
  add(g: Geo, surface: SurfaceName | (string & {}) | [string, Partial<SurfaceDef>], o: PartOpts = {}): this {
    const variant: Variant = o.bucket ?? (g.sway ? 'sheet' : 'solid'); let bk = this.buckets.get(variant); if (!bk) this.buckets.set(variant, (bk = new Bucket(variant)));
    if (o.bucket === 'glass' && !o.data) o = { ...o, data: [0, 1, 0, 70] };
    const name = typeof surface === 'string' ? surface : surface[0]; const sid = o.data ? 0 : typeof surface === 'string' ? surfaceId(surface) : surfaceId(...surface); const def = SURFACES[name];
    const m = o.m || o.at || o.rot !== undefined || o.scale !== undefined ? this.cur.clone().multiply(o.m ?? xform(o.at, o.rot, o.scale)) : this.cur; const e = m.elements, R = this.rng;
    _c.set(o.color ?? (typeof surface === 'string' ? undefined : surface[1].color) ?? def?.color ?? '#ffffff'); toPalette(_c); const j = o.jitter ?? this.jitter, v = 1 + (R.next() * 2 - 1) * j * 1.6, w = (R.next() * 2 - 1) * j * 0.5; const cr = _c.r * v * (1 + w), cg = _c.g * v, cb = _c.b * v * (1 - w);
    const N = g.verts, I = g.i.length; bk.reserve(N, I); const n0 = bk.n; const det = m.determinant(); _nm.getNormalMatrix(m); const a = _nm.elements;
    const k = 1 / (o.tex ?? 1), ox = o.aligned ? 0 : R.next() * 6, oy = o.aligned ? 0 : R.next() * 6, oz = o.aligned ? 0 : R.next() * 6; const big = detail.cast > 0 ? sizes(g, m, this.grow, _z) : null; if (big && big[0] < detail.speck) return this; if (big && (big[0] < detail.cast || big[1] < detail.thread)) bk.small.push(bk.k, bk.k + I); const wear = Math.max(-127, Math.min(127, Math.round((o.wear ?? 0) * 127)));
    const tk = o.top ?? this.top, tid = tk ? topId(tk) : 0, ta = Math.round(Math.min(1, o.topAmount ?? this.topAmount) * 255); const { p, n, l, ln, c, sway } = g; const q = (x: number): number => { const s = Math.sqrt(x < 0 ? 0 : x > 1 ? 1 : x) * 255 + 0.5; return s < 1 ? 1 : s | 0; };
    // the painted gradient of the whole building: cooler and deeper toward the ground, warmer and lighter up. Lamps and panes keep their colour
    const gnd = this.opts.ground === undefined ? flat0 : this.opts.ground, grade = gnd && !o.data && !def?.emissive ? gnd : null; bk.edge.fill(65535, n0 * 4, (n0 + N) * 4);
    for (let i = 0; i < N; i++) {
      const s = i * 3, d = (n0 + i) * 3, f = (n0 + i) * 4; const x = p[s], y = p[s + 1], z = p[s + 2]; bk.pos[d] = e[0] * x + e[4] * y + e[8] * z + e[12]; bk.pos[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; bk.pos[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = n[s], ny = n[s + 1], nz = n[s + 2]; let X = a[0] * nx + a[3] * ny + a[6] * nz, Y = a[1] * nx + a[4] * ny + a[7] * nz, Z = a[2] * nx + a[5] * ny + a[8] * nz; const L = 32767 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); X *= L; Y *= L; Z *= L; bk.nrm[f] = X; bk.nrm[f + 1] = Y; bk.nrm[f + 2] = Z;
      const md = g.m[i] & 7; if (o.data) { bk.loc[d] = l[s]; bk.loc[d + 1] = l[s + 1]; bk.loc[d + 2] = l[s + 2]; } else { bk.loc[d] = l[s] * k + ox; bk.loc[d + 1] = l[s + 1] * k + (md === 3 ? 0 : oy); bk.loc[d + 2] = l[s + 2] * k + (md === 3 ? 0 : oz); }
      bk.ln[f] = ln[s] * 127; bk.ln[f + 1] = ln[s + 1] * 127; bk.ln[f + 2] = ln[s + 2] * 127; bk.ln[f + 3] = wear;
      let kr = cr, kg = cg, kb = cb; if (c) { kr *= c[s]; kg *= c[s + 1]; kb *= c[s + 2]; } if (grade) { const h = bk.pos[d + 1] - grade(bk.pos[d], bk.pos[d + 2]), u = h > 0 ? Math.exp(h * -0.42) : 1; kr *= 1.075 - 0.235 * u; kg *= 1.045 - 0.185 * u; kb *= 0.985 - 0.045 * u; }
      bk.col[f] = q(kr); bk.col[f + 1] = q(kg); bk.col[f + 2] = q(kb); bk.col[f + 3] = 255;
      if (o.data) { bk.srf[f] = o.data[0]; bk.srf[f + 1] = o.data[1]; bk.srf[f + 2] = o.data[2]; bk.srf[f + 3] = o.data[3]; } else { bk.srf[f] = sid; bk.srf[f + 1] = md; bk.srf[f + 2] = tid; bk.srf[f + 3] = ta; }
      if (bk.sway) { if (sway) { const sx = sway[f - n0 * 4], sy = sway[f - n0 * 4 + 1], sz = sway[f - n0 * 4 + 2]; const u = Math.cbrt(Math.abs(det)) / 1, le = Math.hypot(sx, sy, sz); let tx = e[0] * sx + e[4] * sy + e[8] * sz, ty = e[1] * sx + e[5] * sy + e[9] * sz, tz = e[2] * sx + e[6] * sy + e[10] * sz; const tl = Math.hypot(tx, ty, tz) || 1; tx *= (le * u) / tl; ty *= (le * u) / tl; tz *= (le * u) / tl; bk.sway[f] = tx; bk.sway[f + 1] = ty; bk.sway[f + 2] = tz; bk.sway[f + 3] = sway[f - n0 * 4 + 3]; } else bk.sway.fill(0, f, f + 4); }
    }
    if (!o.data) for (let i = 0; i < N; ) if (g.m[i] & FACE) { edges(bk.pos, bk.nrm, bk.edge, n0 + i, (g.m[i] & LIP) > 0); i += 4; } else i++;
    const gi = g.i, bi = bk.idx, k0 = bk.k; if (det < 0) for (let i = 0; i < I; i += 3) { bi[k0 + i] = gi[i] + n0; bi[k0 + i + 1] = gi[i + 2] + n0; bi[k0 + i + 2] = gi[i + 1] + n0; } else for (let i = 0; i < I; i++) bi[k0 + i] = gi[i] + n0;
    bk.n += N; bk.k += I; return this;
  }

  /** A sub-assembly with its own pivot (sails, doors, wheels). Not merged with the rest; returned as built.nodes[name]. Its parts are added in the pivot's frame via `b` passed to fn. */
  node(name: string, at: V3, rot: V3 | number, fn: (b: Batch) => void, anim?: NodeAnim): this {
    const b = new Batch({ ...this.opts, seed: this.rng.int(0, 1e9), ground: null }); b.top = this.top; b.topAmount = this.topAmount; b.grow = this.grow; fn(b); this.kids.push({ name, b, m: this.cur.clone().multiply(xform(at, rot)), anim }); return this;
  }
  /** The same little model many times (InstancedMesh): build it once in fn, place it with matrices or {at,rot,scale}. Textures shift per instance. */
  instanced(places: (THREE.Matrix4 | { at?: V3; rot?: V3 | number; scale?: number | V3 })[], fn: (b: Batch) => void, o: BatchOpts = {}): this {
    if (!places.length) return this; const b = new Batch({ ...this.opts, ground: () => 0, seed: this.rng.int(0, 1e9), ...o }); b.top = this.top; b.topAmount = this.topAmount; const ms = places.map((p) => this.cur.clone().multiply(p instanceof THREE.Matrix4 ? p : xform(p.at, p.rot, p.scale))); b.grow = this.grow * Math.max(...ms.map((m) => m.getMaxScaleOnAxis())); fn(b); this.inst.push({ b, ms }); return this;
  }
  /** Register a light at a local point (lantern, window, fire). night 1 = only at night. */
  light(at: V3, o: { color?: string; intensity?: number; radius?: number; night?: number; flicker?: number; priority?: number } = {}): this { const p = this.point(at); this.lightList.push({ x: p[0], y: p[1], z: p[2], color: o.color ?? '#ffb060', intensity: o.intensity ?? 10, radius: o.radius ?? 6, night: o.night ?? 1, flicker: o.flicker ?? 0.1, priority: o.priority ?? 1 }); return this; }
  /** Remember a local point under a name (smoke, door, perch…). */
  anchor(name: string, at: V3): this { (this.anchorMap[name] ??= []).push(this.point(at)); return this; }
  get tris(): number { let n = 0; for (const b of this.buckets.values()) n += b.k / 3; for (const c of this.kids) n += c.b.tris; for (const c of this.inst) n += c.b.tris * c.ms.length; return n; }

  private meshes(cast: boolean, receive: boolean, ms?: THREE.Matrix4[]): THREE.Mesh[] {
    const out: THREE.Mesh[] = []; const aoK = this.opts.ao ?? 1; if (aoK > 0) bakeAO([...this.buckets.values()], this.opts.ground === undefined ? () => 0 : this.opts.ground, aoK);
    for (const [v, bk] of this.buckets) { if (!bk.k) continue; const casts = bk.order(), all = bk.k, g = bk.geometry(), m = kitMaterial(v); let o: THREE.Mesh; if (ms) { const im = new THREE.InstancedMesh(g, m, ms.length); ms.forEach((x, i) => im.setMatrixAt(i, x)); im.computeBoundingSphere(); o = im; } else o = new THREE.Mesh(g, m); o.castShadow = cast && casts > 0 && v !== 'glass' && v !== 'window'; if (casts < all) { o.onBeforeShadow = () => g.setDrawRange(0, casts); o.onAfterShadow = () => g.setDrawRange(0, Infinity); } o.receiveShadow = receive; const d = kitDepthMaterial(v); if (d) o.customDepthMaterial = d; o.layers.set(variantLayer(v)); o.name = 'batch:' + v; if (this.opts.contact !== undefined) o.userData.contact = this.opts.contact; out.push(o); }
    return out;
  }
  /** Bake AO and create the meshes. The batch can be thrown away afterwards. */
  build(): Built {
    const group = new THREE.Group(), nodes: Record<string, THREE.Group> = {}, anims: { o: THREE.Group; f: NodeAnim }[] = []; const lights = [...this.lightList], anchors = { ...this.anchorMap }; let tris = 0; const cast = this.opts.castShadow ?? true, rec = this.opts.receiveShadow ?? true; const own: THREE.Mesh[] = [];
    for (const b of this.buckets.values()) tris += b.k / 3; own.push(...this.meshes(cast, rec)); for (const i of this.inst) { own.push(...i.b.meshes(cast, rec, i.ms)); tris += i.b.tris * i.ms.length; for (const l of i.b.lightList) for (const m of i.ms) { const p = new THREE.Vector3(l.x, l.y, l.z).applyMatrix4(m); lights.push({ ...l, x: p.x, y: p.y, z: p.z }); } for (const [n, ps] of Object.entries(i.b.anchorMap)) for (const m of i.ms) for (const q of ps) (anchors[n] ??= []).push(new THREE.Vector3(...q).applyMatrix4(m).toArray() as V3); }
    if (own.length) group.add(...own); const subs: Built[] = [];
    for (const c of this.kids) { const r = c.b.build(); r.group.applyMatrix4(c.m); r.group.name = c.name; group.add(r.group); let nm = c.name, k = 2; while (nodes[nm]) nm = c.name + k++; nodes[nm] = r.group; Object.assign(nodes, Object.fromEntries(Object.entries(r.nodes).map(([a, b]) => [nodes[a] ? nm + '.' + a : a, b]))); tris += r.tris; subs.push(r); if (c.anim) anims.push({ o: r.group, f: c.anim }); const w = (q: V3): V3 => new THREE.Vector3(...q).applyMatrix4(c.m).toArray() as V3; for (const l of r.lights) { const p = w([l.x, l.y, l.z]); lights.push({ ...l, x: p[0], y: p[1], z: p[2] }); } for (const [n, ps] of Object.entries(r.anchors)) (anchors[n] ??= []).push(...ps.map(w)); }
    return {
      group, nodes, anchors, lights, tris,
      update(dt, t, night = 0) { for (const a of anims) a.f(a.o, t, dt, night); for (const s of subs) s.update(dt, t, night); },
      install(engine, parent) { return lights.map((l) => { const p = new THREE.Vector3(l.x, l.y, l.z); if (parent) p.applyMatrix4(parent); return engine.lights.add({ ...l, x: p.x, y: p.y, z: p.z }); }); },
      dispose() { group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); },
    };
  }
}
