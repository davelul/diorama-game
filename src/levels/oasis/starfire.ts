/**
 * Two lights that came down with the star: blue fire in the bowls of the wind towers, and nine stars on the floor of the pool.
 *   skyFire([[x, y, z, height], ...], hearths)   one mesh, one draw call, whatever the number of flames
 *   WellStars                                    lying on the sand under the water: bright at noon, out at night, when they are up in the sky with the others
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { hazeMat } from './haze';
import { WATER_Y, ground } from './land';

type P4 = [number, number, number, number];
/** at = blue fire, warm = the ordinary kind that people made themselves */
export function skyFire(at: P4[], warm: P4[] = []): THREE.Mesh & { dispose(): void } {
  const all = [...at, ...warm];
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.5, 0, 1, -0.5, 0, 1, 1.5, 0, -1, 1.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(all.flat()), 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((_, i) => [i < at.length ? 0 : 1, 0, 0, 0])), 4)); g.instanceCount = all.length;
  const m = hazeMat('fire');
  const o = new THREE.Mesh(g, m) as unknown as THREE.Mesh & { dispose(): void }; o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 6; o.name = 'sky fire'; o.userData.noFit = true; o.dispose = (): void => { g.dispose(); m.dispose(); }; return o;
}

/** [x, z, size] from the middle of the well: a jug with its handle, if you are thirsty */
const STARS: [number, number, number][] = [[-1.9, -1.2, 0.95], [-0.75, -1.75, 0.66], [0.7, -1.5, 0.8], [1.75, -0.7, 1.1], [1.5, 0.75, 0.72], [0.55, 1.7, 0.95], [-0.75, 1.45, 0.66], [-1.5, 0.35, 0.8], [0.05, 0.0, 1.4]], LINES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 8], [8, 5]];
export class WellStars {
  readonly mesh: THREE.Mesh; /** 0..1 */ readonly k = { value: 1 };
  constructor(x = -9.5, z = 20) {
    const P: number[] = [], Q: number[] = [], I: number[] = [], y = (a: number, b: number): number => WATER_Y - (WATER_Y - ground(a, b)) * 0.72;
    const quad = (c: [number, number][], kind: number, ph: number): void => { const o = P.length / 3, uv = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; c.forEach(([a, b], i) => { P.push(a, y(a, b), b); Q.push(uv[i][0], uv[i][1], kind, ph); }); I.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    for (const [i, j] of LINES) { const a = STARS[i], b = STARS[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, s0 = 0.34 * a[2], s1 = 0.34 * b[2], w = 0.05, A = [x + a[0] + ux * s0, z + a[1] + uz * s0], B = [x + b[0] - ux * s1, z + b[1] - uz * s1]; quad([[A[0] - uz * w, A[1] + ux * w], [B[0] - uz * w, B[1] + ux * w], [B[0] + uz * w, B[1] - ux * w], [A[0] + uz * w, A[1] - ux * w]], 1, 0); }
    STARS.forEach(([a, b, s], i) => { const q = 0.35 * Math.sin(i * 2.1), c = Math.cos(q) * s, n = Math.sin(q) * s, X = x + a, Z = z + b; quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): [number, number] => [X + u * c - v * n, Z + u * n + v * c]), 0, i * 1.7); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, hazeMat('well', { uK: this.k, uY: { value: WATER_Y + 0.05 } }));
    this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 1; this.mesh.name = 'stars in the well'; this.mesh.userData.noFit = true; this.mesh.frustumCulled = false;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
