/** Everything here that is paper with a flame behind it: the moon, the round window, the drifting lanterns. One shader, so one program. */
import * as THREE from 'three';
import { CEL_GLSL, CEL_UNIFORMS } from '@/render/cel';
import { U } from '@/render/shared';

/** face of the moon by unit disc coordinates: the seas, with a hare in them pounding rice, as everybody knows who has looked */
export const FACE = /* glsl */`
float el(vec2 p, vec2 c, vec2 r, float a){ vec2 q = p - c; float s = sin(a), k = cos(a); q = vec2(k*q.x + s*q.y, -s*q.x + k*q.y)/r; return length(q) - 1.0; }
float hare(vec2 p){ float d = el(p, vec2(0.10, -0.02), vec2(0.30, 0.25), 0.35); d = min(d, el(p, vec2(0.30, -0.24), vec2(0.21, 0.19), 0.0)); d = min(d, el(p, vec2(-0.13, 0.25), vec2(0.17, 0.145), 0.2)); d = min(d, el(p, vec2(0.03, 0.55), vec2(0.065, 0.25), -0.30)); d = min(d, el(p, vec2(0.17, 0.46), vec2(0.06, 0.24), -0.72)); d = min(d, el(p, vec2(-0.20, -0.08), vec2(0.17, 0.055), -0.25)); d = min(d, el(p, vec2(-0.46, -0.30), vec2(0.17, 0.12), 0.0)); d = min(d, el(p, vec2(-0.45, -0.46), vec2(0.10, 0.12), 0.0)); return d; }
float cut(float d){ float w = max(fwidth(d)*0.75, 0.006); return smoothstep(w, -w, d); }
/** ivory, three lavender seas with clean edges, a soft step of shade along the limb */
vec3 moonFace(vec2 p, sampler2D nz){ float r2 = dot(p, p), z = sqrt(max(0.0, 1.0 - r2)); vec2 q = p/(0.55 + 0.45*z); float n = texture(nz, q*0.17 + 0.31).r - 0.5; float sea = cut(hare(p) + n*0.16), dot1 = max(cut(length(q - vec2(-0.62, 0.42)) - 0.13), max(cut(length(q - vec2(0.62, 0.50)) - 0.09), cut(length(q - vec2(0.55, -0.62)) - 0.11)));
  vec3 c = mix(vec3(1.0, 0.955, 0.83), vec3(0.86, 0.80, 0.88), max(sea, dot1*0.6)); return c*mix(0.90, 1.0, cut(length(p + vec2(-0.05, -0.05)) - 0.90)); }
`;
/** how long a flight of lanterns lasts, seconds */
export const LIFE = 13;
export const enum Paper { Moon, Window, Lantern }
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
      ${FACE}
      vec3 moon(){ vec3 N = normalize(vN), V = normalize(vV); vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); vec3 f = moonFace(p, tNz);
          // paper over hoops: one thin line per hoop
          float h = vL.y*2.6, hoop = abs(fract(h) - 0.5)*2.0, w = fwidth(h)*2.0; float rib = 1.0 - 0.13*smoothstep(0.90 - w, 0.94 + w, hoop)*(1.0 - smoothstep(0.25, 0.7, w));
          return mix(celLight(vec3(0.90, 0.87, 0.80)*f*rib, N, 1.0), f*rib*vec3(1.30, 1.24, 1.12), uLit); }
      vec3 window(){ float t = uTime, low = 1.0 - uHp; float fl = texture(tNz, vec2(t*0.07, 0.37)).r - 0.5; float jit = exp(-uHit*3.0); vec2 q = vL.xy - vec2(0.16*fl*(0.5 + low) + 0.10*jit*sin(t*24.0), -0.16);
        // three rings of light on the paper and a flame in two colours
        float h = 0.62*mix(0.6, 1.0, uHp); q.x += 0.16*fl*(q.y + 0.2)*(1.0 + low*2.0); float R = mix(0.62, 1.0, uHp), l = length(q)/R; vec3 warm = mix(vec3(1.0, 0.24, 0.08), vec3(1.0, 0.52, 0.18), uHp); vec3 col = mix(warm*0.72, warm, cut(l - 0.80)); col = mix(col, mix(vec3(1.0, 0.40, 0.14), vec3(1.0, 0.70, 0.32), uHp)*1.15, cut(l - 0.52));
        float y = (q.y + 0.20)/h, wd = 0.25*sqrt(clamp(y, 0.0, 1.0))*(1.0 - smoothstep(0.20, 1.02, y))*1.5; float body = cut(abs(q.x) - wd), y2 = (q.y + 0.17)/(h*0.56), w2 = 0.14*sqrt(clamp(y2, 0.0, 1.0))*(1.0 - smoothstep(0.20, 1.02, y2))*1.5; col = mix(col, vec3(1.0, 0.86, 0.46)*1.9, body); col = mix(col, vec3(1.0, 0.98, 0.86)*2.6, cut(abs(q.x) - w2));
        col *= mix(1.05, 1.35, uNight); return mix(col, vec3(1.0, 0.25, 0.12)*1.6, jit*0.4); }
      vec3 lantern(){ float y = (vL.y + 0.23)/0.54; float rib = 1.0 - 0.25*step(0.88, abs(fract(atan(vL.x, vL.z)*0.955 + 0.5) - 0.5)*2.0); vec3 c = mix(vec3(1.0, 0.66, 0.28)*1.5, vec3(1.0, 0.36, 0.12), cut(0.42 - y)); c = mix(c, vec3(1.0, 0.90, 0.62)*1.9, cut(length(vec2(0.0, (y - 0.16)*1.0)) - 0.13)); return c*rib*vA*1.3; }
      void main(){ if (uMode == 2 && vA < 0.01) discard; gl_FragColor = vec4(uMode == 0 ? moon() : uMode == 1 ? window() : lantern(), 1.0); }` });
}
