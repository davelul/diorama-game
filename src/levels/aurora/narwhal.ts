/** Three narwhals that swim through the fog below the island as if it were sea. Far behind the edge and below it, never over the land: one mesh, one draw call, one round in two minutes. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { HANG_FRAG, hangUniforms } from '@/kit/island';
import { Rng } from '@/core/rng';

export class Narwhals {
  readonly mesh: THREE.Mesh; private u = hangUniforms({ uTime: U.uTime });
  constructor() {
    const P: number[] = [], K: number[] = [], A: number[] = [], I: number[] = [], R = new Rng('narwhal'); const S: [number, number, number][] = [[-3.0, 0.05, 0.05], [-2.3, 0.22, 0.26], [-1.3, 0.50, 0.58], [-0.2, 0.66, 0.74], [0.9, 0.62, 0.68], [1.7, 0.46, 0.52], [2.15, 0.26, 0.30], [2.3, 0.05, 0.05]];
    for (let w = 0; w < 3; w++) { const size = [1, 0.8, 0.66][w], off = [0, -0.055, -0.095][w], side = [0, 2.4, -1.6][w], ph = R.next() * 6; const v = (x: number, y: number, z: number, k: number): number => { P.push(x * size, y * size, z * size); K.push(k); A.push(off, side, ph); return K.length - 1; };
      const n = 10, o = K.length; for (const [x, a, h] of S) for (let i = 0; i <= n; i++) { const an = (i / n) * Math.PI * 2; v(x, Math.cos(an) * h, Math.sin(an) * a, Math.cos(an) < -0.25 ? 1 : 0); } for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
      // tusk, flukes (lying flat), flippers
      const t0 = K.length; for (let i = 0; i <= 5; i++) { const an = (i / 5) * Math.PI * 2; v(2.2, 0.12 + Math.cos(an) * 0.075, Math.sin(an) * 0.075, 2); } const tip = v(4.3, 0.34, 0, 2); for (let i = 0; i < 5; i++) I.push(t0 + i, t0 + i + 1, tip);
      for (const s of [1, -1]) { const q = [v(-2.85, 0.02, 0, 0), v(-3.25, 0.05, s * 0.55, 0), v(-3.95, 0.02, s * 0.95, 0), v(-3.45, 0.02, 0, 0)]; I.push(q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[2], q[1], q[0], q[3], q[2]); const f = [v(1.0, -0.34, s * 0.5, 0), v(0.45, -0.42, s * 0.52, 0), v(0.15, -0.78, s * 1.15, 0), v(0.55, -0.68, s * 1.1, 0)]; I.push(f[0], f[1], f[2], f[0], f[2], f[3], f[0], f[2], f[1], f[0], f[3], f[2]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aO', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({ name: 'narwhals', side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: /* glsl */`uniform float uTime; attribute float aK; attribute vec3 aO; varying float vK; varying vec3 vN, vL, vP;
        vec3 way(float a){ return vec3(52.*sin(a), -9.5 + 2.4*sin(a*2. + 1.), -56. + 19.*cos(a)); }
        void main(){ float a = uTime*.0502 + aO.x*3.; vec3 c = way(a), f = normalize(way(a + .01) - c), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float beat = uTime*1.5 + aO.z; vec3 p = position; float tail = smoothstep(.6, -3.4, p.x); p.y += sin(beat + p.x*.55)*.55*tail*tail + .22*sin(beat*.5);
          mat3 B = mat3(f, u, r); vec3 w = c + B*p + r*aO.y + u*.5*sin(aO.z); vN = B*normal; vK = aK; vL = position; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); vP = w; }`,
      fragmentShader: /* glsl */`${HANG_FRAG} varying float vK; varying vec3 vN, vL, vP; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing && vK < 1.5 && abs(vL.x) < 2.8) n = -n; vec3 c = vK > 1.5 ? vec3(1., .90, .66) : vK > .5 ? vec3(.80, .90, 1.) : vec3(.16, .34, .64); float sp = smoothstep(.02, -.02, sin(vL.x*5.1 + 1.)*sin(vL.z*6.3 + vL.x*2.)*sin(vL.y*5.7) + .32); if (vK < .5) c = mix(c, vec3(.07, .15, .40), sp); float lit; gl_FragColor = vec4(hangFar(hangPaint(c, n, vP, 1., lit), vP), 1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.name = 'narwhals'; this.mesh.userData.noFit = this.mesh.userData.noContact = true; this.mesh.layers.set(LAYER.OPAQUE);
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
