/** The last two passes: develop (air + lens + glow → paint curve → grade), then edge AA + light sharpening + dither to the screen. */
import * as THREE from 'three';
import { Pass, type Uniforms } from '../fsq';
import { GLSL_COC } from './dof';
import { GLSL_AIR } from './fog';

export const GLSL_PAINT = /* glsl */`
// Paint, not film: colours arrive on screen as they were mixed. Only what is brighter than paper bends over, keeping its hue, and burns to white at the very top.
vec3 paint(vec3 c, float contrast, float sat){
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(vec3(0.0), mix(vec3(l), c, 1.10 * sat));
  float m = max(c.r, max(c.g, c.b)), k = 0.66, t = m > k ? k + (1.0 - k) * (1.0 - exp(-(m - k) / 0.62)) : m; c *= t / max(m, 1e-5);
  c = mix(c, vec3(t), 0.85 * smoothstep(1.6, 9.0, m));
  c = pow(max(c, vec3(0.0)), vec3(0.4545)); c = mix(c, c * c * (3.0 - 2.0 * c), clamp(1.2 * (contrast - 1.0), -0.2, 0.3));
  return clamp(c, 0.0, 1.0);                                                          // display-encoded
}`;

export const makeDevelop = (shared: Uniforms, fog: Uniforms): Pass => new Pass('develop', /* glsl */`
  ${GLSL_COC}${GLSL_PAINT}${GLSL_AIR}
  uniform sampler2D t, tDepth, tBloom, tDof, tAir; uniform float uExposure, uSat, uContrast, uVignette, uBloom, uLens, uAspect; uniform vec3 uTint, uLift; uniform mat4 uInvView; uniform vec3 uCamPos, uSunDir;
  void main(){
    vec3 c = textureLod(t, vUv, 0.0).rgb; if (!(c.r + c.g + c.b < 1e6)) c = vec3(0.0); float z = linZ(textureLod(tDepth, vUv, 0.0).r);
    #ifdef LENS
      if (uLens > 0.5) { float k = abs(cocOf(z)) * float(textureSize(t, 0).y); vec2 hp = 0.5 / vec2(textureSize(tDof, 0));
        vec4 d = (textureLod(tDof, vUv + hp, 0.0) + textureLod(tDof, vUv - hp, 0.0) + textureLod(tDof, vUv + vec2(hp.x, -hp.y), 0.0) + textureLod(tDof, vUv - vec2(hp.x, -hp.y), 0.0)) * 0.25; c = mix(c, d.rgb, max(smoothstep(0.7, 2.6, k), d.a)); }
    #endif
    vec3 vd = vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0); float vl = length(vd); vec4 f = airVeil(uCamPos, mat3(uInvView) * (vd / vl), z * vl, uSunDir); c = c * f.a + f.rgb;
    #ifdef SHAFTS
      vec3 s = textureLod(tAir, vUv, 0.0).rgb; c += s * max(vec3(0.12), 1.0 - 0.8 * c * uExposure);   // light on light adds little: a beam never washes out what stands in it
    #endif
    c *= uExposure;
    #ifdef BLOOM
      vec3 b = textureLod(tBloom, vUv, 0.0).rgb * uBloom; c += b / (1.0 + 0.35 * max(c.r, max(c.g, c.b)));
    #endif
    vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0); c *= uTint * (1.0 - uVignette * 0.22 * smoothstep(0.3, 1.35, dot(q, q) / (0.25 * (uAspect * uAspect + 1.0))));
    c = paint(c, uContrast, uSat); c = uLift + c * (1.0 - uLift);
    o = vec4(c, sqrt(dot(c, vec3(0.299, 0.587, 0.114))));
  }`, {
  t: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tDof: { value: null }, tAir: { value: null }, uDof: shared.uDof, uProj: shared.uProj, uExposure: { value: 1 }, uSat: { value: 1 }, uContrast: { value: 1 }, uVignette: { value: 0.3 }, uBloom: { value: 0.05 }, uLens: { value: 0 }, uAspect: { value: 1.6 },
  uTint: { value: new THREE.Color(1, 1, 1) }, uLift: { value: new THREE.Color(0, 0, 0) }, uInvView: shared.uInvView, uCamPos: shared.uCamPos, uSunDir: shared.uSunDir, uFog: fog.uFog, uFogSun: fog.uFogSun, uFogAmb: fog.uFogAmb, uBoxMin: fog.uBoxMin, uBoxMax: fog.uBoxMax,
}, { BLOOM: 1 });

/** Edge AA on the developed image, light sharpening (also hides upscaling), and a still dither against banding in the sky. No grain. */
export const makeOutput = (): Pass => new Pass('output', /* glsl */`
  uniform sampler2D t; uniform float uSharp;
  vec4 T(vec2 u){ return textureLod(t, u, 0.0); }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main(){
    vec2 px = 1.0 / vec2(textureSize(t, 0)); vec4 M = T(vUv); vec3 c = M.rgb;
    float N = T(vUv + vec2(0, px.y)).a, S = T(vUv - vec2(0, px.y)).a, E = T(vUv + vec2(px.x, 0)).a, W = T(vUv - vec2(px.x, 0)).a;
    float mx = max(M.a, max(max(N, S), max(E, W))), mn = min(M.a, min(min(N, S), min(E, W))), rg = mx - mn;
    if (rg > max(0.045, mx * 0.11)) {
      float NE = T(vUv + px).a, SW = T(vUv - px).a, NW = T(vUv + vec2(-px.x, px.y)).a, SE = T(vUv + vec2(px.x, -px.y)).a;
      float eh = abs(NW + SW - 2.0 * W) + 2.0 * abs(N + S - 2.0 * M.a) + abs(NE + SE - 2.0 * E), ev = abs(NW + NE - 2.0 * N) + 2.0 * abs(W + E - 2.0 * M.a) + abs(SW + SE - 2.0 * S);
      bool hz = eh >= ev; float a = hz ? S : W, b = hz ? N : E, ga = abs(a - M.a), gb = abs(b - M.a); float st = hz ? px.y : px.x; if (ga >= gb) st = -st;
      float lv = 0.5 * ((ga >= gb ? a : b) + M.a), gs = 0.25 * max(ga, gb); vec2 uv = vUv; if (hz) uv.y += st * 0.5; else uv.x += st * 0.5;
      vec2 of = hz ? vec2(px.x, 0.0) : vec2(0.0, px.y), u1 = uv - of, u2 = uv + of; float e1 = T(u1).a - lv, e2 = T(u2).a - lv; bool d1 = abs(e1) >= gs, d2 = abs(e2) >= gs;
      for (int i = 0; i < 8; i++) { if (d1 && d2) break; float k = i < 3 ? 1.0 : (i < 6 ? 2.0 : 4.0); if (!d1) { u1 -= of * k; e1 = T(u1).a - lv; d1 = abs(e1) >= gs; } if (!d2) { u2 += of * k; e2 = T(u2).a - lv; d2 = abs(e2) >= gs; } }
      float s1 = hz ? vUv.x - u1.x : vUv.y - u1.y, s2 = hz ? u2.x - vUv.x : u2.y - vUv.y; bool n1 = s1 < s2; float off = -min(s1, s2) / (s1 + s2) + 0.5; bool ok = ((n1 ? e1 : e2) < 0.0) != (M.a - lv < 0.0); off = ok ? off : 0.0;
      float av = (2.0 * (N + S + E + W) + NE + NW + SE + SW) / 12.0, sp = clamp(abs(av - M.a) / rg, 0.0, 1.0); sp = smoothstep(0.0, 1.0, sp); off = max(off, sp * sp * 0.6);
      vec2 f = vUv; if (hz) f.y += off * st; else f.x += off * st; c = T(f).rgb;
    } else if (uSharp > 0.0) {
      vec3 n = T(vUv + vec2(0, px.y)).rgb, s = T(vUv - vec2(0, px.y)).rgb, e = T(vUv + vec2(px.x, 0)).rgb, w = T(vUv - vec2(px.x, 0)).rgb, lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
      vec3 am = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-3)), 0.0, 1.0)) * -uSharp; c = clamp((c + (n + s + e + w) * am) / (1.0 + 4.0 * am), lo, hi);
    }
    o = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
  }`, { t: { value: null }, uSharp: { value: 0.05 } });
