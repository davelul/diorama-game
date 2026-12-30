/** The last two passes: develop (air + lens + glow → paint curve → grade), then the edge filter + dither to the screen. */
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

/**
 * The last filter, and a still dither against banding in the sky. Wherever neighbouring pixels differ, a pixel is averaged with a little of its neighbours (four bilinear taps, about a pixel wide); flat paint stays untouched.
 * This is what keeps meadows, wheat and roofs still while the camera glides: a sharper edge filter such as FXAA makes a prettier single picture and a trembling film. So it follows the camera (`uCalm`, see glide.ts):
 * a third of its strength at rest, all of it in motion. Figures (line strength from 0.72 up) always keep most of their edge.
 * Measure before you touch it: `node tools/crawl.mjs cove stave mill`.
 */
export const makeOutput = (): Pass => new Pass('output', /* glsl */`
  uniform sampler2D t, tInk; uniform float uFig, uCalm; const vec3 L = vec3(0.299, 0.587, 0.114);
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main(){
    vec2 q = 0.6 / vec2(textureSize(t, 0)); vec3 c = textureLod(t, vUv, 0.0).rgb;
    vec3 c0 = textureLod(t, vUv + q, 0.0).rgb, c1 = textureLod(t, vUv - q, 0.0).rgb, c2 = textureLod(t, vUv + vec2(q.x, -q.y), 0.0).rgb, c3 = textureLod(t, vUv + vec2(-q.x, q.y), 0.0).rgb;
    vec4 l = vec4(dot(c0, L), dot(c1, L), dot(c2, L), dot(c3, L)); float m = dot(c, L), d = max(m, max(max(l.x, l.y), max(l.z, l.w))) - min(m, min(min(l.x, l.y), min(l.z, l.w)));
    float k = texelFetch(tInk, ivec2(vUv * vec2(textureSize(tInk, 0))), 0).a * 7.2165;
    c = mix(c, (c0 + c1 + c2 + c3) * 0.25, smoothstep(0.02, 0.08, d) * (k >= 5.0 && k < 7.1 ? uFig : uCalm));
    o = vec4(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
  }`, { t: { value: null }, tInk: { value: null }, uFig: { value: 0.5 }, uCalm: { value: 0.35 } });
