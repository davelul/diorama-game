/**
 * The round stone one stands on to wake a wonder: white stone with a gold edge, and a ring of star script that fills while the wonder sleeps and burns when it is ready. Ten signs, one draw call.
 *   runeSlab(b, y)                the stone itself, into the level's own batch, at the current place
 *   const r = new RuneRing([x, y, z], { cd, colour })   the signs; r.update(dt); r.phase(phase, p)   idle p in 0..1 = how far it has come, below 0 = not known: it counts for itself
 */
import * as THREE from 'three';
import { LAYER } from '@/render/shared';
import { cyl, lathe, type Batch } from '@/kit';
import { GLYPHS } from '@/view/hearth';
import { clamp01, damp } from '@/core/math';

export function runeSlab(b: Batch, o: { r?: number; stone?: string; rim?: string; top?: 'snow' | 'none' } = {}): void {
  const r = o.r ?? 1.1, t = { top: 'none' as const, jitter: 0.02 }; b.add(lathe([[0, -0.3], [r + 0.10, -0.3], [r + 0.10, 0.035], [0, 0.035]], 10, { bevel: 0.02 }), 'stone', { color: '#8f93bc', ...t }); b.add(cyl(r, r - 0.03, 0.12, 20), 'marble', { color: o.stone ?? '#f1edf8', ...t }); b.add(lathe([[r - 0.06, 0.10], [r - 0.06, 0.135], [r - 0.13, 0.135], [r - 0.13, 0.10]], 40, { bevel: 0 }), 'gold', { color: o.rim ?? '#f2c14e', ...t }); b.add(lathe([[0.50, 0.10], [0.50, 0.132], [0.46, 0.132], [0.46, 0.10]], 30, { bevel: 0 }), 'marble', { color: '#4a58a8', ...t });
}
export class RuneRing {
  readonly mesh: THREE.Mesh; private u = { uFill: { value: 1 }, uOn: { value: 1 }, uT: { value: 0 }, uC: { value: new THREE.Color() } }; private rest = 1; private busy = 0; private want = 1; private cd: number;
  constructor(at: [number, number, number], o: { cd: number; colour?: string; r?: number; /** another material that reads the same numbers (uFill, uOn, uT, uC; attribute aK, or aB.x) */ skin?: (own: Record<string, THREE.IUniform>) => THREE.ShaderMaterial }) {
    this.cd = o.cd; this.u.uC.value.set(o.colour ?? '#58dcb4'); const R = (o.r ?? 1.1) * 0.66, P: number[] = [], K: number[] = [], I: number[] = [], s = 0.30, w = 0.022;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), put = (x: number, y: number): void => { const u = x * s, v = R + y * s; P.push(sa * v + ca * u, 0, -ca * v + sa * u); K.push((i + 0.5) / 10); }; for (const line of GLYPHS[i % GLYPHS.length]) for (let k = 0; k + 1 < line.length; k++) { const [ax, ay] = line[k], [bx, by] = line[k + 1], l = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / l, ty = (by - ay) / l, h = w / s, n = P.length / 3; put(ax - tx * h * 0.6 - ty * h, ay - ty * h * 0.6 + tx * h); put(bx + tx * h * 0.6 - ty * h, by + ty * h * 0.6 + tx * h); put(bx + tx * h * 0.6 + ty * h, by + ty * h * 0.6 - tx * h); put(ax - tx * h * 0.6 + ty * h, ay - ty * h * 0.6 - tx * h); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); if (o.skin) { g.setAttribute('aB', new THREE.Float32BufferAttribute(K.flatMap((v) => [v, 0, 0]), 3)); g.deleteAttribute('aK'); } g.setIndex(I);
    const m = o.skin ? Object.assign(o.skin(this.u), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }) : new THREE.ShaderMaterial({ name: 'runering', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: this.u,
      vertexShader: 'attribute float aK; varying float vK; void main(){ vK = aK; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
      fragmentShader: 'uniform float uFill, uOn, uT; uniform vec3 uC; varying float vK; void main(){ float lit = step(vK, uFill + .001), k = lit*(.55 + .45*uOn*(.82 + .18*sin(uT*2.2 - vK*12.566))); vec3 c = mix(vec3(.20, .22, .46), mix(uC, vec3(1.), .30)*(1.1 + 1.5*uOn), k); gl_FragColor = vec4(c, 1.); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.position.set(...at); this.mesh.layers.set(LAYER.FX); this.mesh.name = 'runering'; this.mesh.userData.noFit = this.mesh.userData.noContact = true;
  }
  phase(phase: 'warn' | 'active' | 'idle', p: number): void { if (phase !== 'idle') { this.busy = 1; this.rest = 0; return; } this.busy = 0; if (p >= 0) this.rest = p; }
  update(dt: number): void { this.u.uT.value += dt; if (!this.busy) this.rest = clamp01(this.rest + dt / this.cd); this.want = this.busy ? 1 : this.rest; const f = this.u.uFill; f.value = this.want < f.value - 0.3 ? damp(f.value, this.want, 6, dt) : damp(f.value, this.want, 12, dt); this.u.uOn.value = damp(this.u.uOn.value, this.busy ? 1.7 : this.rest >= 0.999 ? 1 : 0, 5, dt); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
