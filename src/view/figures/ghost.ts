/** Two cheap extras per hero, both drawn from the low-detail copy: a silhouette where something hides the figure, and afterimages of a dash. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { BoneTexture } from './rig';

const BONES = /* glsl */`
attribute vec3 aBone; uniform highp sampler2D tBones;
mat4 figB(int r, float b){ int c = int(b + 0.5) * 3; return transpose(mat4(texelFetch(tBones, ivec2(c, r), 0), texelFetch(tBones, ivec2(c + 1, r), 0), texelFetch(tBones, ivec2(c + 2, r), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 figM(int r){ mat4 m = figB(r, aBone.x); if (aBone.z > 0.002) { mat4 n = figB(r, aBone.y); m = mat4(mix(m[0], n[0], aBone.z), mix(m[1], n[1], aBone.z), mix(m[2], n[2], aBone.z), mix(m[3], n[3], aBone.z)); } return m; }
`;
const DEPTH = /* glsl */`uniform highp sampler2D tOpaqueDepth; uniform vec2 uResolution, uCamNearFar; float sceneZ(){ float d = texture(tOpaqueDepth, gl_FragCoord.xy / uResolution).r, n = uCamNearFar.x, f = uCamNearFar.y; return n * f / (f - d * (f - n)); }`;

/** where the party stands (feet, world space; w = size, 0 = nobody): a friend in front is not cover */
export const PARTY = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) };
/** Instance 0 is a swollen hull (the outline), instance 1 the flat fill; both write opaque, so overlapping limbs never add up. */
export function xrayMesh(geo: THREE.BufferGeometry, bones: THREE.Texture, color: { value: THREE.Color }): THREE.InstancedMesh {
  const m = new THREE.ShaderMaterial({
    uniforms: { tBones: { value: bones }, uPlayer: color, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uInvExp: FX.uInvExp, uParty: PARTY },
    vertexShader: BONES + /* glsl */`varying float vZ, vH; varying vec3 vV; void main(){ mat4 b = figM(0); vec4 v = modelViewMatrix * vec4((b * vec4(position, 1.0)).xyz, 1.0); vec3 n = normalize((modelViewMatrix * vec4(mat3(b) * normal, 0.0)).xyz + 1e-5); vH = gl_InstanceID == 0 ? 1.0 : 0.0; v.xy += n.xy * vH * 0.0011 * -v.z; vZ = -v.z; vV = v.xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: DEPTH + /* glsl */`varying float vZ, vH; varying vec3 vV; uniform vec4 uParty[4]; uniform vec3 uPlayer; uniform sampler2D tOpaque; uniform float uInvExp;
      void main(){ float sz = sceneZ(), d = vZ - sz; if (d < 1.25) discard; vec3 hit = vV * (sz / vZ); for (int i = 0; i < 4; i++) if (uParty[i].w > 0.0) { vec3 q = hit - (viewMatrix * vec4(uParty[i].xyz, 1.0)).xyz, up = viewMatrix[1].xyz; float h = dot(q, up) / uParty[i].w; if (h > -0.1 && h < 2.1 && length(q - up * dot(q, up)) < 0.62 * uParty[i].w) discard; } float k = smoothstep(1.25, 1.8, d); vec3 bg = texture2D(tOpaque, gl_FragCoord.xy / uResolution).rgb, pc = mix(uPlayer, vec3(1.0, 0.92, 0.78), 0.18) * uInvExp;
        float hatch = smoothstep(0.35, 0.65, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0) - 0.5) * 2.0); vec3 c = vH > 0.5 ? mix(bg, pc * 1.15, 0.85 * k) : mix(bg, pc * 0.55, (0.30 + 0.16 * hatch) * k); gl_FragColor = vec4(c, 1.0); }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
  });
  const o = new THREE.InstancedMesh(geo, m, 2); o.setMatrixAt(0, new THREE.Matrix4()); o.setMatrixAt(1, new THREE.Matrix4()); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = -50; return o;
}

const N = 5;
export class Afterimages {
  readonly mesh: THREE.InstancedMesh; private bt: BoneTexture; private age = new Float32Array(N).fill(9); private head = 0; private acc = 0; private uA = { value: new Array<number>(N).fill(0) };
  constructor(geo: THREE.BufferGeometry, private src: BoneTexture, color: { value: THREE.Color }) {
    this.bt = new BoneTexture(src.stride / 3, N);
    const m = new THREE.ShaderMaterial({
      uniforms: { tBones: { value: this.bt.tex }, uPlayer: color, uA: this.uA, uInvExp: FX.uInvExp }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: BONES + /* glsl */`uniform float uA[${N}]; varying float vA; varying vec3 vN, vV; void main(){ mat4 b = figM(gl_InstanceID); vA = uA[gl_InstanceID]; vec4 v = modelViewMatrix * instanceMatrix * vec4((b * vec4(position, 1.0)).xyz, 1.0); if (vA < 0.01) v = vec4(0.0, 0.0, 1e5, 1.0); vN = (modelViewMatrix * instanceMatrix * vec4(mat3(b) * normal, 0.0)).xyz; vV = -v.xyz; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`uniform vec3 uPlayer; uniform float uInvExp; varying float vA; varying vec3 vN, vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = 0.10 + 0.90 * f * f; vec3 c = mix(uPlayer * 1.2, vec3(1.0, 0.9, 0.74), f * 0.35); gl_FragColor = vec4(c * f * vA * 0.55 * uInvExp, f * vA * 0.25); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, N); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; this.mesh.renderOrder = -10; for (let i = 0; i < N; i++) this.mesh.setMatrixAt(i, new THREE.Matrix4());
  }
  /** `on` while dashing; pivot = the figure's world matrix */
  update(dt: number, on: boolean, pivot: THREE.Matrix4): void {
    let any = false; this.acc = on ? this.acc - dt : 0;
    if (on && this.acc <= 0) { this.acc = 0.042; const h = this.head = (this.head + 1) % N; this.bt.copyRow(this.src, 0, h); this.mesh.setMatrixAt(h, pivot); this.mesh.instanceMatrix.needsUpdate = true; this.age[h] = 0; }
    for (let i = 0; i < N; i++) { this.age[i] += dt; const k = Math.max(0, 1 - this.age[i] / 0.34); this.uA.value[i] = k * k; if (k > 0) any = true; } this.mesh.visible = any;
  }
  dispose(): void { this.bt.tex.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
