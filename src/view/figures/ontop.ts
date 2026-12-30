/**
 * A figure is never lost, whatever goes off around it. One draw per figure, the first of everything that comes on top of the finished opaque picture, three copies of its exact shape:
 *   its own silhouette, which changes no colour but claims the pixels far in front of all smoke and fire, so that the figure stays exactly as it was drawn (a coarser shape would let the lines eat into legs and faces);
 *   a pale line just outside it, and a thin dark one outside that: one of the two reads on every ground, night grass as well as the middle of an explosion.
 * The lines are a share of the picture's height, and only drawn where the shape turns away from the body: between the legs, and between body and bow, the ground stays open.
 */
import * as THREE from 'three';
import { LAYER, U } from '@/render/shared';
import { FX } from '../fx/common';
import { M } from './builder';
import type { HeroFigure } from './figure';
import { SKIN_GLSL } from './material';

/** how far in front of itself the shape stands, units (never behind the lens) */ const AHEAD = 14;
export class OnTop {
  readonly mesh: THREE.InstancedMesh; private readonly u = { uShow: { value: 1 }, uOwn: { value: 1 } };
  constructor(f: HeroFigure) {
    const fig = f.uniforms, at = (bone: string, y: number): string => `(figB(0, ${f.rig.index(bone)}.0) * vec4(0.0, ${y.toFixed(3)}, 0.0, 1.0)).xyz`;
    const m = new THREE.ShaderMaterial({
      name: 'on top', uniforms: { tBones: fig.tBones, uSmear: fig.uSmear, uPlayer: fig.uPlayer, uResolution: U.uResolution, uInvExp: FX.uInvExp, ...this.u },
      vertexShader: SKIN_GLSL + /* glsl */`attribute vec4 aMat; uniform vec4 uSmear; uniform vec2 uResolution; uniform float uOwn; flat varying int vK;
        vec2 px(vec4 c){ return c.xy / c.w * uResolution * 0.5; }
        void main(){
          vK = gl_InstanceID; mat4 b = figM(0); vec3 p = (b * vec4(position, 1.0)).xyz;
          if (dot(uSmear.xyz, uSmear.xyz) > 1e-4) { vec3 d = normalize(uSmear.xyz); float k = p.y * 9.0, f = fract(k), h = fract(sin(floor(k) * 12.9898) * 43758.5453); p += uSmear.xyz * smoothstep(-0.05, 0.30, dot(p - vec3(0.0, 0.8, 0.0), d)) * (0.12 + 0.88 * h * smoothstep(0.0, 0.35, f) * smoothstep(1.0, 0.65, f)); } /* as in the figure's own material */
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); vec2 n = normalize(mat3(modelViewMatrix) * (mat3(b) * normal) + 1e-5).xy; float l = length(n), w = 0.0; n /= max(l, 1e-4);
          if (vK > 0) {
            w = max(1.0, uResolution.y * 0.0020); if (vK == 2) w += max(0.85, uResolution.y * 0.0012);
            /* from the hips to the crown, as the picture shows it: a side that faces this line faces a gap */
            mat4 mp = projectionMatrix * modelViewMatrix; vec2 a = px(mp * vec4(${at('hips', f.d.hipY * 0.35)}, 1.0)), e = px(mp * vec4(${at('head', f.d.neckY + 0.35)}, 1.0)) - a, q = px(gl_Position) - a, o = q - e * clamp(dot(q, e) / max(dot(e, e), 1e-3), 0.0, 1.0);
            w *= smoothstep(-0.75, -0.35, dot(n, o / max(length(o), 1e-3))) * smoothstep(0.0, 0.3, l); if (abs(mod(aMat.x + 0.5, 64.0) - 0.5 - ${M.thread.toFixed(1)}) < 0.4) w = 0.0; /* a bowstring is no edge */
          }
          gl_Position.xy += n * w * 2.0 / uResolution * gl_Position.w;
          vec4 q = projectionMatrix * vec4(0.0, 0.0, modelViewMatrix[3].z + min(${AHEAD.toFixed(1)}, -0.75 * modelViewMatrix[3].z) - 0.12 * float(vK), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; /* flat, so no line ever runs across the figure itself */
        }`,
      fragmentShader: /* glsl */`uniform vec3 uPlayer; uniform float uInvExp, uShow, uOwn; flat varying int vK;
        void main(){ if (vK == 0) { gl_FragColor = vec4(0.0); return; } float a = vK == 1 ? uShow : 0.86 * uShow; vec3 c = vK == 1 ? mix(mix(uPlayer * 1.3, vec3(1.0, 0.96, 0.86), 0.45), vec3(1.0, 0.97, 0.88), uOwn) : vec3(0.035, 0.022, 0.060); gl_FragColor = vec4(c * uInvExp * a, a); }`,
      transparent: true, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.InstancedMesh(f.geometry, m, 3); for (let i = 0; i < 3; i++) this.mesh.setMatrixAt(i, I); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = -45; this.mesh.name = 'on top'; // after the silhouette of what is hidden (-50), before everything else
  }
  /** `show` = strength of the lines, `own` = is it the one who looks */ set(show: number, own: boolean): void { this.u.uShow.value = show; this.u.uOwn.value = own ? 1 : 0; }
  dispose(): void { this.mesh.removeFromParent(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
const I = new THREE.Matrix4();
