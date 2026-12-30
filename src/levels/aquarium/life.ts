/** Everything that rises, drifts, glows or looks in from outside. */
import * as THREE from 'three';
import { Batch, ball, cyl, extrude, lathe, tube, type Built } from '@/kit';
import type { V3 } from '@/kit/geo';
import { Rng } from '@/core/rng';
import { clamp, damp, lerp, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { TANK } from './deep';
import { SURFACE_Y } from './land';
import { ARC, arcAt } from './props';
import { CURTAIN } from './land';

const PREMUL = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const fx = (o: THREE.Mesh, order: number, name: string): THREE.Mesh => { o.layers.set(LAYER.FX); o.renderOrder = order; o.frustumCulled = false; o.name = name; o.userData.noFit = true; return o; };

/** Emitters: x, y, z, kind. 0 trickle · 1 curtain · 2 diver, a sigh now and then · 3 chest, once per breath · 4 castle window */
interface Vent { at: V3; kind: number; n: number; r: number; s: number }
class Bubbles {
  readonly mesh: THREE.Mesh; readonly u = { uGate: { value: new THREE.Vector4(-99, -99, 0, 0) }, uTime: U.uTime, uSunColor: U.uSunColor, uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, uSunDir: U.uSunDir, uTop: { value: SURFACE_Y }, uNight: U.uNight }; private mat: THREE.ShaderMaterial;
  constructor(vents: Vent[], rng: Rng) {
    const g = quad(), a: number[] = [], b: number[] = []; for (const v of vents) for (let i = 0; i < v.n; i++) { const an = rng.next() * 6.283, r = Math.sqrt(rng.next()) * v.r; a.push(v.at[0] + Math.sin(an) * r, v.at[1], v.at[2] + Math.cos(an) * r, v.kind); b.push(rng.next(), v.s * (0.55 + 0.9 * Math.pow(rng.next(), 2.2)), rng.next(), rng.range(0.8, 1.2)); } g.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = a.length / 4;
    this.mat = new THREE.ShaderMaterial({ name: 'bubbles', ...PREMUL, uniforms: this.u,
      vertexShader: /* glsl */`attribute vec4 aV, aS; uniform vec4 uGate; uniform float uTime, uTop; varying vec2 q; varying float vA, vR; varying vec3 vW;
        void main(){ float H = uTop - aV.w*0.0 - aV.y, sp = (2.6 + 3.2*sqrt(aS.y))*aS.w*(aV.w == 1.0 ? 1.6 : 1.0), life = H/sp, period = life*(aV.w == 0.0 ? 1.9 : aV.w == 1.0 ? 1.0 : 1.35), age = mod(uTime + aS.x*period, period), te = uTime - age; float on = step(age, life);
          if (aV.w == 1.0) on *= step(uGate.x, te)*step(te, uGate.y); else if (aV.w == 2.0) on *= step(mod(te, 7.3), 1.3); else if (aV.w == 3.0) { float c = mod(te, 11.0); on *= step(0.35, c)*step(c, 2.7); } else if (aV.w == 4.0) on *= step(mod(te + 3.0, 13.0), 2.0);
          float y = age*sp, k = y/H, wob = min(y*0.12, 0.42); vec3 p = aV.xyz + vec3(sin(y*1.7 + aS.z*40.0)*wob, y, cos(y*1.45 + aS.z*23.0)*wob); p.xz += (aS.zx - 0.5)*k*(aV.w == 1.0 ? 1.5 : 1.1); float r = aS.y*(0.7 + 0.6*k)*smoothstep(0.0, 0.05, k)*smoothstep(1.0, 0.985, k)*on;
          vec4 mv = viewMatrix*vec4(p, 1.0); float px = r/-mv.z; vA = on*smoothstep(0.0, 0.0012, px); r = max(r, -mv.z*0.0011*on); float sq = 1.0 + 0.13*sin(uTime*7.0 + aS.z*30.0); mv.xy += position.xy*r*vec2(sq, 1.0/sq); q = position.xy; vR = r; vW = p; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`varying vec2 q; varying float vA, vR; varying vec3 vW; uniform vec3 uSunColor, uSkyTop, uSkyMid, uSunDir; uniform float uNight; void main(){ float d2 = dot(q, q); if (d2 > 1.0 || vA < 0.01) discard; float d = sqrt(d2); vec3 n = vec3(q, sqrt(1.0 - d2)); vec3 N = normalize(n.x*vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) + n.y*vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + n.z*vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
        float edge = smoothstep(1.0, 0.92, d), rim = smoothstep(0.55, 0.96, d); vec3 sky = mix(uSkyMid, uSkyTop, N.y*0.5 + 0.5); float spec = pow(max(dot(N, normalize(uSunDir + vec3(0.0, 0.25, 0.35))), 0.0), 60.0), glint = pow(max(dot(N, normalize(vec3(-uSunDir.x, -0.55, -uSunDir.z + 0.5))), 0.0), 14.0);
        vec3 c = sky*(rim*(0.55 + 0.9*max(N.y, 0.0)) + 0.05) + uSunColor*(spec*0.9 + glint*0.10*rim + rim*0.035); float a = (0.06 + 0.42*rim)*edge; gl_FragColor = vec4(c*edge, a)*vA; }` });
    this.mesh = fx(new THREE.Mesh(g, this.mat), 20, 'bubbles');
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

/** the wall of fizz between the big bubbles */
function curtain(u: Bubbles['u']): { mesh: THREE.Mesh; dispose(): void } {
  const N = 72, M = 14, p: number[] = [], uv: number[] = [], ix: number[] = []; const H = 9.5; for (let i = 0; i <= N; i++) { const q = arcAt(i / N); for (let j = 0; j <= M; j++) { p.push(q[0], q[1] + (j / M) * H, q[2]); uv.push((i / N) * (ARC[1] - ARC[0]) * CURTAIN.r, (j / M) * H); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, d = a + M + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const L = Math.abs(ARC[1] - ARC[0]) * CURTAIN.r;
  const m = new THREE.ShaderMaterial({ name: 'curtain', ...PREMUL, side: THREE.DoubleSide, uniforms: { ...u, tNoise: U.tNoise }, vertexShader: /* glsl */`varying vec2 vU; varying vec3 vW; uniform float uTime; void main(){ vU = uv; vec3 p = position; float k = uv.y*0.06; p.x += sin(uv.x*1.3 + uTime*2.1 + uv.y*0.8)*k; p.z += cos(uv.x*1.1 - uTime*1.7 + uv.y*0.7)*k; vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vW; uniform sampler2D tNoise; uniform float uTime; uniform vec4 uGate; uniform vec3 uSunColor, uSkyTop; void main(){ float te = uTime - vU.y/5.2, on = smoothstep(uGate.x - 0.15, uGate.x + 0.25, te)*smoothstep(uGate.y + 0.3, uGate.y - 0.1, te); if (on < 0.003) discard; vec2 q = vec2(vU.x*0.11, vU.y*0.045 - uTime*0.24); float n = texture2D(tNoise, q).r*0.6 + texture2D(tNoise, q*vec2(3.1, 2.6) + vec2(0.3, -uTime*0.15)).a*0.4; float col = 0.5 + 0.5*sin(vU.x*7.85 + sin(vU.y*0.9 + uTime*3.0)*0.8); float a = smoothstep(0.34, 0.72, n*0.75 + col*0.25)*on*smoothstep(9.5, 5.0, vU.y)*smoothstep(0.0, 0.5, vU.y)*smoothstep(0.0, 0.8, min(vU.x*sign(vU.x), ${L.toFixed(2)} - abs(vU.x)) + 0.4); vec3 V = normalize(vW - cameraPosition); a *= 0.42; gl_FragColor = vec4((uSkyTop*0.8 + uSunColor*0.11)*a, a*0.45); }` });
  return { mesh: fx(new THREE.Mesh(g, m), 18, 'curtain'), dispose() { g.dispose(); m.dispose(); } };
}

/** what the light is made of: dust that only exists where a shaft hits it */
function motes(n: number, rng: Rng): { mesh: THREE.Mesh; dispose(): void } {
  const g = quad(), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = rng.next(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ name: 'marine-snow', ...PREMUL, uniforms: { uTime: U.uTime, tCaustics: U.tCaustics, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyTop: U.uSkyTop, uTankK: TANK.uTankK }, vertexShader: /* glsl */`attribute vec4 aS; uniform float uTime; uniform sampler2D tCaustics; uniform vec3 uSunDir, uSunColor, uSkyTop; uniform vec4 uTankK; varying vec2 q; varying vec3 vC;
      void main(){ vec3 p = vec3((aS.x*2.0 - 1.0)*29.0, 0.0, (aS.z*2.0 - 1.0)*25.0); float t = uTime*0.12; p.y = 1.0 + mod(aS.y*15.5 - t*(0.4 + aS.w), 15.5); p.x += sin(t*2.0 + aS.w*50.0)*0.8 + sin(p.y*0.7 + aS.z*9.0)*0.6; p.z += cos(t*1.7 + aS.x*50.0)*0.8; vec2 c = (p.xz + uSunDir.xz/max(uSunDir.y, 0.42)*(uTankK.z - p.y))*uTankK.y; float k = textureLod(tCaustics, c, 1.5).g; vec4 mv = viewMatrix*vec4(p, 1.0); float r = 0.018 + 0.030*aS.w*aS.w, m = max(r, -mv.z*0.0009); vC = (uSunColor*k*0.10 + uSkyTop*0.14)*(r*r)/(m*m)*smoothstep(3.0, 7.0, -mv.z); mv.xy += position.xy*m; q = position.xy; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: 'varying vec2 q; varying vec3 vC; void main(){ float k = smoothstep(1.0, 0.2, dot(q, q)); gl_FragColor = vec4(vC*k, 0.0); }' });
  return { mesh: fx(new THREE.Mesh(g, m), 15, 'motes'), dispose() { g.dispose(); m.dispose(); } };
}

/** Moon jellies. They come out when the hood lamp goes off, and leave no explanation in the morning. */
class Jellies {
  readonly mesh: THREE.InstancedMesh; private mat: THREE.ShaderMaterial; private M = new THREE.Matrix4(); private P = new THREE.Vector3(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private S = new THREE.Vector3(); private seeds: { x: number; y: number; z: number; s: number; a: number; w: number }[];
  constructor(rng: Rng, n: number) {
    const p: number[] = [], k: number[] = [], ix: number[] = []; const R = 14, S = 32;          // the bell: outside, then the inside skirt
    for (const inner of [0, 1]) { const o = p.length / 3; for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const t = i / R, a = (j / S) * 6.2832, th = t * 1.72, r = Math.sin(th) * (1 - inner * 0.1), y = Math.cos(th) * 0.62 - inner * 0.09 * (1 - t); p.push(Math.sin(a) * r, y, Math.cos(a) * r); k.push(t, inner, a); } for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = o + i * (S + 1) + j, d = a + S + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); } }
    for (let q = 0; q < 26; q++) { const o = p.length / 3, a = (q / 26) * 6.2832, r = 0.97, L = q % 2 ? 1.3 : 1.9; for (let i = 0; i <= 9; i++) for (const s of [-1, 1]) { const t = i / 9; p.push(Math.sin(a + s * 0.012) * r, -0.10 - t * L, Math.cos(a + s * 0.012) * r); k.push(t, 2, a); } for (let i = 0; i < 9; i++) { const b = o + i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    for (let q = 0; q < 4; q++) { const o = p.length / 3, a = (q / 4) * 6.2832 + 0.4; for (let i = 0; i <= 12; i++) for (let s = 0; s <= 2; s++) { const t = i / 12, w = (s - 1) * 0.16 * (1 - t * 0.6), r = 0.16 + 0.12 * Math.sin(t * 9 + s * 2) * t; p.push(Math.sin(a) * r + Math.cos(a) * w, 0.24 - t * 2.3, Math.cos(a) * r - Math.sin(a) * w); k.push(t, 3, a + s); } for (let i = 0; i < 12; i++) for (let s = 0; s < 2; s++) { const b = o + i * 3 + s; ix.push(b, b + 3, b + 1, b + 1, b + 3, b + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({ name: 'jellies', ...PREMUL, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight, uSkyTop: U.uSkyTop },
      vertexShader: /* glsl */`attribute vec3 aJ; uniform float uTime; varying vec3 vN, vP, vJ; varying float vS;
        void main(){ float sd = instanceMatrix[3][0]*0.37 + instanceMatrix[0][0]*3.0; sd = fract(sin(floor(float(gl_InstanceID))*12.99)*437.5)*6.28; vS = sd; float b = uTime*1.35 + sd, pu = pow(0.5 + 0.5*sin(b), 1.6); vec3 p = position; vJ = aJ;
          if (aJ.y < 1.5) { float k = aJ.x*aJ.x; p.xz *= 1.0 - 0.24*pu*k; p.y += 0.16*pu*k - 0.05*(1.0 - k)*pu; p.xz *= 1.0 + 0.03*sin(aJ.z*8.0)*k; }
          else { float lag = aJ.x*2.6, pl = pow(0.5 + 0.5*sin(b - lag), 1.6), am = aJ.y > 2.5 ? 0.20 : 0.30; p.xz *= aJ.y > 2.5 ? 1.0 : (1.0 - 0.24*pow(0.5 + 0.5*sin(b), 1.6))*(1.0 - 0.18*aJ.x*pl); p.x += sin(b*0.6 - lag*1.4 + aJ.z)*am*aJ.x; p.z += cos(b*0.5 - lag*1.2 + aJ.z*1.3)*am*aJ.x; p.y += 0.12*pl*aJ.x; }
          vN = normalize(mat3(modelMatrix*instanceMatrix)*vec3(position.x, position.y*1.9 + 0.12, position.z)); vec4 w = modelMatrix*instanceMatrix*vec4(p, 1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform float uTime, uNight; uniform vec3 uSkyTop; varying vec3 vN, vP, vJ; varying float vS; void main(){ float on = smoothstep(0.35, 0.95, uNight); if (on < 0.004) discard; vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float f = pow(1.0 - abs(dot(V, N)), 2.0); vec3 a = mix(vec3(0.30, 0.62, 1.0), vec3(1.0, 0.42, 0.86), 0.5 + 0.5*sin(vS*2.3)), c; float al;
          float wave = 0.65 + 0.35*sin(uTime*1.35 + vS - vJ.x*3.0);
          if (vJ.y < 1.5) { float rib = pow(0.5 + 0.5*cos(vJ.z*16.0), 6.0)*smoothstep(0.25, 0.9, vJ.x), rim = smoothstep(0.90, 1.0, vJ.x); float g = length(abs(vec2(sin(vJ.z*2.0), cos(vJ.z*2.0))) - vec2(0.707))*1.0, gon = smoothstep(0.10, 0.02, abs(abs(vJ.x - 0.30) - 0.07))*smoothstep(0.55, 0.30, g)*(1.0 - vJ.y); c = a*(0.10 + 1.5*f + 0.35*rib + 1.3*rim*wave) + vec3(1.0, 0.55, 0.85)*gon*1.2; al = 0.05 + 0.26*f + 0.16*rim + 0.18*gon; }
          else if (vJ.y < 2.5) { float dots = pow(0.5 + 0.5*sin(vJ.x*60.0), 4.0); c = a*(0.35 + 1.4*dots*wave)*(1.0 - vJ.x); al = 0.10*(1.0 - vJ.x); } else { c = mix(vec3(1.0, 0.75, 0.9), a, vJ.x)*0.55*(1.0 - vJ.x*0.8); al = 0.20*(1.0 - vJ.x); }
          gl_FragColor = vec4(c*0.62*on, al*on); }` });
    this.mesh = new THREE.InstancedMesh(g, this.mat, n); fx(this.mesh, 12, 'jellies'); this.seeds = []; const spots: [number, number, number, number][] = [[-24, 10.2, -9, 1.5], [22, 11.4, -14, 1.9], [12, 12.2, -21, 1.2], [-10.5, 12.6, -20.5, 1.35], [26, 8.2, 4, 1.15], [-26, 7.6, 6, 1.1], [15.5, 9.4, -7.5, 0.95], [-13, 9.0, -9, 0.9], [7.5, 11.2, -13, 0.8], [-20, 13.0, -20, 0.9], [27, 12.6, -8, 0.85]]; for (let i = 0; i < n; i++) { const s = spots[i % spots.length]; this.seeds.push({ x: s[0], y: s[1], z: s[2], s: s[3], a: rng.next() * 6, w: rng.range(0.05, 0.09) }); }
  }
  update(t: number, night: number): void { this.mesh.visible = night > 0.36; if (!this.mesh.visible) return; this.seeds.forEach((e, i) => { const b = t * e.w + e.a; this.P.set(e.x + Math.sin(b) * 2.6, e.y + Math.sin(b * 1.7) * 1.1 - 3 * (1 - smooth(0.36, 1, night)), e.z + Math.cos(b * 0.8) * 2.0); this.E.set(Math.sin(b * 2.1) * 0.24, b, Math.cos(b * 1.7) * 0.24); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.S.setScalar(e.s))); }); this.mesh.instanceMatrix.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.dispose(); }
}

export interface Life { group: THREE.Group; update(dt: number, t: number, night: number, gold: THREE.Vector3): void; onMech(phase: 'warn' | 'active' | 'idle', dur: number): void; scare: number; dispose(): void }
export function buildLife(engine: Engine, vents: { diver: V3; chest: V3; castle: V3 }): Life {
  const group = new THREE.Group(); group.name = 'life'; const rng = new Rng('aquarium-life'), q = engine.quality.name, low = q === 'low', bin: { dispose(): void }[] = [];
  const V: Vent[] = [{ at: vents.diver, kind: 2, n: 26, r: 0.12, s: 0.13 }, { at: vents.chest, kind: 3, n: 60, r: 0.7, s: 0.2 }, { at: vents.castle, kind: 4, n: 22, r: 0.2, s: 0.16 }, { at: [-22, 2.4, -20.4], kind: 0, n: 7, r: 0.3, s: 0.1 }, { at: [24, 2.4, -21], kind: 0, n: 9, r: 0.5, s: 0.12 }, { at: [27.4, 2.6, 6.4], kind: 0, n: 6, r: 0.3, s: 0.1 }];
  for (let i = 1; i < 20; i++) { const p = arcAt(i / 20); V.push({ at: [p[0], p[1] + 0.2, p[2]], kind: 0, n: 2, r: 0.2, s: 0.065 }, { at: [p[0], p[1] + 0.2, p[2]], kind: 1, n: low ? 16 : 34, r: 0.42, s: 0.21 }); }
  const bub = new Bubbles(V, rng), cur = curtain(bub.u), dust = motes(low ? 250 : 700, rng), jel = new Jellies(rng, low ? 7 : 11); group.add(bub.mesh, cur.mesh, dust.mesh, jel.mesh); bin.push(bub, cur, dust, jel);

  // ---- a rubber duck, seen from the side nobody photographs
  const db = new Batch({ seed: 'duck', ground: null, ao: 0.2, jitter: 0.02 }); db.add(ball(2.1, 26, 0.72).warp((p) => { const b = smooth(0.2, -2.1, p[2]); p[2] *= 1.18; p[1] += b * b * 1.3 * (p[1] > -0.4 ? 1 : 0.4); p[0] *= 1 - 0.55 * b * b; if (p[1] < -1.1) p[1] = -1.1 + (p[1] + 1.1) * 0.35; }).smooth(80), 'enamel', { color: '#ffd21e', wear: -0.6 }); db.add(ball(1.22, 24), 'enamel', { at: [0, 2.15, 1.05], color: '#ffd21e', wear: -0.6 }); for (const s of [-1, 1]) { db.add(ball(1.05, 16, 0.6).scale(0.35, 1, 1.2), 'enamel', { at: [s * 1.85, 0.35, -0.3], rot: [0.25, s * 0.15, s * -0.2], color: '#f7c410', wear: -0.6 }); db.add(ball(0.2, 12), 'lacquer', { at: [s * 0.62, 2.5, 1.96], color: '#0c0a08' }); db.add(ball(0.06, 6), 'ceramic', { at: [s * 0.66, 2.6, 2.13], color: '#ffffff' }); }
  db.add(ball(0.62, 16, 0.34).scale(1, 1, 1.1), 'enamel', { at: [0, 2.0, 2.3], color: '#ff7a1c', wear: -0.6 }); db.add(ball(0.52, 14, 0.24).scale(1, 1, 1), 'enamel', { at: [0, 1.84, 2.2], color: '#e8620e', wear: -0.6 }); const duck = db.build(); duck.group.name = 'duck'; duck.group.userData.noFit = true; group.add(duck.group); bin.push(duck);

  // ---- a snail on the back pane, on a journey
  const sb = new Batch({ seed: 'snail', ground: null, ao: 0.3, jitter: 0.03 }); { const sp: V3[] = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * 5.2 * Math.PI, r = 0.10 + 0.72 * Math.pow(t, 1.4); sp.push([Math.cos(a) * r, Math.sin(a) * r, 0.62 - 0.35 * t]); } sb.add(tube(sp, (t) => 0.07 + 0.32 * Math.pow(t, 1.3), { around: 10, seg: 90 } as never), 'ceramic', { color: '#e0a03a' }); } sb.add(ball(0.9, 16, 0.42).scale(1.35, 1, 0.42), 'leather', { at: [0.1, -0.72, 0.12], color: '#c8a878' }); for (const s of [-1, 1]) { sb.add(tube([[1.0, -0.62, 0.2 + s * 0.12], [1.4, -0.4, 0.3 + s * 0.2], [1.62, -0.1, 0.34 + s * 0.26]], 0.045, { around: 6 }), 'leather', { color: '#c8a878' }); sb.add(ball(0.085, 8), 'lacquer', { at: [1.64, -0.06, 0.35 + s * 0.26], color: '#16100c' }); } const snail = sb.build(); snail.group.scale.setScalar(0.85); group.add(snail.group); bin.push(snail);

  // ---- the cat. It lives here. It is not in the catalogue
  const em = new THREE.ShaderMaterial({ name: 'cat', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uL: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`varying vec2 q; uniform vec4 uL; void main(){ vec2 p = vec2(abs(q.x) - 2.15, q.y); float s = sign(q.x); p.y -= p.x*0.16; float lid = uL.z*1.05; vec2 e = vec2(p.x/1.32, p.y/max(lid, 0.02)); float d = length(e*vec2(1.0, 1.0 + 0.35*abs(e.x))); float a = smoothstep(1.0, 0.93, d)*step(0.03, lid); vec2 g = vec2(q.x - s*2.15, q.y) - uL.xy; float r = length(vec2(p.x, p.y) - uL.xy*vec2(s, 1.0)); float slit = smoothstep(0.30, 0.17, abs(g.x)*(1.0 + 0.0*r) + 0.13*g.y*g.y); vec3 c = mix(vec3(0.75, 0.95, 0.18), vec3(1.0, 0.62, 0.08), smoothstep(0.15, 1.05, length(g)))*(1.5 + 0.7*sin(atan(g.y, g.x)*34.0)*0.25); c *= smoothstep(1.02, 0.6, d)*0.7 + 0.3; c *= 1.0 - 0.97*slit; c += vec3(1.0)*smoothstep(0.17, 0.11, length(p - vec2(-0.35*s, 0.38)))*1.2; float halo = exp(-dot(p, p)*0.55)*0.06*step(0.03, lid); gl_FragColor = vec4((c*a + vec3(0.7, 0.8, 0.2)*halo)*uL.w, a*min(uL.w, 1.0)); }` });
  const cat = fx(new THREE.Mesh(new THREE.PlaneGeometry(10, 5), em), -200, 'cat'); cat.position.set(-39, 7.5, -7); cat.rotation.y = 0.9; cat.scale.setScalar(1.05); group.add(cat); bin.push({ dispose: () => { em.dispose(); cat.geometry.dispose(); } });
  let phase: 'warn' | 'active' | 'idle' = 'idle', lx = 0, ly = 0; const w = new THREE.Vector3();
  const api: Life = {
    group, scare: 0,
    onMech(p) { const now = U.uTime.value; if (p === 'active' && phase !== 'active') { bub.u.uGate.value.x = now; bub.u.uGate.value.y = 1e6; } if (p !== 'active' && phase === 'active') bub.u.uGate.value.y = now; phase = p; },
    update(dt, t, night, gold) {
      api.scare = damp(api.scare, phase === 'active' ? 1 : phase === 'warn' ? 0.25 : 0, 6, dt); cur.mesh.visible = U.uTime.value - bub.u.uGate.value.y < 4; jel.update(t, night);
      duck.group.position.set(17.5 + Math.sin(t * 0.07) * 2.2, SURFACE_Y + 0.35 + Math.sin(t * 0.9) * 0.10, -19.5 + Math.cos(t * 0.09) * 1.6); duck.group.rotation.set(Math.sin(t * 0.8) * 0.05, -0.5 + Math.sin(t * 0.05) * 0.8, Math.cos(t * 0.7) * 0.06); duck.update(dt, t, night);
      const sn = t * 0.012 + 0.3; snail.group.position.set(12.5 + Math.sin(sn) * 4.5, 8.2 + Math.sin(sn * 1.7) * 1.6, -25.5); snail.group.rotation.z = Math.atan2(Math.cos(sn * 1.7) * 1.7 * 1.6, Math.cos(sn) * 4.5);
      // it follows the goldfish, naturally
      cat.visible = night > 0.4; if (cat.visible) { w.copy(gold).sub(cat.position); const c = Math.cos(cat.rotation.y), s = Math.sin(cat.rotation.y), x = w.x * c - w.z * s, z = w.x * s + w.z * c; lx = damp(lx, clamp((x / Math.max(z, 4)) * 0.5, -0.45, 0.45), 4, dt); ly = damp(ly, clamp((w.y / Math.max(z, 4)) * 0.7, -0.2, 0.3), 4, dt); const c2 = t % 9.4, bl = Math.min(1, Math.abs(c2 - 0.3) / 0.11) * (c2 > 5 && c2 < 7.4 ? lerp(1, 0.42, smooth(5, 5.6, c2) * smooth(7.4, 6.8, c2)) : 1); const come = smooth(0.0, 0.05, (t % 61) / 61) * smooth(0.82, 0.76, (t % 61) / 61); em.uniforms.uL.value.set(lx, ly, bl * come, 0.85 * smooth(0.4, 0.95, night)); }
    },
    dispose() { for (const x of bin) x.dispose(); },
  };
  void cyl; void extrude; void lathe; void ({} as Built); return api;
}
