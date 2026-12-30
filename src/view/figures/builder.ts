/** Assembles one figure (all parts, all bones, all materials) into a single BufferGeometry → one draw call. */
import * as THREE from 'three';
import type { Rig } from './rig';
import { LOD } from './sdf';
const seg_ = (n: number, lo = 5): number => (LOD.k === 1 ? n : Math.max(Math.min(n, lo), Math.round(n / LOD.k)));

/** Material ids understood by the figure shader (material.ts). */
export const M = {
  birch: 0, paintwood: 1, felt: 2, enamel: 3, tin: 4, brass: 5, leather: 6, sulphur: 7, match: 8, paper: 9, porcelain: 10, cloth: 11,
  thread: 12, steel: 13, glow: 14, eye: 15, matte: 16, bark: 17, wool: 18, velvet: 19, darkwood: 20, horn: 21,
} as const;
type V3 = readonly [number, number, number];
export type ColorFn = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.ColorRepresentation | THREE.Color;
export interface PartOpts {
  bone: string;
  /** second bone and weight (0..1 → towards bone2) evaluated in part-local coordinates */
  bone2?: string; w?: (x: number, y: number, z: number) => number;
  mat: number; color?: THREE.ColorRepresentation | ColorFn;
  /** use the player's colour instead of `color` (which then multiplies, default white) */
  tint?: boolean;
  /** placement in the bone's local space (bone origin = its pivot) */
  at?: V3; rot?: V3; scale?: number | V3;
  /** decal atlas cell and planar mapping in part-local space → 0..1 */
  cell?: number; uv?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => [number, number];
  /** grain/texture frame: default part-local xyz (grain runs along y) */
  tex?: (x: number, y: number, z: number) => V3; texSeed?: number;
  /** ambient occlusion group: parts only occlude others of the same group; '' = none */
  ao?: string; aoMul?: number;
  /** drop triangles whose three corners all fail this test (surfaces nobody will ever see) */
  keep?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean;
  /** wear 0..1: how strongly edges are worn through */
  wear?: number;
}
const FLOATS = { position: 3, normal: 3, color: 3, aTex: 3, aUv: 2, aMat: 4, aBone: 4 } as const;

export class FigureBuilder {
  private A: Record<keyof typeof FLOATS, number[]> = { position: [], normal: [], color: [], aTex: [], aUv: [], aMat: [], aBone: [] };
  private idx: number[] = []; private groups: { g: string; a: number; b: number; ia: number; ib: number; mul: number }[] = []; private seed = 0;
  tris: Record<string, number> = {};
  constructor(readonly rig: Rig) {}
  add(geo: THREE.BufferGeometry, o: PartOpts): this {
    if (LOD.k > 2) { geo.computeBoundingSphere(); const q = o.scale === undefined ? 1 : typeof o.scale === 'number' ? o.scale : Math.max(...o.scale); if (geo.boundingSphere!.radius * q < 0.034 && !o.bone.startsWith('str')) { geo.dispose(); return this; } } // too small to matter in a shadow
    const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, n = P.count, base = this.A.position.length / 3, ia = this.idx.length;
    const b = this.rig.index(o.bone), b2 = o.bone2 ? this.rig.index(o.bone2) : b, rest = this.rig.rest, at = o.at ?? [0, 0, 0], s = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    const r = o.rot ?? [0, 0, 0], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color(), sd = (o.texSeed ?? ++this.seed) * 1.37;
    const fixed = typeof o.color === 'function' ? null : new THREE.Color(o.color ?? (o.tint ? '#ffffff' : '#b0b0b0'));
    const flip = s[0] * s[1] * s[2] < 0;
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      v.set(x * s[0], y * s[1], z * s[2]).applyQuaternion(q); nn.set(nx / s[0], ny / s[1], nz / s[2]).applyQuaternion(q).normalize();
      this.A.position.push(v.x + at[0] + rest[b * 3], v.y + at[1] + rest[b * 3 + 1], v.z + at[2] + rest[b * 3 + 2]); this.A.normal.push(nn.x, nn.y, nn.z);
      if (fixed) c.copy(fixed); else c.set((o.color as ColorFn)(x, y, z, nx, ny, nz) as THREE.ColorRepresentation);
      this.A.color.push(c.r, c.g, c.b);
      const t = o.tex ? o.tex(x, y, z) : [x, y, z]; this.A.aTex.push(t[0] + sd, t[1] + sd * 0.7, t[2] - sd * 0.4);
      const uv = o.uv ? o.uv(x, y, z, nx, ny, nz) : UV ? [UV.getX(i), UV.getY(i)] : [-1, -1]; this.A.aUv.push(uv[0], uv[1]);
      this.A.aMat.push(o.mat + (o.tint ? 64 : 0), o.wear ?? 0.5, o.cell ?? -1, 1); this.A.aBone.push(b, b2, o.w ? Math.min(1, Math.max(0, o.w(x, y, z))) : 0, 0);
    }
    const I = geo.index; const m = I ? I.count : n;
    const kp = o.keep, ok = (i: number): boolean => kp!(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i));
    for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, d = I ? I.getX(i + 1) : i + 1, e = I ? I.getX(i + 2) : i + 2; if (kp && !ok(a) && !ok(d) && !ok(e)) continue; if (flip) this.idx.push(base + a, base + e, base + d); else this.idx.push(base + a, base + d, base + e); }
    this.groups.push({ g: o.ao ?? 'body', a: base, b: base + n, ia, ib: this.idx.length, mul: o.aoMul ?? 1 }); this.tris[o.bone] = (this.tris[o.bone] ?? 0) + (this.idx.length - ia) / 3; geo.dispose(); return this;
  }
  /** Mirror helper: calls f with side = +1 (left, +X) and -1 (right). */
  both(f: (side: 1 | -1, tag: 'L' | 'R') => void): this { f(1, 'L'); f(-1, 'R'); return this; }
  build(opt: { ao?: boolean; aoStrength?: number } = {}): THREE.BufferGeometry {
    if (opt.ao !== false) { this.bakeAO(opt.aoStrength ?? 1); this.bakeCurvature(); }
    const g = new THREE.BufferGeometry();
    for (const k in FLOATS) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(this.A[k as keyof typeof FLOATS]), FLOATS[k as keyof typeof FLOATS]));
    g.setIndex(this.idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 3); g.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -0.5, -2), new THREE.Vector3(2, 3, 2)); g.userData.tris = this.idx.length / 3; return g;
  }
  /** Convexity (1 / radius) per vertex into aBone.w: where paint rubs off. Smoother than anything screen derivatives can offer. */
  private bakeCurvature(): void {
    const P = this.A.position, N = this.A.normal, n = P.length / 3, sum = new Float32Array(n), cnt = new Float32Array(n), I = this.idx;
    const edge = (a: number, b: number): void => { const dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], dz = P[b * 3 + 2] - P[a * 3 + 2], l = dx * dx + dy * dy + dz * dz; if (l < 1e-9) return; const k = ((N[b * 3] - N[a * 3]) * dx + (N[b * 3 + 1] - N[a * 3 + 1]) * dy + (N[b * 3 + 2] - N[a * 3 + 2]) * dz) / l; sum[a] += k; sum[b] += k; cnt[a]++; cnt[b]++; };
    for (let t = 0; t < I.length; t += 3) { edge(I[t], I[t + 1]); edge(I[t + 1], I[t + 2]); edge(I[t + 2], I[t]); }
    let c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = cnt[i] ? sum[i] / cnt[i] : 0;
    const d = c.slice(), w = new Float32Array(n).fill(1); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + ((k + 1) % 3)]; d[a] += c[b] * 0.5; w[a] += 0.5; d[b] += c[a] * 0.5; w[b] += 0.5; } for (let i = 0; i < n; i++) this.A.aBone[i * 4 + 3] = Math.max(-200, Math.min(200, (d[i] / w[i]) * 2)); void (c = d);
  }
  /** Voxel ambient occlusion baked into aMat.w. */
  private bakeAO(strength: number): void {
    const P = this.A.position, N = this.A.normal, h = 0.026, names = [...new Set(this.groups.map((g) => g.g))].filter(Boolean);
    const dirs: number[] = []; for (let i = 0; i < 18; i++) { const y = 1 - (2 * (i + 0.5)) / 18, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    for (const name of names) {
      const gs = this.groups.filter((g) => g.g === name); let lx = 1e9, ly = 1e9, lz = 1e9, hx = -1e9, hy = -1e9, hz = -1e9;
      for (const g of gs) for (let i = g.a; i < g.b; i++) { lx = Math.min(lx, P[i * 3]); hx = Math.max(hx, P[i * 3]); ly = Math.min(ly, P[i * 3 + 1]); hy = Math.max(hy, P[i * 3 + 1]); lz = Math.min(lz, P[i * 3 + 2]); hz = Math.max(hz, P[i * 3 + 2]); }
      const nx = Math.ceil((hx - lx) / h) + 3, ny = Math.ceil((hy - ly) / h) + 3, nz = Math.ceil((hz - lz) / h) + 3, V = new Uint8Array(nx * ny * nz); if (V.length > 4e6) continue;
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
        const ao = Math.pow(1 - (tot ? occ / tot : 0), 1.25); this.A.aMat[i * 4 + 3] = 1 - (1 - ao) * strength * g.mul;
      }
    }
  }
}

// ---- smooth primitives ------------------------------------------------------------------------------------------
/** Lathe with filleted corners. pts: [radius, y, fillet?]. Ends with r=0 close themselves. */
export function lathe(pts: readonly (readonly number[])[], seg = 24, opt: { arc?: number; fill?: number; from?: number } = {}): THREE.BufferGeometry {
  seg = seg_(seg, 6);
  const f = opt.fill ?? 0.008, out: number[] = []; let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar < 0) pts = [...pts].reverse(); // accept profiles in either direction
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; const r = p[2] ?? f; if (i === 0 || i === pts.length - 1 || r <= 0) { out.push(p[0], p[1]); continue; }
    const a = pts[i - 1], b = pts[i + 1]; let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1]; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const t = Math.min(r, la * 0.48, lb * 0.48), turn = Math.acos(Math.min(1, Math.max(-1, -(ax * bx + ay * by)))), n = turn < 0.25 ? 1 : turn < 0.9 ? 2 : 3;
    for (let k = 0; k <= n; k++) { const u = k / n, m = 1 - u; out.push(p[0] + ax * t * m * m + bx * t * u * u, p[1] + ay * t * m * m + by * t * u * u); }
  }
  const n = out.length / 2, arc = opt.arc ?? Math.PI * 2, from = opt.from ?? Math.PI, P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], nr: number[] = [];
  let L = 0; const ls = [0]; for (let i = 1; i < n; i++) { L += Math.hypot(out[i * 2] - out[i * 2 - 2], out[i * 2 + 1] - out[i * 2 - 1]); ls.push(L); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = out[b * 2] - out[a * 2], dy = out[b * 2 + 1] - out[a * 2 + 1]; if (out[i * 2] < 1e-5) { dx = i === 0 ? 1 : -1; dy = 0; } const l = Math.hypot(dx, dy) || 1; nr.push(dy / l, -dx / l); }
  for (let s = 0; s <= seg; s++) { const a = from + (s / seg) * arc, sa = Math.sin(a), ca = Math.cos(a); for (let i = 0; i < n; i++) { P.push(out[i * 2] * sa, out[i * 2 + 1], out[i * 2] * ca); N.push(nr[i * 2] * sa, nr[i * 2 + 1], nr[i * 2] * ca); U.push(s / seg, ls[i] / L); } }
  for (let s = 0; s < seg; s++) for (let i = 0; i < n - 1; i++) { const a = s * n + i, b = a + n; if (out[i * 2] > 1e-5) I.push(a, b, a + 1); if (out[i * 2 + 2] > 1e-5) I.push(a + 1, b, b + 1); }
  return geo(P, N, U, I);
}
export function geo(P: number[], N: number[], U: number[], I: number[]): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
/** Rounded box, half extents h, corner radius r. */
export function rbox(hx: number, hy: number, hz: number, r: number, k = 2): THREE.BufferGeometry {
  if (LOD.k > 1) k = 1;
  r = Math.min(r, hx, hy, hz); const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], H = [hx - r, hy - r, hz - r];
  // parameterise each face with extra rows inside the rounded border
  const ts: number[] = []; for (let i = 0; i <= k; i++) ts.push(-1, i); for (let i = 0; i <= k; i++) ts.push(1, i);
  const m = ts.length / 2, tan = (i: number, side: number): number => (side < 0 ? -Math.tan((Math.PI / 4) * (1 - i / k)) : Math.tan((Math.PI / 4) * (i / k)));
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    const a = (ax + 1) % 3, b = (ax + 2) % 3, base = P.length / 3;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const d = [0, 0, 0]; d[ax] = sg; d[a] = tan(ts[i * 2 + 1], ts[i * 2]); d[b] = tan(ts[j * 2 + 1], ts[j * 2]); const l = Math.hypot(...d), c = [0, 0, 0]; c[ax] = sg * H[ax]; c[a] = ts[i * 2] * H[a]; c[b] = ts[j * 2] * H[b];
      const p = [0, 1, 2].map((q) => c[q] + (d[q] / l) * r); P.push(p[0], p[1], p[2]); N.push(d[0] / l, d[1] / l, d[2] / l); U.push(p[a] / (2 * (H[a] + r)) + 0.5, p[b] / (2 * (H[b] + r)) + 0.5);
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const q = base + j * m + i; if (sg > 0) I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); else I.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  }
  return geo(P, N, U, I);
}
export function ball(r: number, seg = 14, sy = 1, sz = 1): THREE.BufferGeometry { seg = seg_(seg, 6); const g = new THREE.SphereGeometry(r, seg, Math.max(seg <= 6 ? 4 : 6, Math.round(seg * 0.7))); if (sy !== 1 || sz !== 1) { const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { P.setXYZ(i, P.getX(i), P.getY(i) * sy, P.getZ(i) * sz); v.set(N.getX(i), N.getY(i) / sy, N.getZ(i) / sz).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } return g; }
export const rod = (r0: number, r1: number, y0: number, y1: number, seg = 10, fill = 0.006): THREE.BufferGeometry => lathe([[0, y0], [r0, y0, fill], [r1, y1, fill], [0, y1]], seg);
/** Tube through points with per-point radius; optional flattening of the cross-section (flat = thickness ratio along the binormal), capped. */
export function tube(pts: V3[], rad: number | ((t: number) => number), seg = 8, steps = 16, flat = 1, up: V3 = [0, 0, 1]): THREE.BufferGeometry {
  seg = seg_(seg, 4); steps = seg_(steps, 6);
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], T = new THREE.Vector3(), B = new THREE.Vector3(...up), S = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  const R = typeof rad === 'number' ? () => rad : rad;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; curve.getPoint(t, C); curve.getTangent(t, T); B.addScaledVector(T, -B.dot(T)).normalize(); S.crossVectors(T, B).normalize(); const r = R(t);
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); n.copy(S).multiplyScalar(c / 1).addScaledVector(B, s / flat).normalize(); P.push(C.x + S.x * c * r + B.x * s * r * flat, C.y + S.y * c * r + B.y * s * r * flat, C.z + S.z * c * r + B.z * s * r * flat); N.push(n.x, n.y, n.z); U.push(j / seg, t); }
  }
  const w = seg + 1; for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  for (const e of [0, steps]) { const base = P.length / 3; const t = e / steps; curve.getPoint(t, C); curve.getTangent(t, T); if (!e) T.negate(); P.push(C.x, C.y, C.z); N.push(T.x, T.y, T.z); U.push(0.5, t); for (let j = 0; j <= seg; j++) { const q = (e * w + j) * 3; P.push(P[q], P[q + 1], P[q + 2]); N.push(T.x, T.y, T.z); U.push(0.5, t); } for (let j = 0; j < seg; j++) if (e) I.push(base, base + 2 + j, base + 1 + j); else I.push(base, base + 1 + j, base + 2 + j); }
  return geo(P, N, U, I);
}
/** Flat extruded polygon (xy) with bevel, thickness t along z, centred. */
export function plate(poly: [number, number][], t: number, bevel = 0.006, seg = 2): THREE.BufferGeometry {
  const s = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, t - bevel * 2), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, -t / 2 + bevel); return g;
}
