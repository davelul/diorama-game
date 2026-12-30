/**
 * The one place where light becomes paint. Every Standard/Physical material gets this through render/surface.ts without asking;
 * a ShaderMaterial that wants to stand in the same light does
 *     uniforms: { ...CEL_UNIFORMS, ...SUN_SHADOW_UNIFORMS, mine… }      shader: `${CEL_GLSL}${SUN_SHADOW_GLSL} …
 *       vec3 c = celLight(albedo, N, sunShadow(p));                       // N, p in world space, c linear HDR, ready for gl_FragColor
 *       c += celGlint(N, V, rough, lit) + celRim(N, V, amount, vis);`
 * One colour is painted, the light makes two: a little brighter than painted in the sun, moved toward the sky and about half as light in the shade. Measured values: docs/kit-render.md, target strip.
 *
 *   uCelKey      multiplier of the albedo in full light (sky fill included)
 *   uCelShade    … in the shade, facing up          uCelLow  … in the shade, facing down (light from the ground)
 *   uCelAir      a breath of sky added in the shade: what makes red go crimson there instead of brown
 *   uCelGlint    colour of highlights and rims
 *   uCelWash     what a night does to scenery: rgb = the hue every pigment drains into, a = how far. Zero everywhere but in the arenas of Night Swarm (swarm/stages/kit/dusk.ts); lamps are not washed, so they bring the colour back
 */
import * as THREE from 'three';
import type { AirState } from './atmo';

/** screen exposure at AtmoKey.exposure = 1 */
export const EXPOSURE = 1.15;
export const CEL_UNIFORMS = {
  uCelKey: { value: new THREE.Color(1, 1, 1) }, uCelShade: { value: new THREE.Color(0.3, 0.36, 0.5) }, uCelLow: { value: new THREE.Color(0.28, 0.28, 0.32) }, uCelAir: { value: new THREE.Color(0.005, 0.006, 0.012) },
  uCelGlint: { value: new THREE.Color(1, 1, 1) }, uCelWash: { value: new THREE.Vector4(0, 0, 0, 0) }, /** unit vector toward the key light */ uCelDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
  /** what polished things mirror: sky above the horizon, ground below it */
  uCelSky: { value: new THREE.Color(0.5, 0.7, 1) }, uCelGround: { value: new THREE.Color(0.3, 0.25, 0.2) },
};

export const CEL_GLSL = /* glsl */`
#ifndef VIT_CEL
#define VIT_CEL
uniform vec3 uCelKey, uCelShade, uCelLow, uCelAir, uCelGlint, uCelDir, uCelSky, uCelGround; uniform vec4 uCelWash;
vec3 celWash(vec3 a){ return mix(a, uCelWash.rgb * dot(a, vec3(0.2126, 0.7152, 0.0722)), uCelWash.a); }
/** hard step at e, one pixel wide whatever the distance; w = least softness in units of x */
float celStep(float e, float x, float w){ w = max(fwidth(x) * 0.75, w); return smoothstep(e - w, e + w, x); }
/** the ramp: 0 shade · 0.5 half-tone, a narrow band · 1 light. x = the smaller of form light and cast shadow, so both draw ONE edge */
float celRamp(float x){ float w = max(fwidth(x) * 0.75, 0.018); return 0.5 * (smoothstep(0.32 - w, 0.32 + w, x) + smoothstep(0.50 - w, 0.50 + w, x)); }
/** form light for the ramp: the edge of light lies a little on the sunny side, where a painter puts it */
float celForm(float ndl){ return clamp(ndl * 1.25 + 0.17, 0.0, 1.0); }
/** the colour a surface has in the shade before the sky dyes it: a little more saturated */
vec3 celDeep(vec3 a){ float l = dot(a, vec3(0.2126, 0.7152, 0.0722)); return max(vec3(0.0), mix(vec3(l), a, 1.22)); }
vec3 celShade(vec3 albedo, float up){ return celWash(celDeep(albedo)) * mix(uCelLow, uCelShade, smoothstep(-0.45, 0.35, up)) + uCelAir * (0.25 + 0.75 * smoothstep(0.02, 0.16, dot(albedo, vec3(0.2126, 0.7152, 0.0722)))); }   // black stays black
/** lit = result of celRamp, up = world normal y */
vec3 celPaint(vec3 albedo, float lit, float up){
  vec3 c = mix(celShade(albedo, up), celWash(albedo) * uCelKey, lit); float h = 4.0 * lit * (1.0 - lit), l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(vec3(0.0), mix(vec3(l), c, 1.0 + 0.22 * h));                       // the half-tone is the most saturated part of the picture
}
/** all in one: albedo, world normal, sun visibility 0..1 */
vec3 celLight(vec3 albedo, vec3 n, float vis){ return celPaint(albedo, celRamp(min(celForm(dot(n, uCelDir)), vis)), n.y); }
/** one hard highlight; rough 0..1 sets its size and strength. v = from the surface toward the eye. Multiply by your own strength */
vec3 celGlint(vec3 n, vec3 v, float rough, float lit){
  float h = dot(n, normalize(uCelDir + v)), r = clamp(rough, 0.06, 1.0); r *= r;
  return uCelGlint * celStep(1.0 - 0.30 * r - 0.004, h, 0.0015) * smoothstep(0.62, 0.30, rough) * lit;
}
/** light that wraps the sunny side of a silhouette */
vec3 celRim(vec3 n, vec3 v, float amount, float vis){
  float f = 1.0 - max(dot(n, v), 0.0), side = smoothstep(-0.25, 0.25, dot(n, uCelDir));
  return uCelGlint * amount * 0.55 * celStep(0.68, f, 0.03) * side * (0.25 + 0.75 * vis);
}
/** what a polished thing mirrors: two tones with a drawn horizon and a slanted window pane */
vec3 celMirror(vec3 r){
  float h = r.y + 0.05 * sin(r.x * 5.0 + r.z * 3.0), up = celStep(0.02, h, 0.02);
  float s = r.x * 0.62 + r.z * 0.55 + r.y * 0.55, pane = celStep(0.78, s, 0.012) * (1.0 - 0.9 * (celStep(0.86, s, 0.008) - celStep(0.885, s, 0.008)));
  return mix(uCelGround, uCelSky * mix(1.0, 0.72, celStep(0.55, h, 0.03)), up) + uCelGlint * 0.30 * pane * up;
}
/** light of lamps in soft steps. e = summed irradiance; keeps the hue */
vec3 celBands(vec3 e){
  float l = max(e.r, max(e.g, e.b)); if (l < 0.004) return vec3(0.0);
  float f = 0.05 * smoothstep(0.02, 0.05, l) + 0.13 * smoothstep(0.12, 0.17, l) + 0.24 * smoothstep(0.36, 0.48, l) + 0.40 * smoothstep(0.95, 1.2, l) + 0.35 * smoothstep(2.4, 3.0, l);
  return e * (mix(l, f, 0.82) / l) / (1.0 + 0.10 * l);
}
/** value for the alpha channel of anything opaque: line strength 0..1 and view-space normal, read by the ink pass. 0 or 1 in alpha = never a line */
float celInk(float ink, vec3 viewNormal){ return ink < 0.01 ? 0.0 : (floor(min(ink, 1.0) * 6.99) + 0.04 + 0.92 * clamp(0.5 + 0.5 * dot(viewNormal, vec3(0.45, 0.89, 0.0)), 0.0, 1.0)) / 7.0 * 0.97; }
#endif
`;

const S = new THREE.Color(), H = new THREE.Color(), V = new THREE.Color(), B = new THREE.Color();
const lum = (c: THREE.Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
const unit = (c: THREE.Color): THREE.Color => c.multiplyScalar(1 / Math.max(1e-4, lum(c)));
const cl = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** From the atmosphere to the handful of colours the pictures are painted with. Everything is measured in displayed light, so any AtmoKey gives a legible picture. */
export function syncCel(a: AirState): void {
  const u = CEL_UNIFORMS, X = Math.max(0.05, a.exposure * EXPOSURE), n = a.night;
  // --- full light: the lamp plus the sky's fill, brightness squeezed into a painter's range. Night has its own ceiling, whatever the key says
  const ks = (a.sunFull * 0.85) / Math.PI, kf = a.skyI * 0.2; S.setRGB(a.sunColor.r * ks + a.skyMid.r * kf, a.sunColor.g * ks + a.skyMid.g * kf, a.sunColor.b * ks + a.skyMid.b * kf);
  const raw = Math.max(1e-3, lum(S) * a.exposure), high = cl((a.sunDir.y - 0.28) / 0.2, 0, 1) * (1 - n), pale = 0.24 + 0.34 * high; unit(S); S.r += (1 - S.r) * pale; S.g += (1 - S.g) * pale; S.b += (1 - S.b) * pale;
  { const lo = Math.min(S.r, S.g, S.b), hi = Math.max(S.r, S.g, S.b), w = Math.max(0, 0.42 * hi - lo) / (0.58 - lo + 0.42 * hi); S.r += (1 - S.r) * w; S.g += (1 - S.g) * w; S.b += (1 - S.b) * w; }   // no light so coloured that it paints everything in one hue
  unit(S);   // a high sun is white-yellow, only a low one may be amber
  // --- shade: hue of the sky, leaning to violet by day and to indigo at night; depth as a share of the light
  H.copy(a.skyTop).lerp(a.skyMid, 0.6); const sky = lum(H) * a.skyI; unit(H); unit(V.setRGB(0.80 - 0.12 * n, 0.70 + 0.14 * n, 1.55 + 0.2 * n)); H.lerp(V, 0.55); H.r += (1 - H.r) * 0.1; H.g += (1 - H.g) * 0.1; H.b += (1 - H.b) * 0.1; unit(H);
  const share = cl((sky * 0.62) / Math.max(0.05, lum(a.sunColor) * a.sunFull * 0.27 + sky * 0.3), 0.25 + 0.07 * n, 0.27 + 0.05 * high + 0.11 * n), T0 = Math.min(1.55 - 0.77 * n, 1.46 * Math.pow(raw / 1.05, 0.8)), D = Math.max(T0 * share, 0.205), T = D * 1.05 + (Math.max(T0, 0.44) - D * 1.05) * a.dip;
  u.uCelKey.value.copy(H).lerp(S, a.dip).multiplyScalar(T / X);   // while sun hands over to moon the light closes down to the shade, in strength and colour, so nobody sees it change places; the shade itself stays
  u.uCelShade.value.copy(H).multiplyScalar(D / X);
  unit(B.copy(a.bounce)); B.lerp(H, 0.6); u.uCelLow.value.copy(B).multiplyScalar((D * 0.80) / X);
  u.uCelAir.value.copy(H).multiplyScalar((D * 0.09) / X);
  // --- glints and mirrors
  u.uCelGlint.value.copy(S).lerp(V.setRGB(1, 1, 1), 0.35).multiplyScalar((T * 0.95) / X);
  unit(V.copy(a.skyMid).lerp(a.skyLow, 0.35)); V.r += (1 - V.r) * 0.3; V.g += (1 - V.g) * 0.3; V.b += (1 - V.b) * 0.3; u.uCelSky.value.copy(V).multiplyScalar(cl(T * 0.72, 0.2, 0.9) / X); u.uCelGround.value.copy(B).multiplyScalar((T * 0.26) / X);
  u.uCelDir.value.copy(a.sunDir);
}
