/** Things made of air: chimney smoke, swallows, bees, and the great breath when the brake is let go. One draw call each, nothing allocated per frame. */
import * as THREE from 'three';
import { patchMaterial, depthMaterialFor } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { SKY_GLSL, SKY_UNIFORMS } from '@/render/sky';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { Rng } from '@/core/rng';
import { clamp01 } from '@/core/math';
import type { V3 } from '@/kit';
import { MILL } from './land';

const QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quads = (n: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const fx = (g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = name; return o; };

/** Peat smoke: thin, unhurried, bending the way the wheat bends. */
export function smoke(at: V3[]): THREE.Mesh {
  const n = 16, R = new Rng('millsmoke'), g = quads(at.length * n), a = new Float32Array(at.length * n * 4); at.forEach((p, i) => { for (let k = 0; k < n; k++) a.set([p[0], p[1], p[2], (k + R.range(0, 0.6)) / n], (i * n + k) * 4); }); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  return fx(g, new THREE.ShaderMaterial({ ...over, uniforms: { uTime: U.uTime, uWind: U.uWind, uSunColor: U.uSunColor, uSunDir: U.uSunDir, uSkyMid: U.uSkyMid, tNoise: U.tNoise },
    vertexShader: /* glsl */`attribute vec4 aO; uniform float uTime; uniform vec4 uWind; varying vec2 q; varying vec2 k; varying vec3 n; void main(){ float s = fract(aO.w*37.7), l = fract(aO.w + uTime*0.07); k = vec2(l, s); q = position.xy; vec3 c = aO.xyz; float h = l*(3.6 - 1.4*uWind.z); c.y += h; c.xz += uWind.xy*uWind.z*(0.8 + 0.3*sin(uTime*0.5 + aO.x))*pow(l, 1.4)*5.0 + 0.2*l*vec2(sin(uTime*0.8 + s*19.0 + h), cos(uTime*0.7 + s*29.0 + h)); float r = 0.11 + 0.66*pow(l, 0.8)*(0.8 + 0.4*s); vec4 m = viewMatrix*vec4(c, 1.0); m.xy += q*r; n = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])*q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])*q.y; gl_Position = projectionMatrix*m; }`,
    fragmentShader: /* glsl */`uniform vec3 uSunColor, uSunDir, uSkyMid; uniform sampler2D tNoise; varying vec2 q; varying vec2 k; varying vec3 n; void main(){ float d = length(q); if (d > 1.0) discard; float t = texture2D(tNoise, q*0.2 + vec2(k.y*7.0, k.y*3.0 - k.x*0.4)).r; float a = smoothstep(1.0, 0.15, d + (t - 0.5)*0.9)*0.30*smoothstep(0.0, 0.08, k.x)*pow(1.0 - k.x, 1.6); gl_FragColor = vec4((uSunColor*(0.55 + 0.45*dot(normalize(n + 1e-4), uSunDir))*0.27 + uSkyMid*0.6)*a, a); }` }), 'smoke');
}

/** Swallows. They hunt low over the wheat and climb around the sails; every so often the wings stop and they just fall forward. */
export class Swallows {
  readonly mesh: THREE.InstancedMesh; private fl: THREE.InstancedBufferAttribute; private M = new THREE.Matrix4(); private Qt = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private P = new THREE.Vector3(); private L = new THREE.Vector3(); private S = new THREE.Vector3(1, 1, 1);
  private b: { cx: number; cz: number; rx: number; rz: number; y: number; dy: number; w: number; p: number; k: number }[] = [];
  constructor(n: number) {
    const v: number[] = [], w: number[] = [], c: number[] = []; const tri = (a: number[], b2: number[], d: number[], col: number[]): void => { for (const p of [a, b2, d]) { v.push(p[0], p[1], p[2]); w.push(p[3] ?? 0); c.push(...col); } }; const NAVY = [0.035, 0.055, 0.12], CREAM = [0.75, 0.62, 0.48], RUST = [0.42, 0.11, 0.05];
    const ringP = (z: number, r: number): number[][] => [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r * 0.85, z]); const R2 = [[0.24, 0.004], [0.19, 0.036], [0.1, 0.05], [-0.04, 0.042], [-0.16, 0.012]].map(([z, r]) => ringP(z, r)); for (let q = 0; q < 4; q++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, low = i === 3 || i === 4 || i === 5; const col = low ? (q === 0 ? RUST : CREAM) : NAVY; tri(R2[q][i], R2[q + 1][i], R2[q + 1][j], col); tri(R2[q][i], R2[q + 1][j], R2[q][j], col); }
    for (const s of [1, -1]) { const A = [s * 0.03, 0.02, 0.12, s * 0.02], B = [s * 0.2, 0.02, 0.17, s * 0.2], C = [s * 0.54, 0.02, -0.1, s * 0.56], D = [s * 0.18, 0.02, 0.04, s * 0.2], F = [s * 0.03, 0.02, 0.0, s * 0.02]; tri(A, B, D, NAVY); tri(A, D, F, NAVY); tri(B, C, D, NAVY); tri([s * 0.012, 0, -0.12], [s * 0.05, 0, -0.17], [s * 0.1, 0, -0.42], NAVY); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(w, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); this.fl = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aFlap', this.fl);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), { key: 'mill-swallow', vertexPars: 'attribute float aWing, aFlap;', vertexPos: 'float w = abs(aWing); transformed.y += aFlap*(w*0.9 + w*w*0.6); transformed.x *= 1.0 - 0.35*abs(aFlap)*w;' });
    const m = this.mesh = new THREE.InstancedMesh(g, mat, n); m.customDepthMaterial = depthMaterialFor(mat); m.castShadow = true; m.frustumCulled = false; m.name = 'swallows'; const R = new Rng('swallow'); for (let i = 0; i < n; i++) { const hi = i % 3 === 0; this.b.push({ cx: hi ? MILL.x : R.range(-4, 14), cz: hi ? MILL.z + 3 : R.range(4, 15), rx: hi ? R.range(7, 9) : R.range(6, 12), rz: hi ? R.range(6.5, 8) : R.range(4, 7), y: hi ? R.range(9.5, 13) : R.range(5.6, 6.9), dy: hi ? 1.6 : 1.0, w: R.range(0.5, 0.75) * R.sign(), p: R.range(0, 6.28), k: R.range(1.4, 2.4) }); }
  }
  private pos(q: Swallows['b'][0], t: number, o: THREE.Vector3): THREE.Vector3 { const a = q.p + t * q.w; return o.set(q.cx + Math.sin(a) * q.rx + 2.2 * Math.sin(a * q.k + q.p), q.y + q.dy * Math.sin(a * 1.7 + q.p * 2), q.cz + Math.cos(a) * q.rz + 1.6 * Math.cos(a * q.k * 1.2)); }
  /** one by one they go to roost as the lamps are lit */
  update(t: number, night = 0): void { this.mesh.visible = night < 0.7; if (!this.mesh.visible) return; for (let i = 0; i < this.b.length; i++) { const q = this.b[i]; this.S.setScalar(clamp01((0.36 + 0.045 * i - night) * 14)); const P = this.pos(q, t, this.P), L = this.pos(q, t + 0.06, this.L), dx = L.x - P.x, dy = L.y - P.y, dz = L.z - P.z, yaw = Math.atan2(dx, dz); this.pos(q, t + 0.35, L); let turn = Math.atan2(L.x - P.x, L.z - P.z) - yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.E.set(-Math.atan2(dy, Math.hypot(dx, dz)), yaw, -Math.max(-1.1, Math.min(1.1, turn * 1.8))); this.M.compose(P, this.Qt.setFromEuler(this.E), this.S); this.mesh.setMatrixAt(i, this.M); const glide = Math.sin(t * 0.9 + q.p * 3) > 0.15 ? 0.12 : 1; this.fl.array[i] = glide < 1 ? 0.18 : Math.sin(t * 17 + q.p * 5) * 0.85; } this.mesh.instanceMatrix.needsUpdate = true; this.fl.needsUpdate = true; }
}

/** Bees at the hives and crumbs of light over the flowers: tiny lit specks on lazy loops. */
export function bees(c: V3, n = 34): THREE.Mesh {
  const g = quads(n), a = new Float32Array(n * 4), R = new Rng('bees'); for (let i = 0; i < n; i++) a.set([c[0] + R.range(-1.8, 1.8), c[1] + R.range(-0.25, 0.9), c[2] + R.range(-0.2, 1.4), R.next()], i * 4); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4));
  return fx(g, new THREE.ShaderMaterial({ ...over, uniforms: { ...SKY_UNIFORMS, uSunColor: U.uSunColor, uNight: U.uNight, uTime: U.uTime }, vertexShader: /* glsl */`${SKY_GLSL} uniform float uTime; attribute vec4 aO; varying vec2 q; varying vec3 c; uniform vec3 uSunColor; void main(){ q = position.xy; float s = aO.w*90.0, t = uTime*(1.6 + aO.w); vec3 p = aO.xyz + vec3(sin(t + s) + 0.6*sin(t*2.7 + s*2.0), 0.35*sin(t*1.9 + s*3.0), cos(t*0.8 + s) + 0.4*sin(t*3.1 + s))*0.55; vec4 m = viewMatrix*vec4(p, 1.0); m.xy += q*vec2(0.045, 0.032); c = skyIrradiance(vec3(0,1,0))*0.3183 + uSunColor*0.3183; gl_Position = projectionMatrix*m; }`,
    fragmentShader: /* glsl */`varying vec2 q; varying vec3 c; uniform float uNight; void main(){ float r = dot(q, q); if (r > 1.0) discard; float a = (1.0 - r)*(1.0 - smoothstep(0.3, 0.7, uNight)); gl_FragColor = vec4(c*mix(vec3(0.30, 0.16, 0.02), vec3(0.95, 0.62, 0.12), step(0.0, sin(q.x*7.0)))*a, a); }` }), 'bees');
}

/** The breath of the mill: long pale streaks that hug the ground outward from the knoll, straw and chaff tumbling between them. */
export class Gale {
  readonly mesh: THREE.Mesh; private u = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3(MILL.x, MILL.y, MILL.z) } };
  constructor(n: number) {
    // strip of 14 segments; aI.x = 0 streak / 1 straw
    const p: number[] = [], id: number[] = []; for (let i = 0; i <= 14; i++) p.push(i / 14, -1, 0, i / 14, 1, 0); for (let i = 0; i < 14; i++) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const a = new Float32Array(n * 4), R = new Rng('gale'); for (let i = 0; i < n; i++) a.set([i % 7 === 0 ? 0 : 1, R.next(), R.next(), R.next()], i * 4); g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.mesh = fx(g, new THREE.ShaderMaterial({ ...over, side: THREE.DoubleSide, uniforms: { ...SKY_UNIFORMS, ...SUN_SHADOW_UNIFORMS, uSunColor: U.uSunColor, ...this.u }, vertexShader: /* glsl */`${SKY_GLSL} ${SUN_SHADOW_GLSL} attribute vec4 aI; uniform vec3 uC, uSunColor; uniform float uK, uT; varying vec3 v; varying vec4 col;
      vec3 way(float r, vec4 h, float t){ float a = h.y*6.2832 + 0.016*r + 0.05*sin(r*0.25 + h.z*9.0); float y = mix(uC.y + 1.0 + 5.0*h.z, 2.1 + 2.0*h.z*h.z, smoothstep(2.0, 17.0, r)) + 0.35*sin(r*0.35 + h.w*20.0); return vec3(uC.x + sin(a)*r, y, uC.z + cos(a)*r); }
      void main(){ float life = 0.9 + 0.6*aI.w, k = fract(uT/life + aI.z*7.0), r = 3.0 + k*42.0; float s = aI.x; vec3 P, side; float al;
        if (s < 0.5){ float x = position.x, len = 7.0*(0.6 + aI.w); P = way(r + x*len, aI, uT); vec3 Q = way(r + x*len + 0.2, aI, uT); vec3 T = normalize(Q - P); side = normalize(cross(T, normalize(cameraPosition - P))); P += side*position.y*0.12*sin(3.1416*x); al = 0.2*smoothstep(0.0, 0.5, x)*smoothstep(1.0, 0.75, x); v = vec3(position.y, 0.0, x); }
        else { P = way(r, aI, uT); P += 0.7*vec3(sin(uT*3.0 + aI.y*40.0), 0.5*sin(uT*4.1 + aI.w*40.0), cos(uT*2.7 + aI.z*40.0)); float an = uT*(7.0 + 9.0*aI.w) + aI.y*50.0; vec3 d = normalize(vec3(sin(an), 0.6*cos(an*1.3), cos(an))); side = normalize(cross(d, normalize(cameraPosition - P))); P += d*(position.x - 0.5)*(0.12 + 0.24*aI.w) + side*position.y*(0.014 + 0.012*aI.z); al = 1.0; v = vec3(position.y*0.3, 1.0, position.x); }
        al *= smoothstep(0.0, 0.1, k)*smoothstep(1.0, 0.7, k)*step(aI.w*0.98, uK); vec3 E = skyIrradiance(vec3(0,1,0))*0.3183 + uSunColor*0.3183*(0.35 + 0.65*sunShadow(P)); col = vec4(E*(s < 0.5 ? vec3(1.0, 0.97, 0.9) : vec3(0.95, 0.70, 0.30)), al); gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.0); }`,
      fragmentShader: /* glsl */`varying vec3 v; varying vec4 col; void main(){ float a = col.a*(1.0 - v.x*v.x); if (a < 0.003) discard; gl_FragColor = vec4(col.rgb*a, a); }` }), 'gale'); this.mesh.visible = false;
  }
  update(dt: number, k: number): void { this.u.uK.value = k; this.u.uT.value += dt; this.mesh.visible = k > 0.01; }
}
