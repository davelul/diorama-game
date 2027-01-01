/**
 * The one material of all figures: flat colours, painted details, a drawn face. What a vertex is made of is chosen by number (M in builder.ts); light, ink and rim come from render/surface.ts.
 * Per vertex: color · aUv · aMat (kind + 64 if in the player's colour, `along`, pattern + 32 × colour of the pattern, painted occlusion) · aBone (bone, bone, weight, line strength) · aBone2 (a second pair, for cloth between two chains)
 */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import type { BoneTexture } from './rig';
import { FACE_GLSL, faceUniforms, type FaceStyle, type FaceUniforms } from './face';

export interface FigUniforms extends FaceUniforms {
  tBones: { value: THREE.Texture }; uRow: { value: number };
  uPlayer: { value: THREE.Color };
  /** x flash 0..1 (white frame), y ember 0..1.25, z glow multiplier, w how much brighter than its surroundings it stays in the shade (share of full light) */
  uFx: { value: THREE.Vector4 };
  /** xyz: figure space, how far the trailing side is smeared (dash); w: how far it is drawn in front of what hides it, units */
  uSmear: { value: THREE.Vector4 };
  /** 1 = without its porcelain: everything but the gold is flat blue light */ uBare: { value: number };
}
export const figUniforms = (bt: BoneTexture, row = 0, face?: { id: string; style: FaceStyle }): FigUniforms => ({ tBones: { value: bt.tex }, uRow: { value: row }, uPlayer: { value: new THREE.Color('#c8452e') }, uFx: { value: new THREE.Vector4(0, 0, 1, 0) }, uSmear: { value: new THREE.Vector4() }, uBare: { value: 0 }, ...faceUniforms(face?.id, face?.style) });

/** `mat4 figM(int row)`: the skin matrix of this vertex. Needs aBone, aBone2, tBones. */
export const SKIN_GLSL = /* glsl */`
attribute vec4 aBone; attribute vec4 aBone2; uniform highp sampler2D tBones;
mat4 figB(int r, float b){ int c = int(b + 0.5) * 3; return transpose(mat4(texelFetch(tBones, ivec2(c, r), 0), texelFetch(tBones, ivec2(c + 1, r), 0), texelFetch(tBones, ivec2(c + 2, r), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 figL(mat4 a, mat4 b, float w){ return mat4(mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w), mix(a[3], b[3], w)); }
mat4 figM(int r){ mat4 m = figB(r, aBone.x); if (aBone.z > 0.002) m = figL(m, figB(r, aBone.y), aBone.z); if (aBone2.w > 0.002) { mat4 n = figB(r, aBone2.x); if (aBone2.z > 0.002) n = figL(n, figB(r, aBone2.y), aBone2.z); m = figL(m, n, aBone2.w); } return m; }
`;
/** speed lines made of the figure itself: cloth and tails on the trailing side are drawn out backwards in a few broad tongues. Head, hands, boots and weapon keep their shape (aBone2.w < 0 says how stiff a vertex is) */
export const SMEAR_GLSL = /* glsl */`
vec3 figSmear(vec3 p){
  if (dot(uSmear.xyz, uSmear.xyz) < 1e-4) return p;
  vec3 d = normalize(uSmear.xyz); vec2 e = vec2(-d.z, d.x); float b = smoothstep(-0.02, 0.34, dot(p - vec3(0.0, 0.8, 0.0), d)), free = aBone2.w < 0.0 ? 1.0 + aBone2.w : abs(aBone.x - 3.0) < 0.5 ? aBone2.w : 1.0;
  float k = 0.5 + 0.5 * cos(6.2832 * (p.y * 2.3 + dot(p.xz, e) * 1.1 + 0.15));
  return p + uSmear.xyz * b * free * (0.10 + 0.90 * k * k) * mix(0.44, 0.80, smoothstep(0.95, 1.25, p.y));
}
`;
const VERT_PARS = /* glsl */`
attribute vec3 color; attribute vec2 aUv; attribute vec4 aMat;
uniform float uRow; uniform vec4 uSmear;
varying vec2 vAtl; varying vec4 vMatl; varying vec3 vPaint; varying float vLine;
${SKIN_GLSL}
${SMEAR_GLSL}`;

/** Second colours of patterns, and the patterns */
export const PAL = { ink: 0, cream: 1, gold: 2, red: 3, navy: 4, moss: 5, plum: 6, orange: 7, sky: 8, rose: 9, brown: 10, white: 11, blue: 12, teal: 13, silver: 14, steel: 15, ember: 16, leaf: 17, frost: 18, violet: 19, night: 20 } as const;
export const PAT = { none: 0, hem: 1, zigzag: 2, bark: 3, tape: 4, stripes: 5, sun: 6, leaf: 7, label: 8, patch: 9, dots: 10, stitch: 11, wood: 12, /** porcelain that was broken and mended with gold */ crack: 13, /** the same with a painted edge all round (uv = the whole piece) */ rim: 14, /** contour lines, a dotted route */ map: 15, /** a page of handwriting */ script: 16, /** blue on white: scallops, dots and a double line */ china: 17,
  /** steel that was split and mended with gold: one branching line, glows with the ember (uv = the whole piece) */ mend: 18, /** cracks in something charred with fire inside, glows with the ember */ ember: 19, /** scattered four-pointed stars, silver thread */ stars: 20, /** a row of runes along u, between v = 0.1 and 0.9; they light up with the glow */ runes: 21,
  /** a woven border at the hem: two lines and lozenges */ weave: 22, /** short strokes of fur, tips toward v = 0 */ fur: 23, /** rows of feathers, tips toward v = 1 */ feather: 24, /** scales */ scale: 25, /** a broad trim along the hem and a thin line above it */ trim: 26, /** rivets along both edges */ rivets: 27 } as const;
export const PAL_HEX = ['#2b2028', '#f7ead0', '#eab54a', '#c8362f', '#27396b', '#3c8a52', '#5a2c58', '#f08a2c', '#7cc6e8', '#ee8f9c', '#7a4a2c', '#ffffff', '#3f76dc', '#1f9c9a', '#dbe6ff', '#7f8db0', '#ff6a1f', '#4f9a3c', '#a8e4ff', '#8a5ae6', '#1c2348'];
const PALS = PAL_HEX.map((c) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`; });

const FRAG_PARS = /* glsl */`
varying vec2 vAtl; varying vec4 vMatl; varying vec3 vPaint; varying float vLine;
uniform vec3 uPlayer; uniform vec4 uFx; uniform float uBare;
const vec3 FG_PAL[${PALS.length}] = vec3[](${PALS.join(', ')});
float fg_rough = 1.0, fg_metal = 0.0; vec3 fg_emi = vec3(0.0);
${FACE_GLSL}
float fg_st(float e, float x){ float w = max(fwidth(x) * 0.75, 1e-4); return smoothstep(e - w, e + w, x); }
/* line of half width h around 0, never thinner than a pixel: it fades instead */
float fg_ln(float x, float h){ float w = max(fwidth(x), 1e-5), k = min(1.0, h / w * 1.4); h = max(h, w * 0.7); return (1.0 - smoothstep(h - w * 0.5, h + w * 0.5, abs(x))) * k; }
float fg_h(float n){ return fract(sin(n * 91.7) * 43758.5453); }
/* Saga in pieces: the seams stay gold, all the rest is light in her own blue, deep enough for snow and bright enough for the night */
vec3 fg_bare(vec3 c){ float gold = smoothstep(0.24, 0.36, (c.g - c.b) / max(c.r, 0.02)) * step(c.b, c.r), y = dot(c, vec3(0.2126, 0.7152, 0.0722)); vec3 b = mix(vec3(0.020, 0.060, 0.36), vec3(0.10, 0.36, 1.00), smoothstep(0.10, 0.48, y)); b = mix(b, vec3(0.26, 0.60, 1.00), smoothstep(0.70, 0.90, y)); b = mix(b, vec3(1.00, 0.60, 0.12), gold); fg_emi += b * 0.55; fg_metal = 0.0; fg_rough = 1.0; return b * 0.55; }
vec3 fg_deep(vec3 c){ return celDeep(c) * vec3(0.66, 0.60, 0.70); }
/* the seams of something mended: borders between scattered cells, about every other one left out */
float fg_crack(vec2 u){ vec2 n = floor(u), f = fract(u), a = vec2(0.0), ia = vec2(0.0); float d = 9.0, e = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), c = n + g, r = g + vec2(fg_h(c.x + c.y * 17.0), fg_h(c.x * 7.0 + c.y * 3.0 + 5.0)) * 0.86 + 0.07 - f; float q = dot(r, r); if (q < d) { d = q; a = r; ia = c; } }
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), c = n + g, r = g + vec2(fg_h(c.x + c.y * 17.0), fg_h(c.x * 7.0 + c.y * 3.0 + 5.0)) * 0.86 + 0.07 - f, k = r - a; if (dot(k, k) > 1e-4) { float q = dot(0.5 * (a + r), normalize(k)); if (q < e) { e = q; vec2 s = c + ia; id = fg_h(s.x * 1.7 + s.y * 5.3); } } }
  return fg_ln(e, 0.034 + 0.020 * id) * step(0.42, id); }
/* an old map: above zero is water */
float fg_land(vec2 u){ vec2 q = u * 3.0; return 0.6 * (sin(q.x * 1.5 + 0.9 * sin(q.y * 1.3 + 0.4)) + sin(q.y * 1.3 + 1.2 * sin(q.x * 0.9 + 1.0))) - 0.18 + 0.10 * sin(q.x * 5.3 + 2.0 * sin(q.y * 4.1)); }
/* painted details in the second colour: 0..1 */
float fg_pat(int p, vec2 u){
  if (p == 1) return fg_ln(u.y - 0.16, 0.055);
  if (p == 2) { float z = abs(fract(u.x * 14.0) - 0.5) * 2.0; return max(fg_ln(u.y - 0.07, 0.022), (1.0 - fg_st(0.0, u.y - 0.12 - 0.17 * z)) * step(0.12, u.y)); }
  if (p == 3) { vec2 c = vec2(u.x * 5.0, u.y * 9.0), i = floor(c); float a = fg_h(i.x + i.y * 17.0), b = fg_h(i.x * 3.0 + i.y * 7.0 + 2.0); vec2 q = fract(c) - vec2(0.5 + (b - 0.5) * 0.4, 0.5); float d = max(abs(q.x) - 0.10 - 0.28 * a, abs(q.y) - 0.10 - 0.05 * b); return (1.0 - fg_st(0.0, d)) * step(0.32, a) * clamp(1.6 - fwidth(c.y) * 2.2, 0.0, 1.0); }
  if (p == 4) { float t = u.y * 16.0, k = abs(fract(t) - 0.5), l = mod(floor(t), 4.0) < 0.5 ? 0.62 : 0.34; return fg_st(0.38, k) * step(u.x, l) * clamp(1.5 - fwidth(t) * 1.6, 0.0, 1.0); }
  if (p == 5) return fg_st(0.25, abs(fract(u.y * 5.0) - 0.5));
  if (p == 6) { vec2 q = u * 2.0 - 1.0; float r = length(q), a = atan(q.x, q.y), s = 0.62 + 0.26 * cos(a * 8.0); return max(1.0 - fg_st(s, r), 0.0) - (1.0 - fg_st(0.30, r)) * 0.9 + (1.0 - fg_st(0.19, r)) * 0.9; }
  if (p == 7) { float x = abs(u.x - 0.5) * 2.0, v = u.y; return max(fg_ln(x, 0.035 * (1.0 - v * 0.6)), fg_ln(fract((v - x * 0.34) * 4.0) - 0.5, 0.07) * step(0.10, x) * step(x, 0.72) * step(v, 0.92)); }
  if (p == 8) { vec2 q = u * 2.0 - 1.0; float e = max(abs(q.x), abs(q.y)), fr = fg_ln(e - 0.80, 0.045); vec2 f = q * vec2(1.0, 0.86) + vec2(0.0, 0.14); float w = 0.46 * sqrt(max(0.0, 1.0 - f.y * f.y * 1.7)) * (f.y > 0.0 ? 1.0 - f.y * 1.15 : 1.0), o = 1.0 - fg_st(0.0, abs(f.x + 0.10 * sin(f.y * 5.0) * step(0.0, f.y)) - w); vec2 g = f + vec2(0.0, 0.16); float i = 1.0 - fg_st(0.17, length(g * vec2(1.25, 0.9))); return max(fr, o - i); }
  if (p == 9) { vec2 q = abs(u * 2.0 - 1.0); float e = max(q.x, q.y); return fg_ln(e - 0.80, 0.05) * fg_st(0.42, fract((q.x < q.y ? u.x : u.y) * 7.0)); }
  if (p == 10) { vec2 q = fract(u * vec2(6.0, 5.0) + vec2(0.5 * mod(floor(u.y * 5.0), 2.0), 0.0)) - 0.5; return 1.0 - fg_st(0.20, length(q)); }
  if (p == 11) return fg_ln(u.y - 0.12, 0.028) * fg_st(0.36, fract(u.x * 26.0));
  if (p == 12) { float x = u.x * 3.0 + 0.22 * sin(u.y * 7.0); return fg_ln(fract(x) - 0.5, 0.05) * fg_st(0.18, abs(fract(u.y * 1.3 + floor(x) * 0.37) - 0.5)) * 0.8; }
  if (p == 13) return fg_crack(u);
  if (p == 14) { vec2 q = abs(u * 2.0 - 1.0); return max(fg_st(0.86, max(q.x, q.y)), fg_crack(u * vec2(1.7, 2.1) + 3.0)); }
  if (p == 15) { float h = fg_land(u), w = clamp(1.6 - fwidth(h) * 3.0, 0.0, 1.0), y = u.y * 3.0 - 1.35 - 0.45 * sin(u.x * 6.3); return max(max(fg_ln(h, 0.045), fg_ln(h - 0.16, 0.020) * 0.5) * w, fg_ln(y, 0.050) * fg_st(0.30, abs(fract(u.x * 9.6) - 0.5) * 1.2) * step(h, -0.1) * w); }
  if (p == 16) { float l = u.y * 6.0, i = floor(l), y = fract(l) - 0.5, x = u.x * 64.0 + i * 11.3, k = clamp(1.7 - fwidth(x) * 0.42, 0.0, 1.0), w = step(0.14, fg_h(floor(x / 11.0) + i * 3.0)) * step(0.9, mod(x, 11.0)) * step(fract(u.x), 0.95 - 0.40 * step(3.5, mod(i, 5.0))); return mix(0.50 * (1.0 - fg_st(0.11, abs(y))), fg_ln(y - 0.085 * sin(x * 1.7) - 0.060 * sin(x * 2.9 + i) - 0.10 * step(0.80, fg_h(floor(x / 3.7) + i)) * abs(sin(x * 0.85)), 0.055), k) * w; }
  if (p == 17) { float x = fract(u.x * 9.0) - 0.5, y = u.y; float s = fg_ln(length(vec2(x * 1.25, (y - 0.30) * 2.4)) - 0.46, 0.060) * step(0.30, y), d = 1.0 - fg_st(0.115, length(vec2(x, (y - 0.42) * 2.2))); return max(max(s, d), max(fg_ln(y - 0.16, 0.026), max(fg_ln(y - 0.24, 0.012), fg_ln(y - 0.80, 0.030)))); }
  return 0.0;
}
float fg_tri(float x){ return abs(fract(x) - 0.5) * 2.0 - 0.5; }
/* the second sheet of patterns: cloth, steel and magic of Skyhearth */
float fg_pat2(int p, vec2 u){
  if (p == 18) { float m = 0.47 + 0.17 * fg_tri(u.y * 1.55 + 0.15) + 0.05 * fg_tri(u.y * 5.1), a = fg_ln(u.x - m, 0.026 - 0.012 * abs(u.y - 0.5)), r = u.x - 0.47; float b = fg_ln(u.y - 0.60 - r * 0.85 - 0.05 * fg_tri(u.x * 4.3), 0.020 * (1.0 - r)) * step(0.0, u.x - m), c = fg_ln(u.y - 0.36 - r * 0.70 + 0.04 * fg_tri(u.x * 5.1), 0.018 * (1.0 + r)) * step(u.x, m); return max(a, max(b, c)); }
  if (p == 19) return fg_crack(u);
  if (p == 20) { vec2 c = u * vec2(1.0, 1.0), i = floor(c), f = fract(c) - 0.5; float h = fg_h(i.x + i.y * 17.0), k = fg_h(i.x * 3.0 + i.y * 7.0 + 2.0); f -= (vec2(h, k) - 0.5) * 0.44; float r = 0.16 + 0.16 * fg_h(h * 9.0 + k); return (1.0 - fg_st(r, pow(sqrt(abs(f.x)) + sqrt(abs(f.y)), 2.0))) * step(0.34, fg_h(i.x * 5.0 + i.y * 11.0 + 1.0)) * clamp(1.8 - fwidth(c.x) * 2.5, 0.0, 1.0); }
  if (p == 21) { float x = fract(u.x) - 0.5, i = floor(u.x), y = (u.y - 0.5) / 0.40, a = fg_h(i + 3.0), b = fg_h(i * 5.0 + 1.0), s = a < 0.5 ? 1.0 : -1.0, in_ = step(abs(y), 1.0); float l = fg_ln(x + 0.13 * s, 0.050), d = fg_ln(y - (a * 1.1 - 0.35) - (x * s + 0.13) * -2.4, 0.16) * step(-0.13, x * s) * step(x * s, 0.20), e = fg_ln(y - (b * 1.1 - 0.75) - (x * s + 0.13) * (b < 0.5 ? 2.4 : -2.4), 0.16) * step(-0.13, x * s) * step(x * s, 0.20); return max(l, max(d, e)) * in_ * clamp(1.7 - fwidth(u.x) * 2.6, 0.0, 1.0); }
  if (p == 22) { float x = abs(fract(u.x * 12.0) - 0.5) * 2.0, y = (u.y - 0.27) / 0.13; return max(max(fg_ln(u.y - 0.07, 0.026), fg_ln(u.y - 0.47, 0.018)), (1.0 - fg_st(0.72, x + abs(y))) - (1.0 - fg_st(0.30, x + abs(y))) * 0.9); }
  if (p == 23) { vec2 c = vec2(u.x * 9.0, u.y * 5.0); float i = floor(c.x), o = fg_h(i * 1.7); c.y += o; float j = floor(c.y), t = fract(c.y), q = abs(fract(c.x) - 0.5); return (1.0 - fg_st(0.0, q - 0.26 * t * (1.0 - t * t))) * step(0.35, fg_h(i + j * 13.0)) * clamp(1.7 - fwidth(c.x) * 2.0, 0.0, 1.0); }
  if (p == 24 || p == 25) { vec2 c = p == 24 ? vec2(u.x * 6.0, u.y * 4.0) : vec2(u.x * 7.0, u.y * 7.0); float j = floor(c.y); c.x += 0.5 * mod(j, 2.0); vec2 f = vec2(fract(c.x) - 0.5, fract(c.y)); float tip = p == 24 ? pow(max(0.0, 1.0 - pow(abs(f.x) * 2.0, 2.6)), 0.8) : sqrt(max(0.0, 1.0 - pow(abs(f.x) * 2.0, 2.0))); return max(fg_ln(f.y - tip, 0.060), p == 24 ? fg_ln(f.x, 0.022) * step(f.y, tip) : 0.0) * clamp(1.6 - fwidth(c.x) * 2.0, 0.0, 1.0); }
  if (p == 26) return max(1.0 - fg_st(0.11, u.y), fg_ln(u.y - 0.19, 0.018));
  if (p == 27) { vec2 q = vec2(fract(u.x * 9.0) - 0.5, (abs(u.y - 0.5) - 0.38) * 3.0); return (1.0 - fg_st(0.17, length(q))) * clamp(1.6 - fwidth(u.x * 9.0) * 2.0, 0.0, 1.0); }
  return 0.0;
}
/* folds of cloth, as an anime painter puts them: a few long wedges of shade that open toward the hem. n around the figure, y = 0 at the hem */
float fg_folds(float n, vec2 u){ float x = u.x * n, i = floor(x), h = fg_h(i * 1.3 + 2.0), k = fract(x) - 0.5 - (h - 0.5) * 0.36, l = 0.42 + 0.50 * fg_h(i * 2.7 + n), w = 0.26 * pow(max(0.0, 1.0 - u.y / l), 1.25); return (1.0 - fg_st(0.0, max(k - w * (0.45 + 0.4 * h), -k - w * 0.55))) * step(u.y, l); }
/* under cold light (moon, rain, neon) skin keeps most of its own warmth: a hero must not look ill */
vec3 fg_warm(vec3 c){ vec3 k = uCelKey / max(dot(uCelKey, vec3(0.2126, 0.7152, 0.0722)), 1e-3); return c * mix(vec3(1.0), clamp(1.0 / max(k, vec3(1e-3)), 0.72, 1.55), 0.72 * smoothstep(0.08, 0.50, k.b - k.r)); }
vec3 fg_surface(){
  vec3 c = vPaint; int m = int(mod(vMatl.x + 0.5, 64.0)); if (vMatl.x > 63.5) c *= uPlayer; float oc = 1.0 - clamp(vMatl.w, 0.0, 1.0); vec2 u = vAtl; float pt = floor(vMatl.z + 0.5); int p = int(mod(pt, 32.0));
  if (p == 15) { c = mix(c, vec3(0.36, 0.62, 0.72), fg_st(0.0, fg_land(u)) * 0.70); vec2 f = abs(fract(u * 1.5 + 0.25) - 0.5); c = mix(c, c * 0.80, max(fg_ln(f.x, 0.010), fg_ln(f.y, 0.010))); }
  float fo = floor(pt / 1024.0); pt -= fo * 1024.0; p = int(mod(pt, 32.0)); if (fo > 0.5) c = mix(c, fg_deep(c), 0.62 * fg_folds(mod(fo, 16.0), vec2(u.x, fo > 15.5 ? 1.0 - u.y : u.y)));
  if (p > 17) { float w = fg_pat2(p, u); vec3 k = FG_PAL[int(pt / 32.0)]; if (p == 23 || p == 24 || p == 25) k = mix(k, fg_deep(c), pt < 32.0 ? 1.0 : 0.0); c = mix(c, k, w); if (p == 18 || p == 19) fg_emi += (p == 18 ? vec3(1.0, 0.70, 0.24) : vec3(1.0, 0.36, 0.06)) * w * ((p == 18 ? 0.12 : 0.45) + uFx.y * 1.4); if (p == 21) fg_emi += k * w * max(0.0, uFx.z * 0.55); }
  else if (p > 0) { float w = fg_pat(p, u); c = mix(c, FG_PAL[int(pt / 32.0)], w); if (p == 13 || p == 14) fg_emi += vec3(1.0, 0.70, 0.24) * w * (0.10 + uFx.y * 1.6); } // gold seams shine when the ember says so
  if (m == 4 || m == 5 || m == 13) { fg_metal = 1.0; fg_rough = m == 13 ? 0.20 : 0.26; }
  else if (m == 3 || m == 10 || m == 15 || m == 21) fg_rough = m == 15 ? 0.10 : 0.24;
  else if (m == 6) fg_rough = 0.40;
  else if (m == 12) { float t = u.y * vMatl.y, k = clamp(1.8 - fwidth(t) * 2.4, 0.0, 1.0), f = fract(t + 0.12 * sin(u.x * 6.2832)); c = mix(c, fg_deep(c), (1.0 - fg_st(0.26, f)) * k * 0.9); c = mix(c, c * 1.18 + 0.04, fg_st(0.52, f) * (1.0 - fg_st(0.74, f)) * k * 0.7); }
  else if (m == 14) { float k = clamp(vMatl.y, 0.0, 1.0); fg_emi = c * uFx.z * vMatl.y; c *= mix(0.9, 0.25, k); gInk *= 1.0 - smoothstep(0.2, 0.6, k); } // along = how much of it is light
  else if (m == 25) { fg_rough = 0.08; fg_emi = c * c * (0.16 + 0.34 * uFx.z); c = mix(c, vec3(1.0), 0.55 * fg_st(0.0, 0.055 - abs(u.x + u.y * 0.35 - 0.62))); } // crystal: light inside, one hard streak
  else if (m == 23) c = fg_face(c, u);
  else if (m == 24 || m == 7) { // hair: x across the lock, y height on the head (1 = crown), along = root to tip + which kind of light the lock carries
    float x = u.x, y = u.y, id = floor(vMatl.y + 0.002), t = max(0.0, vMatl.y - id), f = clamp(1.7 - fwidth(x) * 2.2, 0.0, 1.0);
    float st = fg_ln(x - 0.40 + 0.20 * t, 0.065 * (1.0 - t)); vec3 c0 = c; c = mix(c, fg_deep(c), min(st, 1.0) * f * 0.75 * smoothstep(0.02, 0.20, t));
    // the band: below it is one calm arc round the head, above it a lock here and there runs up into a long soft point
    float pt = max(0.0, 1.0 - abs(x + 0.10) * 1.25), up = 0.582 + 0.034 * (1.0 - 0.45 * x * x) + (id > 1.5 ? 0.135 * pt * sqrt(pt) : 0.0), h = id > 0.5 && y < 1.2 ? fg_st(0.572, y) * (1.0 - fg_st(up, y)) * (1.0 - 0.55 * smoothstep(0.605, 0.72, y)) : 0.0;
    vec3 q = sqrt(max(c0, vec3(0.0))); float lum = dot(c0, vec3(0.2126, 0.7152, 0.0722)); q = min(vec3(1.0), q * vec3(1.16, 1.12, 1.07) + vec3(0.20, 0.175, 0.145)); // its own colour, lighter and a little warmer
    if (m == 24) c = mix(c, q * q, h * mix(0.50, 0.92, smoothstep(0.035, 0.13, lum)));
    else { // flame: the tips of this hair are fire, and the fire grows with the ember
      float k = uFx.y, a = fg_st(1.02 - 0.42 * min(k, 1.3), t + 0.07 * cos(x * 7.0)), b = fg_st(1.10 - 0.36 * min(k, 1.3), t - 0.10 * x * x); vec3 hot = mix(vec3(1.0, 0.30, 0.045), vec3(1.0, 0.80, 0.24), b);
      c = mix(c, vec3(1.0, 0.56, 0.36), h * 0.60); c = mix(c, hot, a); fg_emi += hot * a * (0.35 + 0.75 * k);
    }
  }
  // what lies in a fold, under the hood or the hat is painted a tone deeper
  if (m != 14) c = mix(c, fg_deep(c), fg_st(0.42, oc) * 0.55);
  if (m == 22 || m == 23) c = fg_warm(c);
  return c;
}
`;

/** The figure patch. Uniform objects are per figure; code (and program) is shared by everyone. */
export function figurePatch(u: FigUniforms): Patch {
  return {
    key: 'figure32', uniforms: u as unknown as Record<string, THREE.IUniform>,
    vertexPars: VERT_PARS,
    vertexNormal: `objectNormal = mat3(figM(gl_InstanceID + int(uRow + 0.5))) * objectNormal;`,
    vertexPos: `transformed = figSmear((figM(gl_InstanceID + int(uRow + 0.5)) * vec4(transformed, 1.0)).xyz); vAtl = aUv; vMatl = aMat; vPaint = color; vLine = aBone.w;`,
    vertexShadow: `if (uSmear.w > 0.01) { vec4 q_ = projectionMatrix * (mvPosition + vec4(0.0, 0.0, uSmear.w, 0.0)); gl_Position.z = q_.z / q_.w * gl_Position.w; }`,
    fragPars: FRAG_PARS,
    fragColor: `gInk = vLine; diffuseColor.rgb = fg_surface(); if (uBare > 0.5) diffuseColor.rgb = fg_bare(diffuseColor.rgb); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.97, 0.92), uFx.x);`,
    fragRough: `roughnessFactor = fg_rough; metalnessFactor = fg_metal;`,
    fragLight: `if (uFx.w > 0.0) reflectedLight.indirectDiffuse += celDeep(diffuseColor.rgb) * uCelKey * uFx.w * (1.0 - gLit) * (1.0 - fg_metal);
#if NUM_POINT_LIGHTS > 0
{ // a lantern right above a head: never much brighter than full light, and the colours stay their own (warm light on pale blue would be white)
  vec3 l = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02)); float m = max(l.r, max(l.g, l.b)), c = max(0.95, max(uCelKey.r, max(uCelKey.g, uCelKey.b))), o = max(0.0, m - c);
  float p = clamp(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.0, 1.0);   // pale paint has no room above daylight
  if (o > 0.0) { vec3 k = mix(l, vec3(m), (0.5 + 0.45 * p) * o / (o + 0.35)) * ((c + (1.0 - p) * o / (1.0 + o * 4.0)) / m) / max(l, vec3(1e-3)); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }
}
#endif
`,
    fragEmissive: `totalEmissiveRadiance += fg_emi + vec3(1.0, 0.97, 0.92) * uFx.x * 0.35;`,
  };
}
export function figureMaterial(u: FigUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.name = 'figure'; m.userData.ink = 1; m.userData.rim = 1; m.userData.noWet = true;
  patchMaterial(m, figurePatch(u)); return m;
}
export const figureDepth = (m: THREE.Material): THREE.MeshDepthMaterial => depthMaterialFor(m);
