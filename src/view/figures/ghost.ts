/** Two cheap extras per hero, both drawn from the coarse copy: a flat silhouette where something hides the figure, and afterimages of a dash. */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { SKIN_GLSL } from './material';
import { BoneTexture } from './rig';

const DEPTH = /* glsl */`uniform highp sampler2D tOpaqueDepth; uniform vec2 uResolution, uCamNearFar; float sceneZ(vec2 o){ float d = texture(tOpaqueDepth, (gl_FragCoord.xy + o) / uResolution).r, n = uCamNearFar.x, f = uCamNearFar.y; return n * f / (f - d * (f - n)); }`;

/** where the party stands (feet, world space; w = size, 0 = nobody): a friend in front is not cover */
export const PARTY = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) };
/** One flat shape in the player's colour, pale at the rim, hatched; written opaque, so overlapping limbs never add up. */
export function xrayMesh(geo: THREE.BufferGeometry, bones: THREE.Texture, color: { value: THREE.Color }, /** for figures drawn nearer than they are (uSmear.w): this much more counts as hidden. May change later: material.uniforms.uSlack */ slack = 0): THREE.InstancedMesh {
  const m = new THREE.ShaderMaterial({
    uniforms: { tBones: { value: bones }, uPlayer: color, tOpaque: U.tOpaque, tOpaqueDepth: U.tOpaqueDepth, uResolution: U.uResolution, uCamNearFar: U.uCamNearFar, uInvExp: FX.uInvExp, uParty: PARTY, uSlack: { value: slack } },
    vertexShader: SKIN_GLSL + /* glsl */`varying float vZ, vF; varying vec3 vV; void main(){ mat4 b = figM(0); vec4 v = modelViewMatrix * vec4((b * vec4(position, 1.0)).xyz, 1.0); vec3 n = normalize((modelViewMatrix * vec4(mat3(b) * normal, 0.0)).xyz + 1e-5); v.xy += n.xy * 0.0011 * -v.z; vF = n.z; vZ = -v.z; vV = v.xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: DEPTH + /* glsl */`varying float vZ, vF; varying vec3 vV; uniform vec4 uParty[4]; uniform vec3 uPlayer; uniform sampler2D tOpaque; uniform float uInvExp, uSlack;
      void main(){ float sz = sceneZ(vec2(0.0)), d = vZ - sz; if (d < 1.25 + uSlack) discard; vec3 hit = vV * (sz / vZ); for (int i = 0; i < 4; i++) if (uParty[i].w > 0.0) { vec3 q = hit - (viewMatrix * vec4(uParty[i].xyz, 1.0)).xyz, up = viewMatrix[1].xyz; float h = dot(q, up) / uParty[i].w; if (h > -0.1 && h < 2.1 && length(q - up * dot(q, up)) < 0.62 * uParty[i].w) discard; }
        float k = smoothstep(1.25 + uSlack, 1.6 + uSlack, d), edge = 1.0 - smoothstep(0.26, 0.36, abs(vF)), hatch = smoothstep(0.35, 0.65, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 8.0) - 0.5) * 2.0); vec3 bg = texture2D(tOpaque, gl_FragCoord.xy / uResolution).rgb, pc = mix(uPlayer * 1.25, vec3(1.0, 0.94, 0.82), 0.10) * uInvExp;
        gl_FragColor = vec4(mix(bg, mix(pc, vec3(1.0, 0.96, 0.88) * 0.95 * uInvExp, edge), mix(0.74 + 0.16 * hatch, 0.96, edge) * k), 1.0); }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
  });
  const o = new THREE.InstancedMesh(geo, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); o.frustumCulled = false; o.layers.set(LAYER.FX); o.renderOrder = -50; return o;
}

const N = 3, LIFE = 0.26;
/** Cut-out copies left behind by a dash: flat colour, hard edge, each one eaten away in bands instead of fading. */
export class Afterimages {
  readonly mesh: THREE.InstancedMesh; private bt: BoneTexture; private age = new Float32Array(N).fill(9); private head = 0; private acc = 0; private uA = { value: new Array<number>(N).fill(0) };
  constructor(geo: THREE.BufferGeometry, private src: BoneTexture, color: { value: THREE.Color }) {
    this.bt = new BoneTexture(src.stride / 3, N);
    const m = new THREE.ShaderMaterial({
      uniforms: { tBones: { value: this.bt.tex }, uPlayer: color, uA: this.uA, uInvExp: FX.uInvExp }, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: SKIN_GLSL + /* glsl */`uniform float uA[${N}]; varying float vA, vY; varying vec3 vN; void main(){ mat4 b = figM(gl_InstanceID); vA = uA[gl_InstanceID]; vec4 p = b * vec4(position, 1.0); vY = p.y; vec4 v = modelViewMatrix * instanceMatrix * p; if (vA < 0.01) v = vec4(0.0, 0.0, 1e5, 1.0); vN = (modelViewMatrix * instanceMatrix * vec4(mat3(b) * normal, 0.0)).xyz; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`uniform vec3 uPlayer; uniform float uInvExp; varying float vA, vY; varying vec3 vN; void main(){ float b = fract(vY * 6.5); if (b > vA * 1.25) discard; vec3 c = mix(uPlayer, vec3(1.0, 0.95, 0.86), step(0.55, normalize(vN).y * 0.7 + normalize(vN).z * 0.4) * 0.45 + 0.15); float a = 0.28 + 0.34 * vA; gl_FragColor = vec4(c * a * 0.9 * uInvExp, a); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, N); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.visible = false; this.mesh.renderOrder = -10; for (let i = 0; i < N; i++) this.mesh.setMatrixAt(i, new THREE.Matrix4());
  }
  /** `on` while dashing; pivot = the figure's world matrix */
  update(dt: number, on: boolean, pivot: THREE.Matrix4): void {
    let any = false; this.acc = on ? this.acc - dt : 0;
    if (on && this.acc <= 0) { this.acc += 0.055; const h = this.head = (this.head + 1) % N; this.bt.copyRow(this.src, 0, h); this.mesh.setMatrixAt(h, pivot); this.mesh.instanceMatrix.needsUpdate = true; this.age[h] = 0; }
    for (let i = 0; i < N; i++) { this.age[i] += dt; const k = Math.max(0, 1 - this.age[i] / LIFE); this.uA.value[i] = k; if (k > 0) any = true; } this.mesh.visible = any;
  }
  dispose(): void { this.bt.tex.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
