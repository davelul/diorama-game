/** One physically based "everything a toymaker owns" material: wood, felt, enamelled tin, brass, sulphur, porcelain, thread... selected per vertex. */
import * as THREE from 'three';
import { depthMaterialFor, patchMaterial, type Patch } from '@/render/patch';
import { Rng } from '@/core/rng';
import type { BoneTexture } from './rig';
import { atlasTexture } from './atlas';

let noise: THREE.Data3DTexture | null = null;
function noiseTex(): THREE.Data3DTexture {
  if (noise) return noise; const n = 32, d = new Uint8Array(n * n * n * 4), r = new Rng(77); for (let i = 0; i < d.length; i++) d[i] = Math.floor(r.next() * 256);
  noise = new THREE.Data3DTexture(d, n, n, n); noise.format = THREE.RGBAFormat; noise.type = THREE.UnsignedByteType; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.generateMipmaps = false; noise.unpackAlignment = 1; noise.needsUpdate = true; return noise;
}

export interface FigUniforms {
  tBones: { value: THREE.Texture }; uRow: { value: number };
  uPlayer: { value: THREE.Color };
  /** x hit flash 0..1, y ember 0..1, z glow multiplier, w thread twist */
  uFx: { value: THREE.Vector4 };
  /** dissolve/petrify etc: x = petrify (figurine) 0..1, y = shield shimmer, z = burn-soot, w = rim light */
  uFx2: { value: THREE.Vector4 };
}
export const figUniforms = (bt: BoneTexture, row = 0): FigUniforms => ({ tBones: { value: bt.tex }, uRow: { value: row }, uPlayer: { value: new THREE.Color('#c8452e') }, uFx: { value: new THREE.Vector4(0, 0, 1, 0) }, uFx2: { value: new THREE.Vector4() } });

export const BONE_GLSL = /* glsl */`
attribute vec3 color; attribute vec3 aTex; attribute vec2 aUv; attribute vec4 aMat; attribute vec4 aBone;
uniform highp sampler2D tBones; uniform float uRow;
varying float vCurv; varying vec3 vTex; varying vec2 vAtl; varying vec4 vMatl; varying vec3 vPaint;
mat4 figB(float b){ int r = gl_InstanceID + int(uRow + 0.5), c = int(b + 0.5) * 3; return transpose(mat4(texelFetch(tBones, ivec2(c, r), 0), texelFetch(tBones, ivec2(c + 1, r), 0), texelFetch(tBones, ivec2(c + 2, r), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 figM(){ mat4 m = figB(aBone.x); if (aBone.z > 0.002) { mat4 n = figB(aBone.y); m = mat4(mix(m[0], n[0], aBone.z), mix(m[1], n[1], aBone.z), mix(m[2], n[2], aBone.z), mix(m[3], n[3], aBone.z)); } return m; }
`;

const FRAG_PARS = /* glsl */`
varying float vCurv; varying vec3 vTex; varying vec2 vAtl; varying vec4 vMatl; varying vec3 vPaint;
uniform highp sampler3D tFigNoise; uniform sampler2D tFigAtlas; uniform vec3 uPlayer; uniform vec4 uFx; uniform vec4 uFx2;
float fg_gRough, fg_gMetal, fg_gCoat, fg_gCoatR, fg_gFuzz, fg_gAO, fg_gH; vec3 fg_gEmi, fg_gFuzzC; int fg_gM;
vec4 fg_n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(tFigNoise, (i + f + 0.5) / 32.0); }
float fg_fbm3(vec3 p){ return fg_n(p).x * 0.5 + fg_n(p * 2.03 + 7.1).y * 0.27 + fg_n(p * 4.1 + 3.7).z * 0.15 + fg_n(p * 8.3 + 1.3).w * 0.08; }
/* detail fade: 1 when the feature (size s) is larger than ~2 pixels */
float fg_f(float s, float fw){ return clamp(s / (fw * 2.2) - 0.35, 0.0, 1.0); }
/* wood: returns (ring, fibre, fleck) */
vec3 fg_woodF(vec3 p, float fw){
  vec2 q = p.xz + vec2(0.23, 0.11) + (fg_n(p * vec3(5.0, 1.6, 5.0)).xy - 0.5) * 0.07; float r = length(q) * 34.0 + fg_n(p * vec3(9.0, 2.0, 9.0) + 4.0).z * 0.9;
  float k = fract(r), ring = smoothstep(0.0, 0.75, k) * (1.0 - smoothstep(0.86, 1.0, k));
  float fib = fg_n(p * vec3(110.0, 7.0, 110.0)).x * 0.6 + fg_n(p * vec3(230.0, 16.0, 230.0)).y * 0.4;
  float fl = smoothstep(0.74, 0.92, fg_n(p * vec3(95.0, 13.0, 95.0) + 9.0).z);
  return vec3(mix(0.45, ring, fg_f(0.02, fw)), mix(0.5, fib, fg_f(0.007, fw)), fl * fg_f(0.008, fw));
}
float fg_weaveH(vec3 p, float s){ vec2 q = vec2(p.x + p.z * 0.8, p.y) * s; vec2 c = floor(q); float o = mod(c.x + c.y, 2.0); vec2 f = fract(q) - 0.5; float a = 1.0 - abs(f.x) * 2.0, b = 1.0 - abs(f.y) * 2.0; return o > 0.5 ? sqrt(max(a, 0.0)) : sqrt(max(b, 0.0)); }
/* relief in figure units */
float figHeight(int m, vec3 p, float fw){
  if (m == 0 || m == 1 || m == 8 || m == 20) { vec3 w = fg_woodF(p, fw); float s = m == 1 ? 0.5 : 1.0; return (w.y * 0.0022 + w.x * 0.0010 - w.z * 0.0016) * s + (fg_n(p * 23.0).x) * 0.0020; }
  if (m == 2) return ((fg_n(p * vec3(120.0, 90.0, 110.0)).x + fg_n(p * vec3(230.0, 290.0, 210.0)).y * 0.8) * 0.0030 * fg_f(0.008, fw)) + fg_n(p * 24.0).z * 0.0052;
  if (m == 3 || m == 4) return fg_n(p * 30.0).x * 0.0022 + fg_n(p * 130.0).y * 0.0006 * fg_f(0.007, fw) + exp(-p.z * p.z * 60000.0) * 0.0026 * fg_f(0.007, fw);
  if (m == 5) return fg_n(p * 46.0).x * 0.0014 + fg_n(p * vec3(300.0, 30.0, 300.0)).y * 0.0003 * fg_f(0.004, fw);
  if (m == 6) return (fg_n(p * 90.0).x + fg_n(p * 170.0).y * 0.6) * 0.0022 * fg_f(0.01, fw) + fg_n(p * 25.0).z * 0.004;
  if (m == 7) return (fg_n(p * 105.0).x * 0.9 + fg_n(p * 210.0).y * 0.6) * 0.0072 * fg_f(0.008, fw) + fg_n(p * 28.0).z * 0.007;
  if (m == 9) return fg_n(p * 130.0).x * 0.0007 * fg_f(0.008, fw) + fg_n(p * 18.0).y * 0.003;
  if (m == 10) return fg_n(p * 14.0).x * 0.0016;
  if (m == 11) return fg_weaveH(p, 105.0) * 0.0034 * fg_f(0.0095, fw) + fg_n(p * 20.0).y * 0.007;
  if (m == 12) { float t = p.y * 52.0 + fg_n(p * vec3(6.0, 9.0, 6.0)).x * 0.7; return sqrt(max(0.0, 1.0 - pow(abs(fract(t) * 2.0 - 1.0), 2.0))) * 0.0052 * fg_f(0.019, fw) + fg_n(vec3(p.x * 40.0 + p.y * 60.0, p.y * 52.0, p.z * 40.0)).y * 0.0018 * fg_f(0.02, fw); }
  if (m == 17) return (fg_n(p * vec3(20.0, 60.0, 20.0)).x + fg_fbm3(p * vec3(14.0, 30.0, 14.0))) * 0.004;
  if (m == 18) return (fg_n(p * 70.0).x + fg_n(p * 150.0).y * 0.6) * 0.010 * fg_f(0.011, fw);
  if (m == 19) return (fg_n(p * 150.0).x) * 0.0030 * fg_f(0.007, fw) + fg_n(p * 24.0).z * 0.004;
  return 0.0;
}
const vec3 fg_BIRCH = vec3(0.735, 0.520, 0.310), fg_BIRCH2 = vec3(0.560, 0.345, 0.175);
void figSurface(vec3 paint, float curv, float fw){
  vec3 p = vTex; vec3 c = paint; fg_gM = int(mod(vMatl.x + 0.5, 64.0)); int m = fg_gM; float wear = vMatl.y; fg_gAO = clamp(vMatl.w, 0.0, 1.0); fg_gRough = 0.6; fg_gMetal = 0.0; fg_gCoat = 0.0; fg_gCoatR = 0.25; fg_gFuzz = 0.0; fg_gFuzzC = vec3(1.0); fg_gEmi = vec3(0.0);
  if (vMatl.x > 63.5) c = paint * uPlayer;
  vec4 lo = fg_n(p * 9.0), md = fg_n(p * 38.0); float cav = 1.0 - fg_gAO;
  if (m == 0 || m == 8 || m == 20) {
    vec3 w = fg_woodF(p, fw); vec3 a = c, b = c * (m == 20 ? vec3(0.50, 0.42, 0.36) : vec3(0.78, 0.66, 0.52)); c = mix(a, b, w.x * (m == 8 ? 0.55 : 0.62)); c *= 0.86 + 0.26 * w.y; c = mix(c, c * vec3(0.52, 0.38, 0.28), w.z * 0.55);
    c *= 0.90 + 0.22 * lo.x; c = mix(c, c * vec3(0.60, 0.45, 0.33), smoothstep(0.25, 0.9, cav) * 0.6);
    float ed = smoothstep(38.0, 120.0, curv); c = mix(c, c * 1.16, ed * 0.6);
    fg_gRough = 0.50 + 0.22 * w.y + 0.08 * md.x; fg_gCoat = m == 8 ? 0.0 : 0.22; fg_gCoatR = 0.42; if (m == 8) fg_gRough += 0.12;
  } else if (m == 1) {
    vec3 w = fg_woodF(p, fw); float br = fg_n(p * vec3(60.0, 5.0, 60.0) + 3.0).x; vec3 wd = mix(fg_BIRCH, fg_BIRCH2, w.x * 0.6) * (0.85 + 0.3 * w.y);
    c *= 0.80 + 0.26 * br + 0.16 * lo.y; c *= mix(1.0, 0.70 + 0.45 * w.y, 0.55); c = mix(c, c * wd * 1.9, 0.30);
    float ed = smoothstep(22.0, 95.0, curv + (md.x - 0.5) * 46.0 + (lo.z - 0.5) * 26.0) * wear * 1.35; float rub = smoothstep(0.74, 0.84, lo.x * 0.55 + md.y * 0.45 + wear * 0.08) * wear * 0.6; float r = clamp(max(ed, rub), 0.0, 1.0) * (1.0 - smoothstep(0.35, 0.8, cav));
    c = mix(c, wd, r); c = mix(c, c * 0.5, smoothstep(0.3, 0.95, cav) * 0.65); fg_gRough = mix(0.50, 0.62, r) + 0.12 * br; fg_gCoat = mix(0.30, 0.10, r); fg_gCoatR = 0.36;
  } else if (m == 2) {
    vec4 f1 = fg_n(p * vec3(70.0, 84.0, 75.0)), f2 = fg_n(p * vec3(190.0, 230.0, 170.0)); float k = f1.x * 0.6 + f2.y * 0.4; c *= 0.72 + 0.50 * mix(0.55, k, fg_f(0.012, fw)); c = mix(c, c * vec3(1.35, 1.22, 0.82), smoothstep(0.62, 0.85, f1.z) * 0.45); c *= 0.88 + 0.24 * lo.x; c *= 1.0 - 0.4 * smoothstep(0.3, 1.0, cav);
    fg_gRough = 1.0; fg_gFuzz = 0.75; fg_gFuzzC = mix(c, vec3(dot(c, vec3(0.33))), 0.25) * 2.6 + 0.03;
  } else if (m == 3) {
    c *= 0.90 + 0.16 * lo.y + 0.08 * md.y; float seam = exp(-p.z * p.z * 45000.0); float n = md.x * 0.55 + lo.w * 0.45 + seam * 0.22 * wear, chip = smoothstep(0.70, 0.735, n * 0.62 + smoothstep(18.0, 110.0, curv) * 0.42 + wear * 0.16) ; chip *= step(0.02, wear); float rimc = smoothstep(0.655, 0.70, n * 0.62 + smoothstep(18.0, 110.0, curv) * 0.42 + wear * 0.16) * (1.0 - chip) * step(0.02, wear);
    c = mix(c, c * 0.40, rimc * 0.6); c = mix(c, vec3(0.62, 0.61, 0.58) * (0.8 + 0.3 * md.z), chip); c = mix(c, c * 0.45, smoothstep(0.35, 1.0, cav) * 0.6);
    fg_gMetal = chip; fg_gRough = mix(0.40, 0.36, chip) + 0.08 * md.w; fg_gCoat = (1.0 - chip) * 0.85; fg_gCoatR = 0.16 + 0.10 * lo.x;
  } else if (m == 4) {
    c *= 0.78 + 0.34 * lo.x; float d = smoothstep(0.2, 0.85, cav + (md.x - 0.5) * 0.35); c = mix(c, c * vec3(0.36, 0.36, 0.38), d); fg_gMetal = mix(1.0, 0.65, d); fg_gRough = 0.34 + 0.16 * md.y + d * 0.25;
  } else if (m == 5) {
    float d = smoothstep(0.15, 0.8, cav + (md.x - 0.45) * 0.5); c = mix(c, c * vec3(0.42, 0.33, 0.24), d); c *= 0.88 + 0.2 * lo.z; fg_gMetal = mix(1.0, 0.7, d); fg_gRough = 0.24 + 0.12 * md.y + d * 0.3;
  } else if (m == 6) {
    float ed = smoothstep(30.0, 110.0, curv + (md.x - 0.5) * 60.0); c *= 0.78 + 0.4 * lo.x; c = mix(c, c * 1.8 + 0.02, ed * wear); c = mix(c, c * 0.45, smoothstep(0.3, 0.9, cav) * 0.6); fg_gRough = 0.52 + 0.18 * md.y; fg_gCoat = 0.25; fg_gCoatR = 0.4;
  } else if (m == 7) {
    vec4 g1 = fg_n(p * 105.0), g2 = fg_n(p * 210.0); float g = g1.x * 0.6 + g2.y * 0.4; c *= 0.55 + 0.85 * mix(0.5, g, fg_f(0.01, fw)); c = mix(c, c * 1.5 + vec3(0.05, 0.02, 0.012), smoothstep(0.66, 0.85, g1.z) * fg_f(0.009, fw));
    float ch = smoothstep(0.30, 0.85, uFx2.z + (lo.x - 0.5) * 0.5); c = mix(c, vec3(0.035, 0.026, 0.024) * (0.7 + g), ch); fg_gRough = 0.88 - 0.25 * smoothstep(0.8, 0.95, g2.w);
    float e = uFx.y * step(0.3, wear); if (e > 0.0) { float y = p.y + (fg_n(p * 13.0 + vec3(0.0, -uTime * 0.7, 0.0)).x - 0.5) * 0.16 + (fg_n(p * 33.0 + vec3(0.0, -uTime * 1.1, 0.0)).y - 0.5) * 0.07; float hot = smoothstep(0.66 - 0.34 * e, 0.74 - 0.10 * e, y); float gr = 0.35 + 0.65 * smoothstep(0.35, 0.8, g1.y * 0.6 + g2.x * 0.4); fg_gEmi = (vec3(2.6, 0.42, 0.045) * hot * gr + vec3(1.5, 0.85, 0.22) * hot * hot * smoothstep(0.5, 1.2, e) * gr) * (0.25 + e); c = mix(c, c * vec3(0.35, 0.22, 0.2), hot * 0.6); }
  } else if (m == 9) {
    c *= 0.92 + 0.12 * md.x + 0.06 * lo.x; fg_gRough = 0.86;
  } else if (m == 10) {
    c *= 0.965 + 0.05 * lo.x; vec4 k = fg_n(p * 21.0); float cr = 1.0 - smoothstep(0.0, 0.035, abs(k.x - 0.5)); c = mix(c, c * vec3(0.80, 0.72, 0.62), cr * 0.28 * fg_f(0.01, fw)); c = mix(c, c * vec3(0.72, 0.50, 0.42), smoothstep(0.25, 0.95, cav) * 0.5); fg_gRough = 0.36; fg_gCoat = 1.0; fg_gCoatR = 0.07;
  } else if (m == 11) {
    float w = fg_weaveH(p, 105.0); c *= mix(0.90, 0.62 + 0.42 * w, fg_f(0.0095, fw)); c *= 0.86 + 0.26 * fg_n(p * vec3(8.0, 90.0, 8.0)).x; c *= 1.0 - 0.45 * smoothstep(0.3, 1.0, cav); fg_gRough = 0.95; fg_gFuzz = 0.35; fg_gFuzzC = c * 2.0;
  } else if (m == 12) {
    float t = p.y * 52.0 + fg_n(p * vec3(6.0, 9.0, 6.0)).x * 0.7; float s = sqrt(max(0.0, 1.0 - pow(abs(fract(t) * 2.0 - 1.0), 2.0))); c *= mix(0.80, 0.42 + 0.66 * s, fg_f(0.019, fw)) * (0.86 + 0.28 * fg_n(vec3(floor(t) * 3.7, 1.0, 2.0)).x); float pl = fg_n(vec3(p.x * 60.0 + p.y * 90.0, p.y * 60.0, p.z * 60.0)).x; c *= 0.85 + 0.3 * pl; fg_gRough = 0.62; fg_gFuzz = 0.5; fg_gFuzzC = c * 2.2; fg_gCoat = 0.12; fg_gCoatR = 0.5;
  } else if (m == 13) { fg_gMetal = 1.0; fg_gRough = 0.17 + 0.12 * md.x; }
  else if (m == 14) { fg_gEmi = c * uFx.z; c *= 0.2; fg_gRough = 0.6; }
  else if (m == 15) { fg_gRough = 0.22; fg_gCoat = 1.0; fg_gCoatR = 0.03; }
  else if (m == 17) { float n = fg_fbm3(p * vec3(14.0, 30.0, 14.0)); float l = smoothstep(0.60, 0.66, fg_n(p * vec3(16.0, 85.0, 16.0)).x) ; c *= 0.86 + 0.25 * n; c = mix(c, vec3(0.055, 0.042, 0.035), l * 0.85); c = mix(c, vec3(0.50, 0.30, 0.17), smoothstep(0.62, 0.75, n) * 0.7); fg_gRough = 0.72; }
  else if (m == 18) { float k = fg_n(p * 80.0).x; c *= 0.65 + 0.55 * k; c *= 1.0 - 0.45 * cav; fg_gRough = 1.0; fg_gFuzz = 0.9; fg_gFuzzC = c * 1.6; }
  else if (m == 19) { c *= 0.80 + 0.35 * fg_n(p * 60.0).x; c *= 1.0 - 0.5 * cav; fg_gRough = 0.9; fg_gFuzz = 1.6; fg_gFuzzC = c * 2.6 + 0.02; }
  else if (m == 21) { c *= 0.8 + 0.4 * fg_n(p * vec3(30.0, 8.0, 30.0)).x; fg_gRough = 0.32; fg_gCoat = 0.6; fg_gCoatR = 0.2; }
  else { c *= 0.9 + 0.2 * md.x; fg_gRough = 0.75; }
  /* painted decals */
  if (vMatl.z > -0.5 && vAtl.x > 0.004 && vAtl.x < 0.996 && vAtl.y > 0.004 && vAtl.y < 0.996) {
    float ci = floor(vMatl.z + 0.5); vec2 cell = vec2(mod(ci, 4.0), 3.0 - floor(ci / 4.0)); vec4 t = texture2D(tFigAtlas, (cell + vAtl) * 0.25);
    float a = t.a; if (m == 1 || m == 0) a *= 0.94 - 0.30 * smoothstep(0.55, 0.9, md.y * 0.6 + lo.x * 0.4); if (m == 5) { fg_gMetal *= 1.0 - a * 0.7; fg_gRough = mix(fg_gRough, 0.6, a); }
    c = mix(c, t.rgb * (0.9 + 0.14 * md.x), a); if (m != 5) { fg_gRough = mix(fg_gRough, fg_gRough * 0.85, a); fg_gMetal *= 1.0 - a; fg_gFuzz *= 1.0 - a; }
  }
  fg_gH = 0.0; fg_diffuseOut = c;
}
`.replace('vec3 fg_gEmi, fg_gFuzzC;', 'vec3 fg_gEmi, fg_gFuzzC, fg_diffuseOut;');

/** The figure patch. Uniform objects are per figure; code (and program) is shared by everyone. */
export function figurePatch(u: FigUniforms): Patch {
  return {
    key: 'figure10', uniforms: { ...u, tFigNoise: { value: noiseTex() }, tFigAtlas: { value: atlasTexture() } } as unknown as Record<string, THREE.IUniform>,
    vertexPars: BONE_GLSL,
    vertexNormal: `objectNormal = mat3(figM()) * objectNormal;`,
    vertexPos: `transformed = (figM() * vec4(transformed, 1.0)).xyz; vTex = aTex; vAtl = aUv; vMatl = aMat; vPaint = color; vCurv = aBone.w;`,
    fragPars: FRAG_PARS,
    fragColor: /* glsl */`
      float curv = vCurv;
      float fw = max(length(dFdx(vTex)), length(dFdy(vTex)));
      curv *= clamp(1.6 - fw * 60.0, 0.0, 1.0);
      figSurface(vPaint, curv, fw); diffuseColor.rgb = fg_diffuseOut;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))) * vec3(1.0, 0.93, 0.82) * 0.8, uFx2.x * 0.55);`,
    fragRough: `roughnessFactor = clamp(fg_gRough, 0.05, 1.0); metalnessFactor = fg_gMetal;`,
    fragNormal: /* glsl */`
      float fw = max(length(dFdx(vTex)), length(dFdy(vTex))); vec3 sx = dFdx(vTex), sy = dFdy(vTex);
      float h0 = figHeight(fg_gM, vTex, fw), hx = figHeight(fg_gM, vTex + sx, fw) - h0, hy = figHeight(fg_gM, vTex + sy, fw) - h0;
      vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1) * faceDirection;
      vec3 g = sign(det) * (hx * r1 + hy * r2); vec3 nb = abs(det) * normal - g; float nl = length(nb); if (nl > 1e-12) normal = normalize(mix(normal, nb / nl, clamp(1.35 - fw * 30.0, 0.0, 1.0)));`,
    fragEmissive: `totalEmissiveRadiance += fg_gEmi + mix(uPlayer, vec3(1.0, 0.93, 0.85), 0.75) * uFx.x * 1.1;`,
    fragPhys: `material.clearcoat = fg_gCoat; material.clearcoatRoughness = clamp(fg_gCoatR, 0.04, 1.0);`,
    fragLight: /* glsl */`
      reflectedLight.indirectDiffuse *= fg_gAO; reflectedLight.indirectSpecular *= fg_gAO * fg_gAO; reflectedLight.directDiffuse *= mix(1.0, fg_gAO, 0.45); reflectedLight.directSpecular *= mix(0.35, 1.0, fg_gAO);
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= fg_gAO;
      #endif
      if (fg_gFuzz > 0.0) { float nv = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); vec3 E = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02)); reflectedLight.indirectDiffuse += E * fg_gFuzzC * pow(nv, 2.6) * fg_gFuzz * 0.6; }`,
    fragOut: /* glsl */`
      { float nv = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); float up = 0.5 + 0.5 * vWNrm.y; outgoingLight += (uSkyMid * 0.10 + uPlayer * 0.02) * pow(nv, 3.0) * up * fg_gAO; if (uFx2.w > 0.0) { float back = smoothstep(-0.15, 0.75, dot(normal, vec3(-0.40, 0.80, -0.44))), rl = smoothstep(0.20, 0.85, nv) * back; outgoingLight += ((diffuseColor.rgb + 0.10) * mix(uPlayer, vec3(1.0, 0.90, 0.74), 0.75) * 0.85 * rl + diffuseColor.rgb * (0.16 + 0.10 * back)) * uFx2.w * mix(1.0, fg_gAO, 0.6); } if (uFx2.y > 0.001) outgoingLight += vec3(0.35, 0.75, 1.0) * uFx2.y * pow(nv, 2.0) * (0.6 + 0.4 * sin(vWPos.y * 22.0 - uTime * 5.0)); }`,
  };
}
export function figureMaterial(u: FigUniforms): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.2 }); m.vertexColors = false; m.name = 'figure';
  patchMaterial(m, figurePatch(u)); return m;
}
export const figureDepth = (m: THREE.Material): THREE.MeshDepthMaterial => depthMaterialFor(m);
