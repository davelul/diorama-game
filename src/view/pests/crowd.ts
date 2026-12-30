/** Instanced crowd renderer: one draw per type and layer (body, wings, fur). All poses share a float texture. */
import * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { HEAD, makeMaterials, TEXW, type PestMaterials } from './shader';
import type { Rig } from './rig';
import type { PestModel, PestView, PoseEnv } from './types';

const CAP = 512;
class Batch {
  n = 0; readonly base = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); readonly meshes: THREE.Mesh[] = [];
  constructor(readonly model: PestModel, mats: PestMaterials, root: THREE.Object3D, matrix?: THREE.Matrix4) {
    this.base.setUsage(THREE.DynamicDrawUsage); void matrix;
    const add = (src: THREE.BufferGeometry | undefined, mat: THREE.Material, depth: THREE.Material | null, order: number): void => {
      if (!src) return; const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setAttribute('iBase', this.base); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!depth; if (depth) m.customDepthMaterial = depth; m.renderOrder = order; m.visible = false; m.name = `pest:${model.type}`; root.add(m); this.meshes.push(m);
    };
    add(model.body, mats.body, mats.bodyDepth, 0); add(model.fur, mats.fur, null, 1); add(model.wing, mats.wing, mats.wingDepth, 2);
  }
}
export class Crowd {
  data = new Float32Array(TEXW * 32 * 4); tex: THREE.DataTexture; readonly mats: PestMaterials; readonly batches = new Map<EnemyId, Batch>(); private cur = 0;
  readonly group = new THREE.Group();
  constructor(readonly rig: Rig) { this.tex = this.mk(32); this.mats = makeMaterials(this.tex); this.group.name = 'pests'; this.group.matrixAutoUpdate = false; }
  private mk(h: number): THREE.DataTexture { const t = new THREE.DataTexture(this.data, TEXW, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  ensure(m: PestModel): Batch { let b = this.batches.get(m.type); if (!b) { b = new Batch(m, this.mats, this.group); this.batches.set(m.type, b); } return b; }
  begin(): void { this.cur = 0; for (const b of this.batches.values()) b.n = 0; }
  /** Pose one pest and append it. */
  add(v: PestView, env: PoseEnv): void {
    const m = v.model, b = this.ensure(m); if (b.n >= CAP) return;
    const need = HEAD + m.bones * 3;
    if ((this.cur + need) * 4 > this.data.length) { const o = this.data; this.data = new Float32Array(o.length * 2); this.data.set(o); this.tex.dispose(); this.tex = this.mk(this.data.length / 4 / TEXW); this.mats.bones.value = this.tex; }
    const h = this.cur * 4, D = this.data;
    m.pose(this.rig.at(D, h + HEAD * 4), v, env); // may refine status values
    D[h] = v.hit; D[h + 1] = v.burn; D[h + 2] = v.poison; D[h + 3] = v.frost; D[h + 4] = v.sleep; D[h + 5] = v.elite; D[h + 6] = v.shield; D[h + 7] = v.dissolve;
    D[h + 8] = v.seed; D[h + 9] = v.stitch; D[h + 10] = v.brittle; D[h + 11] = v.glow; D[h + 12] = v.clock % 1000; D[h + 13] = v.swX; D[h + 14] = v.swY; D[h + 15] = v.swZ;
    (b.base.array as Float32Array)[b.n++] = this.cur; this.cur += need;
  }
  end(): void {
    this.tex.needsUpdate = true;
    for (const b of this.batches.values()) { b.base.needsUpdate = b.n > 0; for (const m of b.meshes) { m.visible = b.n > 0; (m.geometry as THREE.InstancedBufferGeometry).instanceCount = b.n; } }
  }
  dispose(): void { this.group.removeFromParent(); this.tex.dispose(); for (const b of this.batches.values()) for (const m of b.meshes) m.geometry.dispose(); for (const m of [this.mats.body, this.mats.wing, this.mats.fur, this.mats.bodyDepth, this.mats.wingDepth]) m.dispose(); }
}
