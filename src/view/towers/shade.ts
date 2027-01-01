/**
 * One shadow for the whole board. On low and medium quality the towers do not each draw into the shadow map: their smallest models lie in one geometry here, with all their joints in one texture, and that is a single draw call for everybody.
 * The geometry is put together anew when somebody is built, grows or goes, which is a matter of copying; the joints are copied every frame.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import type { Rig } from './rig';

class Bones extends THREE.Skeleton { constructor() { super([], []); } override update(): void { /* written by hand */ } override computeBoneTexture(): this { return this; } }
/** texels a side: room for 4096 joints, four times what a full board has */
const SIDE = 128, MOST = (SIDE * SIDE) / 4;

export class Shade {
  readonly mesh: THREE.SkinnedMesh; private buf = new Float32Array(SIDE * SIDE * 4); private tex = new THREE.DataTexture(this.buf, SIDE, SIDE, THREE.RGBAFormat, THREE.FloatType); private on: Rig[] = []; private base: number[] = [];
  constructor(parent: THREE.Object3D) {
    const sk = new Bones(); sk.boneTexture = this.tex; sk.boneMatrices = this.buf; const m = (this.mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ name: 'tower-shade' }))); m.name = 'tower-shade'; m.bindMode = THREE.DetachedBindMode; m.skeleton = sk; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = true; m.visible = false; m.layers.set(LAYER.SHADOW); parent.add(m);
  }
  /** everybody who stands. Whoever has no small model yet, or will not throw any shadow, is left to itself */
  update(rigs: readonly Rig[]): void {
    let n = 0, same = true, joints = 0; for (const r of rigs) { const can = !!r.d.lod && r.d.solid.userData.casts !== false && joints + r.d.joints.length <= MOST; r.casts(!can); if (!can) continue; joints += r.d.joints.length; if (this.on[n] !== r) { same = false; this.on[n] = r; } n++; }
    if (!same || this.on.length !== n) { this.on.length = n; this.join(); } this.mesh.visible = n > 0; if (!n) return;
    const B = this.buf; this.on.forEach((r, k) => {
      const e = r.root.matrixWorld.elements, M = r.bones; let o = this.base[k] * 16; for (let i = 16, l = r.d.joints.length * 16; i < l; i += 16) { o += 16; for (let c = 0; c < 4; c++) { const q = i + c * 4, x = M[q], y = M[q + 1], z = M[q + 2], t = c === 3 ? 1 : 0, p = o + c * 4; B[p] = e[0] * x + e[4] * y + e[8] * z + e[12] * t; B[p + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] * t; B[p + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] * t; B[p + 3] = t; } }
    }); this.tex.needsUpdate = true;
  }
  private join(): void {
    let nv = 0, ni = 0, at = 0; for (const r of this.on) { const s = r.d.lod!.shade; nv += s.joint.length; ni += s.idx.length; } const P = new Float32Array(nv * 3), J = new Uint16Array(nv * 4), W = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0; this.base.length = 0;
    for (const r of this.on) { const s = r.d.lod!.shade, n = s.joint.length; P.set(s.pos, v * 3); for (let k = 0; k < n; k++) { J[(v + k) * 4] = at + s.joint[k]; W[(v + k) * 4] = 255; } for (let k = 0; k < s.idx.length; k++) I[i++] = s.idx[k] + v; v += n; this.base.push(at); at += r.d.joints.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.mesh.geometry.dispose(); this.mesh.geometry = g;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.tex.dispose(); }
}
