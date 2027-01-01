/** Light between the trunks, drawn: a dozen flat planks of morning, all leaning the way the sun does. One draw call, nothing per frame but one number. */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { LAYER, U } from '@/render/shared';
import { smooth } from '@/core/math';
import { ground } from './land';

/** foot x, z, width, how strong: three bundles, broad and narrow side by side, behind and beside the church, never across its front; none where the fighting is */
const PLANKS: [number, number, number, number][] = [
  [-26.4, -16.0, 1.5, 0.9], [-24.0, -17.4, 0.5, 0.7], [-21.6, -13.6, 2.1, 1], [-18.6, -16.8, 0.7, 0.8],
  [-14.2, -15.4, 1.0, 0.8], [-12.2, -12.6, 1.9, 0.9], [-10.0, -16.2, 0.6, 0.7],
  [9.0, -13.6, 1.9, 0.9], [10.8, -10.2, 0.6, 0.7], [20.4, -17.2, 1.4, 0.8], [23.6, -13.2, 0.6, 0.7],
];
const LENGTH = 17;
/** by the hour: full at sunrise, a breath of gold in the evening, a hint at noon, moonlight in between */
const strength = (d: number): number => 0.35 + 0.65 * (1 - smooth(0.04, 0.2, d)) + 0.2 * smooth(0.34, 0.44, d) * (1 - smooth(0.54, 0.6, d)) - 0.2 * smooth(0.56, 0.62, d) + 0.85 * smooth(0.93, 1, d);

export function rays(low: boolean): { mesh: THREE.Mesh; update(day: number): void; dispose(): void } {
  const list = low ? PLANKS.filter((p) => p[2] > 1) : PLANKS, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 2), k = { value: 1 }, gold = { value: 0 };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length;
  list.forEach(([x, z, w, s], i) => { a.set([x, ground(x, z) - 0.2, z, w * 0.4], i * 4); b.set([s, (i * 0.618) % 1], i * 2); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(b, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...CEL_UNIFORMS, uTime: U.uTime, uK: k, uGold: gold },
    // a plank turns about its own length toward the eye; seen along the light it would be a sliver, so it fades there
    vertexShader: /* glsl */`uniform vec3 uCelDir; uniform float uTime, uK; attribute vec4 aP; attribute vec2 aS; varying vec3 q; varying float s;
      void main(){ vec3 V = normalize(cameraPosition - aP.xyz), X = cross(uCelDir, V); float l = length(X); X /= max(l, 1e-3); vec3 p = aP.xyz + uCelDir*(position.y*${LENGTH.toFixed(1)}) + X*(position.x*aP.w*(1.0 + 0.25*position.y));
        q = vec3(position.x, position.y, aP.w); s = uK*aS.x*smoothstep(0.15, 0.5, l)*(0.8 + 0.2*sin(uTime*0.35 + aS.y*6.2832)); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`${CEL_GLSL} uniform float uGold; varying vec3 q; varying float s;
      void main(){ float side = smoothstep(-1.0, -0.45, q.x)*smoothstep(1.0, -0.35, q.x), core = 1.0 - smoothstep(0.24, 0.52, abs(q.x + 0.3));   // both edges wiped out with a wet brush, one of them more
        float along = smoothstep(0.0, 0.16, q.y)*smoothstep(1.0, 0.45, q.y); gl_FragColor = vec4(uCelKey*mix(vec3(1.0, 0.9, 0.62), vec3(1.0, 0.66, 0.24), uGold)*(0.085 + 0.055*core)*side*along*s, 0.0); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.layers.set(LAYER.FX); mesh.name = 'planks of light';
  return { mesh, update(day) { k.value = strength(day); gold.value = smooth(0.32, 0.42, day) * (1 - smooth(0.58, 0.64, day)); }, dispose() { g.dispose(); m.dispose(); } };
}
