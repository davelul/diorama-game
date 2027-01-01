/** Everything here that is paper with a flame behind it: the round window, the drifting lanterns. One shader, so one program. */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { U } from '@/render/shared';

/** how long a flight of lanterns lasts, seconds */
export const LIFE = 13;
export const enum Paper { Window = 1, Lantern = 2 }
export interface PaperUniforms { uLit?: { value: number }; uAge?: { value: number }; uHp?: { value: number }; uHit?: { value: number } }
export function glowPaper(mode: Paper, own: PaperUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: 'glowpaper', side: THREE.DoubleSide,
    uniforms: { uMode: { value: mode }, uLit: { value: 0 }, uAge: { value: 0 }, uHp: { value: 1 }, uHit: { value: 9 }, ...own, ...CEL_UNIFORMS, tNz: U.tNoise, uTime: U.uTime, uWind: U.uWind, uNight: U.uNight },
    vertexShader: /* glsl */`attribute vec4 aT, aX; uniform int uMode; uniform float uAge, uTime; uniform vec4 uWind; varying vec3 vN, vV, vL; varying float vA;
      void main(){ vL = position; vA = 1.0; vN = normalize(mat3(modelMatrix)*normal); vec3 w = (modelMatrix*vec4(position, 1.0)).xyz;
        if (uMode == 2) { float a = uAge - aX.x; float on = smoothstep(0.0, 0.5, a)*(1.0 - smoothstep(${(LIFE - 3).toFixed(1)}, ${LIFE.toFixed(1)}, uAge)); float up = max(a - 0.35, 0.0); float h = (0.62*up + 0.055*up*up)*aX.y; float s = aX.z*on; vec3 p = position*s; float tl = 0.12*sin(uTime*1.1 + aX.w); p.x += p.y*tl; float c = cos(aX.w + up*0.2), k = sin(aX.w + up*0.2); p.xz = mat2(c, -k, k, c)*p.xz; w = aT.xyz + p + vec3(uWind.x*up*0.32 + 0.35*sin(up*0.6 + aX.w)*min(up, 1.5), h, uWind.y*up*0.32 + 0.3*cos(up*0.5 + aX.w*2.0)*min(up, 1.5)); vA = on*smoothstep(0.0, 1.2, a); }
        vV = cameraPosition - w; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0); }`,
    fragmentShader: /* glsl */`${CEL_GLSL}
      uniform int uMode; uniform float uLit, uHp, uHit, uTime, uNight; uniform sampler2D tNz; varying vec3 vN, vV, vL; varying float vA;
      float cut(float d){ float w = max(fwidth(d)*0.75, 0.006); return smoothstep(w, -w, d); }
      /** the paper of the round window: a warm room, frames in three flat tones, brightest where the star stands in front of it. Dims when the Hearth does */
      vec3 window(){ vec2 q = vL.xy; float l = length(q - vec2(0.0, 0.08)), jit = exp(-uHit*3.0), hp = mix(0.45, 1.0, uHp); vec3 col = mix(vec3(1.0, 0.52, 0.22), vec3(1.0, 0.66, 0.34), cut(l - 0.66)); col = mix(col, vec3(1.0, 0.80, 0.50), cut(l - 0.40)); return col*mix(0.95, 1.22, uNight)*hp*(1.0 + 0.5*jit); }
      vec3 lantern(){ float y = (vL.y + 0.23)/0.54; float rib = 1.0 - 0.25*step(0.88, abs(fract(atan(vL.x, vL.z)*0.955 + 0.5) - 0.5)*2.0); vec3 c = mix(vec3(1.0, 0.66, 0.28)*1.5, vec3(1.0, 0.36, 0.12), cut(0.42 - y)); c = mix(c, vec3(1.0, 0.90, 0.62)*1.9, cut(length(vec2(0.0, (y - 0.16)*1.0)) - 0.13)); return c*rib*vA*1.3; }
      void main(){ if (uMode == 2 && vA < 0.01) discard; gl_FragColor = vec4(uMode == 1 ? window() : lantern(), 1.0); }` });
}
