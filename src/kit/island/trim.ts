/**
 * Cuts the ground and the water of a level along the outline of its island, where bays have been bitten out of it (Edge). Every triangle is cut exactly; the stones of the lip stand over the seam.
 *   trim([land.mesh, water.group], edge)      before the first picture. Meshes that do not lie flat (the cut side of the water) are hidden
 */
import * as THREE from 'three';
import type { Edge } from './form';

export function trim(what: THREE.Object3D[], edge: Edge, grow = 0): void {
  for (const w of what) w.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.name === 'water-side') m.visible = false; else if (m.name === 'terrain' || m.name === 'water-top') cut(m.geometry, (x, z) => edge.sd(x, z) - grow); });
}
function cut(g: THREE.BufferGeometry, sd: (x: number, z: number) => number): void {
  const names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n] as THREE.BufferAttribute), P = g.attributes.position, n0 = P.count, src = g.index!.array, D = new Float32Array(n0), more: number[][] = names.map(() => []), idx: number[] = [], seen = new Map<number, number>(); let n = n0; for (let i = 0; i < n0; i++) D[i] = sd(P.getX(i), P.getZ(i));
  const mid = (a: number, b: number): number => { if (a > b) { const t = a; a = b; b = t; } const key = a * 16777216 + b, had = seen.get(key); if (had !== undefined) return had; let lo = D[a] <= 0 ? 0 : 1, hi = 1 - lo; const ax = P.getX(a), az = P.getZ(a), bx = P.getX(b), bz = P.getZ(b); for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (sd(ax + (bx - ax) * m, az + (bz - az) * m) > 0) hi = m; else lo = m; } A.forEach((t, j) => { const s = t.itemSize, v = t.array; for (let k = 0; k < s; k++) more[j].push(v[a * s + k] + (v[b * s + k] - v[a * s + k]) * lo); }); seen.set(key, n); return n++; };
  for (let i = 0; i < src.length; i += 3) { const t = [src[i], src[i + 1], src[i + 2]], out = t.filter((v) => D[v] > 0).length; if (out === 3) continue; if (!out) { idx.push(t[0], t[1], t[2]); continue; } const q: number[] = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (D[a] <= 0) q.push(a); if (D[a] <= 0 !== D[b] <= 0) q.push(mid(a, b)); } for (let k = 1; k < q.length - 1; k++) idx.push(q[0], q[k], q[k + 1]); }
  if (n > n0) A.forEach((t, j) => { const C = t.array.constructor as new (n: number) => Float32Array, v = new C(n * t.itemSize); v.set(t.array as Float32Array); v.set(more[j], n0 * t.itemSize); g.setAttribute(names[j], new THREE.BufferAttribute(v, t.itemSize, t.normalized)); }); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
}
