/** Things made of air: chimney smoke, swallows, bees, and the great breath when the brake is let go. One draw call each, nothing allocated per frame. */
import * as THREE from 'three';
import { patchMaterial } from '@/render/patch';
import { LAYER, U } from '@/render/shared';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { SUN_SHADOW_GLSL, SUN_SHADOW_UNIFORMS } from '@/render/sunshadow';
import { Rng } from '@/core/rng';
import { clamp01, smooth } from '@/core/math';
import type { V3 } from '@/kit';
import { MILL } from './land';

const QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quads = (n: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const fx = (g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(LAYER.FX); o.name = name; return o; };

/**
 * Peat smoke and bees, one mesh and one program. Smoke: a string of small drawn clouds, two tones each, that swell, lean with the wheat and are eaten by the air from the shaded side.
 * Bees: tiny lit specks on lazy loops at the hives, gone by night.
 */
export function smokeAndBees(at: V3[], hive: V3, bees = 34): THREE.Mesh {
  const n = 11, N = at.length * n + bees, g = quads(N), a = new Float32Array(N * 4), kind = new Float32Array(N), R = new Rng('millsmoke'), Q = new Rng('bees');
  at.forEach((p, i) => { for (let k = 0; k < n; k++) a.set([p[0], p[1], p[2], (k + R.range(0, 0.5)) / n], (i * n + k) * 4); });
  for (let i = at.length * n; i < N; i++) { kind[i] = 1; a.set([hive[0] + Q.range(-1.8, 1.8), hive[1] + Q.range(-0.25, 0.9), hive[2] + Q.range(-0.2, 1.4), Q.next()], i * 4); }
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aBee', new THREE.InstancedBufferAttribute(kind, 1));
  return fx(g, new THREE.ShaderMaterial({ ...over, uniforms: { ...CEL_UNIFORMS, uTime: U.uTime, uWind: U.uWind, tNoise: U.tNoise, uNight: U.uNight },
    vertexShader: /* glsl */`attribute vec4 aO; attribute float aBee; uniform float uTime, uNight; uniform vec4 uWind; varying vec2 q; varying vec3 k; varying vec3 vx, vy, vz;
      void main(){ q = position.xy; k = vec3(0.0, 0.0, aBee); vx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vy = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vz = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec3 c = aO.xyz; vec2 r;
        if (aBee > 0.5) { float s = aO.w*90.0, t = uTime*(1.6 + aO.w); c += vec3(sin(t + s) + 0.6*sin(t*2.7 + s*2.0), 0.35*sin(t*1.9 + s*3.0), cos(t*0.8 + s) + 0.4*sin(t*3.1 + s))*0.55; r = uNight > 0.55 ? vec2(0.0) : vec2(0.062, 0.046); }
        else { float s = fract(aO.w*37.7), l = fract(aO.w + uTime*0.062); k.xy = vec2(l, s); float h = l*(3.9 - 1.4*uWind.z); c.y += h; c.xz += uWind.xy*uWind.z*0.9*pow(l, 1.4)*5.0 + 0.24*l*vec2(sin(uTime*0.8 + s*19.0 + h), cos(uTime*0.7 + s*29.0 + h)); r = vec2((0.14 + 0.62*pow(l, 0.75))*(0.8 + 0.45*s)*smoothstep(0.0, 0.06, l)); }
        vec4 m = viewMatrix*vec4(c, 1.0); m.xy += q*r; gl_Position = projectionMatrix*m; }`,
    fragmentShader: /* glsl */`${CEL_GLSL} uniform sampler2D tNoise; varying vec2 q; varying vec3 k; varying vec3 vx, vy, vz; void main(){ float d = length(q), an = atan(q.y, q.x), lobe = 0.80 + 0.07*sin(an*5.0 + k.y*40.0) + 0.05*sin(an*8.0 - k.y*23.0), gone = smoothstep(0.42, 1.0, k.x); vec2 u = vec2(dot(vx, uCelDir), dot(vy, uCelDir)); float t = texture2D(tNoise, q*0.10 + vec2(k.y*7.0, k.y*3.0)).r;
      float e = lobe - gone*(0.95 + 0.5*(t - 0.5) - 0.35*dot(q, u)) - d, w = fwidth(e); if (k.z > 0.5) { if (d > 1.0) discard; gl_FragColor = vec4(uCelKey*mix(vec3(0.16, 0.08, 0.03), vec3(1.0, 0.66, 0.10), step(0.0, sin(q.x*7.0))), 1.0); return; }
      if (e < -w) discard; vec3 N = normalize(vx*q.x + vy*q.y + vz*sqrt(max(0.05, 1.0 - d*d))); float a = 0.90*smoothstep(-w, w, e); gl_FragColor = vec4(celLight(vec3(0.80, 0.77, 0.74), N, 1.0)*a, a); }` }), 'smoke and bees');
}

/** the material of everything here that flaps: one program */
const feathers = (): THREE.Material => patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, userData: { ink: 0.5 } }), { key: 'mill-swallow', vertexPars: 'attribute float aWing, aFlap;', vertexPos: 'float w = abs(aWing); transformed.y += aFlap*(w*0.9 + w*w*0.6); transformed.x *= 1.0 - 0.35*abs(aFlap)*w;' });
/** Swallows. They hunt low over the wheat and climb around the sails; every so often the wings stop and they just fall forward. */
export class Swallows {
  readonly mesh: THREE.InstancedMesh; private fl: THREE.InstancedBufferAttribute; private M = new THREE.Matrix4(); private Qt = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private P = new THREE.Vector3(); private L = new THREE.Vector3(); private S = new THREE.Vector3(1, 1, 1);
  private b: { cx: number; cz: number; rx: number; rz: number; y: number; dy: number; w: number; p: number; k: number }[] = [];
  constructor(n: number) {
    const v: number[] = [], w: number[] = [], c: number[] = []; const tri = (a: number[], b2: number[], d: number[], col: number[]): void => { for (const p of [a, b2, d]) { v.push(p[0], p[1], p[2]); w.push(p[3] ?? 0); c.push(...col); } }; const NAVY = [0.085, 0.13, 0.30], CREAM = [0.82, 0.70, 0.54], RUST = [0.52, 0.12, 0.05];
    const ringP = (z: number, r: number): number[][] => [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r * 0.85, z]); const R2 = [[0.24, 0.004], [0.19, 0.036], [0.1, 0.05], [-0.04, 0.042], [-0.16, 0.012]].map(([z, r]) => ringP(z, r)); for (let q = 0; q < 4; q++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, low = i === 3 || i === 4 || i === 5; const col = low ? (q === 0 ? RUST : CREAM) : NAVY; tri(R2[q][i], R2[q + 1][i], R2[q + 1][j], col); tri(R2[q][i], R2[q + 1][j], R2[q][j], col); }
    for (const s of [1, -1]) { const A = [s * 0.03, 0.02, 0.12, s * 0.02], B = [s * 0.2, 0.02, 0.17, s * 0.2], C = [s * 0.54, 0.02, -0.1, s * 0.56], D = [s * 0.18, 0.02, 0.04, s * 0.2], F = [s * 0.03, 0.02, 0.0, s * 0.02]; tri(A, B, D, NAVY); tri(A, D, F, NAVY); tri(B, C, D, NAVY); tri([s * 0.012, 0, -0.12], [s * 0.05, 0, -0.17], [s * 0.1, 0, -0.42], NAVY); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(w, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); this.fl = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aFlap', this.fl);
    const mat = feathers();
    const m = this.mesh = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.name = 'swallows'; /* no shadow: it would be three texels, and a program of its own */ const R = new Rng('swallow'); for (let i = 0; i < n; i++) { const hi = i % 3 === 0; this.b.push({ cx: hi ? MILL.x : R.range(-4, 14), cz: hi ? MILL.z + 3 : R.range(4, 15), rx: hi ? R.range(7, 9) : R.range(6, 12), rz: hi ? R.range(6.5, 8) : R.range(4, 7), y: hi ? R.range(9.5, 13) : R.range(5.6, 6.9), dy: hi ? 1.6 : 1.0, w: R.range(0.5, 0.75) * R.sign(), p: R.range(0, 6.28), k: R.range(1.4, 2.4) }); }
  }
  private pos(q: Swallows['b'][0], t: number, o: THREE.Vector3): THREE.Vector3 { const a = q.p + t * q.w; return o.set(q.cx + Math.sin(a) * q.rx + 2.2 * Math.sin(a * q.k + q.p), q.y + q.dy * Math.sin(a * 1.7 + q.p * 2), q.cz + Math.cos(a) * q.rz + 1.6 * Math.cos(a * q.k * 1.2)); }
  /** one by one they go to roost as the lamps are lit */
  update(t: number, night = 0): void { this.mesh.visible = night < 0.7; if (!this.mesh.visible) return; for (let i = 0; i < this.b.length; i++) { const q = this.b[i]; this.S.setScalar(clamp01((0.36 + 0.045 * i - night) * 14)); const P = this.pos(q, t, this.P), L = this.pos(q, t + 0.06, this.L), dx = L.x - P.x, dy = L.y - P.y, dz = L.z - P.z, yaw = Math.atan2(dx, dz); this.pos(q, t + 0.35, L); let turn = Math.atan2(L.x - P.x, L.z - P.z) - yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.E.set(-Math.atan2(dy, Math.hypot(dx, dz)), yaw, -Math.max(-1.1, Math.min(1.1, turn * 1.8))); this.M.compose(P, this.Qt.setFromEuler(this.E), this.S); this.mesh.setMatrixAt(i, this.M); const beat = smooth(0.25, 0.05, Math.sin(t * 0.9 + q.p * 3)); this.fl.array[i] = 0.18 * (1 - beat) + Math.sin(t * 17 + q.p * 5) * 0.85 * beat; } this.mesh.instanceMatrix.needsUpdate = true; this.fl.needsUpdate = true; }
}

/**
 * Nine geese on their way round the island, far outside the rim and lower than the land, in a V that never quite closes. One takes the lead for a while, then falls back. `turn` seconds for a round.
 */
export class Geese {
  readonly mesh: THREE.InstancedMesh; private fl: THREE.InstancedBufferAttribute; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private P = new THREE.Vector3(); private L = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1);
  constructor(private turn = 118, readonly n = 9) {
    const v: number[] = [], w: number[] = [], c: number[] = [], GREY = [0.36, 0.34, 0.42], PALE = [0.86, 0.82, 0.78], DARK = [0.14, 0.13, 0.2], GOLD = [0.9, 0.5, 0.12]; const tri = (a: number[], b: number[], d: number[], col: number[]): void => { for (const p of [a, b, d]) { v.push(p[0], p[1], p[2]); w.push(p[3] ?? 0); c.push(...col); } };
    const R = ([z, y, r]: number[]): number[][] => [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r * 0.9, z]), S = [[1.02, 0.03, 0.012], [0.9, 0.05, 0.05], [0.78, 0.06, 0.062], [0.66, 0.02, 0.036], [0.34, -0.01, 0.05], [0.16, 0, 0.14], [-0.1, 0, 0.16], [-0.36, 0.02, 0.08], [-0.62, 0.05, 0.012]].map(R), H = [GOLD, DARK, DARK, DARK, GREY, GREY, GREY, PALE];
    for (let q = 0; q < 8; q++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, col = q > 3 && i > 2 ? PALE : H[q]; tri(S[q][i], S[q + 1][i], S[q + 1][j], col); tri(S[q][i], S[q + 1][j], S[q][j], col); }
    for (const s of [1, -1]) { const P = (x: number, z: number): number[] => [s * x, 0.05, z, s * x * 0.5], A = P(0.08, 0.26), B = P(0.55, 0.3), C = P(1.15, 0.06), D = P(0.6, -0.08), F = P(0.08, -0.16); tri(A, B, D, GREY); tri(A, D, F, PALE); tri(B, C, D, DARK); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(w, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); g.setAttribute('aFlap', (this.fl = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)));
    const m = this.mesh = new THREE.InstancedMesh(g, feathers(), n); m.frustumCulled = false; m.name = 'geese'; m.userData.noFit = true;
  }
  private way(a: number, o: THREE.Vector3): THREE.Vector3 { return o.set(Math.sin(a) * 57, -6.6 + 1.1 * Math.sin(a * 3 + 1), -3 + Math.cos(a) * 45); }
  update(t: number): void { const lead = t * (6.2832 / this.turn) + 2.2; for (let i = 0; i < this.n; i++) { const r = Math.ceil(i / 2), s = i % 2 ? 1 : -1, a = lead - r * 0.030 - 0.006 * Math.sin(t * 0.23 + i * 1.9), P = this.way(a, this.P), L = this.way(a + 0.01, this.L), dx = L.x - P.x, dz = L.z - P.z, l = Math.hypot(dx, dz) || 1, o = s * r * 1.5 + 0.3 * Math.sin(t * 0.31 + i * 2.3); P.x -= (dz / l) * o; P.z += (dx / l) * o; P.y += 0.22 * Math.sin(t * 0.7 + i * 1.3) + 0.12 * r; this.E.set(0, Math.atan2(dx, dz), 0.06 * Math.sin(t * 0.5 + i)); this.M.compose(P, this.q.setFromEuler(this.E), this.one); this.mesh.setMatrixAt(i, this.M); const glide = smooth(0.55, 0.8, Math.sin(t * 0.21 + i * 0.16)); this.fl.array[i] = 0.1 * glide + (1 - glide) * 0.62 * Math.sin(t * 4.6 - r * 0.7 + s * 0.2); } this.mesh.instanceMatrix.needsUpdate = true; this.fl.needsUpdate = true; }
}

/** Everything the great breath is drawn with, one program. aI.x = 0 a streak along the ground, 1 a straw in it, 2 a brush stroke of the wind's own face (windface.ts: geometry in place, aI.y along the stroke, aI.z across, aI.w when it is drawn). */
export function breath(u: { uK: { value: number }; uT: { value: number }; uC: { value: THREE.Vector3 } }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ ...over, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, ...u }, vertexShader: /* glsl */`${SUN_SHADOW_GLSL} attribute vec4 aI; uniform vec3 uC; uniform float uK, uT; varying vec4 col; varying vec2 al;
      vec3 way(float r, vec4 h, float t){ float a = h.y*6.2832 + 0.016*r + 0.05*sin(r*0.25 + h.z*9.0); float y = mix(uC.y + 1.0 + 5.0*h.z, 2.1 + 2.0*h.z*h.z, smoothstep(2.0, 17.0, r)) + 0.35*sin(r*0.35 + h.w*20.0); return vec3(uC.x + sin(a)*r, y, uC.z + cos(a)*r); }
      void main(){ al.y = 0.0;
        if (aI.x > 1.5) { vec4 w = vec4(position, 1.0); w.y += 0.22*smoothstep(-1.6, -7.0, position.x)*sin(position.x*0.9 + uT*11.0); w = modelMatrix*w; float on = smoothstep(aI.w - 0.02, aI.w + 0.22, uK*(1.0 + aI.y*0.2) - aI.y*0.2); al = vec2(0.6*on*smoothstep(1.0, 0.8, aI.y*step(position.x, -1.0)), aI.z); col = vec4(0.95, 0.97, 1.0, 1.0); gl_Position = projectionMatrix*viewMatrix*w; return; }
        float life = 0.9 + 0.6*aI.w, k = fract(uT/life + aI.z*7.0), r = 3.0 + k*42.0; float s = aI.x; vec3 P, side;
        if (s < 0.5){ float x = position.x, len = 9.0*(0.6 + aI.w); P = way(r + x*len, aI, uT); vec3 Q = way(r + x*len + 0.2, aI, uT); vec3 T = normalize(Q - P); side = normalize(cross(T, normalize(cameraPosition - P))); P += side*position.y*0.15*sin(3.1416*x)*smoothstep(0.0, 0.12, k)*smoothstep(1.0, 0.72, k); al.x = 0.72; }
        else { P = way(r, aI, uT); P += 0.7*vec3(sin(uT*3.0 + aI.y*40.0), 0.5*sin(uT*4.1 + aI.w*40.0), cos(uT*2.7 + aI.z*40.0)); float an = uT*(5.0 + 5.0*aI.w) + aI.y*50.0; vec3 d = normalize(vec3(sin(an), 0.6*cos(an*1.3), cos(an))); side = normalize(cross(d, normalize(cameraPosition - P))); float sz = smoothstep(0.0, 0.1, k)*smoothstep(1.0, 0.8, k); P += (d*(position.x - 0.5)*(0.22 + 0.34*aI.w) + side*position.y*(0.030 + 0.022*aI.z))*sz; al.x = 1.0; }
        al.x *= step(aI.w*0.98, uK); col = vec4(s < 0.5 ? vec3(0.92, 0.90, 0.82) : vec3(0.90, 0.60, 0.16), sunShadow(P)); gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.0); }`,
    fragmentShader: /* glsl */`${CEL_GLSL} varying vec4 col; varying vec2 al; void main(){ if (al.x < 0.003) discard; float e = abs(al.y), w = fwidth(e) + 1e-4, ink = smoothstep(0.7 - w, 0.7 + w, e); gl_FragColor = vec4(celPaint(mix(col.rgb, vec3(0.34, 0.44, 0.70), ink), col.a, 1.0), 1.0)*al.x; }` });
}

/** The breath of the mill: long pale streaks that hug the ground outward from the knoll, straw and chaff tumbling between them. */
export class Gale {
  readonly mesh: THREE.Mesh; private u = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3(MILL.x, MILL.y, MILL.z) } };
  constructor(n: number) {
    // strip of 14 segments; aI.x = 0 streak / 1 straw
    const p: number[] = [], id: number[] = []; for (let i = 0; i <= 14; i++) p.push(i / 14, -1, 0, i / 14, 1, 0); for (let i = 0; i < 14; i++) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const a = new Float32Array(n * 4), R = new Rng('gale'); for (let i = 0; i < n; i++) a.set([i % 7 === 0 ? 0 : 1, R.next(), R.next(), R.next()], i * 4); g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.mesh = fx(g, breath(this.u), 'gale'); this.mesh.visible = false;
  }
  update(dt: number, k: number): void { this.u.uK.value = k; this.u.uT.value += dt; this.mesh.visible = k > 0.01; }
}
