/** Rose sandstone. The bands are a function of world space, so they run on through cliff, columns and cornices as if everything had been cut from one block. */
import type { Patch } from '@/render/patch';
import { U } from '@/render/shared';

/** strata(p, n): linear albedo. Needs a repeating noise texture `nt`. */
export const STRATA_GLSL = /* glsl */`
#ifndef OASIS_STRATA
#define OASIS_STRATA
vec3 oC(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }
vec3 strata(sampler2D nt, vec3 p){
  vec2 w = vec2(textureLod(nt, p.xz*0.012 + 0.13, 0.0).r, textureLod(nt, p.xz*0.045 + vec2(p.y*0.02, 0.4), 0.0).g) - 0.5;
  float swirl = textureLod(nt, vec2(p.x*0.10 + p.z*0.03, p.y*0.075), 0.0).r - 0.5;
  float y = p.y + w.x*3.0 + w.y*0.9 + swirl*0.55 + p.x*0.05;
  float big = textureLod(nt, vec2(y*0.040, 0.21), 0.0).r, mid = textureLod(nt, vec2(y*0.115, 0.67), 0.0).g, fine = textureLod(nt, vec2(y*0.33, 0.43 + p.x*0.0015), 0.0).b;
  vec3 c = mix(oC(214., 138., 106.), oC(232., 176., 132.), smoothstep(0.30, 0.62, big));
  c = mix(c, oC(186., 98., 80.), smoothstep(0.56, 0.74, mid)*0.55);                     // iron rose
  c = mix(c, oC(243., 219., 184.), smoothstep(0.42, 0.26, mid)*0.6);                     // cream
  c = mix(c, oC(224., 160., 92.), smoothstep(0.62, 0.74, big)*0.55);                     // ochre
  c = mix(c, oC(134., 66., 68.), smoothstep(0.70, 0.80, fine)*0.38);                      // thin wine-dark seams
  c = mix(c, oC(246., 228., 200.), smoothstep(0.26, 0.16, fine)*0.35);
  return c; }
#endif
`;
/** recolour a kit batch of plain 'sandstone' (keep part colours near white; they still tint) */
export const strataPatch: Patch = {
  key: 'oasis-strata', uniforms: { tNoiseS: U.tNoise }, fragPars: `uniform sampler2D tNoiseS;\n${STRATA_GLSL}`,
  fragColor: /* glsl */`{ vec3 s = strata(tNoiseS, vWPos); vec3 fN = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
    // seen from above the bands would run in rings like wood; there the wind has left a skin of sand
    float lie = textureLod(tNoiseS, vWPos.xz*0.07 + 0.3, 0.0).r; s = mix(s, oC(229., 184., 140.)*(0.86 + 0.28*lie), smoothstep(0.50, 0.86, abs(fN.y) + (lie - 0.5)*0.25)*0.86); float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 t = diffuseColor.rgb/max(l, 1e-3); diffuseColor.rgb = s*clamp(l*2.1, 0.12, 1.5)*mix(vec3(1.0), t, 0.16); }`,
};
