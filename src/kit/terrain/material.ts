/**
 * The painted ground: flat texture-array layers that meet in a drawn edge (the topmost wins, its border follows the lobes in the recipe's height), one projection per pixel,
 * analytic road and plot pads, tone patches in clear steps. No normal maps and one texture fetch per layer present: light comes from the calm normal of the land field.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { landBank, noiseTex } from './bank';
import { layerRecipe, type LayerName } from './layers';

export interface LayerOpts { tex: LayerName; /** multiply the painted colours */ tint?: THREE.ColorRepresentation; /** replace the mean colour, keeping the detail */ color?: THREE.ColorRepresentation; /** texture tile scale multiplier (2 = twice as large) */ scale?: number; /** relief of the drawing (only rocks and strata still read it) */ bump?: number; /** roughness offset */ rough?: number; /** emissive in the deep cracks (lava seams) */ glow?: THREE.ColorRepresentation }
export const MAX_LAYERS = 8;
/** layers with a clear direction must not be scrambled by the anti-tiling */
const DIRECTIONAL: LayerName[] = ['cobble', 'paver', 'tilled', 'wood', 'sand', 'coralSand', 'sandstone', 'sandstoneTop', 'rock', 'rockTop', 'basalt', 'ice', 'moss', 'coral', 'clay', 'barkBirch', 'barkOak', 'barkPalm', 'barkPine', 'barkSmooth'];

/** Shared by terrain, slab, rocks: sampling helpers for the land bank. */
export const BANK_PARS = /* glsl */`
#ifndef LAND_BANK
#define LAND_BANK
uniform sampler2DArray tLandA, tLandB; uniform sampler2D tLandNoise;
vec2 lb_h2(float n){ return fract(sin(vec2(n, n+1.0))*vec2(43758.5453, 22578.1459)); }
/** anti-tiled fetch of both maps; at = 0 disables */
void lb_fetch(float slot, vec2 uv, vec2 dx, vec2 dy, float at, out vec4 A, out vec4 B){
  #ifdef LAND_ANTITILE
  if (at > 0.5){ float k = textureGrad(tLandNoise, uv*0.11, dx*0.11, dy*0.11).r*7.0; float i = floor(k), f = k - i; vec2 oa = lb_h2(i*3.7), ob = lb_h2(i*3.7+3.7);
    if (f < 0.35){ A = textureGrad(tLandA, vec3(uv+oa, slot), dx, dy); B = textureGrad(tLandB, vec3(uv+oa, slot), dx, dy); }
    else if (f > 0.65){ A = textureGrad(tLandA, vec3(uv+ob, slot), dx, dy); B = textureGrad(tLandB, vec3(uv+ob, slot), dx, dy); }
    else { vec4 A0 = textureGrad(tLandA, vec3(uv+oa, slot), dx, dy), A1 = textureGrad(tLandA, vec3(uv+ob, slot), dx, dy); float w = smoothstep(0.35, 0.65, f + 0.25*(A1.a-A0.a)); A = mix(A0, A1, w); B = mix(textureGrad(tLandB, vec3(uv+oa, slot), dx, dy), textureGrad(tLandB, vec3(uv+ob, slot), dx, dy), w); }
    return; }
  #endif
  A = textureGrad(tLandA, vec3(uv, slot), dx, dy); B = textureGrad(tLandB, vec3(uv, slot), dx, dy); }
/** world-space surface sample at p with screen derivatives px,py (take them outside of any branch): c = linear albedo, h, dn = normal perturbation, r, ao */
void lb_surf(float slot, float inv, vec3 p, vec3 px, vec3 py, vec3 n, float tri, float at, out vec3 c, out float h, out vec3 dn, out float r, out float ao){ vec4 A, B; vec3 w = vec3(0.0, 1.0, 0.0);
  if (tri > 0.5){ w = abs(n); w = pow(w, vec3(5.0)); w /= w.x+w.y+w.z; w = max(w - 0.06, 0.0); w /= w.x+w.y+w.z; }
  c = vec3(0.0); h = 0.0; dn = vec3(0.0); r = 0.0; ao = 0.0;
  if (w.y > 0.0){ lb_fetch(slot, p.xz*inv, px.xz*inv, py.xz*inv, at, A, B); vec2 t = B.xy*2.0-1.0; c += w.y*A.rgb*A.rgb; h += w.y*A.a; dn += w.y*vec3(t.x, 0.0, t.y); r += w.y*B.b; ao += w.y*B.a; }
  if (w.x > 0.0){ lb_fetch(slot, p.zy*inv + 0.37, px.zy*inv, py.zy*inv, at, A, B); vec2 t = B.xy*2.0-1.0; c += w.x*A.rgb*A.rgb; h += w.x*A.a; dn += w.x*vec3(0.0, t.y, t.x); r += w.x*B.b; ao += w.x*B.a; }
  if (w.z > 0.0){ lb_fetch(slot, p.xy*inv + 0.71, px.xy*inv, py.xy*inv, at, A, B); vec2 t = B.xy*2.0-1.0; c += w.z*A.rgb*A.rgb; h += w.z*A.a; dn += w.z*vec3(t.x, t.y, 0.0); r += w.z*B.b; ao += w.z*B.a; } }
/** flat paint at p: one fetch from the side that faces us most. rgb linear, a = lobes/cracks. top = slot for ground lying flat; sides >= 0.5 = walls are painted too */
vec4 lb_flat(float slot, float top, float inv, vec3 p, vec3 px, vec3 py, vec3 n, float sides, vec2 off){
  vec3 w = abs(n); vec4 A; if (sides < 0.5 || w.y > 0.70) A = textureGrad(tLandA, vec3(p.xz*inv + off, top), px.xz*inv, py.xz*inv);
  else if (w.x > w.z) A = textureGrad(tLandA, vec3(p.zy*inv + 0.37, slot), px.zy*inv, py.zy*inv); else A = textureGrad(tLandA, vec3(p.xy*inv + 0.71, slot), px.xy*inv, py.xy*inv);
  A.rgb *= A.rgb; return A; }
vec3 lb_mean(float slot){ vec3 m = textureLod(tLandA, vec3(0.5, 0.5, slot), 12.0).rgb; return m*m; }
#endif
`;
export const bankUniforms = (engine: Engine): Record<string, THREE.IUniform> => { const b = landBank(engine); return { tLandA: b.uA, tLandB: b.uB, tLandNoise: { value: noiseTex() } }; };

export interface TerrainUniforms { [k: string]: THREE.IUniform }
export interface TerrainMatInput {
  layers: LayerOpts[]; road: LayerOpts & { rut: number; soft: number; wobble: number; aligned: boolean; strip: number; on: boolean }; plot: LayerOpts & { on: boolean };
  splat0: THREE.Texture; splat1: THREE.Texture; field: THREE.Texture; extra: THREE.Texture; rect: THREE.Vector4;
  macro: { a: THREE.Color; b: THREE.Color; amount: number };
}
/** the shade that plants and things lay on the ground and on the feet of the grass */
export const DEEP_GLSL = /* glsl */`
#ifndef LAND_DEEP
#define LAND_DEEP
/** the painter's second tone for what lies in the shade of plants and things, k 0..1: deeper, richer, a trace cooler */
vec3 landDeep(vec3 c, float k){ float m = max(c.r, max(c.g, c.b)); return c*mix(vec3(1.0), mix(vec3(1.0), c/max(m, 1e-3), 0.45)*vec3(0.52, 0.50, 0.58), k); }
#endif
`;
/** tone patches shared by everything that lies on the ground: three clear steps with a soft edge */
export const MACRO_GLSL = /* glsl */`
#ifndef LAND_MACRO
#define LAND_MACRO
uniform vec3 uMacroA, uMacroB; uniform float uMacroK;
vec3 landMacro(sampler2D nt, vec2 p){ float a = textureLod(nt, p*0.0125, 0.0).r, b = textureLod(nt, p*0.045+0.31, 0.0).g; float m = a*0.65 + b*0.5 - 0.08; m = 0.5*(smoothstep(0.38, 0.42, m) + smoothstep(0.56, 0.60, m)); return mix(vec3(1.0), mix(uMacroA, uMacroB, m), uMacroK); }
#endif
`;
const HSL = { h: 0, s: 0, l: 0 };
/** Pigment for the ground from a level's colour. Pale, greyish or dark choices are lifted into the painted range; what is already clear and light passes unchanged. */
export function pigment(v: THREE.ColorRepresentation): THREE.Color {
  const c = new THREE.Color(v); c.getHSL(HSL, THREE.SRGBColorSpace); const dull = 1 - Math.min(1, Math.max(0, (HSL.s - 0.3) / 0.25)), dark = 1 - Math.min(1, Math.max(0, (HSL.l - 0.42) / 0.24));
  return HSL.s < 0.04 ? c : c.setHSL(HSL.h, Math.min(1, HSL.s * (1 + 0.10 * dull)), HSL.l + (1 - HSL.l) * 0.05 * dark, THREE.SRGBColorSpace);
}
/** a tint turns the hue; it is not meant to darken nor to burn: its loss of light is given back and its strength kept to two thirds */
export function dye(v: THREE.ColorRepresentation): THREE.Color { const c = new THREE.Color(v), m = Math.max(c.r, c.g, c.b, 1e-3); return c.multiplyScalar(1 / m).lerp(new THREE.Color(1, 1, 1), 0.35).multiplyScalar(Math.pow(m, 0.4)); }

/** GLSL that finds the paint at vWPos: sets `gdC` (linear albedo), `ldN` (calm world normal), `gdGlow` (light in the cracks), `gdH`. Used by the material and by the map the grass reads. */
function groundGlsl(I: TerrainMatInput, glowI: number): { pars: string; main: string } {
  const N = I.layers.length, green = I.layers.findIndex((l) => ['grass', 'moss', 'dryGrass', 'jungle'].includes(l.tex)), w = (i: number): string => (i < 4 ? `s0.${'rgba'[i]}` : `s1.${'rgba'[i - 4]}`);
  const pars = /* glsl */`${BANK_PARS}${MACRO_GLSL}${DEEP_GLSL}
      uniform sampler2D tSplat0, tSplat1, tField, tExtra; uniform vec4 uRect; uniform vec4 uLayL[${N + 2}], uLayT[${N + 2}], uLayX[${N + 2}]; uniform vec4 uRoad;
      vec3 gdC, ldN, gdB; float gdH, gdGlow, gdO; vec2 gdM, gdL; vec3 gdC2; float gdPx;
      vec4 gdLay(int i, vec3 p, vec3 px, vec3 py, vec3 n, vec2 off){ vec4 A = lb_flat(uLayL[i].x, uLayL[i].w, uLayL[i].y, p, px, py, n, uLayL[i].z, off*uLayX[i].w); A.rgb = uLayT[i].a > 0.5 ? A.rgb*uLayT[i].rgb/max(lb_mean(uLayL[i].z > 0.5 ? uLayL[i].x : uLayL[i].w), vec3(0.01)) : A.rgb*uLayT[i].rgb; return A; }
      /** keep the two highest coats: gdM = scores, gdL = how high they lie */
      void gdPut(float s, vec3 c, float lift, float h){ if (s > gdM.x){ gdM.y = gdM.x; gdL.y = gdL.x; gdC2 = gdC; gdM.x = s; gdL.x = lift; gdC = c; gdH = h; } else if (s > gdM.y){ gdM.y = s; gdL.y = lift; gdC2 = c; } }`;
  const main = /* glsl */`
      vec2 fuv = (vWPos.xz - uRect.xy)/uRect.zw; vec4 fld = texture2D(tField, fuv), ex = texture2D(tExtra, fuv); ldN = normalize(vec3(fld.z, sqrt(max(0.02, 1.0-dot(fld.zw, fld.zw))), fld.w));
      vec4 nz = texture2D(tLandNoise, vWPos.xz*0.075), nz2 = texture2D(tLandNoise, vWPos.xz*0.031 + 0.17); vec4 s0 = texture2D(tSplat0, fuv), s1 = ${N > 4 ? 'texture2D(tSplat1, fuv)' : 'vec4(0.0)'};
      vec3 dpx = dFdx(vWPos), dpy = dFdy(vWPos), drx = dFdx(vRoad.xzy), dry = dFdy(vRoad.xzy); gdPx = max(length(dpx), length(dpy)); float wr = 0.0, wp = 0.0, wall = 0.0; vec2 off = lb_h2(floor(nz2.b*4.0)*3.7);
      ${I.road.on ? /* glsl */`float rd = fld.x + (nz2.g-0.5)*uRoad.z*0.8, al = abs(vRoad.x); wr = smoothstep(uRoad.y*1.3, -uRoad.y*1.3, rd);` : ''}
      ${I.plot.on ? 'wp = smoothstep(0.36, -0.06, fld.y + (nz.g-0.5)*0.25)*(1.0-wr*0.4);' : ''}
      float wk = (1.0-wr)*(1.0-wp); gdM = vec2(-1.0); gdL = vec2(0.0); gdC = gdC2 = vec3(0.0); gdH = 0.5; gdGlow = 0.0; float gls = -1.0;
      ${Array.from({ length: N }, (_, i) => `{ float w = ${w(i)}*wk; if (w > 0.012){ vec4 q = gdLay(${i}, vWPos, dpx, dpy, ldN, off); float s = w*1.7 + (q.a-0.5)*min(w*6.0, 1.0)*uLayX[${i}].y + 0.4*min(w*6.0, 1.0); gdPut(s, q.rgb, uLayX[${i}].x, q.a);${i === glowI ? ' gls = s;' : ''} } }`).join('\n')}
      ${glowI >= 0 ? 'if (gls >= gdM.x) gdGlow = smoothstep(0.24, 0.05, gdH);' : ''} float nat = 1.0;
      ${I.road.on ? /* glsl */`if (wr > 0.012){ vec4 q = gdLay(${N}, ${I.road.aligned ? /* bowed: a straight stroke from side to side looks like a joint between slabs */ 'vec3(vRoad.x, vWPos.y, vRoad.y + 0.30*vRoad.x*vRoad.x), drx, dry, vec3(0.0, 1.0, 0.0)' : 'vWPos, dpx, dpy, ldN'}, off);
        // two wheel tracks, drawn with a brush that lifts now and then
        float brk = texture2D(tLandNoise, vec2(vRoad.y*0.021, 0.5 + 0.11*sign(vRoad.x))).g, wid = (0.05 + 0.20*smoothstep(0.34, 0.62, brk))*uRoad.x; float tr = abs(al - 0.74 - (nz2.r-0.5)*0.30); if (max(abs(dFdx(vRoad.x)), abs(dFdy(vRoad.x))) > gdPx*1.5) wid = 0.0; /* where two roads meet, the middle jumps */ q.rgb *= mix(vec3(1.0), vec3(0.89, 0.86, 0.83), smoothstep(wid, wid - 0.02 - gdPx, tr)*step(0.02, wid)*min(1.0, uRoad.x*2.0));
        float s = wr*1.7 + (q.a-0.5)*0.35 + 0.4; gdPut(s, q.rgb, ${lift(I.road.tex)}, q.a); if (s >= gdM.x){ nat = 0.0; wall = smoothstep(-0.42, -0.42 + 0.03 + gdPx, rd); } }${green >= 0 && I.road.strip > 0 ? /* what the wheels leave standing between them: single sods of grass, each a drawn lens, with bare road between them. Never whatever happens to lie under the road */ `
        vec4 sod = texture2D(tLandNoise, vec2(vRoad.y*0.083, 0.83)); float sw = uRoad.w*(0.45 + 1.4*sod.g)*smoothstep(0.50, 0.62, sod.r)*smoothstep(0.36, 0.52, nz2.r), tongue = sw*smoothstep(0.05, 0.08, sw) - abs(vRoad.x + (nz.r-0.5)*0.5 + (sod.b-0.5)*0.4) - 0.03; if (max(abs(dFdx(vRoad.x)), abs(dFdy(vRoad.x))) > gdPx*1.5) tongue = -1.0; if (wr > 0.5 && tongue > -0.2){ vec4 q = gdLay(${green}, vWPos, dpx, dpy, ldN, off); float s = 2.1 + tongue*6.0 + (q.a-0.5)*1.7; gdPut(s, q.rgb, uLayX[${green}].x, q.a); if (s >= gdM.x){ nat = 1.0; wall = 0.0; } }` : ''}` : ''}
      ${I.plot.on ? /* glsl */`if (wp > 0.012){ vec4 q = gdLay(${N + 1}, vWPos, dpx, dpy, ldN, off); float s = wp*1.7 + (q.a-0.5)*0.35 + 0.4; gdPut(s, q.rgb, ${lift(I.plot.tex)}, q.a); if (s >= gdM.x){ nat = 0.0; wall = smoothstep(-0.22, -0.19 + gdPx, fld.y); } }` : ''}
      // the drawn edge: one clean step, a cool shade where something higher overhangs, a light lip on the higher one
      float D = gdM.x - gdM.y, fw = clamp(gdPx*3.0, 0.012, 0.25), up = gdL.x - gdL.y; vec3 top = gdC;
      if (gdM.y > 0.0){ float k = smoothstep(0.17 + fw, 0.17, D); top *= up < -0.08 ? mix(vec3(1.0), vec3(0.76, 0.76, 0.84), k) : up > 0.08 ? mix(vec3(1.0), vec3(1.10, 1.08, 1.0), smoothstep(0.10 + fw, 0.10, D)) : vec3(1.0); gdC2 *= up > 0.08 ? vec3(0.76, 0.76, 0.84) : vec3(1.0); }
      top *= mix(vec3(1.0), vec3(0.93, 0.90, 0.88), wall*(1.0-nat));
      gdC = gdM.y > 0.0 ? mix(0.5*(top + gdC2), top, smoothstep(0.0, fw, D)) : top;
      // painted tone patches, ridges picked out light, hollows and the feet of things cool
      vec3 mac = landMacro(tLandNoise, vWPos.xz); gdC *= mix(vec3(1.0), mac, 0.20 + 0.40*nat); float ed = 0.012 + gdPx*0.012;
      // wide patches of bluer and of yellower green
      float gn = nat*clamp((gdC.g - max(gdC.r, gdC.b))*14.0, 0.0, 1.0), lob = (nz.b-0.5)*0.10 + (gdH-0.5)*0.12, hp = texture2D(tLandNoise, vWPos.zx*0.023 + 0.61).g + lob; gdC *= mix(vec3(1.0), vec3(0.84, 0.95, 1.14), gn*smoothstep(0.44 + ed, 0.44 - ed, hp)); gdC *= mix(vec3(1.0), vec3(1.12, 1.02, 1.00), gn*smoothstep(0.58 - ed, 0.58 + ed, hp));
      float ol = texture2D(tLandNoise, vWPos.zx*0.029 + 0.41).r - lob; gdC *= mix(vec3(1.0), vec3(1.00, 0.90, 0.86), gn*smoothstep(0.60 - ed, 0.60 + ed, ol)); gdC = mix(gdC, vec3(dot(gdC, vec3(0.25, 0.65, 0.10))), 0.12*gn);
      float cv = ex.g*2.0-1.0 + (gdH-0.5)*0.10; gdC *= mix(vec3(1.0), vec3(1.12, 1.11, 1.06), nat*smoothstep(0.30, 0.36, cv)); gdC *= mix(vec3(1.0), vec3(0.88, 0.90, 0.96), nat*smoothstep(-0.30, -0.36, cv));
      // where things stand and plants grow close the ground lies in their shade: drawn tones with a lobed rim, deeper and richer, never grey. gdB = the paint without it, gdO = how much of it (for the feet of the grass)
      float ft = ex.b*mix(0.88, 1.0, smoothstep(0.25, 0.75, ex.r)) + (gdH-0.5)*0.10, fe = 0.02 + gdPx*0.5, sh = 0.55*(1.0 - smoothstep(0.74 - fe, 0.74 + fe, ft)) + 0.45*(1.0 - smoothstep(0.46, 0.56, ft));
      float cv2 = ex.a + (gdH-0.5)*0.22*step(0.01, ex.a), co = 0.24*smoothstep(0.15, 0.20 + gdPx, cv2) + 0.24*smoothstep(0.34, 0.40 + gdPx, cv2) + 0.52*smoothstep(0.62, 0.74 + gdPx, cv2);
      { float mx = max(gdC.r, max(gdC.g, gdC.b)); gdC += 0.10*mx*(1.0 - smoothstep(vec3(0.0), vec3(0.30*mx), gdC)); } /* never a burning colour: some of every pigment in every paint */
      gdB = gdC; gdO = max(sh, co); gdC = landDeep(gdC, gdO);`;
  return { pars, main };
}
const lift = (t: LayerName): string => layerRecipe(t).lift.toFixed(2);

export interface GroundPaint { mat: THREE.MeshStandardMaterial; /** draws the paint alone, seen from above, onto a map that covers `rect` (square roots of linear colour; alpha = how much it lies in the shade of what stands there, see landDeep) */ bake: THREE.ShaderMaterial }
export function terrainMaterial(engine: Engine, I: TerrainMatInput): GroundPaint {
  const bank = landBank(engine); const all: LayerOpts[] = [...I.layers, I.road, I.plot]; const N = I.layers.length; const L: THREE.Vector4[] = [], T: THREE.Vector4[] = [], X: THREE.Vector4[] = [];
  for (const l of all) { const r = layerRecipe(l.tex), slot = bank.layer(l.tex), c = l.color ? pigment(l.color) : dye(l.tint ?? '#ffffff'); L.push(new THREE.Vector4(slot, 1 / (r.size * Math.max(0.55, l.scale ?? 1)), r.tri, r.top ? bank.layer(r.top as LayerName) : slot)); T.push(new THREE.Vector4(c.r, c.g, c.b, l.color ? 1 : 0)); X.push(new THREE.Vector4(r.lift, r.lobe, 0, DIRECTIONAL.includes(l.tex) ? 0 : 1)); }
  const glowI = I.layers.findIndex((l) => l.glow), glow = new THREE.Color(glowI >= 0 ? I.layers[glowI].glow! : '#000'), src = groundGlsl(I, glowI);
  const uniforms: Record<string, THREE.IUniform> = { tLandA: bank.uA, tLandB: bank.uB, tLandNoise: { value: noiseTex() }, tSplat0: { value: I.splat0 }, tSplat1: { value: I.splat1 }, tField: { value: I.field }, tExtra: { value: I.extra }, uRect: { value: I.rect }, uLayL: { value: L }, uLayT: { value: T }, uLayX: { value: X },
    uRoad: { value: new THREE.Vector4(I.road.rut, I.road.soft, I.road.wobble, I.road.strip) }, uMacroA: { value: I.macro.a }, uMacroB: { value: I.macro.b }, uMacroK: { value: I.macro.amount }, uGlow: { value: glow } };
  const patch: Patch = {
    key: `ground:${N}:${I.road.on ? 1 : 0}${I.road.aligned ? 1 : 0}:${I.plot.on ? 1 : 0}:${glowI}:${I.road.strip > 0 ? I.layers.findIndex((l) => ['grass', 'moss', 'dryGrass', 'jungle'].includes(l.tex)) : -1}:${lift(I.road.tex)}:${lift(I.plot.tex)}`, uniforms,
    vertexPars: 'attribute vec3 aRoad; varying vec3 vRoad;', vertexPos: 'vRoad = aRoad;', fragPars: `varying vec3 vRoad; uniform vec3 uGlow; ${src.pars}`,
    fragColor: `${src.main} diffuseColor.rgb = gdC;`, fragRough: 'roughnessFactor = 0.95; metalnessFactor = 0.0;', fragNormal: 'normal = normalize((viewMatrix*vec4(ldN, 0.0)).xyz);',
    fragEmissive: glowI >= 0 ? 'totalEmissiveRadiance += uGlow*gdGlow*(0.8+0.2*sin(uTime*0.7+vWPos.x*0.6+vWPos.z*0.8));' : '',
  };
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), patch); mat.name = 'land-terrain'; mat.userData.ink = 0; mat.userData.noSSR = true;
  const bake = new THREE.ShaderMaterial({ uniforms, depthTest: true, depthWrite: true, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aRoad; varying vec3 vWPos, vRoad; uniform vec4 uRect; void main(){ vWPos = position; vRoad = aRoad; vec2 q = (position.xz - uRect.xy)/uRect.zw; gl_Position = vec4(q*2.0-1.0, 0.0, 1.0); }',
    fragmentShader: `precision highp sampler2DArray; varying vec3 vWPos, vRoad; ${src.pars} void main(){ ${src.main} gl_FragColor = vec4(sqrt(clamp(gdB, 0.0, 1.0)), gdO); }` });
  return { mat, bake };
}
