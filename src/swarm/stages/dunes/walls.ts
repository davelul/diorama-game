/**
 * The desert gets up. Cel puffs in rows, the colour of a brick, walk along the lanes the rules have drawn; before them the sand begins to run, and behind them a few grains take their time.
 * One draw call for all puffs, however many walls there are (at most three).
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { noiseTex } from '@/kit/terrain/bank';
import { Rng } from '@/core/rng';
import { smooth } from '@/core/math';
import { height } from './land';

const MAX = 3; interface Wall { x: number; z: number; dir: number; len: number; r: number; t: number; dur: number; warn: number; on: boolean }
const SOFT = /* glsl */`uniform sampler2D tDepth; uniform vec2 uRes, uNF; float eyeZ(float d){ float z = d*2.0 - 1.0; return 2.0*uNF.x*uNF.y/(uNF.y + uNF.x - z*(uNF.y - uNF.x)); } float softK(float vz, float r){ return clamp((eyeZ(texture2D(tDepth, gl_FragCoord.xy/uRes).r) - vz)/r, 0.0, 1.0); }`;
export class SandWalls {
  readonly mesh: THREE.Mesh; private walls: Wall[] = Array.from({ length: MAX }, () => ({ x: 0, z: 0, dir: 0, len: 46, r: 6, t: 0, dur: 1, warn: 1, on: false })); private uA = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }; private uB = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) };
  /** 0..1 how much is on the move: spindrift and grass may listen */ k = 0;
  constructor(engine: Engine) {
    const per = engine.quality.name === 'low' ? 22 : engine.quality.name === 'medium' ? 34 : 46, n = per * MAX, R = new Rng('walls of sand'), a = new Float32Array(n * 4), w = new Float32Array(n); for (let q = 0; q < MAX; q++) Array.from({ length: per }, (_, i) => [((i + 0.5 + R.range(-0.4, 0.4)) / per) * 2 - 1, Math.pow(R.next(), 1.4), R.next(), R.next()]).sort((p, s) => p[1] - s[1]).reverse().forEach((p, i) => { a.set(p, (q * per + i) * 4); w[q * per + i] = q; });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(w, 1)); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar, tN: { value: noiseTex() }, uA: this.uA, uB: this.uB },
      // uA: middle of the front x, y, z and heading; uB: half width, height 0..1, fade 0..1
      vertexShader: /* glsl */`attribute vec4 aP; attribute float aW; uniform vec4 uA[${MAX}], uB[${MAX}]; uniform float uTime; varying vec2 vQ; varying vec4 vD; varying float vZ, vA; varying vec3 vR;
        void main(){ int w = int(aW + 0.5); vec4 A = uA[w], B = uB[w]; float k = aP.z, rise = fract(aP.w + uTime*0.34*(0.7 + 0.6*k)); vec2 f = vec2(sin(A.w), cos(A.w)), s = vec2(f.y, -f.x);
          float bow = 1.0 - aP.x*aP.x, lag = aP.y*3.2 + 1.6*(1.0 - bow) + 0.7*sin(aP.x*7.0 + uTime*1.3); vec2 c = A.xz - f*lag + s*(aP.x*B.x + 0.4*sin(uTime*1.1 + k*20.0)); float h = 0.35 + (aP.y*3.6 + rise*1.5)*B.y*(0.45 + 0.55*bow); float r = (1.15 + 1.25*k + 0.7*rise)*(0.4 + 0.6*B.y)*smoothstep(0.0, 0.25, rise)*smoothstep(1.0, 0.72, rise);
          vec4 mv = viewMatrix*vec4(c.x, A.y + h, c.y, 1.0); float ro = k*6.28 + uTime*(k - 0.5)*1.6; vec2 q = position.xy; mv.xy += q*r; vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; vQ = q; vD = vec4(cos(ro), sin(ro), k, rise); vZ = -mv.z; vA = B.z; gl_Position = vA < 0.004 || r < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform sampler2D tN; varying vec2 vQ; varying vec4 vD; varying float vZ, vA; varying vec3 vR; ${SOFT} ${CEL_GLSL}
        void main(){ float d = length(vQ); if (d > 1.0) discard; vec2 p = mat2(vD.x, vD.y, -vD.y, vD.x)*vQ; float n = texture2D(tN, p*0.11 + vD.z*7.0).r, n2 = texture2D(tN, p*0.30 + vD.z*3.0).g, q = d + (n - 0.5)*0.50 + (n2 - 0.5)*0.22, e = fwidth(q)*0.8 + 0.004;
          float a = smoothstep(0.74 + e, 0.74 - e, q)*vA*0.90*softK(vZ, 0.7); if (a < 0.004) discard; vec3 N = normalize(vR*1.2 + vec3((n - 0.5)*0.8, 0.55 + (n2 - 0.5)*0.6, 0.0));
          vec3 c = mix(vec3(0.84, 0.54, 0.36), vec3(0.96, 0.76, 0.50), smoothstep(0.52 + e, 0.52 - e, q)); gl_FragColor = vec4(celLight(c, N, 1.0)*a, a); }` }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 6; this.mesh.name = 'walls of sand'; this.mesh.visible = false;
  }
  /** the ground has been marked: x, z where the wall gets up, `len` how far it will walk */
  rise(x: number, z: number, dir: number, len: number, r: number, warn: number): void { const w = this.walls.find((q) => !q.on) ?? this.walls[0]; Object.assign(w, { x, z, dir, len, r, warn, dur: 0, t: -warn, on: true }); }
  /** it walks: the wall that has been waiting there, or a new one */
  walk(x: number, z: number, dir: number, len: number, r: number, dur: number): void { let w = this.walls.find((q) => q.on && q.dur === 0 && Math.hypot(q.x - x, q.z - z) < 3); if (!w) { this.rise(x, z, dir, len, r, 0.01); w = this.walls.find((q) => q.on && q.dur === 0 && Math.hypot(q.x - x, q.z - z) < 3); } if (w) Object.assign(w, { x, z, dir, len, r, dur, t: 0 }); }
  update(dt: number): void {
    let k = 0; this.walls.forEach((w, i) => {
      const A = this.uA.value[i], B = this.uB.value[i]; if (!w.on) { B.z = 0; return; } w.t += dt; const total = w.dur || 1e9, end = 0.9; if (w.dur === 0 && w.t > 1.5) w.on = false; if (w.dur && w.t > w.dur + end) { w.on = false; B.z = 0; return; }
      const go = w.dur ? Math.min(1.04, w.t / total) * w.len : 0, x = w.x + Math.sin(w.dir) * go, z = w.z + Math.cos(w.dir) * go, up = w.dur ? 1 : smooth(-w.warn, -0.05, w.t) * 0.7, down = w.dur ? smooth(w.dur + end, w.dur - 0.4, w.t) : w.t > 0 ? smooth(1.5, 0.4, w.t) : 1;
      A.set(x, height(x, z), z, w.dir); B.set(w.r * 0.98, up * (0.5 + 0.5 * down), Math.min(1, up * 1.6) * down, 0); k = Math.max(k, up * down);
    }); this.k = k; this.mesh.visible = k > 0.004;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
