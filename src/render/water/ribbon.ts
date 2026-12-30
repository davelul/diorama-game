/** Ribbon meshes along a path, shared by streams and lava rivers. */
import * as THREE from 'three';
import { lerp } from '@/core/math';
export type PathPoint = [number, number] | [number, number, number]; // x,z or x,y,z
export interface RibbonSample { x: number; y: number; z: number; tx: number; tz: number; s: number; w: number; slope: number }
export interface RibbonOptions { path: PathPoint[]; width: number | ((s01: number) => number); bed?: (x: number, z: number) => number; depth: number; step?: number }
export function sampleRibbon(o: RibbonOptions): RibbonSample[] {
  const has3 = o.path[0].length === 3, P = o.path.map((p) => (p.length === 3 ? new THREE.Vector3(p[0], p[1], p[2]) : new THREE.Vector3(p[0], 0, p[1])));
  const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), L = c.getLength(), n = Math.max(4, Math.ceil(L / (o.step ?? 0.3))), pts = c.getSpacedPoints(n), out: RibbonSample[] = [];
  for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], t = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.push({ x: pts[i].x, y: has3 ? pts[i].y : (o.bed?.(pts[i].x, pts[i].z) ?? 0) + o.depth, z: pts[i].z, tx: (b.x - a.x) / t, tz: (b.z - a.z) / t, s: (i / n) * L, w: typeof o.width === 'number' ? o.width : o.width(i / n), slope: 0 }); }
  if (!has3) { for (let i = 1; i <= n; i++) out[i].y = Math.min(out[i].y, out[i - 1].y); for (let k = 0; k < 4; k++) { const y = out.map((p) => p.y); for (let i = 1; i < n; i++) out[i].y = (y[i - 1] + 2 * y[i] + y[i + 1]) / 4; } } // water never runs uphill
  for (let i = 0; i <= n; i++) { const a = out[Math.max(0, i - 2)], b = out[Math.min(n, i + 2)]; out[i].slope = Math.max(0, (a.y - b.y) / Math.max(0.01, b.s - a.s)); }
  return out;
}
/** nearest (s, lateral) of a world point; lateral positive to the right of travel */
export function toRibbon(S: RibbonSample[], x: number, z: number): { i: number; s: number; lat: number } { let bi = 0, bd = 1e9; for (let i = 0; i < S.length; i++) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } const p = S[bi], dx = x - p.x, dz = z - p.z; return { i: bi, s: p.s + dx * p.tx + dz * p.tz, lat: -dx * p.tz + dz * p.tx }; }
/** geometry with attributes position, normal, aS = (s, lateral units), aL = lateral −1..1, aV = (velocity xz), aK = (slope, depth guess) */
export function ribbonGeometry(S: RibbonSample[], across: number, speed: (p: RibbonSample) => number, depthAt: (x: number, z: number, y: number, l: number) => number, lift?: (s: number, lat: number, p: RibbonSample) => number): THREE.BufferGeometry {
  const m = across, n = S.length, pos = new Float32Array(n * (m + 1) * 3), aS = new Float32Array(n * (m + 1) * 2), aL = new Float32Array(n * (m + 1)), aV = new Float32Array(n * (m + 1) * 2), aK = new Float32Array(n * (m + 1) * 2), idx: number[] = []; let k = 0;
  for (let i = 0; i < n; i++) { const p = S[i], v = speed(p); for (let j = 0; j <= m; j++) { const l = (j / m) * 2 - 1, lat = l * p.w * 0.5, x = p.x - p.tz * lat, z = p.z + p.tx * lat, y = p.y + (lift?.(p.s, lat, p) ?? 0); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; aS[k * 2] = p.s; aS[k * 2 + 1] = lat; aL[k] = l; const e = v * lerp(1, 0.35, l * l); aV[k * 2] = p.tx * e; aV[k * 2 + 1] = p.tz * e; aK[k * 2] = p.slope; aK[k * 2 + 1] = depthAt(x, z, y, l); k++; } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 2)); g.setAttribute('aL', new THREE.BufferAttribute(aL, 1)); g.setAttribute('aV', new THREE.BufferAttribute(aV, 2)); g.setAttribute('aK', new THREE.BufferAttribute(aK, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nn = g.attributes.normal; if (nn.getY(Math.floor(nn.count / 2)) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); } g.computeBoundingSphere(); g.boundingSphere!.radius += 1; return g;
}
