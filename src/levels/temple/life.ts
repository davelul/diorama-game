/** Moving things: the Lamp's flame, the rainbow, macaws, butterflies, fish. One draw call each, no allocations per frame. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial } from '@/render/patch';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { damp, lerp, smooth } from '@/core/math';
import { turn } from '@/render/water/float';
import type { V3 } from '@/kit';

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** a drop of fire standing on the water in the bowl. Drop-shaped, like everything these people cared about */
export class Flame {
  readonly mesh: THREE.Mesh; private u = { uTime: U.uTime, uAt: { value: new THREE.Vector3() }, uK: { value: 1 }, uS: { value: 1 }, uCol: { value: new THREE.Color('#ffa63c') }, uHurt: { value: 0 } };
  constructor(at: V3, size: number) {
    this.u.uAt.value.set(...at); this.u.uS.value = size; const g = new THREE.PlaneGeometry(2, 2); this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: this.u,
      vertexShader: /* glsl */`uniform vec3 uAt; uniform float uS; varying vec2 q; void main(){ q = vec2(position.x*1.15, position.y*1.5 + 0.5); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = normalize(mix(vec3(0,1,0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.35)); vec3 p = uAt + (r*q.x + up*q.y)*uS; vec4 mv = viewMatrix*vec4(p, 1.0); mv.xyz *= 0.985; gl_Position = projectionMatrix*mv; }`,
      // drawn on twos: three flat colours inside one another, tongues that let go of a drop now and then
      fragmentShader: /* glsl */`uniform float uTime, uK, uHurt; uniform vec3 uCol; varying vec2 q;
        float lick(vec2 p, float wide, float h, float t){ float y = p.y, u = clamp(y/h, 0.0, 1.0); float sway = (0.10*sin(y*4.2 - t*7.0) + 0.06*sin(y*8.6 - t*11.0 + 1.3))*(0.35 + uHurt)*u*2.0; float w = wide*sqrt(clamp(y/0.22 + 0.01, 0.0, 1.0))*pow(1.0 - u, 0.8)*(1.0 + 0.16*sin(y*11.0 - t*9.0)*u); return (w - abs(p.x + sway))*step(0.0, y)*step(y, h) - step(y, 0.0) - step(h, y); }
        void main(){ float t = floor(uTime*12.0)/12.0, aa = fwidth(q.x)*1.2, h = 1.22*(0.80 + 0.20*uK);
          float a = smoothstep(-aa, aa, lick(q, 0.36, h, t)), b = smoothstep(-aa, aa, lick(q - vec2(0.0, 0.03), 0.25, h*0.72, t + 0.21)), c = smoothstep(-aa, aa, lick(q - vec2(0.0, 0.05), 0.14, h*0.42, t + 0.4));
          float k = fract(t*0.9), dr = smoothstep(aa, -aa, length((q - vec2(0.10*sin(t*3.0), h*0.86 + k*0.42))*vec2(1.0, 0.7)) - 0.055*(1.0 - k)); a = max(a, dr);
          vec3 col = mix(uCol*vec3(1.0, 0.42, 0.22)*2.4, uCol*vec3(1.0, 0.92, 0.6)*3.2, b); col = mix(col, vec3(1.0, 0.95, 0.76)*3.8, c);
          float r = length(vec2(q.x, (q.y - 0.42)*0.85)), halo = 0.05*smoothstep(0.98 + aa, 0.98 - aa, r) + 0.07*smoothstep(0.70 + aa, 0.70 - aa, r); gl_FragColor = vec4(mix(uCol*halo*1.4, col, a)*uK, a); }` }));
    this.mesh.layers.set(LAYER.FX); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.name = 'flame';
  }
  set(k: number, col: THREE.Color, hurt: number): void { this.u.uK.value = k; this.u.uCol.value.copy(col); this.u.uHurt.value = hurt; }
}

/** a bow of light over the basin: six flat ribbons, brushed out at both ends. It goes with the sun */
export function rainbow(at: V3, R: number, yaw: number, a0 = 0.12, a1 = 2.5): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 48, 1), p = g.attributes.position, w = R * 0.2; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = lerp(a0, a1, u), r = R + (v - 0.5) * w; p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, 0); } g.rotateX(-0.12).rotateY(yaw).translate(...at); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, uNight: U.uNight }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`${CEL_GLSL} uniform float uNight; varying vec2 vUv;
      void main(){ float x = vUv.y*6.0, i = floor(x); vec3 c = i < 1.0 ? vec3(0.42, 0.34, 0.86) : i < 2.0 ? vec3(0.16, 0.56, 0.92) : i < 3.0 ? vec3(0.22, 0.78, 0.52) : i < 4.0 ? vec3(0.98, 0.86, 0.26) : i < 5.0 ? vec3(0.98, 0.55, 0.20) : vec3(0.94, 0.28, 0.34);
        // the brush runs dry: each ribbon ends in its own strokes
        float dry = 0.05*sin(i*2.7 + 1.0) + 0.03*sin(vUv.y*46.0), e = min(vUv.x - 0.06 - dry, 0.80 + dry - vUv.x), a = 0.34*smoothstep(0.0, 0.26, e)*smoothstep(0.75, 0.25, uNight); gl_FragColor = vec4(celLight(c, uCelDir, 1.0)*a, a); }` }));
  m.layers.set(LAYER.FX); m.renderOrder = 5; m.name = 'rainbow'; return m;
}

// ------------------------------------------------------------------ macaws
type Col = THREE.Color; const C = (s: string): Col => new THREE.Color(s);
/** ~300 triangles of macaw, beak toward +Z, long tail behind. aWing: signed span position, 0 = body */
function macaw(): THREE.BufferGeometry {
  const P: number[] = [], K: number[] = [], W: number[] = [], I: number[] = []; const v = (x: number, y: number, z: number, c: Col, w = 0): number => { P.push(x, y, z); K.push(c.r, c.g, c.b); W.push(w); return W.length - 1; }; const red = C('#d8291c'), deep = C('#a81a16'), yel = C('#f3b81f'), blue = C('#1f62c4'), ivory = C('#efe3cd'), black = C('#1d1c20');
  const body: [number, number, number, Col][] = [[-0.24, 0.02, 0.0, deep], [-0.15, 0.062, 0, red], [-0.04, 0.092, 0.0, red], [0.07, 0.095, 0.012, red], [0.15, 0.072, 0.045, red], [0.2, 0.066, 0.075, red], [0.26, 0.068, 0.092, red], [0.3, 0.05, 0.088, ivory], [0.325, 0.036, 0.075, ivory], [0.36, 0.026, 0.05, black], [0.372, 0.008, 0.01, black]], n = 9;
  const rows = body.map(([z, r, y, c], k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, side = k === 6 && Math.abs(Math.sin(a)) > 0.6 && Math.cos(a) < 0.5; return v(Math.sin(a) * r, y + Math.cos(a) * r, z, side ? ivory : k === 8 && Math.cos(a) < -0.2 ? black : c); })); for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][i], rows[k + 1][j], rows[k][j]); }
  for (const s of [-1, 1]) { const a = v(s * 0.064, 0.112, 0.262, black), b = v(s * 0.066, 0.096, 0.274, black), c = v(s * 0.067, 0.096, 0.25, black); I.push(a, b, c); }
  const tail = [[0, 0.03, red], [-0.22, 0.045, red], [-0.5, 0.032, deep], [-0.76, 0.006, blue]] as [number, number, Col][]; for (let k = 0; k < 3; k++) { const [z0, w0, c0] = tail[k], [z1, w1, c1] = tail[k + 1]; const a = v(-w0, 0.0, z0 - 0.2, c0), b = v(w0, 0.0, z0 - 0.2, c0), c = v(w1, -0.012 * (k + 1), z1 - 0.2, c1), d = v(-w1, -0.012 * (k + 1), z1 - 0.2, c1); I.push(a, b, c, a, c, d); }
  const sp = [0, 0.13, 0.27, 0.4, 0.54, 0.68, 0.78], lead = [0.1, 0.13, 0.145, 0.14, 0.08, -0.02, -0.14], ch = [0.24, 0.25, 0.25, 0.25, 0.22, 0.16, 0.04]; for (const s of [-1, 1]) { const r = sp.map((w, k) => [0, 0.3, 0.55, 1].map((f, j) => v(0, 0.045 - 0.01 * j, lead[k] - ch[k] * f, [red, j === 1 ? (k > 3 ? blue : yel) : red, k > 2 ? blue : yel, blue][j], s * Math.max(0.002, w)))); for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) I.push(r[k][j], r[k + 1][j], r[k + 1][j + 1], r[k][j], r[k + 1][j + 1], r[k][j + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); const q = g.clone(), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (W[i]) p.setX(i, W[i]); q.computeVertexNormals(); g.setAttribute('normal', q.attributes.normal); return g;
}
/** they commute between the crest and the cliff, always as a pair, always complaining. `scare` sends everyone up at once */
export class Macaws {
  readonly mesh: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private birds: { c: V3; rx: number; rz: number; w: number; ph: number; perch: V3 | null; yaw: number; cyc: number; off: number; fly: number }[] = []; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private P = new THREE.Vector3(); private S = new THREE.Vector3(1.25, 1.25, 1.25); private last: THREE.Vector3[] = []; private head: { x: number; v: number }[] = []; private fright = 0;
  constructor(perches: { at: V3; yaw: number }[], pairs: V3[]) {
    const n = perches.length + pairs.length * 2, R = new Rng('macaws'), g = macaw(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aFly', this.a);
    const mat = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { key: 'temple-macaw', vertexPars: 'attribute vec2 aFly; attribute float aWing;', vertexPos: /* glsl */`{ float s = sign(aWing), w = abs(aWing), flap = aFly.x, open = aFly.y; if (w > 0.001) { float a1 = flap*0.8*open + 0.1*open, a2 = (flap*0.6 - 0.3)*open; float inner = min(w, 0.36), outer = max(0.0, w - 0.36); vec2 q = vec2(cos(a1), sin(a1))*inner + vec2(cos(a1 + a2), sin(a1 + a2))*outer; vec3 fly = vec3(s*(0.05 + q.x), transformed.y + q.y, transformed.z - outer*0.3); vec3 fold = vec3(s*(0.088 + 0.012*w), transformed.y + 0.01 + transformed.z*0.25, transformed.z*0.5 - w*0.4 + 0.03); transformed = mix(fold, fly, open); } }` });
    this.mesh = new THREE.InstancedMesh(g, mat, n); this.mesh.customDepthMaterial = depthMaterialFor(mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'macaws';
    for (const [i, p] of perches.entries()) this.birds.push({ c: [p.at[0] * 0.6, 14 + (i % 3) * 1.2, p.at[2] * 0.5 + 1], rx: R.range(8, 13), rz: R.range(6, 9), w: 0.42 * R.sign(), ph: R.range(0, 6), perch: p.at, yaw: p.yaw, cyc: R.range(46, 80), off: R.range(0, 40), fly: 0 }); pairs.forEach((c) => { const w = R.range(0.3, 0.4) * R.sign(), rx = R.range(13, 19), rz = R.range(8, 12), ph = R.range(0, 6); for (const k of [0, 1]) this.birds.push({ c: [c[0] + k * 0.7, c[1] + k * 0.5, c[2] - k * 0.6], rx, rz, w, ph: ph - k * 0.075 * Math.sign(w), perch: null, yaw: 0, cyc: 1, off: 0, fly: 1 }); }); for (let i = 0; i < n; i++) { this.last.push(new THREE.Vector3()); this.head.push({ x: NaN, v: 0 }); }
  }
  scare(): void { this.fright = 9; }
  update(dt: number, t: number): void {
    this.fright = Math.max(0, this.fright - dt); for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i], a = b.ph + t * b.w, x = b.c[0] + Math.sin(a) * b.rx, z = b.c[2] + Math.cos(a) * b.rz, y = b.c[1] + 0.7 * Math.sin(t * 0.33 + b.ph) + 0.6 * Math.sin(a * 2); let sit = 0; if (b.perch) { const c = ((t + b.off) % b.cyc) / b.cyc; b.fly = damp(b.fly, this.fright > 0 ? 1 : smooth(0.72, 0.78, c) * smooth(1, 0.93, c), 0.9, dt); sit = 1 - smooth(0.02, 0.9, b.fly); }
      const P = this.P; if (b.perch) P.set(lerp(x, b.perch[0], sit), lerp(y, b.perch[1] + 0.1, sit) + Math.sin(Math.PI * sit) * 0.8, lerp(z, b.perch[2], sit)); else P.set(x, y, z); const L = this.last[i], vx = P.x - L.x, vz = P.z - L.z, sp = Math.hypot(vx, vz), goal = sit > 0.9 ? b.yaw + 0.5 * Math.sin(t * 0.4 + i * 2) * Math.max(0, Math.sin(t * 0.17 + i)) : sp > dt * 0.3 && dt > 0 ? Math.atan2(vx, vz) : a + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2), H = this.head[i], head = H.x === H.x && dt > 0 ? turn(H, goal, 5, dt) : (H.x = goal); L.copy(P);
      const down = smooth(0.8, 0.99, sit); this.E.set(lerp(0.05 - 0.4 * Math.sin(Math.PI * sit), -0.75, down), head, -0.35 * Math.sign(b.w) * (1 - sit), 'YXZ'); this.mesh.setMatrixAt(i, this.M.compose(P, this.Q.setFromEuler(this.E), this.S)); this.a.setXY(i, Math.sin(t * (9 + (i % 3) * 0.6) + b.ph) * (0.35 + 0.65 * smooth(-0.3, 0.5, Math.sin(t * 0.6 + b.ph * 3))), damp(this.a.getY(i), sit > 0.985 ? 0 : 1, 7, dt || 1));
    } this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ small fry, driven on the GPU
interface Fry { at: V3; r: number; speed: number; size: number; phase: number; color: string }
/** one program for all of them: 0 butterflies, 1 fish, 2 bubbles (uFry.y = how far up they go) */
const WAY = /* glsl */`uniform vec2 uFry; attribute vec4 aO, aP; attribute vec3 aC; attribute float aW; varying vec3 vTc;
vec3 way(float t){
  if (uFry.x < 0.5) return aO.xyz + vec3(sin(t)*aP.x + 0.4*sin(t*2.7 + 1.0), 0.35*sin(t*3.3) + 0.22*sin(t*7.1), cos(t*0.83)*aP.x + 0.4*cos(t*2.3));
  if (uFry.x < 1.5) { float r = aP.x*(1.0 + 0.16*sin(t*2.3 + aP.w)); return aO.xyz + vec3(sin(t)*r, 0.06*sin(t*3.0 + aP.w), cos(t)*r*0.85); }
  float k = mod(t, 6.0)*0.42; return aO.xyz + vec3(0.09*sin(t*5.0 + aP.w), min(k, 1.0)*uFry.y - step(1.0, k)*9.0, 0.09*cos(t*4.3 + aP.w*2.0));
}
mat3 facing(vec3 d){ vec3 f = normalize(d), r = normalize(cross(vec3(0,1,0), f)); return mat3(r, cross(f, r), f); }`;
const BODY = /* glsl */`if (uFry.x < 0.5) { float fl = sin(uTime*(17.0 + 3.0*fract(aP.w*0.37)) + aO.w)*0.95 + 0.25; float s = sign(aW), w = abs(aW); if (w > 0.005) { transformed.x = s*cos(fl)*w; transformed.y += sin(fl)*w; } } else if (uFry.x < 1.5) transformed.x += sin(aW*9.0 - uTime*9.0 + aP.w)*0.045*smoothstep(0.2, -0.36, aW);`;
const swarm = (name: string, g: THREE.InstancedBufferGeometry, list: Fry[], mat: THREE.MeshStandardMaterial, kind: number, up = 0): THREE.Mesh => {
  const n = list.length, a = new Float32Array(n * 4), p = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color(); list.forEach((f, i) => { a.set([...f.at, f.phase], i * 4); k.set(f.color); p.set([f.r, f.speed, f.size, i], i * 4); c.set([k.r, k.g, k.b], i * 3); }); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  patchMaterial(mat, { key: 'temple-fry', uniforms: { uFry: { value: new THREE.Vector2(kind, up) } }, vertexPars: WAY,
    vertexNormal: '{ float t0 = uTime*aP.y + aO.w; objectNormal = facing(way(t0 + 0.05) - way(t0) + vec3(1e-5))*objectNormal; }', vertexPos: `vTc = aC; { ${BODY} float t1 = uTime*aP.y + aO.w; vec3 c0 = way(t1); transformed = c0 + facing(way(t1 + 0.05) - c0 + vec3(1e-5))*(transformed*aP.z); }`, fragPars: 'varying vec3 vTc;', fragColor: 'diffuseColor.rgb *= vTc;' });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = name; m.customDepthMaterial = depthMaterialFor(mat); return m;
};
const flat = (tri: V3[][], w: number[][], col: V3[][]): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(), P: number[] = [], W: number[] = [], K: number[] = []; tri.forEach((t, i) => t.forEach((p, j) => { P.push(...p); W.push(w[i][j]); K.push(...col[i][j]); })); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; };

/** blue butterflies that never fly straight */
export function butterflies(spots: V3[], per: number): THREE.Mesh {
  const R = new Rng('butterflies'), l: Fry[] = []; for (const s of spots) for (let i = 0; i < per; i++) l.push({ at: [s[0] + R.range(-0.5, 0.5), s[1] + R.range(0, 0.6), s[2] + R.range(-0.5, 0.5)], r: R.range(0.7, 1.8), speed: R.range(0.55, 0.95) * R.sign(), size: R.range(0.8, 1.15), phase: R.range(0, 60), color: R.pick(['#1a6dff', '#2286ff', '#1f58e0', '#3ea2ff']) });
  const T: V3[][] = [], W: number[][] = [], K: V3[][] = [], w1: V3 = [1, 1, 1], dk: V3 = [0.05, 0.05, 0.08]; for (const s of [-1, 1]) { const q = (x: number, z: number): V3 => [s * x, 0, z]; for (const [a, b, c, ka, kb, kc] of [[q(0.01, 0.04), q(0.2, 0.17), q(0.19, 0.02), w1, dk, w1], [q(0.01, 0.04), q(0.19, 0.02), q(0.01, -0.03), w1, w1, w1], [q(0.01, -0.01), q(0.16, 0.0), q(0.13, -0.14), w1, w1, dk], [q(0.01, -0.01), q(0.13, -0.14), q(0.01, -0.07), w1, dk, w1]] as [V3, V3, V3, V3, V3, V3][]) { T.push([a, b, c]); W.push([a[0], b[0], c[0]]); K.push([ka, kb, kc]); } } T.push([[0, 0.012, 0.1], [0.012, 0, -0.08], [-0.012, 0, -0.08]]); W.push([0, 0, 0]); K.push([dk, dk, dk]);
  return swarm('butterflies', flat(T, W, K), l, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide }), 0);
}
/** schools over the mosaic. Seen from above they are mostly a flash of flank and a shadow on the sand */
export function fish(schools: { at: V3; r: number; n: number; color: string[]; size: number }[]): THREE.Mesh {
  const R = new Rng('fish'), l: Fry[] = []; for (const s of schools) { const sp = R.range(0.26, 0.4) * R.sign(), ph = R.range(0, 6); for (let i = 0; i < s.n; i++) l.push({ at: [s.at[0], s.at[1] + R.range(-0.12, 0.12), s.at[2]], r: s.r + R.range(-0.35, 0.35), speed: sp, size: s.size * R.range(0.8, 1.2), phase: ph + R.range(-0.55, 0.55), color: R.pick(s.color) }); }
  const T: V3[][] = [], W: number[][] = [], K: V3[][] = [], prof: [number, number, number][] = [[0.24, 0, 0.0], [0.14, 0.045, 0.075], [0.0, 0.055, 0.1], [-0.14, 0.03, 0.06], [-0.22, 0.008, 0.022]], lt: V3 = [1, 1, 1], dk: V3 = [0.55, 0.55, 0.6]; const ringP = (k: number): V3[] => { const [z, x, y] = prof[k]; return [[0, y, z], [x, y * 0.2, z], [0, -y, z], [-x, y * 0.2, z]]; }; for (let k = 0; k < 4; k++) { const a = ringP(k), b = ringP(k + 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, kc = (q: number): V3 => (q === 0 ? dk : lt); T.push([a[i], b[i], b[j]], [a[i], b[j], a[j]]); W.push([a[i][2], b[i][2], b[j][2]], [a[i][2], b[j][2], a[j][2]]); K.push([kc(i), kc(i), kc(j)], [kc(i), kc(j), kc(j)]); } } T.push([[0, 0, -0.2], [0, 0.1, -0.36], [0, 0.0, -0.3]], [[0, 0, -0.2], [0, 0.0, -0.3], [0, -0.1, -0.36]], [[0, 0.09, 0.06], [0, 0.17, -0.06], [0, 0.07, -0.1]]); W.push([-0.2, -0.36, -0.3], [-0.2, -0.3, -0.36], [0, 0, 0]); K.push([lt, dk, lt], [lt, lt, dk], [dk, dk, dk]);
  return swarm('fish', flat(T, W, K), l, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide }), 1);
}
/** a string of bubbles from somebody at the bottom who could not wait any longer */
export function bubbles(at: V3, top: number, n = 9): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.IcosahedronGeometry(0.075, 2); g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); const l: Fry[] = Array.from({ length: n }, (_, i) => ({ at, r: 0.1, speed: 1, size: 0.55 + 0.45 * ((i * 7) % 5) / 4, phase: (i / n) * 4, color: '#dff8f4' })); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count), 1));
  // four seconds of cycle, the first two spent rising; then a pause for thought
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); return swarm('bubbles', g, l, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, side: THREE.DoubleSide, emissive: '#7fd8cc', emissiveIntensity: 0.25 }), 2, top - at[1]);
}
