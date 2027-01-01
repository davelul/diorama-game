/** The pool of the oasis. Nothing in this desert is as quiet: no waves are reckoned here, only looked at. One mesh, one draw call, the shader it shares with the blowing sand (haze.ts). */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { KIND, haze } from './haze';
import { POOL, WATER_Y, ground } from './land';

export class Mirror {
  readonly mesh: THREE.Mesh;
  constructor(low: boolean) {
    const s = low ? 0.5 : 0.3, x0 = POOL.x - 14.5, z0 = POOL.z - 12, nx = Math.ceil(29 / s), nz = Math.ceil(24 / s), P: number[] = [], H: number[] = [], I: number[] = [], deep = (x: number, z: number): number => WATER_Y - ground(x, z);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * s, z = z0 + j * s; P.push(x, WATER_Y, z); H.push(deep(x, z)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 1, a + nx + 2]; if (q.some((k) => H[k] > 0)) I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, haze(KIND.POOL)); this.mesh.name = 'pool'; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -3; this.mesh.userData.noContact = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
