/** Everything here that is paper with a flame behind it: the moon, the round window, the drifting lanterns. One shader, so one program. */
import * as THREE from 'three';
import { U } from '@/render/shared';

/** face of the moon by unit disc coordinates: the seas, with a hare in them pounding rice, as everybody knows who has looked */
export const FACE = /* glsl */`
float el(vec2 p, vec2 c, vec2 r, float a){ vec2 q = p - c; float s = sin(a), k = cos(a); q = vec2(k*q.x + s*q.y, -s*q.x + k*q.y)/r; return length(q) - 1.0; }
float hare(vec2 p){ float d = el(p, vec2(0.10, -0.02), vec2(0.30, 0.25), 0.35); d = min(d, el(p, vec2(0.30, -0.24), vec2(0.21, 0.19), 0.0)); d = min(d, el(p, vec2(-0.13, 0.25), vec2(0.17, 0.145), 0.2)); d = min(d, el(p, vec2(0.03, 0.55), vec2(0.065, 0.25), -0.30)); d = min(d, el(p, vec2(0.17, 0.46), vec2(0.06, 0.24), -0.72)); d = min(d, el(p, vec2(-0.20, -0.08), vec2(0.17, 0.055), -0.25)); d = min(d, el(p, vec2(-0.46, -0.30), vec2(0.17, 0.12), 0.0)); d = min(d, el(p, vec2(-0.45, -0.46), vec2(0.10, 0.12), 0.0)); return d; }
vec3 moonFace(vec2 p, sampler2D nz){ float r2 = dot(p, p), z = sqrt(max(0.0, 1.0 - r2)); vec2 q = p/(0.55 + 0.45*z); float n = texture(nz, q*0.17 + 0.31).r, f = texture(nz, q*0.52 + 0.13).g; float sea = smoothstep(0.16, -0.30, hare(p) + (n - 0.5)*0.55 + (f - 0.5)*0.35); float cr = smoothstep(0.55, 0.8, texture(nz, q*0.33).a); float k = 1.0 - 0.34*sea + 0.10*cr*(1.0 - sea) + (f - 0.5)*0.12; return mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.97, 0.90), z)*k*mix(0.72, 1.0, pow(z, 0.45)); }
`;
/** how long a flight of lanterns lasts, seconds */
export const LIFE = 13;
export const enum Paper { Moon, Window, Lantern }
export interface PaperUniforms { uLit?: { value: number }; uAge?: { value: number }; uHp?: { value: number }; uHit?: { value: number } }
export function glowPaper(mode: Paper, own: PaperUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ name: 'glowpaper', side: THREE.DoubleSide,
    uniforms: { uMode: { value: mode }, uLit: { value: 0 }, uAge: { value: 0 }, uHp: { value: 1 }, uHit: { value: 9 }, ...own, tNz: U.tNoise, uTime: U.uTime, uWind: U.uWind, uNight: U.uNight, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyMid: U.uSkyMid },
    vertexShader: /* glsl */`attribute vec4 aT, aX; uniform int uMode; uniform float uAge, uTime; uniform vec4 uWind; varying vec3 vN, vV, vL; varying float vA;
      void main(){ vL = position; vA = 1.0; vN = normalize(mat3(modelMatrix)*normal); vec3 w = (modelMatrix*vec4(position, 1.0)).xyz;
        if (uMode == 2) { float a = uAge - aX.x; float on = smoothstep(0.0, 0.5, a)*(1.0 - smoothstep(${(LIFE - 3).toFixed(1)}, ${LIFE.toFixed(1)}, uAge)); float up = max(a - 0.35, 0.0); float h = (0.62*up + 0.055*up*up)*aX.y; float s = aX.z*on; vec3 p = position*s; float tl = 0.12*sin(uTime*1.1 + aX.w); p.x += p.y*tl; float c = cos(aX.w + up*0.2), k = sin(aX.w + up*0.2); p.xz = mat2(c, -k, k, c)*p.xz; w = aT.xyz + p + vec3(uWind.x*up*0.32 + 0.35*sin(up*0.6 + aX.w)*min(up, 1.5), h, uWind.y*up*0.32 + 0.3*cos(up*0.5 + aX.w*2.0)*min(up, 1.5)); vA = on*smoothstep(0.0, 1.2, a); }
        vV = cameraPosition - w; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0); }`,
    fragmentShader: /* glsl */`uniform int uMode; uniform float uLit, uHp, uHit, uTime, uNight; uniform vec3 uSunDir, uSunColor, uSkyMid; uniform sampler2D tNz; varying vec3 vN, vV, vL; varying float vA;
      ${FACE}
      vec3 moon(){ vec3 N = normalize(vN), V = normalize(vV); vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); vec3 f = moonFace(p, tNz);
          // paper over hoops: thin shadow lines, a seam, the lamp sits a little low
          float h = vL.y*2.6, hoop = abs(fract(h) - 0.5)*2.0, w = fwidth(h)*2.0; float rib = 1.0 - 0.16*smoothstep(0.86 - w, 0.98, hoop)*(1.0 - smoothstep(0.25, 0.7, w)); float puff = 0.94 + 0.06*cos(fract(h)*6.2832);
          vec3 paper = vec3(0.86, 0.83, 0.76)*f*rib; vec3 day = paper*(uSunColor*(max(dot(N, uSunDir), 0.0)*0.8 + 0.12)/3.14159 + uSkyMid*(0.35 + 0.25*N.y)); return mix(day, pow(f, vec3(1.7))*vec3(1.0, 0.955, 0.85)*rib*puff*1.3, uLit); }
      vec3 window(){ float t = uTime, low = 1.0 - uHp; float fl = texture(tNz, vec2(t*0.11, 0.37)).r - 0.5, fl2 = texture(tNz, vec2(t*0.37, 0.71)).r - 0.5; float jit = exp(-uHit*3.0); vec2 c = vec2(0.10*fl*(0.5 + low) + 0.13*jit*sin(t*31.0), -0.16);
        vec2 q = vL.xy - c; float h = 0.50*mix(0.55, 1.0, uHp)*(1.0 + 0.25*fl2); q.x += 0.10*fl*(q.y + 0.2)*(1.0 + low*2.0); float y = (q.y + 0.18)/h; float w = 0.155*sqrt(clamp(y, 0.0, 1.0))*(1.0 - smoothstep(0.25, 1.05, y))*1.75 + 0.001; float body = smoothstep(1.0, 0.25, abs(q.x)/w)*step(0.0, y)*step(y, 1.05);
        float glow = exp(-dot(q, q)*mix(4.2, 1.9, uHp)); float fib = texture(tNz, vL.xy*vec2(0.9, 0.35)).g; vec3 warm = mix(vec3(1.0, 0.30, 0.07), vec3(1.0, 0.63, 0.27), uHp); float k = (0.55 + 1.15*glow)*(1.0 + 0.16*fl + 0.10*fl2*(1.0 + low*2.0))*mix(0.45, 1.0, uHp); vec3 col = warm*k*(0.90 + 0.2*fib)*mix(1.15, 1.45, uNight); col += vec3(1.0, 0.82, 0.5)*body*2.2*mix(0.7, 1.0, uHp); col = mix(col, vec3(1.0, 0.25, 0.12)*1.6, jit*0.4); return col; }
      vec3 lantern(){ float y = (vL.y + 0.23)/0.54; float glow = mix(1.5, 0.45, smoothstep(0.0, 1.0, y)) + 0.7*exp(-pow((y - 0.18)*4.5, 2.0)); float rib = 1.0 - 0.22*smoothstep(0.86, 1.0, abs(fract(atan(vL.x, vL.z)*0.955 + 0.5) - 0.5)*2.0); float fib = texture(tNz, vec2(atan(vL.x, vL.z)*0.2, vL.y*0.6)).g; vec3 c = mix(vec3(1.0, 0.36, 0.09), vec3(1.0, 0.70, 0.34), clamp(glow*0.6, 0.0, 1.0)); return c*glow*rib*(0.85 + 0.3*fib)*vA*1.5; }
      void main(){ if (uMode == 2 && vA < 0.01) discard; gl_FragColor = vec4(uMode == 0 ? moon() : uMode == 1 ? window() : lantern(), 1.0); }` });
}
