/** Animated, dispersive small-scale waves as two tileable cascades (height, slope x, slope z, slope^2 for LEAN roughness), rendered each frame. */
import * as THREE from 'three';
import { Pass, target } from './gpu';
import { Rng } from '@/core/rng';

export interface RippleOptions { size: number; waves: number; tileA: number; tileB: number; dir: [number, number]; spread: number /* 0 = one direction, 1 = isotropic */; depth: number; gravity: number }
export class Ripples {
  readonly rt: THREE.WebGLRenderTarget; private pass: Pass; private n: number;
  private om: Float32Array[] = []; private ph: Float32Array[] = []; private t = 0;
  /** rms height for unit rms slope, per cascade */
  readonly hrms: [number, number] = [0, 0];
  constructor(readonly o: RippleOptions) {
    const n = this.n = o.waves; this.rt = target(o.size, o.size, { repeat: true, mips: true, count: 2 });
    for (const t of this.rt.textures) t.anisotropy = 4;
    const rng = new Rng('ripples' + o.tileA); const arr = [0, 1].map(() => Array.from({ length: n }, () => new THREE.Vector4()));
    const wind = Math.atan2(o.dir[1], o.dir[0]);
    [[2.2, 11, o.tileA], [3, 19, o.tileB]].forEach(([lo, hi, L], c) => {
      const used = new Set<string>(); const om = new Float32Array(n), ph = new Float32Array(n); let ss = 0, hh = 0;
      for (let i = 0; i < n; i++) {
        let mx = 0, mz = 0, guard = 0;
        do {
          const f = (i + rng.next()) / n, m = lo * Math.pow(hi / lo, f);
          const g = rng.gauss() * (0.35 + 1.25 * o.spread), a = wind + (rng.chance(0.25 * o.spread) ? Math.PI : 0) + g;
          mx = Math.round(Math.cos(a) * m); mz = Math.round(Math.sin(a) * m);
        } while ((used.has(mx + ',' + mz) || (mx === 0 && mz === 0)) && guard++ < 40);
        used.add(mx + ',' + mz);
        const kx = (mx * Math.PI * 2) / L, kz = (mz * Math.PI * 2) / L, k = Math.hypot(kx, kz);
        const s = Math.pow(k, -0.35) * rng.range(0.6, 1.2), amp = s / k; ss += 0.5 * s * s; hh += 0.5 * amp * amp;
        arr[c][i].set(kx, kz, 0, amp); ph[i] = rng.range(0, 6.283);
        om[i] = Math.sqrt((o.gravity * k + 0.012 * k * k * k) * Math.tanh(k * o.depth)) ;
      }
      const norm = 1 / Math.sqrt(ss); for (const v of arr[c]) v.w *= norm; this.hrms[c] = Math.sqrt(hh) * norm; this.om.push(om); this.ph.push(ph);
    });
    this.pass = new Pass('ripples', /* glsl */`uniform vec4 uA[NW], uB[NW]; uniform vec2 uL; layout(location=0) out vec4 oa; layout(location=1) out vec4 ob;
      vec4 acc(vec4 w, vec2 p){ float th = dot(w.xy,p)-w.z, s = sin(th), c = cos(th); float a = w.w; return vec4(a*(c+0.22*a*length(w.xy)*cos(2.0*th)), -a*s*w.xy, 0.0); }
      void main(){ vec4 a=vec4(0), b=vec4(0); for(int i=0;i<NW;i++){ a+=acc(uA[i],vUv*uL.x); b+=acc(uB[i],vUv*uL.y); }
        a.w=dot(a.yz,a.yz); b.w=dot(b.yz,b.yz); oa=a; ob=b; }`,
      { uA: { value: arr[0] }, uB: { value: arr[1] }, uL: { value: new THREE.Vector2(o.tileA, o.tileB) } }, { NW: n });
  }
  get texA(): THREE.Texture { return this.rt.textures[0]; } get texB(): THREE.Texture { return this.rt.textures[1]; }
  advance(dt: number): void { this.t += dt; }
  render(r: THREE.WebGLRenderer): void {
    const A = this.pass.u.uA.value as THREE.Vector4[], B = this.pass.u.uB.value as THREE.Vector4[];
    for (let i = 0; i < this.n; i++) { A[i].z = (this.om[0][i] * this.t + this.ph[0][i]) % 6.283185307; B[i].z = (this.om[1][i] * this.t + this.ph[1][i]) % 6.283185307; }
    this.pass.render(r, this.rt);
  }
  dispose(): void { this.rt.dispose(); this.pass.dispose(); }
}
