/**
 * Cuts the one big mesh of a batch into pieces that lie together, so that what is out of the picture is not drawn, and the shadow map, which shares its work out mesh by mesh, gets even shares instead of one huge one.
 * Same material, same triangles, same vertices: not a pixel changes and no shader is added. The pieces cost a few draw calls, which these places have to spare.
 */
import * as THREE from 'three';

/** Finds the big still meshes directly under `root` and puts 2^`deep` pieces in the place of each. Call it before the first frame. */
export function pieces(root: THREE.Object3D, deep = 3, least = 30000): void {
  for (const o of [...root.children]) { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.name !== 'batch:solid' || !m.geometry.index || m.geometry.index.count / 3 < least) continue; const all = cut(m, deep); root.remove(m); root.add(...all); m.geometry.dispose(); }
}

function cut(m: THREE.Mesh, deep: number): THREE.Mesh[] {
  const g = m.geometry, I = g.index!.array, P = g.attributes.position.array, T = I.length / 3, cell = new Uint8Array(T), at = [new Float32Array(T), new Float32Array(T)];
  // the small parts lie last and throw no shade: the batch says how far to draw for the shadow map. The order is kept, so the same holds in every piece
  (m.onBeforeShadow as () => void)(); const casts = Math.min(g.drawRange.count, I.length) / 3; (m.onAfterShadow as () => void)();
  for (let t = 0; t < T; t++) for (let k = 0; k < 2; k++) at[k][t] = (P[I[t * 3] * 3 + k * 2] + P[I[t * 3 + 1] * 3 + k * 2] + P[I[t * 3 + 2] * 3 + k * 2]) / 3;
  // halve it again and again, each time across its longer side and where half of the triangles lie
  for (let d = 0; d < deep; d++) {
    const n = 1 << d, lo = new Float32Array(n * 2).fill(1e9), hi = new Float32Array(n * 2).fill(-1e9), sum = new Uint32Array(n), BINS = 256, bins = new Uint32Array(n * BINS), line = new Float32Array(n), side = new Uint8Array(n);
    for (let t = 0; t < T; t++) { const c = cell[t]; sum[c]++; for (let k = 0; k < 2; k++) { const v = at[k][t], i = c * 2 + k; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; } }
    for (let c = 0; c < n; c++) side[c] = hi[c * 2] - lo[c * 2] >= hi[c * 2 + 1] - lo[c * 2 + 1] ? 0 : 1;
    const bin = (c: number, t: number): number => { const i = c * 2 + side[c]; return Math.min(BINS - 1, Math.floor(((at[side[c]][t] - lo[i]) / Math.max(1e-6, hi[i] - lo[i])) * BINS)); };
    for (let t = 0; t < T; t++) bins[cell[t] * BINS + bin(cell[t], t)]++;
    for (let c = 0; c < n; c++) { let q = 0, b = 0; while (b < BINS - 1 && q + bins[c * BINS + b] <= sum[c] / 2) q += bins[c * BINS + b++]; line[c] = Math.max(1, b); }
    for (let t = 0; t < T; t++) { const c = cell[t]; cell[t] = c * 2 + (bin(c, t) >= line[c] ? 1 : 0); }
  }
  const out: THREE.Mesh[] = [], to = new Int32Array(P.length / 3);
  for (let c = 0; c < 1 << deep; c++) {
    const idx: number[] = [], from: number[] = []; let shade = 0; to.fill(-1);
    for (let t = 0; t < T; t++) { if (cell[t] !== c) continue; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (to[v] < 0) { to[v] = from.length; from.push(v); } idx.push(to[v]); } if (t < casts) shade = idx.length; }
    if (!idx.length) continue; const q = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const s = a.itemSize, A = a.array, B = new (A.constructor as new (n: number) => THREE.TypedArray)(from.length * s); for (let i = 0; i < from.length; i++) for (let j = 0; j < s; j++) B[i * s + j] = A[from[i] * s + j]; const w = new THREE.BufferAttribute(B, s, a.normalized); w.gpuType = a.gpuType; q.setAttribute(name, w); }
    q.setIndex(new THREE.BufferAttribute(from.length < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 1)); q.computeBoundingSphere();
    const p = new THREE.Mesh(q, m.material); p.name = m.name; p.layers.mask = m.layers.mask; p.castShadow = m.castShadow && shade > 0; p.receiveShadow = m.receiveShadow; p.customDepthMaterial = m.customDepthMaterial; p.userData = { ...m.userData }; p.renderOrder = m.renderOrder;
    p.position.copy(m.position); p.quaternion.copy(m.quaternion); p.scale.copy(m.scale);
    if (shade < idx.length) { p.onBeforeShadow = () => q.setDrawRange(0, shade); p.onAfterShadow = () => q.setDrawRange(0, Infinity); } out.push(p);
  }
  return out;
}
