/** Everything that rises, drifts and glows. */
import * as THREE from 'three';
import type { V3 } from '@/kit/geo';
import { Rng } from '@/core/rng';
import { damp, smooth } from '@/core/math';
import type { Engine } from '@/render/engine';
import { LAYER, U } from '@/render/shared';
import { SEA } from './deep';
import { ARC, arcAt } from './props';
import { DOME, DOME_GLSL } from './dome';
import { CURTAIN, MOUTHS, PLACES as P, height } from './land';

const PREMUL = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const fx = (o: THREE.Mesh, order: number, name: string): THREE.Mesh => { o.layers.set(LAYER.FX); o.renderOrder = order; o.frustumCulled = false; o.name = name; o.userData.noFit = true; return o; };

/** Emitters: x, y, z, kind. 0 trickle · 1 the seam · 2 the stone knight, a sigh now and then · 3 the oyster, once per breath · 4 a window of the palace */
interface Vent { at: V3; kind: number; n: number; r: number; s: number }
/**
 * Everything in this place that is small and round: one mesh, one shader, one call. The bubbles (kinds 0 to 4), the dust the light is made of, which only exists where a shaft hits it (5), and what a flying fish takes with it when it leaves the water (6; see drops.ts)
 */
class Fizz {
  readonly mesh: THREE.Mesh; readonly u = { uGate: { value: new THREE.Vector4(-99, -99, 0, 0) }, uTime: U.uTime, uBeam: SEA.uBeam, uHazeHi: SEA.uHazeHi, uHazeK: SEA.uHazeK, uWall0: SEA.uWall0, uSplash: SEA.uSplash, uWay: SEA.uWay }; private mat: THREE.ShaderMaterial;
  constructor(vents: Vent[], dust: number, drops: number, rng: Rng) {
    const g = quad(), a: number[] = [], b: number[] = []; for (let i = 0; i < dust; i++) { a.push(rng.next(), rng.next(), rng.next(), 5); b.push(rng.next(), 0, 0, 0); } for (let i = 0; i < drops; i++) { a.push(rng.range(-1, 1), rng.range(-0.2, 1), rng.range(-1, 1), 6); b.push(rng.range(0.05, 0.17), rng.range(0, 0.9), rng.range(2.2, 4.6), i % 2); }
    for (const v of vents) for (let i = 0; i < v.n; i++) { const an = rng.next() * 6.283, r = Math.sqrt(rng.next()) * v.r; a.push(v.at[0] + Math.sin(an) * r, v.at[1], v.at[2] + Math.cos(an) * r, v.kind); b.push(rng.next(), v.s * (0.55 + 0.9 * Math.pow(rng.next(), 2.2)), rng.next(), rng.range(0.8, 1.2)); } g.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = a.length / 4;
    this.mat = new THREE.ShaderMaterial({ name: 'reef-fizz', ...PREMUL, uniforms: this.u, defines: { ROOFX: (1 / DOME.X).toFixed(6), ROOFZ: (1 / DOME.Z).toFixed(6), ROOFY: DOME.Y0.toFixed(2), ROOFH: DOME.H.toFixed(2) },
      vertexShader: /* glsl */`attribute vec4 aV, aS; uniform vec4 uGate, uHazeK, uSplash[2]; uniform vec3 uBeam, uWay[2]; uniform float uTime; varying vec2 q; varying float vA, vK; varying vec3 vC; ${DOME_GLSL}
        float roof(vec2 p){ vec2 q = p*vec2(ROOFX, ROOFZ); q *= q; return ROOFY + ROOFH*sqrt(max(0.0, 1.0 - length(q))); }
        void main(){ q = position.xy; vC = vec3(0.0); vK = 0.0; vec4 mv;
          if (aV.w > 5.5) { int i = int(aS.w + 0.5); vec4 s = uSplash[i]; float t = s.w - aS.y, k = clamp(t/1.1, 0.0, 1.0), on = step(0.0, t)*step(t, 1.1); vec3 v = normalize(uWay[i] + aV.xyz*0.65)*aS.z, p = s.xyz + v*t + vec3(0.0, -4.5*t*t, 0.0); mv = viewMatrix*vec4(p, 1.0); mv.xy += position.xy*aS.x*(1.0 - 0.7*k)*on; vA = on; vK = 2.0; }
          else if (aV.w > 4.5) { vec3 p = vec3((aV.x*2.0 - 1.0)*29.0, 0.0, (aV.z*2.0 - 1.0)*25.0); float t = uTime*0.12; p.y = 1.0 + mod(aV.y*15.5 - t*(0.4 + aS.x), 15.5); p.x += sin(t*2.0 + aS.x*50.0)*0.8; p.z += cos(t*1.7 + aV.x*50.0)*0.8; mv = viewMatrix*vec4(p, 1.0); float r = 0.035 + 0.045*aS.x*aS.x, m = max(r, -mv.z*0.0014);
            vC = uBeam*0.32*(r*r)/(m*m)*smoothstep(3.0, 7.0, -mv.z)*smoothstep(1.0, 2.0, p.y)*smoothstep(0.97, 0.86, domeF(p))*(1.0 - 0.6*uHazeK.w); mv.xy += position.xy*m; vA = 1.0; vK = 1.0; }
          else { float H = max(1.0, roof(aV.xz*1.03) - 0.4 - aV.y), sp = (2.6 + 3.2*sqrt(aS.y))*aS.w*(aV.w == 1.0 ? 1.6 : 1.0), life = H/sp, period = life*(aV.w == 0.0 ? 1.9 : aV.w == 1.0 ? 1.0 : 1.35), age = mod(uTime + aS.x*period, period), te = uTime - age; float on = step(age, life);
            if (aV.w == 1.0) on *= step(uGate.x, te)*step(te, uGate.y); else if (aV.w == 2.0) on *= step(mod(te, 7.3), 1.3); else if (aV.w == 3.0) { float c = mod(te, 11.0); on *= step(0.35, c)*step(c, 2.7); } else if (aV.w == 4.0) on *= step(mod(te + 3.0, 13.0), 2.0);
            float y = age*sp, k = y/H, wob = min(y*0.12, 0.42); vec3 p = aV.xyz + vec3(sin(y*1.7 + aS.z*40.0)*wob, y, cos(y*1.45 + aS.z*23.0)*wob); p.xz += (aS.zx - 0.5)*k*(aV.w == 1.0 ? 1.5 : 1.1); float r = aS.y*(0.7 + 0.6*k)*smoothstep(0.0, 0.05, k)*smoothstep(1.0, 0.985, k)*on;
            mv = viewMatrix*vec4(p, 1.0); float px = r/-mv.z; vA = on*smoothstep(0.0, 0.0012, px); r = max(r, -mv.z*0.0011*on); float sq = 1.0 + 0.13*sin(uTime*7.0 + aS.z*30.0); mv.xy += position.xy*r*vec2(sq, 1.0/sq); }
          gl_Position = projectionMatrix*mv; }`,
      fragmentShader: /* glsl */`varying vec2 q; varying float vA, vK; varying vec3 vC; uniform vec3 uBeam, uHazeHi, uWall0;
        void main(){ float d = length(q), w = max(fwidth(d), 0.02); if (d > 1.0 || vA < 0.01) discard; float edge = smoothstep(1.0, 1.0 - 2.0*w, d);
          if (vK > 1.5) { float a = edge*vA; gl_FragColor = vec4(mix(uWall0, uBeam, 0.45 + 0.55*smoothstep(0.55 + w, 0.55 - w, length(q - vec2(-0.2, 0.25))))*a, a); return; }
          if (vK > 0.5) { gl_FragColor = vec4(vC*smoothstep(1.0, 0.5, d*d), 0.0); return; }
          float ring = smoothstep(0.80 - w, 0.80 + w, d), m = length(q - vec2(0.16, -0.16)), cres = smoothstep(0.62 + w, 0.62 - w, d)*smoothstep(0.62 - w, 0.62 + w, m)*step(q.x, 0.1)*step(-0.1, q.y), dot_ = smoothstep(0.17 + w, 0.17 - w, length(q - vec2(-0.30, 0.34)));
          vec3 c = mix(uHazeHi*1.1, uBeam, 0.55)*ring*0.75 + uBeam*(cres*0.55 + dot_*0.9); float a = max(ring*0.55, max(cres*0.5, dot_*0.9)); a = max(a, 0.10); gl_FragColor = vec4((c + uHazeHi*0.06)*edge, a*edge)*vA; }` });
    this.mesh = fx(new THREE.Mesh(g, this.mat), 20, 'fizz');
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

/** the wall of fizz between the big bubbles */
function curtain(u: Fizz['u']): { mesh: THREE.Mesh; dispose(): void } {
  const N = 72, M = 14, p: number[] = [], uv: number[] = [], ix: number[] = []; const H = 9.5; for (let i = 0; i <= N; i++) { const q = arcAt(i / N); for (let j = 0; j <= M; j++) { p.push(q[0], q[1] + (j / M) * H, q[2]); uv.push((i / N) * (ARC[1] - ARC[0]) * CURTAIN.r, (j / M) * H); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, d = a + M + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const L = Math.abs(ARC[1] - ARC[0]) * CURTAIN.r;
  const m = new THREE.ShaderMaterial({ name: 'curtain', ...PREMUL, side: THREE.DoubleSide, uniforms: u, vertexShader: /* glsl */`varying vec2 vU; varying vec3 vW; uniform float uTime; void main(){ vU = uv; vec3 p = position; float k = uv.y*0.06; p.x += sin(uv.x*1.3 + uTime*2.1 + uv.y*0.8)*k; p.z += cos(uv.x*1.1 - uTime*1.7 + uv.y*0.7)*k; vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
    // three depths of drawn bubbles, each with a rim, a light and a shine; they shrink and are gone as they climb. Below them froth, and the light out of the seam
    fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vW; uniform float uTime; uniform vec4 uGate; uniform vec3 uBeam, uHazeHi;
      float puffs(vec2 p){ float r = 0.0; vec2 c = floor(p); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = c + vec2(i, j), h = fract(sin(vec2(dot(o, vec2(127.1, 311.7)), dot(o, vec2(269.5, 183.3))))*43758.5); r = max(r, (0.42 + 0.22*h.x) - length(p - o - 0.25 - 0.5*h)); } return r; }
      vec3 drift(float s, float v, float seed, float px){
        vec2 p = vec2(vU.x*s + seed, vU.y*s - uTime*v*s); float row = floor(p.y); p.x += 7.0*fract(sin(row*57.31 + seed)*437.5); vec2 c = vec2(floor(p.x), row), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3))))*43758.5);
        float y = (row + 0.5)/s + uTime*v, grow = smoothstep(0.0, 0.30, 1.02 - y/9.5*(0.55 + 0.9*h.x) - 0.25*h.y), r = mix(0.13, 0.31, h.y)*grow; if (r < 0.02) return vec3(0.0);
        vec2 q = fract(p) - 0.5 - (h - 0.5)*0.36 - vec2(0.045*sin(uTime*3.1 + h.x*6.3), 0.0); float d = length(q*vec2(1.0, 1.0 + 0.10*sin(uTime*5.0 + h.y*6.3)))/r, w = px*s/r;
        float f = 1.0 - smoothstep(1.0 - w, 1.0 + w, d), rim = f*smoothstep(0.80 - w, 0.80 + w, d), a = f*(1.0 - smoothstep(0.17 - w, 0.17 + w, length(q/r - vec2(-0.36, 0.42)))), b = f*smoothstep(0.60 - w, 0.60 + w, d)*step(d, 0.72)*step(0.25, dot(normalize(q + 1e-4), vec2(0.62, -0.78))*0.5); return vec3(f, rim, max(a, b*0.6)); }
      void main(){ float te = uTime - vU.y/5.2, on = smoothstep(uGate.x - 0.15, uGate.x + 0.25, te)*smoothstep(uGate.y + 0.3, uGate.y - 0.1, te); if (on < 0.003) discard; float side = smoothstep(0.0, 1.8, min(abs(vU.x), ${L.toFixed(2)} - abs(vU.x))), h = vU.y/9.5, px = fwidth(vU.x) + fwidth(vU.y);
        vec3 b = max(drift(0.95, 2.5, 3.0, px), max(drift(1.7, 3.3, 11.0, px)*0.9, drift(2.9, 4.2, 23.0, px)*0.75));
        float n = puffs(vec2(vU.x*1.5, vU.y*1.35 - uTime*3.4)) - mix(-0.12, 0.62, clamp(vU.y/2.6, 0.0, 1.0)) - 0.4*(1.0 - on) - 0.3*(1.0 - side), w = max(fwidth(n), 0.01), a = smoothstep(-w, w, n), lit = smoothstep(0.16 - w, 0.16 + w, n);
        vec3 pale = mix(uHazeHi, vec3(1.0), 0.55)*1.2, froth = mix(pale, mix(uHazeHi, uBeam, 0.75), lit); float k = on*side, fa = a*0.60; vec3 c = froth*fa; float al = fa;
        float ba = clamp(0.15*b.x + 0.62*b.y + 0.95*b.z, 0.0, 1.0)*k; c = mix(c, pale*1.15, ba); al = mix(al, 1.0, ba);
        float beam = (0.30*pow(1.0 - h, 3.0) + 0.10*(1.0 - h)*(0.5 + 0.5*sin(vU.x*1.9 + sin(vU.x*0.7)*3.0 + uTime*0.6)))*k; gl_FragColor = vec4(c + uBeam*beam, al + beam*0.25); }` });
  return { mesh: fx(new THREE.Mesh(g, m), 18, 'curtain'), dispose() { g.dispose(); m.dispose(); } };
}

/** where the moon jellies hang: x, y, z, size, drift. Behind everything that is played with, or along the walls of the drop (see LANES in fish.ts) */
export const JELLY: [number, number, number, number, number][] = [[-23.5, 9.6, -21.0, 1.4, 0.9], [21.5, 9.8, -21.2, 1.7, 0.9], [10.0, 10.6, -22.0, 1.15, 0.8], [-10.5, 11.0, -21.6, 1.3, 1], [30.2, 6.4, 12.4, 0.95, 0.25], [-30.4, 7.2, -2.0, 1.0, 0.25], [15.8, 12.4, -20.6, 0.95, 0.9], [-16.5, 12.6, -20.6, 0.9, 0.9], [3.6, 15.2, -20.4, 0.8, 0.8], [-30.3, 5.4, 15.2, 0.8, 0.25], [27.0, 7.6, -20.8, 0.85, 0.5]];
/** Moon jellies. They come out when the sun has gone, and leave no explanation in the morning. */
class Jellies {
  readonly mesh: THREE.InstancedMesh; private mat: THREE.ShaderMaterial; private M = new THREE.Matrix4(); private P = new THREE.Vector3(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private S = new THREE.Vector3(); private seeds: { x: number; y: number; z: number; s: number; /** how far it drifts, 1 = 2.6 */ d: number; a: number; w: number }[];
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
    this.mesh = new THREE.InstancedMesh(g, this.mat, n); fx(this.mesh, 12, 'jellies'); this.seeds = []; for (let i = 0; i < n; i++) { const s = JELLY[i % JELLY.length]; this.seeds.push({ x: s[0], y: s[1], z: s[2], s: s[3], d: s[4], a: rng.next() * 6, w: rng.range(0.05, 0.09) }); }
  }
  update(t: number, night: number): void { this.mesh.visible = night > 0.36; if (!this.mesh.visible) return; this.seeds.forEach((e, i) => { const b = t * e.w + e.a; this.P.set(e.x + Math.sin(b) * 2.6 * e.d, e.y + Math.sin(b * 1.7) * 1.1 * e.d - 3 * (1 - smooth(0.36, 1, night)), e.z + Math.cos(b * 0.8) * 2.0 * e.d); this.E.set(Math.sin(b * 2.1) * 0.24, b, Math.cos(b * 1.7) * 0.24); this.mesh.setMatrixAt(i, this.M.compose(this.P, this.Q.setFromEuler(this.E), this.S.setScalar(e.s))); }); this.mesh.instanceMatrix.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.dispose(); }
}

export interface Life { group: THREE.Group; update(dt: number, t: number, night: number): void; onMech(phase: 'warn' | 'active' | 'idle', dur: number): void; scare: number; dispose(): void }
export function buildLife(engine: Engine, vents: { helm: V3; oyster: V3; palace: V3 }): Life {
  const group = new THREE.Group(); group.name = 'life'; const rng = new Rng('aquarium-life'), q = engine.quality.name, low = q === 'low', bin: { dispose(): void }[] = [];
  const V: Vent[] = [{ at: vents.helm, kind: 2, n: 26, r: 0.12, s: 0.13 }, { at: vents.oyster, kind: 3, n: 60, r: 0.7, s: 0.2 }, { at: vents.palace, kind: 4, n: 22, r: 0.2, s: 0.16 }, { at: [-22, 2.4, -20.4], kind: 0, n: 7, r: 0.3, s: 0.1 }, { at: [24, 2.4, -21], kind: 0, n: 9, r: 0.5, s: 0.12 }, { at: [P.cowl.x - 1.2, height(P.cowl.x, P.cowl.z) + 2.6, P.cowl.z + 1.0], kind: 0, n: 7, r: 0.4, s: 0.13 }, { at: [MOUTHS[1].x - 0.6, height(MOUTHS[1].x, MOUTHS[1].z) + 2.9, MOUTHS[1].z + 0.6], kind: 0, n: 7, r: 0.5, s: 0.13 }, { at: [MOUTHS[0].x, height(MOUTHS[0].x, MOUTHS[0].z) + 2.6, MOUTHS[0].z], kind: 0, n: 6, r: 0.5, s: 0.12 }];
  for (let i = 1; i < 32; i++) { const p = arcAt(i / 32); V.push({ at: [p[0], p[1] + 0.2, p[2]], kind: 0, n: 2, r: 0.2, s: 0.065 }, { at: [p[0], p[1] + 0.2, p[2]], kind: 1, n: low ? 5 : 10, r: 0.5, s: 0.30 }); }
  const bub = new Fizz(V, low ? 120 : 260, low ? 24 : 44, rng), cur = curtain(bub.u), jel = new Jellies(rng, low ? 7 : 11); group.add(bub.mesh, cur.mesh, jel.mesh); bin.push(bub, cur, jel);

  let phase: 'warn' | 'active' | 'idle' = 'idle';
  const api: Life = {
    group, scare: 0,
    onMech(p) { const now = U.uTime.value; if (p === 'active' && phase !== 'active') { bub.u.uGate.value.x = now; bub.u.uGate.value.y = 1e6; } if (p !== 'active' && phase === 'active') bub.u.uGate.value.y = now; phase = p; },
    update(dt, t, night) {
      api.scare = damp(api.scare, phase === 'active' ? 1 : phase === 'warn' ? 0.25 : 0, 6, dt); cur.mesh.visible = U.uTime.value - bub.u.uGate.value.y < 4; jel.update(t, night);
    },
    dispose() { for (const x of bin) x.dispose(); },
  };
  return api;
}
