/** Seven islands cut out of one field of turf that hangs over the edge in scallops, a hand of soil under each, and the rock they were torn loose with: few large blocks in courses, and long roots of stone. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import type { Rng } from '@/core/rng';
import type { Terrain } from '@/kit/terrain';
import { rockMaterial, type RockLook } from '@/kit/rocks';
import { block, meshBlocks, type Block, type Plane, type RockMesh } from '@/kit/rocks/hull';
import { clamp01, lerp, noise2, smooth } from '@/core/math';
import { ISLES, ISLETS, dug, ground, isleAt, shore, type Isle } from './land';

type V3 = [number, number, number];
export interface RimPt { x: number; y: number; z: number; /** outward */ nx: number; nz: number; /** arc length */ s: number }
export interface Loop { pts: RimPt[]; len: number; isle: Isle | null; at(s: number): RimPt }
export interface Isles { group: THREE.Group; loops: Loop[]; tris: number; dispose(): void }

/** how far down the rock is, `s` units in from the rim */
export const depthAt = (drop: number, s: number): number => 0.55 + drop * (1 - Math.exp(-Math.max(0, s) / 1.55));
const insetAt = (drop: number, d: number): number => (d <= 0.55 ? 0 : -1.55 * Math.log(Math.max(0.02, 1 - (d - 0.55) / drop)));

/** keep what lies on an island; yields the cut edge as closed loops */
function cut(src: THREE.BufferGeometry): { geo: THREE.BufferGeometry; loops: Loop[] } {
  const P = src.getAttribute('position').array as Float32Array, A = src.getAttribute('aRoad').array as Float32Array, I = src.getIndex()!.array, n = P.length / 3; const D = new Float32Array(n); for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2]; D[i] = shore(x, z); if (D[i] < 0.6) P[i * 3 + 1] = dug(x, z, P[i * 3 + 1]); }
  const map = new Int32Array(n).fill(-1), pos: number[] = [], rd: number[] = [], idx: number[] = [], edge = new Map<number, number>(), next = new Map<number, number>();
  const keep = (i: number): number => { if (map[i] < 0) { map[i] = pos.length / 3; pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); rd.push(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); } return map[i]; };
  const mid = (a: number, b: number): number => { const k = a < b ? a * n + b : b * n + a; let v = edge.get(k); if (v === undefined) { if (a > b) [a, b] = [b, a]; const t = Math.min(0.98, Math.max(0.02, D[a] / (D[a] - D[b]))); v = pos.length / 3; for (let c = 0; c < 3; c++) { pos.push(lerp(P[a * 3 + c], P[b * 3 + c], t)); rd.push(lerp(A[a * 3 + c], A[b * 3 + c], t)); } edge.set(k, v); } return v; };
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], q = v.map((i) => D[i] < 0), m = +q[0] + +q[1] + +q[2]; if (!m) continue; if (m === 3) { idx.push(keep(v[0]), keep(v[1]), keep(v[2])); continue; }
    const lone = m === 1 ? q.indexOf(true) : q.indexOf(false), a = v[lone], b = v[(lone + 1) % 3], c = v[(lone + 2) % 3], ab = mid(a, b), ac = mid(a, c);
    if (m === 1) { idx.push(keep(a), ab, ac); next.set(ab, ac); } else { idx.push(ab, keep(b), keep(c), ab, keep(c), ac); next.set(ac, ab); }
  }
  const loops: Loop[] = []; while (next.size) {
    const s0 = next.keys().next().value as number, L: number[] = []; let c: number | undefined = s0; while (c !== undefined && next.has(c)) { L.push(c); const e: number = next.get(c)!; next.delete(c); c = e; } if (L.length < 24) continue;
    const raw = L.map((i): V3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); loops.push(loopOf(raw, null));
  }
  for (const l of loops) l.isle = isleAt(l.pts[0].x, l.pts[0].z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(rd, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return { geo: g, loops };
}
function loopOf(raw: V3[], isle: Isle | null): Loop {
  const n = raw.length, pts: RimPt[] = []; let s = 0, area = 0; for (let i = 0; i < n; i++) { const a = raw[i], b = raw[(i + 1) % n]; area += a[0] * b[2] - b[0] * a[2]; } const sg = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { let tx = 0, tz = 0; for (let k = 1; k <= 3; k++) { const a = raw[(i + n - k) % n], b = raw[(i + k) % n]; tx += b[0] - a[0]; tz += b[2] - a[2]; } const l = Math.hypot(tx, tz) || 1; pts.push({ x: raw[i][0], y: raw[i][1], z: raw[i][2], nx: (tz / l) * sg, nz: (-tx / l) * sg, s }); const b = raw[(i + 1) % n]; s += Math.hypot(b[0] - raw[i][0], b[2] - raw[i][2]); }
  const len = s; const at = (q: number): RimPt => { q = ((q % len) + len) % len; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].s <= q) lo = m; else hi = m - 1; } const a = pts[lo], b = pts[(lo + 1) % n], sb = lo + 1 < n ? b.s : len, t = sb > a.s ? (q - a.s) / (sb - a.s) : 0; const nx = lerp(a.nx, b.nx, t), nz = lerp(a.nz, b.nz, t), l = Math.hypot(nx, nz) || 1; return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), nx: nx / l, nz: nz / l, s: q }; };
  return { pts, len, isle, at };
}

/** bands of the bedrock, counted from the turf: the same sequence in every island, because they were one country once */
const BANDS: [number, number][] = [[0.75, 0.62], [1.05, 0.16], [1.75, 0.8], [2.35, 0.5], [2.62, 0.05], [3.5, 0.72], [4.2, 0.4], [9, 0.62]];
const toneAt = (d: number): number => { for (const [y, t] of BANDS) if (d < y) return t; return 0.5; };

/** one course block: upright outer face, level bed, chipped corners */
function ashlar(r: Rng, c: V3, nx: number, nz: number, w: number, h: number, d: number, tilt: number, tone: number, chips: number): Block {
  const tx = -nz, tz = nx, P: Plane[] = []; const a = r.range(-0.18, 0.18), ox = nx * Math.cos(a) + tx * Math.sin(a), oz = nz * Math.cos(a) + tz * Math.sin(a);
  P.push([ox, tilt + r.range(-0.1, 0.1), oz, d * r.range(0.88, 1.0)], [-nx, 0, -nz, d]); P.push([tx + nx * r.range(-0.2, 0.25), r.range(-0.12, 0.12), tz + nz * r.range(-0.2, 0.25), w * 0.5 * r.range(0.95, 1.12)], [-tx + nx * r.range(-0.2, 0.25), r.range(-0.12, 0.12), -tz + nz * r.range(-0.2, 0.25), w * 0.5 * r.range(0.95, 1.12)]);
  P.push([r.range(-0.07, 0.07), 1, r.range(-0.07, 0.07), h * 0.5], [r.range(-0.12, 0.12) + nx * 0.1, -1, r.range(-0.12, 0.12) + nz * 0.1, h * 0.5 * r.range(0.9, 1.1)]);
  for (let i = 0; i < chips; i++) { const q = r.range(-1.25, 1.25), y = r.range(-1.1, 0.8), dx = nx * Math.cos(q) + tx * Math.sin(q), dz = nz * Math.cos(q) + tz * Math.sin(q), l = Math.hypot(dx, y, dz), u = Math.abs(dx * tx + dz * tz) / l, v = Math.abs(dx * nx + dz * nz) / l; P.push([dx, y, dz, Math.hypot(u * w * 0.5, (y / l) * h * 0.5, v * d) * r.range(0.86, 1.06)]); }
  const e = Math.hypot(w * 0.6, d) + 0.05; return block(c, [e, h * 0.6, e], P, 0.035 + 0.02 * h, tone);
}
/** a tooth of rock hanging down */
function tooth(r: Rng, x: number, z: number, top: number, len: number, rad: number, tone: number, n: number): Block { const P: Plane[] = [], a0 = r.next() * 6.283, lx = r.range(-0.16, 0.16), lz = r.range(-0.16, 0.16); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + r.range(-0.3, 0.3), k = (rad / len) * r.range(0.8, 1.35); const nx = Math.cos(a), nz = Math.sin(a), l = Math.hypot(1, k); P.push([nx + lx, -k, nz + lz, (rad * 0.5 * r.range(0.8, 1.05)) / l]); } P.push([0, 1, 0, len / 2]); return block([x, top - len / 2, z], [rad * 1.3, len / 2, rad * 1.3], P, 0.03 + rad * 0.05, tone); }

const merge = (parts: RockMesh[]): THREE.BufferGeometry => { let nv = 0, ni = 0; for (const p of parts) { nv += p.p.length; ni += p.idx.length; } const P = new Float32Array(nv), N = new Float32Array(nv), A = new Float32Array(nv), I = new Uint32Array(ni); let v = 0, k = 0; for (const p of parts) { P.set(p.p, v); N.set(p.n, v); A.set(p.a, v); for (let i = 0; i < p.idx.length; i++) I[k + i] = p.idx[i] + v / 3; v += p.p.length; k += p.idx.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aRk', new THREE.BufferAttribute(A, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; };
/** smooth skin under the blocks so no daylight shows between them */
function core(pt: (i: number, j: number) => V3 | null, nx: number, nz: number): RockMesh {
  const M: RockMesh = { p: [], n: [], a: [], idx: [] }, id = new Map<number, number>(); const v = (i: number, j: number): number => { const k = j * (nx + 1) + i; let q = id.get(k); if (q !== undefined) return q; const p = pt(i, j); q = p ? M.p.length / 3 : -1; id.set(k, q); if (p) { M.p.push(...p); const a = pt(i + 1, j) ?? p, b = pt(i - 1, j) ?? p, c = pt(i, j + 1) ?? p, d = pt(i, j - 1) ?? p, gx = (a[1] - b[1]) / Math.max(0.01, a[0] - b[0]), gz = (c[1] - d[1]) / Math.max(0.01, c[2] - d[2]), l = Math.hypot(gx, 1, gz); M.n.push(gx / l, -1 / l, gz / l); M.a.push(0.42, 0, 0.2); } return q; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); if (a >= 0 && b >= 0 && c >= 0) M.idx.push(a, b, c); if (b >= 0 && c >= 0 && d >= 0) M.idx.push(b, d, c); } return M;
}

export const TURF = '#8cc26a';
export const STONE: RockLook = { tex: 'sandstone', color: '#e9bd9d', wear: 0.6 };
export function buildIsles(engine: Engine, T: Terrain, rng: Rng): Isles {
  const group = new THREE.Group(); group.name = 'isles'; const { geo, loops } = cut(T.mesh.geometry as THREE.BufferGeometry); T.mesh.geometry.dispose(); T.mesh.geometry = geo; group.add(T.group);
  const q = engine.quality.name, chips = q === 'low' ? 1 : 2; const rock: RockMesh[] = [], soil: RockMesh = { p: [], n: [], a: [], idx: [] };
  // ---- soil: a dark crumbling band with the turf curling over it
  const tops: { p: number[]; n: number[]; a: number[]; idx: number[] } = { p: [], n: [], a: [], idx: [] };
  /** `scallop` = the grass at this point of the rim hangs 0 little … 1 far */
  const scallop = (s: number, len: number, k: number): number => { const n = Math.max(3, Math.round(len / 1.35)), u = (s / len) * n, f = u - Math.floor(u), big = 0.5 + 0.5 * Math.sin((s / len) * 6.283 * Math.round(len / 7) + k); return Math.pow(Math.sin(Math.PI * f), 0.6) * (0.55 + 0.45 * big); };
  const strip = (M: { p: number[]; n: number[]; a: number[]; idx: number[] }, l: Loop, R: number, at: (p: RimPt, k: number) => [number, number, number, number, number, number]): void => { const n = l.pts.length, b = M.p.length / 3; for (const p of l.pts) for (let k = 0; k < R; k++) { const [out, y, no, ny, ao, tone] = at(p, k), ln = Math.hypot(no, ny) || 1; M.p.push(p.x + p.nx * out, p.y + y, p.z + p.nz * out); M.n.push((p.nx * no) / ln, ny / ln, (p.nz * no) / ln); M.a.push(ao, 0, tone); } for (let i = 0; i < n; i++) for (let k = 0; k < R - 1; k++) { const a = b + i * R + k, d = b + ((i + 1) % n) * R + k; M.idx.push(a, d, a + 1, d, d + 1, a + 1); } };
  /** the cut edge has far more points than a scallop needs */
  const evenly = (l: Loop): Loop => { const n = Math.max(24, Math.round(l.len / (q === 'low' ? 0.32 : 0.23))); return n >= l.pts.length ? l : { ...l, pts: Array.from({ length: n }, (_, i) => l.at((i / n) * l.len)) }; };
  const lip = (l0: Loop, depth: number): void => {
    const l = evenly(l0);
    const g0 = tops.idx.length; strip(tops, l, 6, (p, k) => { const h = scallop(p.s, l.len, p.x), b = 0.10 + 0.05 * h, y = -(0.12 + 0.34 * h); return k === 0 ? [-0.05, 0.012, 0.1, 1, 1, 0.55] : k === 1 ? [b * 0.7, -0.015, 0.45, 0.9, 1, 0.55] : k === 2 ? [b + 0.05, -0.10, 1, 0.45, 1, 0.55] : k === 3 ? [b + 0.03, lerp(-0.10, y, 0.7), 1, 0.2, 1, 0.55] : k === 4 ? [b - 0.04, y, 1, -0.2, 0.8, 0.5] : [-0.02, y + 0.03, 0.2, -1, 0.4, 0.4]; }); fix(tops, g0);
    const s0 = soil.idx.length; strip(soil, l, 4, (p, k) => { const w = noise2(p.x * 0.9, p.z * 0.9) - 0.5; return k === 0 ? [-0.02, -0.06, 1, 0.1, 0.62, 0.5] : k === 1 ? [0.03 + w * 0.12, -0.30, 1, 0.05, 0.95, 0.5] : k === 2 ? [0.0 + w * 0.16, -0.62, 1, -0.05, 0.95, 0.5] : [-0.14 + w * 0.1, -depth, 1, -0.4, 0.5, 0.5]; }); fix(soil, s0);
  };
  // orientation of a strip follows the loop's direction
  const fix = (M: { p: number[]; n: number[]; idx: number[] }, from: number): void => { for (let i = from; i < M.idx.length; i += 3) { const [a, b, c] = [M.idx[i], M.idx[i + 1], M.idx[i + 2]], g = (k: number, o: number): number => M.p[k * 3 + o]; const ux = g(b, 0) - g(a, 0), uy = g(b, 1) - g(a, 1), uz = g(b, 2) - g(a, 2), vx = g(c, 0) - g(a, 0), vy = g(c, 1) - g(a, 1), vz = g(c, 2) - g(a, 2), nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * (M.n[a * 3] + M.n[b * 3]) + ny * (M.n[a * 3 + 1] + M.n[b * 3 + 1]) + nz * (M.n[a * 3 + 2] + M.n[b * 3 + 2]) < 0) { M.idx[i + 1] = c; M.idx[i + 2] = b; } } };

  /** courses of stone round a loop. sd = distance to the rim (negative inside) */
  const skirt = (l: Loop, drop: number, sd: (x: number, z: number) => number, small: number, r: Rng): void => {
    const sectors = Math.max(3, Math.round(l.len / 5.5)), bins: Block[][] = Array.from({ length: sectors }, () => []); const inward = (p: RimPt, s: number): [number, number, number, number] => { let x = p.x, z = p.z, nx = p.nx, nz = p.nz; const n = Math.max(1, Math.ceil(s / 0.4)); for (let i = 0; i < n; i++) { const e = 0.3; const gx = sd(x + e, z) - sd(x - e, z), gz = sd(x, z + e) - sd(x, z - e), L = Math.hypot(gx, gz); if (L > 0.12) { nx = lerp(nx, gx / L, 0.6); nz = lerp(nz, gz / L, 0.6); } x -= (nx * s) / n; z -= (nz * s) / n; } const L = Math.hypot(nx, nz) || 1; return [x, z, nx / L, nz / L]; };
    let d = 0.46; for (let lv = 0; d < drop * 0.95 && lv < 5; lv++) {
      const h = (lv === 0 ? 0.85 : r.range(1.05, 1.5)) * small, mid = d + h / 2, ins = insetAt(drop, mid + 0.1), w0 = (lv === 0 ? 1.7 : r.range(2.0, 2.7)) * small, shrink = Math.max(0.35, 1 - ins / 6.5), n = Math.max(4, Math.round((l.len * shrink) / w0)), off = r.next();
      for (let i = 0; i < n; i++) { const p = l.at(((i + off + r.range(-0.2, 0.2)) / n) * l.len); if (lv > 1 && r.chance(0.06)) continue; const jut = r.range(-0.24, 0.14) + (r.chance(0.2) ? 0.24 : 0), [x, z, nx, nz] = inward(p, Math.max(0, ins - jut) + 0.42); const hh = h * r.range(0.95, 1.3), w = ((l.len * shrink) / n) * r.range(0.95, 1.3), y = p.y - mid - r.range(-0.06, 0.1); const b = ashlar(r, [x, y, z], nx, nz, w, hh, 0.66 * lerp(1, 1.3, lv / 4), -0.14 - lv * 0.12, clamp01(toneAt(mid) + r.range(-0.12, 0.12)), chips); if (b.faces.length > 3) bins[Math.min(sectors - 1, Math.floor((p.s / l.len) * sectors))].push(b); }
      d += h * 0.94;
    }
    for (const b of bins) if (b.length) rock.push(meshBlocks(b, { r, floor: -99, soft: 0.13, centre: q !== 'low' && q !== 'medium' }));
  };
  for (const l of loops) {
    const isle = l.isle!, r = rng.fork('rock:' + isle.id); lip(l, 0.8); skirt(l, isle.drop, shore, 1, r);
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99; for (const p of l.pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } const st = 0.7, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st);
    rock.push(core((i, j) => { const x = x0 + i * st, z = z0 + j * st, s = -shore(x, z); if (s < 0.25 || isleAt(x, z) !== isle) return null; return [x, ground(x, z) - depthAt(isle.drop, s - 0.35) + 0.25, z]; }, nx, nz));
    // teeth: long in the middle, short and many toward the rim
    const T0: Block[] = []; let tries = 0; const spots: V3[] = []; while (tries++ < 700 && spots.length < 13) { const x = r.range(x0, x1), z = r.range(z0, z1), s = -shore(x, z); if (s < 1.2 || isleAt(x, z) !== isle) continue; const R = lerp(0.65, 1.5, smooth(1.2, 4.5, s)); if (spots.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + R) * 0.8)) continue; spots.push([x, z, R]); const L = lerp(1.2, 3.4, smooth(1.2, 4.5, s)) * r.range(0.75, 1.2); T0.push(tooth(r, x, z, ground(x, z) - depthAt(isle.drop, s - 0.35) + 0.6, L + 0.6, R, clamp01(toneAt(isle.drop + 0.3) + r.range(-0.2, 0.2)), q === 'low' ? 5 : 7)); }
    rock.push(meshBlocks(T0, { r, floor: -99, soft: 0.13, centre: false }));
  }
  // ---- islets: the same recipe on a teacup
  ISLETS.forEach((t, k) => {
    const r = rng.fork('islet' + k), n = 44, rad = (a: number): number => t.r * (0.86 + 0.28 * noise2(Math.cos(a) * 1.4 + k * 7, Math.sin(a) * 1.4)), top = (x: number, z: number): number => t.y + (noise2(x * 0.9, z * 0.9 + k) - 0.5) * 0.18 + 0.14 * smooth(t.r, 0, Math.hypot(x - t.x, z - t.z));
    const raw: V3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, q2 = rad(a), x = t.x + Math.cos(a) * q2, z = t.z + Math.sin(a) * q2; raw.push([x, top(x, z), z]); } const l = loopOf(raw, null); const sd = (x: number, z: number): number => Math.hypot(x - t.x, z - t.z) - rad(Math.atan2(z - t.z, x - t.x)); lip(l, 0.62); skirt(l, t.drop * 0.72, sd, 0.62, r);
    const T0: Block[] = []; for (let i = 0; i < 4; i++) { const a = i * 2.1 + r.next(), d = i ? t.r * r.range(0.3, 0.55) : 0; T0.push(tooth(r, t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.y - depthAt(t.drop * 0.72, t.r - d - 0.4) + 0.75, (i ? r.range(0.8, 1.4) : 1.9) * lerp(0.8, 1.2, t.r - 1) + 0.6, t.r * (i ? 0.3 : 0.42), r.range(0.3, 0.7), 7)); } rock.push(meshBlocks(T0, { r, floor: -99, soft: 0.13, centre: false }));
    const b = tops.p.length / 3, R = 5; for (let j = 0; j <= R; j++) for (let i = 0; i < n; i++) { const p = l.pts[i], f = j / R, x = lerp(t.x, p.x, f), z = lerp(t.z, p.z, f), y = f === 1 ? p.y : top(x, z), e = 0.08, gx = (top(x + e, z) - top(x - e, z)) / (2 * e), gz = (top(x, z + e) - top(x, z - e)) / (2 * e), L = Math.hypot(gx, 1, gz); tops.p.push(x, y + 0.012, z); tops.n.push(-gx / L, 1 / L, -gz / L); tops.a.push(1, 0, 0.55); } const f0 = tops.idx.length; for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const a = b + j * n + i, c = b + j * n + ((i + 1) % n); tops.idx.push(a, c, a + n, c, c + n, a + n); } fix(tops, f0);
  });
  let tris = geo.getIndex()!.count / 3; const add = (g: THREE.BufferGeometry, look: RockLook, name: string): void => { const m = new THREE.Mesh(g, rockMaterial(engine, look)); m.castShadow = name !== 'bedrock' || q !== 'low'; m.receiveShadow = true; m.name = name; m.matrixAutoUpdate = false; group.add(m); tris += g.getIndex()!.count / 3; geos.push(g); }; const geos: THREE.BufferGeometry[] = [geo];
  add(merge(rock), STONE, 'bedrock'); add(merge([soil]), { tex: 'soil', color: '#b0745a', wear: 0 }, 'soil'); add(merge([tops]), { tex: 'grass', color: TURF, wear: 0 }, 'islet-turf');
  return { group, loops, tris, dispose() { for (const g of geos) g.dispose(); } };
}
