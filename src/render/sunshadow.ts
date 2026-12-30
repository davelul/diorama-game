/**
 * Key-light visibility for any shader (particles, water, volumetrics). Works in vertex shaders too.
 *   uniforms: { ...SUN_SHADOW_UNIFORMS, mine... }      shader: `${SUN_SHADOW_GLSL} ... float v = sunShadow(worldPos);`
 * Plain sampler2Ds: tShadowLo (low-res shadow map) + tNoise (drifting cloud shadows). 0 = shadowed, 1 = lit.
 *   sunShadowHard(p)  one tap, no clouds      sunShadow(p)  4-tap soft, with clouds      cloudShadow(p)  clouds only
 * If your shader already declares uSunDir/uCloud/uTime/uWind, `#define VIT_SHARED` before the chunk.
 */
import { U } from './shared';

export const SUN_SHADOW_UNIFORMS = {
  tShadowLo: U.tShadowLo, uShadowMat: U.uShadowMat, uShadowInfo: U.uShadowInfo, tNoise: U.tNoise, uSunDir: U.uSunDir, uCloud: U.uCloud, uTime: U.uTime, uWind: U.uWind,
};

/** Cloud function alone; needs tNoise, uSunDir, uCloud, uTime, uWind declared. */
export const CLOUD_GLSL = /* glsl */`
float cloudShadow(vec3 p){
  if (uCloud < 0.01) return 1.0;
  vec2 q = p.xz - uSunDir.xz / max(uSunDir.y, 0.25) * p.y;
  q = q * 0.0085 + uWind.xy * uTime * 0.0042;
  float n = textureLod(tNoise, q, 2.0).r * 0.75 + textureLod(tNoise, q * 2.7 + 0.31, 2.0).a * 0.25;
  float e = 0.86 - uCloud * 0.66;
  return 1.0 - (0.80 - 0.45 * smoothstep(0.45, 0.9, uCloud)) * smoothstep(e, e + 0.055, n);   // painted shapes with a soft edge; under a closed cover they are only a whisper
}
`;
export const SUN_SHADOW_GLSL = /* glsl */`
#ifndef VIT_SUN_SHADOW
#define VIT_SUN_SHADOW
uniform sampler2D tShadowLo; uniform mat4 uShadowMat; uniform vec4 uShadowInfo;
uniform sampler2D tNoise;
#ifndef VIT_SHARED
uniform vec3 uSunDir; uniform float uCloud; uniform float uTime; uniform vec4 uWind;
#endif
${CLOUD_GLSL}
float sunShadowHard(vec3 p){
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
  return step(c.z - 0.12 / uShadowInfo.y, textureLod(tShadowLo, c.xy, 0.0).g * 0.5 + 0.5);
}
float sunShadow(vec3 p){
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return cloudShadow(p);
  float z = c.z - 0.15 / uShadowInfo.y, t = uShadowInfo.x * 1.5; vec4 s;
  s.x = textureLod(tShadowLo, c.xy + vec2( 0.6, 0.2) * t, 0.0).g; s.y = textureLod(tShadowLo, c.xy + vec2(-0.2, 0.6) * t, 0.0).g;
  s.z = textureLod(tShadowLo, c.xy + vec2(-0.6,-0.2) * t, 0.0).g; s.w = textureLod(tShadowLo, c.xy + vec2( 0.2,-0.6) * t, 0.0).g;
  return dot(step(vec4(z), s * 0.5 + 0.5), vec4(0.25)) * cloudShadow(p);
}
#endif
`;
