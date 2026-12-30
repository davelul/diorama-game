/** Instanced crowd renderer: one draw per type and layer (body, wings, fur). All poses share a float texture. */
import * as THREE from 'three';
import type { EnemyId } from '@/sim/types';
import { HEAD, makeMaterials, TEXW, type PestMaterials } from './shader';
import type { Rig } from './rig';
import type { PestModel, PestView, PoseEnv } from './types';

const CAP = 512;
class Batch {
  n = 0; /** nearest instance to the eye, squared */ near = 1e12; fine: THREE.Mesh[] | null = null; readonly base = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); readonly meshes: THREE.Mesh[] = [];
  constructor(readonly model: PestModel, private readonly mats: PestMaterials, private readonly root: THREE.Object3D) { this.base.setUsage(THREE.DynamicDrawUsage); this.mesh(model, this.meshes); }
  mesh(model: PestModel, out: THREE.Mesh[]): THREE.Mesh[] {
    const { mats, root } = this; const add = (src: THREE.BufferGeometry | undefined, mat: THREE.Material, depth: THREE.Material | null, order: number): void => {
      if (!src) return; const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setAttribute('iBase', this.base); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!depth; if (depth) m.customDepthMaterial = depth; m.renderOrder = order; m.visible = false; m.name = `pest:${model.type}`; root.add(m); out.push(m);
    };
    add(model.body, mats.body, mats.bodyDepth, 0); add(model.fur, mats.fur, null, 1); add(model.wing, mats.wing, mats.wingDepth, 2); return out;
  }
}
export class Crowd {
  data: Float32Array; tex: THREE.DataTexture; readonly mats: PestMaterials; readonly batches = new Map<EnemyId, Batch>(); private cur = 0;
  readonly group = new THREE.Group(); /** viewpoint and pixels per unit at distance 1; `fineAt` px per unit and closer uses the fine sculpt */ readonly eye = new THREE.Vector3(); px = 0; fineAt = 125; fine: ((t: EnemyId) => PestModel) | null = null;
  constructor(readonly rig: Rig, rows = 32) { this.data = new Float32Array(TEXW * rows * 4); this.tex = this.mk(rows); this.mats = makeMaterials(this.tex); this.group.name = 'pests'; this.group.matrixAutoUpdate = false; }
  private mk(h: number): THREE.DataTexture { const t = new THREE.DataTexture(this.data, TEXW, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  ensure(m: PestModel): Batch { let b = this.batches.get(m.type); if (!b) { b = new Batch(m, this.mats, this.group); this.batches.set(m.type, b); } return b; }
  /** texels written this frame */ get used(): number { return this.cur; }
  begin(): void { this.cur = 0; for (const b of this.batches.values()) { b.n = 0; b.near = 1e12; } }
  /** Pose one pest and append it. */
  add(v: PestView, env: PoseEnv): void {
    const m = v.model, b = this.ensure(m); if (b.n >= CAP) return;
    const need = HEAD + m.bones * 3;
    if ((this.cur + need) * 4 > this.data.length) { const o = this.data; this.data = new Float32Array(o.length * 2); this.data.set(o); this.tex.dispose(); this.tex = this.mk(this.data.length / 4 / TEXW); this.mats.bones.value = this.tex; }
    const d2 = (v.x - this.eye.x) ** 2 + (v.y - this.eye.y) ** 2 + (v.z - this.eye.z) ** 2; if (d2 < b.near) b.near = d2;
    const h = this.cur * 4, D = this.data;
    m.pose(this.rig.at(D, h + HEAD * 4), v, env); // may refine status values
    D[h] = v.hit; D[h + 1] = v.burn; D[h + 2] = v.poison; D[h + 3] = v.frost; D[h + 4] = v.sleep; D[h + 5] = v.elite; D[h + 6] = v.shield; D[h + 7] = v.dissolve;
    D[h + 8] = v.seed; D[h + 9] = v.stitch; D[h + 10] = v.brittle; D[h + 11] = v.glow; D[h + 12] = v.clock % 1000; D[h + 13] = v.swX; D[h + 14] = v.swY; D[h + 15] = v.swZ;
    (b.base.array as Float32Array)[b.n++] = this.cur; this.cur += need;
  }
  end(): void {
    // only the rows that were written go to the GPU
    this.tex.clearUpdateRanges(); for (let r = 0; r * TEXW < this.cur; r++) this.tex.addUpdateRange(r * TEXW * 4, TEXW * 4);
    if (this.cur) this.tex.needsUpdate = true; let built = false;
    for (const b of this.batches.values()) {
      if (b.n) { b.base.clearUpdateRanges(); b.base.addUpdateRange(0, b.n); b.base.needsUpdate = true; } const close = !!this.fine && b.n > 0 && this.px / Math.sqrt(b.near) > this.fineAt * (b.fine?.[0].visible ? 0.88 : 1);
      if (close && !b.fine && !built) { b.fine = b.mesh(this.fine!(b.model.type), []); built = true; } // one per frame, so photo mode never stalls
      const fine = close && !!b.fine; for (const m of b.meshes) { m.visible = b.n > 0 && !fine; (m.geometry as THREE.InstancedBufferGeometry).instanceCount = b.n; }
      if (b.fine) for (const m of b.fine) { m.visible = fine; (m.geometry as THREE.InstancedBufferGeometry).instanceCount = b.n; }
    }
  }
  dispose(): void { this.group.removeFromParent(); this.tex.dispose(); for (const b of this.batches.values()) for (const m of [...b.meshes, ...(b.fine ?? [])]) m.geometry.dispose(); for (const m of [this.mats.body, this.mats.wing, this.mats.fur, this.mats.bodyDepth, this.mats.wingDepth]) m.dispose(); }
}
