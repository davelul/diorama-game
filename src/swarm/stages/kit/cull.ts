/**
 * An arena is three to four screens wide, so only what is looked at may cost anything. Two helpers for the art of an arena (three.js side):
 *   cutGround(T)             the terrain in squares with bounds of their own, one material
 *   const seen = new InView(); seen.add(group); … seen.update(engine)   every InstancedMesh below `group` (plants, rocks) keeps ONE draw call and holds only the instances in view.
 * It also takes the squares of ground and grass and the cut edge of the land (its layers, stones and wooden foot): squares are tested by their boxes, which lie flat, not by the balls round them;
 * the edge is only drawn when the picture reaches it. Whatever is left out this way goes on throwing its shadow, and the engine still counts it when it measures how high the land stands (userData.fit).
 * Shadows are cast by stand-ins that keep all instances: they stand still, so the kept shadow map draws them once.
 * Order: build everything → T.settle(group) (contact marks need all of it) → seen.add(group) → every frame seen.update(engine).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER } from '@/render/shared';
import type { Terrain } from '@/kit/terrain';

/** Cut the ground into squares of about `cell` units. `cast`: let it throw shadows (only needed with steep hills). */
export function cutGround(T: Terrain, cell = 28, cast = false): void {
  const g = T.mesh.geometry, I = g.index!.array, P = g.attributes.position.array as Float32Array, b = g.boundingBox!, nx = Math.max(1, Math.round((b.max.x - b.min.x) / cell)), nz = Math.max(1, Math.round((b.max.z - b.min.z) / cell)), w = (b.max.x - b.min.x) / nx, d = (b.max.z - b.min.z) / nz;
  const T3 = I.length / 3, of = new Uint8Array(T3), n = new Uint32Array(nx * nz); for (let t = 0; t < T3; t++) { const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3, x = (P[i] + P[j] + P[k]) / 3, z = (P[i + 2] + P[j + 2] + P[k + 2]) / 3; const c = Math.min(nz - 1, Math.floor((z - b.min.z) / d)) * nx + Math.min(nx - 1, Math.floor((x - b.min.x) / w)); of[t] = c; n[c]++; }
  const idx = Array.from(n, (q) => new Uint32Array(q * 3)), at = new Uint32Array(nx * nz); for (let t = 0; t < T3; t++) { const c = of[t], o = at[c]; idx[c][o] = I[t * 3]; idx[c][o + 1] = I[t * 3 + 1]; idx[c][o + 2] = I[t * 3 + 2]; at[c] = o + 3; }
  T.group.remove(T.mesh); const V = new THREE.Vector3();
  for (const a of idx) { if (!a.length) continue; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(a, 1)); const box = (q.boundingBox = new THREE.Box3()); for (const v of a) box.expandByPoint(V.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(q, T.mesh.material); m.name = 'terrain'; m.receiveShadow = true; m.castShadow = cast; m.matrixAutoUpdate = false; m.userData.noContact = true; T.group.add(m); }
}

interface Pack { m: THREE.InstancedMesh; mat: Float32Array; col: Float32Array | null; /** x, y, z, radius of each */ ball: Float32Array; n: number }
const F = new THREE.Frustum(), M = new THREE.Matrix4(), C = new THREE.Vector3(), Q = new THREE.Vector3(), I4 = new THREE.Matrix4();
/** how far below zero the eye may look before it can see past the edge: low shores */ const DEEP = -2.5;
export class InView {
  private packs: Pack[] = []; private squares: { m: THREE.Object3D; box: THREE.Box3 }[] = []; private rim: THREE.Object3D[] = []; private land: THREE.Box3 | null = null; private last = new Float32Array(16); private old = new THREE.Matrix4(); private fresh = true;
  /** `slack`: units things may stand outside the picture; the packs are only sorted again after the camera has gone half of it */
  constructor(private slack = 3) {}
  /** Take over every instanced mesh below `root` (at least `least` instances). Their group must stand at the origin. */
  add(root: THREE.Object3D, least = 4): this {
    const found: THREE.InstancedMesh[] = []; root.updateWorldMatrix(true, true); root.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && m.count >= least && m.layers.mask === 1 << LAYER.OPAQUE && !m.userData.keep) found.push(m); });
    root.traverse((o) => {
      const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || m.layers.mask !== 1 << LAYER.OPAQUE) return;
      if ((m.name === 'grass' || m.name === 'terrain') && g.boundingBox && m.matrixWorld.equals(I4)) { const box = g.boundingBox.clone().expandByScalar(this.slack * 0.5 + 0.3); box.max.y += 2; /* ground that heaves */ this.squares.push({ m, box }); m.frustumCulled = false; m.userData.fit = true; }
      else if (m.name === 'strata' && m.matrixWorld.equals(I4)) { g.computeBoundingBox(); this.land = g.boundingBox!.clone(); }
    });
    if (this.land) root.traverse((o) => { if (['strata', 'plinth', 'feet', 'nameplate'].includes(o.name) || o.parent?.name === 'embeds') { this.rim.push(o); o.userData.fit = true; if ((o as THREE.InstancedMesh).isInstancedMesh) o.userData.keep = true; } });
    for (const m of found) { if (m.userData.keep) continue;
      const n = m.count, src = (m.instanceMatrix.array as Float32Array).slice(0, n * 16), g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, ball = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { M.fromArray(src, i * 16); C.copy(s.center).applyMatrix4(M); ball[i * 4] = C.x; ball[i * 4 + 1] = C.y; ball[i * 4 + 2] = C.z; ball[i * 4 + 3] = s.radius * M.getMaxScaleOnAxis(); }
      if (m.castShadow) { const c = new THREE.InstancedMesh(g, m.material, 1); c.instanceMatrix = new THREE.InstancedBufferAttribute(src.slice(), 16); c.count = n; c.customDepthMaterial = m.customDepthMaterial; c.userData = { sways: true, noContact: true }; c.layers.set(LAYER.SHADOW); c.castShadow = true; c.name = m.name + '-shadow'; c.computeBoundingSphere(); m.parent!.add(c); m.castShadow = false; }
      m.computeBoundingBox(); m.computeBoundingBox = () => {}; m.computeBoundingSphere(); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor?.setUsage(THREE.DynamicDrawUsage);
      this.packs.push({ m, mat: src, col: m.instanceColor ? (m.instanceColor.array as Float32Array).slice(0, n * 3) : null, ball, n });
    }
    this.fresh = true; return this;
  }
  update(e: Engine): void {
    const cam = e.camera; cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (!this.fresh) { const a = cam.matrixWorld.elements, b = this.last, d = Math.abs(a[12] - b[12]) + Math.abs(a[13] - b[13]) + Math.abs(a[14] - b[14]), t = Math.abs(a[8] - b[8]) + Math.abs(a[9] - b[9]) + Math.abs(a[10] - b[10]), p = cam.projectionMatrix.elements, q = this.old.elements; if (d < this.slack * 0.5 && t < 0.01 && p[0] === q[0] && p[5] === q[5]) return; }
    this.fresh = false; this.last.set(cam.matrixWorld.elements); this.old.copy(cam.projectionMatrix); F.setFromProjectionMatrix(M); const P = F.planes, sl = this.slack;
    const show = (o: THREE.Object3D, on: boolean): void => { o.layers.mask = (o.layers.mask & ~((1 << LAYER.OPAQUE) | (1 << LAYER.SHADOW))) | (1 << (on ? LAYER.OPAQUE : LAYER.SHADOW)); /* the higher bits belong to render/shadows.ts */ }; for (const q of this.squares) show(q.m, F.intersectsBox(q.box)); if (this.land) { const on = this.past(cam); for (const o of this.rim) show(o, on); }
    for (const p of this.packs) {
      const B = p.ball, to = p.m.instanceMatrix.array as Float32Array, tc = p.col ? (p.m.instanceColor!.array as Float32Array) : null; let k = 0;
      next: for (let i = 0, o = 0; i < p.n; i++, o += 4) {
        const x = B[o], y = B[o + 1], z = B[o + 2], r = -B[o + 3] - sl; for (let q = 0; q < 4; q++) { const l = P[q], v = l.normal; if (v.x * x + v.y * y + v.z * z + l.constant < r) continue next; }
        const a = i * 16, b = k * 16; for (let q = 0; q < 16; q++) to[b + q] = p.mat[a + q]; if (tc) { tc[k * 3] = p.col![i * 3]; tc[k * 3 + 1] = p.col![i * 3 + 1]; tc[k * 3 + 2] = p.col![i * 3 + 2]; } k++;
      }
      p.m.count = k; p.m.visible = k > 0; if (!k) continue; const im = p.m.instanceMatrix, ic = p.m.instanceColor; im.clearUpdateRanges(); im.addUpdateRange(0, k * 16); im.needsUpdate = true; if (ic) { ic.clearUpdateRanges(); ic.addUpdateRange(0, k * 3); ic.needsUpdate = true; }
    }
  }
  /** does the picture reach the edge of the land? The four corners are followed down to a little below zero; four units in from the edge is near enough, rounded corners included */
  private past(cam: THREE.Camera): boolean {
    const b = this.land!, e = cam.matrixWorld.elements; for (const x of [-1, 1]) for (const y of [-1, 1]) {
      Q.set(x, y, 0.5).unproject(cam); const dx = Q.x - e[12], dy = Q.y - e[13], dz = Q.z - e[14]; if (dy > -1e-4) return true; const t = (DEEP - e[13]) / dy, X = e[12] + dx * t, Z = e[14] + dz * t; if (X < b.min.x + 4 || X > b.max.x - 4 || Z < b.min.z + 4 || Z > b.max.z - 4) return true;
    } return false;
  }
}
