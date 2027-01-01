/** Assembles one figure (all parts, all bones, all kinds of paint) into a single BufferGeometry → one draw call. */
import * as THREE from 'three';
import type { Rig } from './rig';
import { LOD, geo, lodCount as n_ } from './shape';
import { PAL, PAT } from './material';
export { LOD, geo, loft, lock, sheet, path, type P3, type Ring } from './shape';
export { PAL, PAT } from './material';

/** Kinds of paint understood by the figure shader (material.ts): metal · gloss · satin · flat (all the rest) · thread, glow, face, hair, sulphur draw something of their own. */
export const M = {
  birch: 0, paintwood: 1, felt: 2, enamel: 3, tin: 4, brass: 5, leather: 6, sulphur: 7, match: 8, paper: 9, porcelain: 10, cloth: 11,
  thread: 12, steel: 13, glow: 14, glass: 15, flat: 16, bark: 17, wool: 18, velvet: 19, darkwood: 20, horn: 21, skin: 22, face: 23, hair: 24, /** a cut stone with light inside: model it in flat facets */ crystal: 25,
  // the same paints under the names of this world
  ash: 0, steelplate: 3, gold: 5, flame: 7, bone: 21, fur: 18,
} as const;
type V3 = readonly [number, number, number];
/** bone, bone, weight toward the second — and a second pair with the weight toward it */
export type Skin = [string, string, number] | [string, string, number, string, string, number, number];
export interface PartOpts {
  /** carries the part; coordinates are local to its pivot, or figure space with `abs` */
  bone: string; abs?: boolean;
  /** second bone and weight (0..1 → towards bone2), in part-local coordinates */
  bone2?: string; w?: (x: number, y: number, z: number) => number;
  /** per vertex, from the part's own uv (and `abs` position) */
  skin?: (u: number, v: number, p: THREE.Vector3) => Skin;
  mat: number; color?: THREE.ColorRepresentation | ((p: THREE.Vector3, u: number, v: number) => THREE.ColorRepresentation);
  /** the player's colour; `color` then multiplies (default white) */
  tint?: boolean;
  at?: V3; rot?: V3; scale?: number | V3;
  /** painted detail: a pattern and its colour, drawn in uv */
  pat?: keyof typeof PAT; pal?: keyof typeof PAL;
  /** drawing coordinates; default: the uv of the geometry */
  uv?: (p: THREE.Vector3, u: number, v: number) => [number, number];
  /** third drawing coordinate: windings of thread, or root → tip of hair (default: v) */
  along?: number | ((p: THREE.Vector3, u: number, v: number) => number);
  /** hair: middle of the skull, so that the light band runs around the whole head at one height */
  crown?: V3; /** elevation of that band, 0..1 */ band?: number;
  /** ambient occlusion group: parts only occlude others of the same group; '' = none */
  ao?: string; aoMul?: number;
  /** M.glow: how much of it is light, 0..1 and above (default 1); follows the figure's `glow` */
  glow?: number;
  /** painted folds of cloth: how many around (1–15), negative when v runs down to the hem instead of up from it */
  fold?: number;
  /** line strength 0..1 */
  ink?: number;
  /** drop triangles whose three corners all fail this test (surfaces nobody will ever see) */
  keep?: (p: THREE.Vector3, n: THREE.Vector3) => boolean;
  /** leave out of the coarse copy */
  fine?: boolean;
}
/** which of nine locks carry the band of light: 0 none, 1 a calm arc, 2 an arc with one long point */
const BAND = [1, 2, 0, 1, 1, 0, 2, 1, 0];
/** what keeps its shape in a dash, 0..1: whatever hangs on the head, the hands, the feet or the weapon is solid, sleeves and trousers give a little, cloth and tails are drawn out */
const STIFF: Record<string, number> = { head: 1, handL: 1, handR: 1, armLL: 1, armLR: 1, footL: 1, footR: 1, legLL: 1, legLR: 1, bow: 1, arrow: 1, armUL: 0.7, armUR: 0.7, legUL: 0.6, legUR: 0.6, purse: 1, hammer: 1 };
const FLOATS = { position: 3, normal: 3, color: 3, aUv: 2, aMat: 4, aBone: 4, aBone2: 4 } as const;
/** the hand-painted gradient over the whole figure: cooler toward the ground, warmer and lighter at the head */
const wash = (c: THREE.Color, y: number): void => { const t = Math.min(1, Math.max(0, y / 1.15)); c.r *= 0.86 + 0.16 * t; c.g *= 0.86 + 0.15 * t; c.b *= 0.95 + 0.04 * t; };

export class FigureBuilder {
  private A: Record<keyof typeof FLOATS, number[]> = { position: [], normal: [], color: [], aUv: [], aMat: [], aBone: [], aBone2: [] };
  private idx: number[] = []; private locks = 0; private hard: Float32Array | null = null; private groups: { g: string; a: number; b: number; ia: number; ib: number; mul: number }[] = [];
  /** whose figure this is (a hero id), for the parts that come in ten shapes */ who = '';
  /** triangles per bone, to see where they go */ tris: Record<string, number> = {};
  constructor(readonly rig: Rig) {}
  private stiff(i: number): number { if (!this.hard) { const R = this.rig; this.hard = new Float32Array(R.n); for (let b = 0; b < R.n; b++) { let j = b; while (j >= 0) { const s = STIFF[R.names[j]]; if (s !== undefined) { this.hard[b] = s; break; } j = R.parent[j]; } } } return this.hard[i]; }
  add(geom: THREE.BufferGeometry, o: PartOpts): this {
    if (LOD.k > 2) { geom.computeBoundingSphere(); const q = o.scale === undefined ? 1 : typeof o.scale === 'number' ? o.scale : Math.max(...o.scale); if (o.fine || (geom.boundingSphere!.radius * q < 0.036 && !o.bone.startsWith('str'))) { geom.dispose(); return this; } } // too small to matter in a shadow
    const P = geom.attributes.position, N = geom.attributes.normal, UV = geom.attributes.uv, n = P.count, base = this.A.position.length / 3, ia = this.idx.length, R = this.rig;
    const b = R.index(o.bone), b2 = o.bone2 ? R.index(o.bone2) : b, rest = R.rest, at = o.at ?? [0, 0, 0], s = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale, ox = o.abs ? 0 : rest[b * 3], oy = o.abs ? 0 : rest[b * 3 + 1], oz = o.abs ? 0 : rest[b * 3 + 2];
    const r = o.rot ?? [0, 0, 0], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), v = new THREE.Vector3(), nn = new THREE.Vector3(), L = new THREE.Vector3(), c = new THREE.Color(), fn = typeof o.color === 'function' ? o.color : null, fixed = fn ? null : new THREE.Color((o.color as THREE.ColorRepresentation) ?? (o.tint ? '#ffffff' : '#b0b0b0'));
    const flip = s[0] * s[1] * s[2] < 0, pt = PAT[o.pat ?? 'none'] + 32 * PAL[o.pal ?? 'ink'] + (o.fold ? 1024 * (Math.min(15, Math.abs(Math.round(o.fold))) + (o.fold < 0 ? 16 : 0)) : 0);
    const hairy = o.mat === M.hair || o.mat === M.sulphur, lit = hairy && o.crown ? BAND[this.locks++ % 9] : 0, hd = hairy && R.has('head') ? R.index('head') : -1, far = (x: string): number => (x === 'head' ? 0 : 1);
    for (let i = 0; i < n; i++) {
      L.fromBufferAttribute(P, i); v.set(L.x * s[0], L.y * s[1], L.z * s[2]).applyQuaternion(q); nn.set(N.getX(i) / s[0], N.getY(i) / s[1], N.getZ(i) / s[2]).applyQuaternion(q).normalize(); v.x += at[0] + ox; v.y += at[1] + oy; v.z += at[2] + oz;
      this.A.position.push(v.x, v.y, v.z); this.A.normal.push(nn.x, nn.y, nn.z); const u0 = UV ? UV.getX(i) : 0, v0 = UV ? UV.getY(i) : 0;
      if (fixed) c.copy(fixed); else c.set(fn!(L, u0, v0)); if (o.mat !== M.glow) wash(c, v.y); this.A.color.push(c.r, c.g, c.b);
      let uv: [number, number] = o.uv ? o.uv(L, u0, v0) : [u0, v0]; if (o.crown) { const x = v.x - o.crown[0], y = v.y - o.crown[1], z = v.z - o.crown[2]; uv = [uv[0], Math.asin(y / (Math.hypot(x, y, z) || 1)) / 1.5708 + 0.60 - (o.band ?? 0.60)]; } const k = o.skin?.(u0, v0, v);
      if (hairy) { // the light lies on the head, not on tails and braids: what hangs from a chain is moved out of its reach
        let w = !o.crown ? 1 : k ? (1 - k[2]) * far(k[0]) + k[2] * far(k[1]) : b === hd ? 0 : 1; if (o.crown && k && k.length > 3) w = w * (1 - k[6]!) + ((1 - k[5]!) * far(k[3]!) + k[5]! * far(k[4]!)) * k[6]!; w = Math.min(1, Math.max(0, (w - 0.03) / 0.32)); uv = [uv[0], uv[1] + 2.4 * w]; }
      this.A.aUv.push(uv[0], uv[1]);
      this.A.aMat.push(o.mat + (o.tint ? 64 : 0), o.mat === M.glow ? o.glow ?? 1 : hairy ? lit + Math.min(0.995, Math.max(0, typeof o.along === 'function' ? o.along(L, u0, v0) : o.along ?? v0)) : typeof o.along === 'function' ? o.along(L, u0, v0) : o.along ?? v0, pt, 1);
      const ink = o.ink ?? 1; if (k) { this.A.aBone.push(R.index(k[0]), R.index(k[1]), k[2], ink); if (k.length > 3) this.A.aBone2.push(R.index(k[3]!), R.index(k[4]!), k[5]!, k[6]!); else this.A.aBone2.push(0, 0, 0, -(this.stiff(R.index(k[0])) * (1 - k[2]) + this.stiff(R.index(k[1])) * k[2])); } else { const w = o.w ? Math.min(1, Math.max(0, o.w(L.x, L.y, L.z))) : 0; this.A.aBone.push(b, b2, w, ink); this.A.aBone2.push(0, 0, 0, -(this.stiff(b) * (1 - w) + this.stiff(b2) * w)); }
    }
    const I = geom.index, m = I ? I.count : n, ok = (i: number): boolean => o.keep!(L.fromBufferAttribute(P, i), nn.fromBufferAttribute(N, i));
    for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, d = I ? I.getX(i + 1) : i + 1, e = I ? I.getX(i + 2) : i + 2; if (o.keep && !ok(a) && !ok(d) && !ok(e)) continue; /* slivers at poles */ if (same(P, a, d) || same(P, d, e) || same(P, a, e)) continue; if (flip) this.idx.push(base + a, base + e, base + d); else this.idx.push(base + a, base + d, base + e); }
    this.groups.push({ g: o.ao ?? 'body', a: base, b: base + n, ia, ib: this.idx.length, mul: o.aoMul ?? 1 }); this.tris[o.bone] = (this.tris[o.bone] ?? 0) + (this.idx.length - ia) / 3; geom.dispose(); return this;
  }
  /** Mirror helper: calls f with side = +1 (left, +X) and -1 (right). */
  both(f: (side: 1 | -1, tag: 'L' | 'R') => void): this { f(1, 'L'); f(-1, 'R'); return this; }
  build(opt: { ao?: boolean; aoStrength?: number } = {}): THREE.BufferGeometry {
    if (opt.ao !== false) this.bakeAO(opt.aoStrength ?? 1);
    const g = new THREE.BufferGeometry(); for (const k in FLOATS) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(this.A[k as keyof typeof FLOATS]), FLOATS[k as keyof typeof FLOATS]));
    g.setIndex(this.idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 3); g.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -0.5, -2), new THREE.Vector3(2, 3, 2)); g.userData.tris = this.idx.length / 3; return g;
  }
  /** Voxel ambient occlusion baked into aMat.w. */
  private bakeAO(strength: number): void {
    const P = this.A.position, N = this.A.normal, h = 0.026, names = [...new Set(this.groups.map((g) => g.g))].filter(Boolean);
    const dirs: number[] = []; for (let i = 0; i < 18; i++) { const y = 1 - (2 * (i + 0.5)) / 18, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    for (const name of names) {
      const gs = this.groups.filter((g) => g.g === name); let lx = 1e9, ly = 1e9, lz = 1e9, hx = -1e9, hy = -1e9, hz = -1e9;
      for (const g of gs) for (let i = g.a; i < g.b; i++) { lx = Math.min(lx, P[i * 3]); hx = Math.max(hx, P[i * 3]); ly = Math.min(ly, P[i * 3 + 1]); hy = Math.max(hy, P[i * 3 + 1]); lz = Math.min(lz, P[i * 3 + 2]); hz = Math.max(hz, P[i * 3 + 2]); }
      const nx = Math.ceil((hx - lx) / h) + 3, ny = Math.ceil((hy - ly) / h) + 3, nz = Math.ceil((hz - lz) / h) + 3; if (nx * ny * nz > 4e6) continue; const V = new Uint8Array(nx * ny * nz);
      const put = (x: number, y: number, z: number): void => { V[Math.floor((x - lx) / h + 1) + nx * (Math.floor((y - ly) / h + 1) + ny * Math.floor((z - lz) / h + 1))] = 1; };
      for (const g of gs) for (let t = g.ia; t < g.ib; t += 3) {
        const a = this.idx[t] * 3, b = this.idx[t + 1] * 3, c = this.idx[t + 2] * 3;
        const l = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2])), n = Math.min(24, Math.max(1, Math.ceil(l / (h * 0.8))));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; put(P[a] * w + P[b] * u + P[c] * v - N[a] * h * 0.5, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v - N[a + 1] * h * 0.5, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v - N[a + 2] * h * 0.5); }
      }
      for (const g of gs) for (let i = g.a; i < g.b; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = N[i * 3], ay = N[i * 3 + 1], az = N[i * 3 + 2]; let occ = 0, tot = 0;
        for (let d = 0; d < dirs.length; d += 3) {
          let dx = dirs[d], dy = dirs[d + 1], dz = dirs[d + 2], c = dx * ax + dy * ay + dz * az; if (c < 0) { dx = -dx; dy = -dy; dz = -dz; c = -c; } if (c < 0.12) continue; tot += c;
          for (let s = 2.1; s < 11; s *= 1.32) { const px = Math.floor((x + dx * s * h + ax * h * 0.8 - lx) / h + 1), py = Math.floor((y + dy * s * h + ay * h * 0.8 - ly) / h + 1), pz = Math.floor((z + dz * s * h + az * h * 0.8 - lz) / h + 1); if (px < 0 || py < 0 || pz < 0 || px >= nx || py >= ny || pz >= nz) break; if (V[px + nx * (py + ny * pz)]) { occ += c * Math.min(1, 1.25 - s / 11); break; } }
        }
        this.A.aMat[i * 4 + 3] = 1 - (1 - Math.pow(1 - (tot ? occ / tot : 0), 1.25)) * strength * g.mul;
      }
    }
  }
}
const same = (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, a: number, b: number): boolean => Math.abs(P.getX(a) - P.getX(b)) + Math.abs(P.getY(a) - P.getY(b)) + Math.abs(P.getZ(a) - P.getZ(b)) < 2e-5;

/** a vertex at t (0..1) of a chain of n links called name0, name1 … */
export function link(name: string, n: number, t: number): [string, string, number] { const s = Math.min(n - 1, Math.max(0, t * n - 0.5)), i = Math.min(n - 1, Math.floor(s)), w = s - i; return [name + i, name + Math.min(n - 1, i + 1), w * w * (3 - 2 * w)]; }

// ---- small round things ------------------------------------------------------------------------------------------
/** Lathe with filleted corners. pts: [radius, y, fillet?]. Ends with r=0 close themselves. */
export function lathe(pts: readonly (readonly number[])[], seg = 16, opt: { arc?: number; fill?: number; from?: number } = {}): THREE.BufferGeometry {
  seg = n_(seg, 5); const f = opt.fill ?? 0.006, out: number[] = []; let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar < 0) pts = [...pts].reverse(); // accept profiles in either direction
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], r = p[2] ?? f; if (i === 0 || i === pts.length - 1 || r <= 0 || LOD.k > 2) { out.push(p[0], p[1]); continue; }
    const a = pts[i - 1], b = pts[i + 1]; let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1]; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const t = Math.min(r, la * 0.48, lb * 0.48), turn = Math.acos(Math.min(1, Math.max(-1, -(ax * bx + ay * by)))), n = turn < 0.4 ? 0 : 1; if (!n) { out.push(p[0], p[1]); continue; }
    for (let k = 0; k <= n; k++) { const u = k / n, m = 1 - u; out.push(p[0] + ax * t * m * m + bx * t * u * u, p[1] + ay * t * m * m + by * t * u * u); }
  }
  const n = out.length / 2, arc = opt.arc ?? Math.PI * 2, from = opt.from ?? Math.PI, P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], nr: number[] = [];
  let L = 0; const ls = [0]; for (let i = 1; i < n; i++) { L += Math.hypot(out[i * 2] - out[i * 2 - 2], out[i * 2 + 1] - out[i * 2 - 1]); ls.push(L); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = out[b * 2] - out[a * 2], dy = out[b * 2 + 1] - out[a * 2 + 1]; if (out[i * 2] < 1e-5) { dx = i === 0 ? 1 : -1; dy = 0; } const l = Math.hypot(dx, dy) || 1; nr.push(dy / l, -dx / l); }
  for (let s = 0; s <= seg; s++) { const a = from + (s / seg) * arc, sa = Math.sin(a), ca = Math.cos(a); for (let i = 0; i < n; i++) { P.push(out[i * 2] * sa, out[i * 2 + 1], out[i * 2] * ca); N.push(nr[i * 2] * sa, nr[i * 2 + 1], nr[i * 2] * ca); U.push(s / seg, ls[i] / L); } }
  for (let s = 0; s < seg; s++) for (let i = 0; i < n - 1; i++) { const a = s * n + i, b = a + n; if (out[i * 2] > 1e-5) I.push(a, b, a + 1); if (out[i * 2 + 2] > 1e-5) I.push(a + 1, b, b + 1); }
  return geo(P, N, U, I);
}
/** Box with one bevel, half extents h. */
export function rbox(hx: number, hy: number, hz: number, r: number): THREE.BufferGeometry {
  r = LOD.k > 2 ? 0 : Math.min(r, hx, hy, hz); const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], H = [hx, hy, hz], v = [0, 0, 0], nn = [0, 0, 0], a3 = (p: number[], n: number[], u: number, w: number): void => { P.push(...p); N.push(...n); U.push(u, w); };
  const pt = (sx: number, sy: number, sz: number, ax: number): number[] => { const s = [sx, sy, sz]; return [0, 1, 2].map((k) => s[k] * (H[k] - (k === ax ? 0 : r))); };
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, k = P.length / 3; nn.fill(0); nn[ax] = sg; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v[ax] = sg; v[a] = p; v[b] = q; a3(pt(v[0], v[1], v[2], ax), [...nn], ax === 0 ? (q * -sg + 1) / 2 : ax === 1 ? (q + 1) / 2 : (p * sg + 1) / 2, ax === 0 ? (p + 1) / 2 : ax === 1 ? (p + 1) / 2 : (q + 1) / 2); } if (sg > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  if (r > 0) {
    for (let ax = 0; ax < 3; ax++) for (const sa of [1, -1]) for (const sb of [1, -1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, k = P.length / 3; for (const e of [-1, 1]) { v[ax] = e; v[a] = sa; v[b] = sb; const p1 = [0, 0, 0], p2 = [0, 0, 0], n1 = [0, 0, 0], n2 = [0, 0, 0]; p1[ax] = p2[ax] = e * (H[ax] - r); p1[a] = sa * H[a]; p1[b] = sb * (H[b] - r); p2[a] = sa * (H[a] - r); p2[b] = sb * H[b]; n1[a] = sa; n2[b] = sb; a3(p1, n1, 0, 0); a3(p2, n2, 0, 0); } if (sa * sb > 0) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); for (let t = I.length - 6; t < I.length; t += 3) { const [i, j, l] = [I[t], I[t + 1], I[t + 2]]; const e1 = [0, 1, 2].map((q) => P[j * 3 + q] - P[i * 3 + q]), e2 = [0, 1, 2].map((q) => P[l * 3 + q] - P[i * 3 + q]), c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (c[a] * sa + c[b] * sb < 0) { I[t + 1] = l; I[t + 2] = j; } } }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const k = P.length / 3; a3([x * hx, y * (hy - r), z * (hz - r)], [x, 0, 0], 0, 0); a3([x * (hx - r), y * hy, z * (hz - r)], [0, y, 0], 0, 0); a3([x * (hx - r), y * (hy - r), z * hz], [0, 0, z], 0, 0); if (x * y * z > 0) I.push(k, k + 1, k + 2); else I.push(k, k + 2, k + 1); }
  }
  return geo(P, N, U, I);
}
export function ball(r: number, seg = 10, sy = 1, sz = 1): THREE.BufferGeometry { seg = n_(seg, 5); const g = new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7))); if (sy !== 1 || sz !== 1) { const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { P.setXYZ(i, P.getX(i), P.getY(i) * sy, P.getZ(i) * sz); v.set(N.getX(i), N.getY(i) / sy, N.getZ(i) / sz).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } return g; }
export const rod = (r0: number, r1: number, y0: number, y1: number, seg = 7, fill = 0.004): THREE.BufferGeometry => lathe([[0, y0], [r0, y0, fill], [r1, y1, fill], [0, y1]], seg);
/** Tube through points with per-point radius; optional flattening of the cross-section (flat = thickness ratio along the binormal), capped. */
export function tube(pts: V3[], rad: number | ((t: number) => number), seg = 6, steps = 12, flat = 1, up: V3 = [0, 0, 1]): THREE.BufferGeometry {
  seg = n_(seg, 4); steps = n_(steps, 5);
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], T = new THREE.Vector3(), B = new THREE.Vector3(...up), S = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  const R = typeof rad === 'number' ? () => rad : rad;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; curve.getPoint(t, C); curve.getTangent(t, T); B.addScaledVector(T, -B.dot(T)).normalize(); S.crossVectors(T, B).normalize(); const r = R(t);
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); n.copy(S).multiplyScalar(c).addScaledVector(B, s / flat).normalize(); P.push(C.x + S.x * c * r + B.x * s * r * flat, C.y + S.y * c * r + B.y * s * r * flat, C.z + S.z * c * r + B.z * s * r * flat); N.push(n.x, n.y, n.z); U.push(j / seg, t); }
  }
  const w = seg + 1; for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  for (const e of [0, steps]) { const base = P.length / 3, t = e / steps; curve.getPoint(t, C); curve.getTangent(t, T); if (!e) T.negate(); P.push(C.x, C.y, C.z); N.push(T.x, T.y, T.z); U.push(0.5, t); for (let j = 0; j <= seg; j++) { const q = (e * w + j) * 3; P.push(P[q], P[q + 1], P[q + 2]); N.push(T.x, T.y, T.z); U.push(0.5, t); } for (let j = 0; j < seg; j++) if (e) I.push(base, base + 2 + j, base + 1 + j); else I.push(base, base + 1 + j, base + 2 + j); }
  return geo(P, N, U, I);
}
/** Flat polygon (xy) of thickness t along z, centred, with one bevel. uv spans the outline's box. */
export function plate(poly: [number, number][], t: number, bevel = 0.004): THREE.BufferGeometry {
  const b = LOD.k > 2 ? 0 : bevel, s = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, t - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -t / 2 + b);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) - x0) / w, (P.getY(i) - y0) / h); return g;
}
