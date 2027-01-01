/**
 * The round stone one stands on to wake the wonder of an island, and the ring of star script round it: dark while the wonder sleeps, sign by sign with the sun as it gathers, burning when it is ready. The same on every island (docs/round4/world.md 4.14); here the conch stands in the middle of it.
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { cyl, lathe, type Batch } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { clamp01, damp } from '@/core/math';
import type { V3 } from '@/kit/geo';

export function runeSlab(b: Batch, r = 1.1): void {
  const t = { jitter: 0 }; b.add(lathe([[0, -0.3], [r + 0.12, -0.3], [r + 0.12, 0.03], [0, 0.03]], 10, { bevel: 0.02 }), 'stone', { color: '#8f93bc', ...t }); b.add(cyl(r, r - 0.03, 0.12, 26), 'marble', { color: '#f1edf8', ...t }); for (const [q, c, s] of [[r - 0.06, '#f2c14e', 'gold'], [0.52, '#4a58a8', 'marble']] as const) b.add(lathe([[q, 0.10], [q, 0.135], [q - 0.06, 0.135], [q - 0.06, 0.10]], 40, { bevel: 0 }), s, { color: c, ...t });
}
export class RuneRing {
  readonly mesh: THREE.Mesh; private u = { uFill: { value: 1 }, uOn: { value: 1 }, uT: { value: 0 }, uC: { value: new THREE.Color('#5fdcff') } }; private rest = 1; private busy = false;
  constructor(at: V3, private cd: number, r = 1.1) {
    const R = r * 0.71, P: number[] = [], K: number[] = [], I: number[] = [], s = 0.30, w = 0.022, n = 10;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), put = (x: number, y: number): void => { const u = x * s, v = R + y * s; P.push(sa * v + ca * u, 0, -ca * v + sa * u); K.push((i + 0.5) / n); };
      for (const line of GLYPHS[i % GLYPHS.length]) for (let k = 0; k + 1 < line.length; k++) { const [ax, ay] = line[k], [bx, by] = line[k + 1], l = Math.hypot(bx - ax, by - ay) || 1, h = w / s, tx = ((bx - ax) / l) * h, ty = ((by - ay) / l) * h, o = P.length / 3; put(ax - tx * 0.6 - ty, ay - ty * 0.6 + tx); put(bx + tx * 0.6 - ty, by + ty * 0.6 + tx); put(bx + tx * 0.6 + ty, by + ty * 0.6 - tx); put(ax - tx * 0.6 + ty, ay - ty * 0.6 - tx); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'reef runes', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: this.u,
      vertexShader: 'attribute float aK; varying float vK; void main(){ vK = aK; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
      fragmentShader: 'uniform float uFill, uOn, uT; uniform vec3 uC; varying float vK; void main(){ float k = step(vK, uFill + .001)*(.55 + .45*uOn*(.82 + .18*sin(uT*2.2 - vK*12.566))); gl_FragColor = vec4(mix(vec3(.20, .22, .46), mix(uC, vec3(1.), .30)*(1.1 + 1.5*uOn), k), 1.); }' }));
    this.mesh.position.set(...at); this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 2; this.mesh.name = 'reef runes'; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  phase(phase: 'warn' | 'active' | 'idle', p: number): void { this.busy = phase !== 'idle'; if (this.busy) this.rest = 0; else if (p >= 0) this.rest = p; }
  update(dt: number): void { this.u.uT.value += dt; if (!this.busy) this.rest = clamp01(this.rest + dt / this.cd); const want = this.busy ? 1 : this.rest, f = this.u.uFill; f.value = damp(f.value, want, want < f.value - 0.3 ? 6 : 12, dt); this.u.uOn.value = damp(this.u.uOn.value, this.busy ? 1.7 : this.rest >= 0.999 ? 1 : 0, 5, dt); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
