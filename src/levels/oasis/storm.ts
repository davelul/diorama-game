/** The sandstorm. First the Sand Spirit looks in over the back rim and draws breath (spirit.ts); then, in four parts: a wall that rolls in over the big dunes, sand snakes along the ground, grains in the air, and a thin layer left on everything afterwards. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { noiseTex } from '@/kit/terrain/bank';
import { setWorldTop } from '@/kit';
import { Rng } from '@/core/rng';
import { clamp01, damp, smooth } from '@/core/math';
import { Spirit } from './spirit';
import { WIND, height, pool, roads, rock } from './land';

type Phase = 'warn' | 'active' | 'idle';
const blend = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const SOFT = /* glsl */`uniform sampler2D tDepth; uniform vec2 uRes, uNF; float eyeZ(float d){ float z = d*2.0 - 1.0; return 2.0*uNF.x*uNF.y/(uNF.y + uNF.x - z*(uNF.y - uNF.x)); } float softK(float vz, float r){ return clamp((eyeZ(texture2D(tDepth, gl_FragCoord.xy/uRes).r) - vz)/r, 0.0, 1.0); }`;

export class Sandstorm {
  readonly group = new THREE.Group();
  /** 0 calm … 1 full storm: drives light, spindrift, cloth */ k = 0;
  /** how much is left of the footprints */ trace = 1;
  private phase: Phase = 'idle'; private prog = 0; private clock = 99; private dust = 0; private shown = -1;
  private u = { ...SUN_SHADOW_UNIFORMS, ...CEL_UNIFORMS, uCam: U.uCamPos, tDepth: U.tOpaqueDepth, uRes: U.uResolution, uNF: U.uCamNearFar, tN: { value: noiseTex() }, uDir: { value: new THREE.Vector2(...WIND) }, uK: { value: 0 }, uFront: { value: 60 }, uWall: { value: 0 }, uGust: { value: 0 } };
  readonly spirit: Spirit;
  constructor(engine: Engine) { this.spirit = new Spirit(engine.quality.name === 'low' ? 0.7 : 1); this.group.add(this.wall(engine.quality.name === 'low' ? 46 : engine.quality.name === 'medium' ? 66 : 90), this.snakes(), this.grains(Math.round(520 * Math.max(0.4, engine.quality.particles))), this.spirit.mesh); this.group.name = 'sandstorm'; }

  /** puffs, big at the foot, boiling upward: a cumulus the colour of a brick, cut out of paper in two tones, the ones behind drawn first */
  private wall(n: number): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), R = new Rng('haboob'); Array.from({ length: n }, (_, i) => [-38 + (76 * (i + R.range(-0.4, 0.4))) / n, Math.pow(R.next(), 1.5), R.next(), R.next()]).sort((p, q) => q[1] * 3.5 + q[2] * 5 - p[1] * 3.5 - p[2] * 5).forEach((p, i) => a.set(p, i * 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ ...blend, uniforms: this.u, vertexShader: /* glsl */`attribute vec4 aP; uniform float uFront, uWall, uTime; uniform vec2 uDir; varying vec2 vQ; varying vec4 vD; varying float vZ, vA; varying vec3 vR, vC;
        void main(){ float k = aP.z, rise = fract(aP.w + uTime*0.16*(0.7 + 0.6*k)); vec2 perp = vec2(-uDir.y, uDir.x); float lag = aP.y*3.5 + k*5.0 + 2.6*sin(aP.x*0.16 + 1.0) + 1.5*sin(aP.x*0.41); float h = 0.6 + aP.y*8.5*uWall + rise*2.2; vec2 c = -uDir*(uFront + lag) + perp*(aP.x + 1.2*sin(uTime*0.5 + k*20.0)); float r = (2.4 + 2.6*k + 1.4*rise)*(0.55 + 0.55*uWall)*smoothstep(0.0, 0.25, rise)*smoothstep(1.0, 0.75, rise);
          vec4 mv = viewMatrix*vec4(c.x, h, c.y, 1.0); float ro = k*6.28 + uTime*(k - 0.5)*0.9; vec2 q = position.xy; mv.xy += q*r; vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; vQ = q; vD = vec4(cos(ro), sin(ro), k, rise); vZ = -mv.z; vC = vec3(c.x, h, c.y) + vR*r;
          vec2 e = abs(c)/vec2(34.0, 30.0); vA = smoothstep(0.0, 0.35, uWall)*smoothstep(1.25, 0.95, max(e.x, e.y)); gl_Position = vA < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`uniform sampler2D tN; varying vec2 vQ; varying vec4 vD; varying float vZ, vA; varying vec3 vR, vC; ${SOFT} ${CEL_GLSL}
        void main(){ float d = length(vQ); if (d > 1.0) discard; vec2 p = mat2(vD.x, vD.y, -vD.y, vD.x)*vQ; float n = texture2D(tN, p*0.11 + vD.z*7.0).r, n2 = texture2D(tN, p*0.30 + vD.z*3.0).g, q = d + (n - 0.5)*0.50 + (n2 - 0.5)*0.22, e = fwidth(q)*0.8 + 0.004;
          float a = smoothstep(0.74 + e, 0.74 - e, q)*vA*0.94*softK(vZ, 1.2); if (a < 0.004) discard; vec3 N = normalize(vR*1.2 + vec3((n - 0.5)*0.8, 0.45 + (n2 - 0.5)*0.6, 0.0));
          vec3 c = mix(vec3(0.80, 0.47, 0.30), vec3(0.92, 0.66, 0.42), smoothstep(0.50 + e, 0.50 - e, q)); gl_FragColor = vec4(celLight(c, N, 1.0)*a, a); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 20; o.name = 'haboob'; return o;
  }
  /** a skin just above the ground that carries streaming sand; a whisper of it on an ordinary afternoon */
  private snakes(): THREE.Mesh {
    const way = roads.flatMap((r) => Array.from({ length: Math.ceil(r.length / 0.5) }, (_, i) => r.at(i * 0.5))).map((p) => ({ x: p.x, z: p.z }));                 // the lane stays readable
    const S = 0.75, nx = Math.round(60 / S) + 1, nz = Math.round(52 / S) + 1, P: number[] = [], A: number[] = [], I: number[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = -30 + i * S, z = -26 + j * S; let q = 9; for (const p of way) q = Math.min(q, (p.x - x) ** 2 + (p.z - z) ** 2); P.push(x, height(x, z) + 0.12, z); A.push((0.36 + 0.64 * smooth(1.2, 2.4, Math.sqrt(q))) * (rock(x, z) > -0.8 ? 0 : 1) * smooth(0.95, 1.15, pool(x, z)) * smooth(0, 2.2, Math.min(30 - Math.abs(x), 26 - Math.abs(z)))); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (A[a] + A[a + 1] + A[a + nx] + A[a + nx + 1] <= 0) continue; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ ...blend, uniforms: this.u, vertexShader: 'attribute float aA; uniform float uK; varying float vA; varying vec3 vP; void main(){ vA = aA; vP = position + vec3(0.0, 0.10*uK, 0.0); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); }',
      fragmentShader: /* glsl */`uniform vec2 uDir; uniform float uK, uGust; uniform sampler2D tN; varying float vA; varying vec3 vP; ${SUN_SHADOW_GLSL} ${CEL_GLSL}
        void main(){ vec2 q = vec2(dot(vP.xz, uDir), dot(vP.xz, vec2(-uDir.y, uDir.x))); float t = uGust; vec2 w = q + vec2(0.0, 2.8*(texture2D(tN, vec2(q.x*0.03 - t*0.05, q.y*0.03)).r - 0.5)); float big = texture2D(tN, vec2(w.x*0.016 - t*0.075, w.y*0.03 + t*0.004)).r, s1 = texture2D(tN, vec2(w.x*0.020 - t*0.20, w.y*0.15)).g;
          // long tongues with an edge, two of them on top of each other in a storm
          float v = s1*0.72 + big*0.40 + 0.13*uK, e = fwidth(v)*0.7 + 0.003, a = (0.55*smoothstep(0.70 - e, 0.70 + e, v) + 0.45*smoothstep(0.79 - e, 0.79 + e, v))*mix(0.26, 0.80, uK)*vA; if (a < 0.004) discard; gl_FragColor = vec4(celLight(vec3(0.94, 0.74, 0.50), vec3(0.0, 1.0, 0.0), sunShadow(vP))*a, a); }` });
    const o = new THREE.Mesh(g, m); o.layers.set(LAYER.FX); o.renderOrder = 2; o.name = 'sand snakes'; return o;
  }
  /** grains drawn out by speed */
  private grains(n: number): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), R = new Rng('grains'); for (let i = 0; i < n * 4; i++) a[i] = R.next(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ ...blend, uniforms: this.u, vertexShader: /* glsl */`attribute vec4 aP; uniform float uK, uGust; uniform vec2 uDir; uniform vec3 uCam; varying float vA, vU; varying vec2 vQ; void main(){ vec2 perp = vec2(-uDir.y, uDir.x); float sp = 0.75 + 0.6*aP.w; float x = fract(aP.x + uGust*0.045*sp)*76.0 - 38.0; float y = 0.25 + 9.0*aP.z*aP.z + 0.5*sin(x*0.35 + aP.y*30.0); vec2 c = uDir*x + perp*((aP.y - 0.5)*72.0 + 1.2*sin(x*0.2 + aP.w*9.0)); vec3 p = vec3(c.x, y, c.y), d = normalize(vec3(uDir.x, 0.06*sin(x*0.35 + aP.y*30.0), uDir.y)); float L = 1.1 + 2.4*aP.w; vec3 side = normalize(cross(d, uCam - p)); p += d*position.x*L + side*position.y*(0.012 + 0.018*aP.y); vU = position.x; vQ = vec2(position.y, 0.0); vec2 e = abs(c)/vec2(31.0, 27.0); vA = step(aP.y*0.98, uK)*uK*(0.30 + 0.5*aP.w)*smoothstep(1.02, 0.92, max(e.x, e.y)); gl_Position = vA < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: `varying float vA, vU; varying vec2 vQ; ${CEL_GLSL} void main(){ float w = smoothstep(0.0, 0.85, vU)*smoothstep(1.0, 0.94, vU), a = vA*step(abs(vQ.x), w); if (a < 0.004) discard; gl_FragColor = vec4(celLight(vec3(1.0, 0.86, 0.64), vec3(0.0, 1.0, 0.0), 1.0)*a, a); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = 21; o.name = 'grains'; return o;
  }

  set(phase: Phase, progress: number): void { if (phase !== this.phase) { this.clock = 0; this.phase = phase; } this.prog = progress; }
  /** call after engine.setDay, before drawing */
  update(dt: number, dur = 8): void {
    this.clock += dt; const c = this.clock, u = this.u; let want = 0, front = 60, wall = 0;
    if (this.phase === 'warn') { const p = Math.max(this.prog, 0); want = 0.55 * smooth(0.25, 1, p); front = 40 - 13 * p; wall = smooth(0, 0.7, p); }                                    // it stands up behind the dunes
    else if (this.phase === 'active') { const s = Math.max(this.prog * dur, 0); want = 1; front = 27 - s * 19; wall = 1 - smooth(1.6, 3.6, s) * 0.85; if (front < -46) wall = 0; }          // and walks across the table
    this.k = damp(this.k, want, want > this.k ? 1.5 : 0.62, dt); const k = this.k; u.uK.value = k; u.uFront.value = front; u.uWall.value = damp(u.uWall.value, wall, 5, dt); u.uGust.value = (u.uGust.value + dt * (1 + 5.2 * k)) % 4096;
    this.trace = k > 0.6 ? Math.max(0, this.trace - dt * 0.35) : Math.min(1, this.trace + dt * 0.02);
    this.dust = this.phase === 'active' ? Math.min(1, this.dust + dt * 0.16) : Math.max(0, this.dust - dt * 0.028); const d = Math.round(clamp01(this.dust) * 40) / 40; if (d !== this.shown) { this.shown = d; if (d > 0) setWorldTop('sand', d * 0.42, '#e2ad72'); else setWorldTop('none', 0); }
    this.spirit.update(this.phase === 'warn' ? clamp01(this.prog) : -1, this.phase === 'active' ? Math.max(this.prog * dur, 0) : -1);
    this.group.children[0].visible = u.uWall.value > 0.01; this.group.children[2].visible = k > 0.02;
  }
  dispose(): void { setWorldTop('none', 0); for (const o of this.group.children as THREE.Mesh[]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
}
