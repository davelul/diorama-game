/** Moving things: the rainbow, butterflies, fish, bubbles. One draw call each, no allocations per frame. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial } from '@/render/patch';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { Rng } from '@/core/rng';
import { lerp } from '@/core/math';
import type { V3 } from '@/kit';

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** a bow of light over the basin: six flat ribbons, brushed out at both ends. It goes with the sun */
export function rainbow(at: V3, R: number, yaw: number, a0 = 0.12, a1 = 2.5): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 48, 1), p = g.attributes.position, w = R * 0.2; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = lerp(a0, a1, u), r = R + (v - 0.5) * w; p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, 0); } g.rotateX(-0.12).rotateY(yaw).translate(...at); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'rainbow', ...ADD, side: THREE.DoubleSide, uniforms: { ...CEL_UNIFORMS, uNight: U.uNight }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }',
    fragmentShader: /* glsl */`${CEL_GLSL} uniform float uNight; varying vec2 vUv;
      void main(){ float x = vUv.y*6.0, i = floor(x); vec3 c = i < 1.0 ? vec3(0.42, 0.34, 0.86) : i < 2.0 ? vec3(0.16, 0.56, 0.92) : i < 3.0 ? vec3(0.22, 0.78, 0.52) : i < 4.0 ? vec3(0.98, 0.86, 0.26) : i < 5.0 ? vec3(0.98, 0.55, 0.20) : vec3(0.94, 0.28, 0.34);
        // the brush runs dry: each ribbon ends in its own strokes
        float dry = 0.05*sin(i*2.7 + 1.0) + 0.03*sin(vUv.y*46.0), e = min(vUv.x - 0.06 - dry, 0.80 + dry - vUv.x), a = 0.34*smoothstep(0.0, 0.26, e)*smoothstep(0.75, 0.25, uNight); gl_FragColor = vec4(celLight(c, uCelDir, 1.0)*a, a); }` }));
  m.layers.set(LAYER.FX); m.renderOrder = 5; m.name = 'rainbow'; return m;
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
  mat.name = 'temple small fry'; patchMaterial(mat, { key: 'temple-fry', uniforms: { uFry: { value: new THREE.Vector2(kind, up) } }, vertexPars: WAY,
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
