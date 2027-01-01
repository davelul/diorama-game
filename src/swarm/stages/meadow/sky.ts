/** What is outside the rim of the meadow: ships that have tied up for the night, and wild geese in a V that go round once in two minutes and a half. */
import * as THREE from 'three';
import { Batch, chain } from '@/kit';
import { gooseMesh } from '@/levels/clouds/life';
import { gem } from '@/levels/clouds/craft';
import { skyBoat } from './beasts';
import { HALF } from './land';

export function moored(b: Batch): void { for (const [x, y, z, yaw, h, f, ph] of [[-25, 1.6, HALF + 8, 0.35, '#2f62b6', '#4fb9c9', 0], [26, 2.4, HALF + 9.5, 2.85, '#a8442f', '#f2a04a', 1.7], [39, 0.2, HALF + 7, 2.5, '#3f8f86', '#8fd4a4', 3.1]] as const) { skyBoat(b, 'boat' + ph, [x, y, z], yaw, h, f, ph); b.add(chain([x, y - 1.0, z], [x - Math.sign(x) * 1.2, y - 7, z - 1.5], { link: 0.3, r: 0.035, sag: 0.4 }), 'brass.polished', { color: '#f2c14e' }); gem(b, [x - Math.sign(x) * 1.2, y - 7.3, z - 1.5], 0.4, 0.3, 1.1, '#8fdcff', ['glow.always', { emissive: 1.3 }]); } }

export class Skein {
  readonly mesh = gooseMesh(9); private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private V = new THREE.Vector3(); private S = new THREE.Vector3(1.5, 1.5, 1.5);
  constructor() { this.mesh.userData.keep = this.mesh.userData.noContact = true; this.update(0); }
  update(t: number): void { const a = t * 0.042 + 0.4, rx = HALF + 15, rz = HALF + 13, dx = Math.cos(a) * rx, dz = -Math.sin(a) * rz, l = Math.hypot(dx, dz), fx = dx / l, fz = dz / l; for (let i = 0; i < 9; i++) { const r = Math.ceil(i / 2), s = i % 2 ? 1 : -1, back = -r * 1.9, side = s * r * 1.7; this.E.set(0, Math.atan2(fx, fz), -0.14); this.mesh.setMatrixAt(i, this.M.compose(this.V.set(Math.sin(a) * rx + fx * back + fz * side, -3.2 + 0.3 * Math.sin(t * 0.8 - r * 0.7) + 1.2 * Math.sin(t * 0.13), Math.cos(a) * rz + fz * back - fx * side), this.Q.setFromEuler(this.E), this.S)); } this.mesh.instanceMatrix.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
