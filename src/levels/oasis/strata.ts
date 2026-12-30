/** Rose sandstone in a handful of flat bands. They are a function of world space, so they run on through cliff, columns and cornices as if everything had been cut from one block. */
import type { Patch } from '@/render/patch';
import { U } from '@/render/shared';

/** strata(nt, p, px): linear albedo. `nt` = a repeating noise texture (not read any more); px = size of a pixel in units. */
export const STRATA_GLSL = /* glsl */`
#ifndef OASIS_STRATA
#define OASIS_STRATA
vec3 oC(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }
vec3 strata(sampler2D nt, vec3 p, float px){
  // soft folds, the same through everything; the edges themselves are ruler-clean
  float y = p.y + 0.55*sin(p.x*0.19 + p.z*0.13 + 0.6) + 0.22*sin(p.z*0.37 - p.x*0.29 + 1.3) + 0.05*sin(p.x*1.13 + p.z*0.9) + p.x*0.045; y += 0.55*sin(y*0.83);
  float e = 0.012 + 0.6*px, q = fract(y/4.7)*4.7; vec3 c = oC(230., 172., 134.);
  #define OB(a, b, col) c = mix(c, col, smoothstep((a) - e, (a) + e, q)*smoothstep((b) + e, (b) - e, q))
  OB(0.00, 0.74, oC(238., 194., 152.)); OB(0.74, 0.86, oC(250., 228., 194.)); OB(0.86, 1.52, oC(206., 126., 104.)); OB(1.52, 1.60, oC(246., 214., 178.));
  OB(2.34, 2.92, oC(243., 208., 166.)); OB(2.92, 3.10, oC(200., 118., 98.)); OB(3.78, 4.40, oC(216., 142., 114.));
  #undef OB
  return c; }
#endif
`;
/** recolour a kit batch of plain 'sandstone' (keep part colours near white; they still tint) */
export const strataPatch: Patch = {
  key: 'oasis-strata3', uniforms: { tNoiseS: U.tNoise }, fragPars: `uniform sampler2D tNoiseS;\n${STRATA_GLSL}`,
  fragColor: /* glsl */`{ float px = max(length(dFdx(vWPos)), length(dFdy(vWPos))); vec3 s = strata(tNoiseS, vWPos, px); float up = abs(normalize(vWNrm).y);
    // seen from above the bands would run in rings like wood; there the wind has left a skin of sand
    float lie = textureLod(tNoiseS, vWPos.xz*0.06 + 0.3, 0.0).r; s = mix(s, oC(238., 200., 150.), smoothstep(0.66, 0.70, up + (lie - 0.5)*0.35)); float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 t = diffuseColor.rgb/max(l, 1e-3); diffuseColor.rgb = s*clamp(l*2.1, 0.35, 1.25)*mix(vec3(1.0), t, 0.16); }`,
};
