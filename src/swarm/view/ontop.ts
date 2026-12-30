/**
 * A figure is never lost, whatever goes off around it. One draw per figure, the first of everything that comes on top of the finished opaque picture, three copies of its coarse shape:
 *   its own silhouette, which changes no colour but claims the pixels far in front of all smoke and fire, so that the figure and its ink lines stay exactly as they were drawn;
 *   a pale line just outside it, and a dark one outside that: one of the two reads on every ground, night grass as well as the middle of an explosion.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '@/view/fx/common';
import { SKIN_GLSL, type FigUniforms } from '@/view/figures/material';

/** how far in front of itself the shape stands, units */ const AHEAD = 14;
export class OnTop {
  readonly mesh: THREE.InstancedMesh; private readonly u = { uShow: { value: 1 }, uOwn: { value: 1 } };
  constructor(geo: THREE.BufferGeometry, fig: FigUniforms) {
    const m = new THREE.ShaderMaterial({
      name: 'on top', uniforms: { tBones: fig.tBones, uSmear: fig.uSmear, uPlayer: fig.uPlayer, uResolution: U.uResolution, uInvExp: FX.uInvExp, ...this.u },
      vertexShader: SKIN_GLSL + /* glsl */`uniform vec4 uSmear; uniform vec2 uResolution; uniform float uOwn; flat varying int vK;
        void main(){
          vK = gl_InstanceID; mat4 b = figM(0); vec3 p = (b * vec4(position, 1.0)).xyz;
          if (dot(uSmear.xyz, uSmear.xyz) > 1e-4) { vec3 d = normalize(uSmear.xyz); float k = p.y * 9.0, f = fract(k), h = fract(sin(floor(k) * 12.9898) * 43758.5453); p += uSmear.xyz * smoothstep(-0.05, 0.30, dot(p - vec3(0.0, 0.8, 0.0), d)) * (0.12 + 0.88 * h * smoothstep(0.0, 0.35, f) * smoothstep(1.0, 0.65, f)); } /* as in the figure's own material */
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); vec2 n = normalize(mat3(modelViewMatrix) * (mat3(b) * normal) + 1e-5).xy; float l = length(n), w = vK == 0 ? 0.0 : (vK == 1 ? mix(1.7, 2.3, uOwn) : mix(2.9, 3.8, uOwn)) * max(0.8, uResolution.y / 1080.0);
          gl_Position.xy += n / max(l, 1e-4) * smoothstep(0.0, 0.3, l) * w * 2.0 / uResolution * gl_Position.w;
          vec4 q = projectionMatrix * vec4(0.0, 0.0, modelViewMatrix[3].z + ${AHEAD.toFixed(1)} - 0.12 * float(vK), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; /* flat, so no line ever runs across the figure itself */
        }`,
      fragmentShader: /* glsl */`uniform vec3 uPlayer; uniform float uInvExp, uShow, uOwn; flat varying int vK;
        void main(){ if (vK == 0) { gl_FragColor = vec4(0.0); return; } float a = vK == 1 ? uShow : 0.72 * uShow; vec3 c = vK == 1 ? mix(mix(uPlayer * 1.3, vec3(1.0, 0.96, 0.86), 0.45), vec3(1.0, 0.97, 0.88), uOwn) : vec3(0.035, 0.022, 0.060); gl_FragColor = vec4(c * uInvExp * a, a); }`,
      transparent: true, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, 3); for (let i = 0; i < 3; i++) this.mesh.setMatrixAt(i, I); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -45; this.mesh.name = 'on top'; // after the silhouette of what is hidden (-50), before everything else
  }
  /** `show` = strength of the lines, `own` = is it the one who looks */ set(show: number, own: boolean): void { this.u.uShow.value = show; this.u.uOwn.value = own ? 1 : 0; }
  dispose(): void { this.mesh.removeFromParent(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
const I = new THREE.Matrix4();
