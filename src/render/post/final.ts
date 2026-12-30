/** Medium composite (linear HDR) and the final develop: lens → film curve → grade, then FXAA + sharpen + grain + dither at output resolution. */
import * as THREE from 'three';
import { Pass, type Uniforms } from '../fsq';
import { GLSL_COC } from './dof';
import { GLSL_FOGBOX } from './fog';

/** scene × transmittance + in-scatter. Volumetrics are low-res: pick by depth so haze never leaks across silhouettes. */
export const makeComposite = (shared: Uniforms, fog: Uniforms): Pass => new Pass('composite', /* glsl */`
  uniform sampler2D t, tDepth, tFog, tGeo; uniform vec4 uProj; uniform float uZRef;
  #ifdef VOLUMETRIC
  vec4 fogAt(float z){
    vec2 fs = vec2(textureSize(tFog, 0)), f = vUv * fs - 0.5, b = floor(f), r = f - b; vec4 s = vec4(0.0); float w = 0.0;
    for (int i = 0; i < 4; i++) { vec2 c = vec2(i & 1, i >> 1), uv = (b + c + 0.5) / fs; float bl = mix(1.0 - r.x, r.x, c.x) * mix(1.0 - r.y, r.y, c.y);
      float k = (bl + 0.01) / (0.15 + abs(textureLod(tGeo, uv, 0.0).a + uZRef - z)); s += textureLod(tFog, uv, 0.0) * k; w += k; }
    return s / w;
  }
  #endif
  void main(){ vec3 c = textureLod(t, vUv, 0.0).rgb; float d = textureLod(tDepth, vUv, 0.0).r, z = uProj.z * uProj.w / (uProj.w - d * (uProj.w - uProj.z));
    #ifdef VOLUMETRIC
      vec4 f = fogAt(z); c = c * f.a + f.rgb;
    #endif
    c = max(c, vec3(0.0)); if (!(c.r + c.g + c.b < 1e6)) c = vec3(0.0); o = vec4(c, 1.0); }`,
  { t: { value: null }, tDepth: { value: null }, tFog: { value: null }, tGeo: { value: null }, uProj: shared.uProj, uZRef: shared.uZRef });

export const GLSL_FILM = /* glsl */`
uniform float uRoll;
// AgX-style log encoding with a gentle inset: saturated light burns toward white through believable hues instead of clipping to neon.
vec3 filmCurve(vec3 x){ vec3 a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; }
vec3 film(vec3 c, float contrast, float sat){
  const mat3 I = mat3(0.8425, 0.0423, 0.0424, 0.0784, 0.8785, 0.0784, 0.0792, 0.0792, 0.8791);
  const mat3 O = mat3(1.1969, -0.0529, -0.0530, -0.0980, 1.1519, -0.0980, -0.0990, -0.0990, 1.1511);
  c = clamp(log2(max(I * c, vec3(1e-10))), -12.47393, 4.026069); c = filmCurve((c + 12.47393) / 16.5);
  c = pow(max(c, vec3(0.0)), vec3(1.36 * contrast)) * 1.04;                          // print: deeper blacks, brighter whites
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), h = clamp((l - 0.5) / 0.45, 0.0, 1.0); c = max(vec3(0.0), l + (c - l) * 1.24 * sat * (1.0 - 0.22 * h * h * uRoll));   // bright tones let go of their colour
  return clamp(O * c, 0.0, 1.0);                                                      // display-encoded
}`;

export const makeDevelop = (shared: Uniforms, fog: Uniforms): Pass => new Pass('develop', /* glsl */`
  ${GLSL_COC}${GLSL_FILM}
  uniform sampler2D t, tDepth, tBloom, tDof; uniform float uExposure, uSat, uContrast, uVignette, uBloom, uCA, uAspect; uniform vec3 uTint, uLift;
  #ifdef FOG_ANALYTIC
    ${GLSL_FOGBOX}
    uniform mat4 uInvView; uniform vec3 uCamPos, uSunDir;
  #endif
  void main(){
    vec2 q = vUv - 0.5; float r2 = dot(q * vec2(uAspect, 1.0), q * vec2(uAspect, 1.0)) / (0.25 * (uAspect * uAspect + 1.0));
    vec2 ca = q * r2 * uCA; vec3 c = textureLod(t, vUv, 0.0).rgb; float z = linZ(textureLod(tDepth, vUv, 0.0).r);
    #ifdef CA
      c.r = textureLod(t, vUv + ca, 0.0).r; c.b = textureLod(t, vUv - ca, 0.0).b;
    #endif
    if (!(c.r + c.g + c.b < 1e6)) c = vec3(0.0);
    #ifdef DOF
      float k = abs(cocOf(z)) * float(textureSize(t, 0).y); vec2 hp = 0.5 / vec2(textureSize(tDof, 0));
      vec4 d = (textureLod(tDof, vUv + ca + hp, 0.0) + textureLod(tDof, vUv + ca - hp, 0.0) + textureLod(tDof, vUv - ca + vec2(hp.x, -hp.y), 0.0) + textureLod(tDof, vUv - ca - vec2(hp.x, -hp.y), 0.0)) * 0.25;
      c = mix(c, d.rgb, max(smoothstep(0.7, 2.6, k), d.a));
    #endif
    #ifdef FOG_ANALYTIC
      vec3 vd = vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0); float vl = length(vd); vec3 rd = mat3(uInvView) * (vd / vl); vec2 bx = fogBox(uCamPos, rd); bx.y = min(bx.y, z * vl);
      if (bx.y > bx.x) { float y0 = uCamPos.y + rd.y * bx.x - uFog.y, y1 = uCamPos.y + rd.y * bx.y - uFog.y, dy = y1 - y0, a0 = exp(-max(y0, 0.0) / uFog.z), a1 = exp(-max(y1, 0.0) / uFog.z);
        float od = uFog.x * (bx.y - bx.x) * (abs(dy) > 0.01 ? uFog.z * abs(a0 - a1) / abs(dy) : a0), T = exp(-od); c = c * T + (1.0 - T) * (uFogSun * fogPhase(dot(rd, uSunDir)) * 0.6 + uFogAmb); }
    #endif
    #ifdef BLOOM
      vec3 b = textureLod(tBloom, vUv, 0.0).rgb; c = mix(c, b, uBloom);
    #endif
    c *= uTint * uExposure * (1.0 - uVignette * smoothstep(0.12, 1.25, r2) * 0.95);
    c = film(c, uContrast, uSat); c = uLift + c * (1.0 - uLift);
    o = vec4(c, sqrt(dot(c, vec3(0.299, 0.587, 0.114))));
  }`, {
  t: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tDof: { value: null }, uDof: shared.uDof, uProj: shared.uProj, uExposure: { value: 1 }, uSat: { value: 1 }, uContrast: { value: 1 }, uVignette: { value: 0.3 }, uBloom: { value: 0.05 }, uCA: { value: 0.0022 }, uRoll: { value: 1 }, uAspect: { value: 1.6 },
  uTint: { value: new THREE.Color(1, 1, 1) }, uLift: { value: new THREE.Color(0, 0, 0) }, uInvView: shared.uInvView, uCamPos: shared.uCamPos, uSunDir: shared.uSunDir, uFog: fog.uFog, uFogSun: fog.uFogSun, uFogAmb: fog.uFogAmb, uBoxMin: fog.uBoxMin, uBoxMax: fog.uBoxMax,
}, { BLOOM: 1, CA: 1 });

/** Edge AA on the developed image, light sharpening (also hides upscaling), then grain and dither. */
export const makeOutput = (blue: THREE.Texture): Pass => new Pass('output', /* glsl */`
  uniform sampler2D t, tBlue; uniform float uSharp, uGrain; uniform vec2 uJit;
  vec4 T(vec2 u){ return textureLod(t, u, 0.0); }
  void main(){
    vec2 px = 1.0 / vec2(textureSize(t, 0)); vec4 M = T(vUv); vec3 c = M.rgb;
    float N = T(vUv + vec2(0, px.y)).a, S = T(vUv - vec2(0, px.y)).a, E = T(vUv + vec2(px.x, 0)).a, W = T(vUv - vec2(px.x, 0)).a;
    float mx = max(M.a, max(max(N, S), max(E, W))), mn = min(M.a, min(min(N, S), min(E, W))), rg = mx - mn;
    #ifdef FXAA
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
    } else
    #endif
    if (uSharp > 0.0) {
      vec3 n = T(vUv + vec2(0, px.y)).rgb, s = T(vUv - vec2(0, px.y)).rgb, e = T(vUv + vec2(px.x, 0)).rgb, w = T(vUv - vec2(px.x, 0)).rgb, lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
      vec3 am = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-3)), 0.0, 1.0)) * -uSharp; c = clamp((c + (n + s + e + w) * am) / (1.0 + 4.0 * am), lo, hi);
    }
    vec2 g = vec2(texelFetch(tBlue, ivec2(gl_FragCoord.xy + uJit) & 63, 0).r, texelFetch(tBlue, ivec2(gl_FragCoord.yx + uJit.yx + 29.0) & 63, 0).r);
    float l = dot(c, vec3(0.3, 0.6, 0.1)); c += (g.x + g.y - 1.0) * uGrain * (0.35 + 1.3 * l * (1.0 - l)) + (g.x - g.y) / 255.0;
    o = vec4(c, 1.0);
  }`, { t: { value: null }, tBlue: { value: blue }, uSharp: { value: 0.09 }, uGrain: { value: 0.022 }, uJit: { value: new THREE.Vector2() } }, { FXAA: 1 });
