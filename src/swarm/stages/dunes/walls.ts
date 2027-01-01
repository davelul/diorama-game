/**
 * The desert gets up, and it has hands. Cel puffs in rows, the colour of a brick, walk along the lanes the rules have drawn; before them the sand begins to run, and behind them a few grains take their time.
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
    const per = engine.quality.name === 'low' ? 22 : engine.quality.name === 'medium' ? 34 : 46, paws = 5, one = per + paws + 1, n = one * MAX, R = new Rng('walls of sand'), a = new Float32Array(n * 4), w = new Float32Array(n); for (let q = 0; q < MAX; q++) { a.set([0, 0, -1, 0], q * one * 4); w[q * one] = q; /* first what it does to the ground, then the wall itself */ Array.from({ length: per }, (_, i) => [((i + 0.5 + R.range(-0.4, 0.4)) / per) * 2 - 1, Math.pow(R.next(), 1.4), R.next(), R.next()]).sort((p, s) => p[1] - s[1]).reverse().forEach((p, i) => { a.set(p, (q * one + 1 + i) * 4); w[q * one + 1 + i] = q; }); /* and last, over the crest, the hands: seed 2 + k */ for (let i = 0; i < paws; i++) { a.set([((i + 0.5 + R.range(-0.22, 0.22)) / paws) * 1.8 - 0.9, R.range(0.0, 0.35), 2 + R.next() * 0.99, R.next()], (q * one + 1 + per + i) * 4); w[q * one + 1 + per + i] = q; } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(w, 1)); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar, tN: { value: noiseTex() }, uA: this.uA, uB: this.uB },
      // uA: middle of the front x, y, z and heading; uB: half width, height 0..1, fade 0..1
      vertexShader: /* glsl */`attribute vec4 aP; attribute float aW; uniform vec4 uA[${MAX}], uB[${MAX}]; uniform float uTime; varying vec2 vQ; varying vec4 vD; varying float vZ, vA, vH; varying vec3 vR;
        void main(){ int w = int(aW + 0.5); vec4 A = uA[w], B = uB[w]; float k = aP.z, rise = fract(aP.w + uTime*0.34*(0.7 + 0.6*k)); vec2 f = vec2(sin(A.w), cos(A.w)), s = vec2(f.y, -f.x);
          if (k < 0.0) { vec2 g = A.xz + s*position.x*B.x*1.12 + f*(position.y*6.5 - 4.6); vec4 v = viewMatrix*vec4(g.x, A.y + 0.32, g.y, 1.0); vQ = position.xy; vD = vec4(0.0, 0.0, -1.0, 0.0); vZ = -v.z; vA = B.z*B.y; vH = 0.0; vR = vec3(0.0, 1.0, 0.0); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*v; return; }
          if (k > 1.5) { // a hand: it comes up behind the crest, hangs over it, and grabs
            float s0 = fract(k), t = fract(aP.w + uTime*(0.26 + 0.10*s0)), up = smoothstep(0.0, 0.28, t)*smoothstep(1.0, 0.86, t), grab = smoothstep(0.34, 0.62, t), bw = 1.0 - aP.x*aP.x; vec2 c = A.xz + s*(aP.x*B.x + 0.5*sin(uTime*0.9 + s0*9.0)) + f*(-0.4 + 2.2*grab - 1.0*(1.0 - bw)); float R2 = (1.9 + 0.7*s0)*(0.35 + 0.65*B.y); vec4 mv = viewMatrix*vec4(c.x, A.y + (3.1*(0.5 + 0.5*bw) + 1.5*up - 0.9*grab)*B.y, c.y, 1.0); vec2 q = position.xy; float ro = (s0 - 0.5)*0.7 + 0.18*sin(uTime*1.7 + s0*20.0) - aP.x*0.25; mv.xy += mat2(cos(ro), sin(ro), -sin(ro), cos(ro))*q*R2*vec2(1.0, 1.0 - 0.22*grab); vQ = q; vD = vec4(s0 < 0.5 ? 1.0 : -1.0, grab, 2.0 + s0, up); vZ = -mv.z; vA = B.z*up; vH = 0.8; vR = vec3(0.0, 1.0, 0.0); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mv; return; }
          float bow = 1.0 - aP.x*aP.x, lag = aP.y*3.2 + 1.6*(1.0 - bow) + 0.7*sin(aP.x*7.0 + uTime*1.3); vec2 c = A.xz - f*lag + s*(aP.x*B.x + 0.4*sin(uTime*1.1 + k*20.0)); float h = 0.4 + (aP.y*4.0 + rise*1.5)*B.y*(0.40 + 0.60*bow); vH = clamp((aP.y*4.0 + rise*1.5)/5.0, 0.0, 1.0); float r = (1.35 + 1.35*k + 0.8*rise)*(0.4 + 0.6*B.y)*smoothstep(0.0, 0.25, rise)*smoothstep(1.0, 0.72, rise);
          vec4 mv = viewMatrix*vec4(c.x, A.y + h, c.y, 1.0); float ro = k*6.28 + uTime*(k - 0.5)*1.6; vec2 q = position.xy; mv.xy += q*r; vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; vQ = q; vD = vec4(cos(ro), sin(ro), k, rise); vZ = -mv.z; vA = B.z; gl_Position = vA < 0.004 || r < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform sampler2D tN; uniform float uTime; varying vec2 vQ; varying vec4 vD; varying float vZ, vA, vH; varying vec3 vR; ${SOFT} ${CEL_GLSL}
        float hCap(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 q = p - a, l = b - a; float t = clamp(dot(q, l)/dot(l, l), 0.0, 1.0); return length(q - l*t) - mix(ra, rb, t); }
        float hMin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0)/k; return min(a, b) - h*h*k*0.25; }
        void main(){
          if (vD.z < 0.0) { // its shadow, and the long strokes it leaves in the sand
            float g = texture2D(tN, vec2(vQ.x*0.9, vQ.y*0.09 + uTime*0.02)).r, u = abs(vQ.x) + (g - 0.5)*0.22, w = fwidth(g) + 0.01, body = smoothstep(0.98, 0.90, u)*smoothstep(0.94, 0.80, vQ.y + (g - 0.5)*0.3), under = body*smoothstep(0.10, 0.22, vQ.y + (g - 0.5)*0.4), tail = body*smoothstep(0.50 - w, 0.50 + w, g + 0.20*vQ.y - 0.06)*smoothstep(-1.0, -0.3, vQ.y);
            float a = vA*max(under*0.52, tail*0.55); if (a < 0.004) discard; gl_FragColor = vec4(celLight(vec3(0.34, 0.20, 0.24), vec3(0.0, 1.0, 0.0), 0.35)*a, a); return; }
          if (vD.z > 1.5) { // fingers, thumb, palm and a wrist that runs into the wall
            vec2 p = vec2(vQ.x*vD.x, vQ.y); float gr = vD.y, n = texture2D(tN, vQ*0.16 + vD.z*3.0 + vec2(0.0, uTime*0.06)).r, d = 9.0; for (int i = 0; i < 4; i++) { float u = (float(i) - 1.5)/1.5; vec2 a0 = vec2(u*0.30, 0.10 - 0.05*u*u), a1 = a0 + vec2(u*0.16, 0.34 - 0.08*u*u), a2 = a1 + mix(vec2(u*0.07, 0.30 - 0.07*abs(u)), vec2(-u*0.06, -0.12), gr); d = min(d, min(hCap(p, a0, a1, 0.125, 0.110), hCap(p, a1, a2, 0.108, 0.060))); }
            d = min(d, min(hCap(p, vec2(0.30, -0.22), vec2(0.60, 0.02), 0.13, 0.11), hCap(p, vec2(0.60, 0.02), mix(vec2(0.66, 0.30), vec2(0.46, 0.20), gr), 0.10, 0.065))); float palm = length((p - vec2(0.0, -0.12))*vec2(1.0, 0.95)) - 0.37; d = hMin(d, palm, 0.07); d = hMin(d, hCap(p, vec2(0.0, -0.3), vec2(0.0, -1.0), 0.20, 0.32), 0.12); d += (n - 0.5)*0.10;
            float e = fwidth(d)*0.8 + 0.004, a = smoothstep(e, -e, d)*smoothstep(-0.98, -0.55, vQ.y + (n - 0.5)*0.5)*vA; if (a < 0.01) discard; vec3 c = mix(vec3(0.62, 0.38, 0.27), vec3(0.98, 0.72, 0.44), smoothstep(-0.02, 0.10, -d + 0.10*p.y - 0.02*p.x)); c = mix(c, vec3(1.18, 1.0, 0.70), smoothstep(0.09, 0.12, -d + 0.05*p.y)*step(-0.35, p.y)*0.8); c = mix(vec3(0.34, 0.19, 0.20), c, smoothstep(-0.015 - e, -0.045 - e, d)); gl_FragColor = vec4(celLight(c, normalize(vec3(0.2, 0.9, 0.4)), 1.0)*a, a); return; }
          float d = length(vQ); if (d > 1.0) discard; vec2 p = mat2(vD.x, vD.y, -vD.y, vD.x)*vQ; float n = texture2D(tN, p*0.11 + vD.z*7.0).r, n2 = texture2D(tN, p*0.30 + vD.z*3.0).g, q = d + (n - 0.5)*0.50 + (n2 - 0.5)*0.22, e = fwidth(q)*0.8 + 0.004;
          float a = smoothstep(0.74 + e, 0.74 - e, q)*vA*0.97*softK(vZ, 0.5); if (a < 0.004) discard; float hh = vH + 0.30*vR.y + (n - 0.5)*0.35, eh = fwidth(hh) + 0.02;
          // three flat tones from foot to crest, so that it is a wall and not a heap of stones; a thin dark line where one billow stands in front of the next
          vec3 c = mix(vec3(0.58, 0.36, 0.27), vec3(0.92, 0.66, 0.40), smoothstep(0.20 - eh, 0.20 + eh, hh)); c = mix(c, vec3(1.12, 0.94, 0.64), smoothstep(0.56 - eh, 0.66 + eh, hh)); c *= mix(vec3(0.70, 0.60, 0.66), vec3(1.0), smoothstep(0.735, 0.68 - e, q));
          vec3 N = normalize(vec3(0.0, 1.0, 0.25) + vR*0.45 + vec3((n - 0.5)*0.4, 0.0, 0.0)); gl_FragColor = vec4(celLight(c, N, 1.0)*a, a); }` }));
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
