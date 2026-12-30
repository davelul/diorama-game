/** Multi-layer splat material: height-blended texture-array layers, triplanar rock, analytic road and plot pads, macro colour, cavity shading. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { landBank, noiseTex } from './bank';
import { LAYERS, type LayerName } from './layers';

export interface LayerOpts { tex: LayerName; /** multiply the painted colours */ tint?: THREE.ColorRepresentation; /** replace the mean colour, keeping the detail */ color?: THREE.ColorRepresentation; /** texture tile scale multiplier (2 = twice as large) */ scale?: number; /** normal strength */ bump?: number; /** roughness offset */ rough?: number; /** emissive in the deep cracks (lava seams) */ glow?: THREE.ColorRepresentation }
export const MAX_LAYERS = 8;
/** layers with a clear direction must not be scrambled by the anti-tiling */
const DIRECTIONAL: LayerName[] = ['cobble', 'paver', 'tilled', 'wood', 'sand', 'coralSand', 'sandstone', 'clay', 'barkBirch', 'barkOak', 'barkPalm', 'barkPine', 'barkSmooth'];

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
/** macro tint shared by ground and grass so blades melt into the turf */
export const MACRO_GLSL = /* glsl */`
#ifndef LAND_MACRO
#define LAND_MACRO
uniform vec3 uMacroA, uMacroB; uniform float uMacroK;
vec3 landMacro(sampler2D nt, vec2 p){ float a = textureLod(nt, p*0.0125, 0.0).r, b = textureLod(nt, p*0.045+0.31, 0.0).g; float m = clamp(a*0.65 + b*0.5 - 0.08, 0.0, 1.0); return mix(vec3(1.0), mix(uMacroA, uMacroB, smoothstep(0.25, 0.75, m)), uMacroK); }
#endif
`;

export function terrainMaterial(engine: Engine, I: TerrainMatInput): THREE.MeshStandardMaterial {
  const bank = landBank(engine); const all: LayerOpts[] = [...I.layers, I.road, I.plot]; const N = I.layers.length;
  const L: THREE.Vector4[] = [], T: THREE.Vector4[] = [], X: THREE.Vector4[] = [];
  for (const l of all) { const r = LAYERS[l.tex]; L.push(new THREE.Vector4(bank.layer(l.tex), 1 / (r.size * (l.scale ?? 1)), r.tri, DIRECTIONAL.includes(l.tex) ? 0 : 1)); const c = new THREE.Color(l.color ?? l.tint ?? '#ffffff'); T.push(new THREE.Vector4(c.r, c.g, c.b, l.color ? 1 : 0)); X.push(new THREE.Vector4(l.bump ?? 1, l.rough ?? 0, r.soft, 0)); }
  const glowI = I.layers.findIndex((l) => l.glow); const glow = new THREE.Color(glowI >= 0 ? I.layers[glowI].glow! : '#000');
  const w = (i: number): string => (i < 4 ? `s0.${'rgba'[i]}` : `s1.${'rgba'[i - 4]}`);
  const patch: Patch = {
    key: `land:${N}:${I.road.on ? 1 : 0}${I.road.aligned ? 1 : 0}:${I.plot.on ? 1 : 0}:${glowI}:${engine.quality.name === 'low' ? 0 : 1}`,
    defines: engine.quality.name === 'low' ? {} : { LAND_ANTITILE: 1 },
    uniforms: { ...bankUniforms(engine), tSplat0: { value: I.splat0 }, tSplat1: { value: I.splat1 }, tField: { value: I.field }, tExtra: { value: I.extra }, uRect: { value: I.rect }, uLayL: { value: L }, uLayT: { value: T }, uLayX: { value: X },
      uRoad: { value: new THREE.Vector4(I.road.rut, I.road.soft, I.road.wobble, I.road.strip) }, uMacroA: { value: I.macro.a }, uMacroB: { value: I.macro.b }, uMacroK: { value: I.macro.amount }, uGlow: { value: glow } },
    vertexPars: 'attribute vec3 aRoad; varying vec3 vRoad;', vertexPos: 'vRoad = aRoad;',
    fragPars: /* glsl */`${BANK_PARS}${MACRO_GLSL}
      varying vec3 vRoad; uniform sampler2D tSplat0, tSplat1, tField, tExtra; uniform vec4 uRect; uniform vec4 uLayL[${N + 2}], uLayT[${N + 2}], uLayX[${N + 2}]; uniform vec4 uRoad; uniform vec3 uGlow;
      vec3 ldN; float ldR, ldAO, ldGlow;
      struct LS { vec3 c; float h; vec3 dn; float r; float ao; };
      LS layS(int i, vec3 p, vec3 px, vec3 py, vec3 n){ LS s; lb_surf(uLayL[i].x, uLayL[i].y, p, px, py, n, uLayL[i].z, uLayL[i].w, s.c, s.h, s.dn, s.r, s.ao); s.c = uLayT[i].a > 0.5 ? s.c*uLayT[i].rgb/max(lb_mean(uLayL[i].x), vec3(0.01)) : s.c*uLayT[i].rgb; s.c *= mix(0.80, 1.14, s.h); s.dn *= uLayX[i].x; s.r = clamp(s.r + uLayX[i].y, 0.05, 1.0); return s; }`,
    fragColor: /* glsl */`
      vec2 fuv = (vWPos.xz - uRect.xy)/uRect.zw; vec4 fld = texture2D(tField, fuv); vec4 ex = texture2D(tExtra, fuv); vec3 gn0 = normalize(vec3(fld.z, sqrt(max(0.02, 1.0-dot(fld.zw, fld.zw))), fld.w));
      vec4 nz = texture2D(tLandNoise, vWPos.xz*0.19), nz2 = texture2D(tLandNoise, vWPos.xz*0.047); vec2 jit = (nz.rg-0.5)*0.55; vec4 s0 = texture2D(tSplat0, fuv + jit/uRect.zw), s1 = ${N > 4 ? 'texture2D(tSplat1, fuv + jit/uRect.zw)' : 'vec4(0.0)'};
      vec3 dpx = dFdx(vWPos), dpy = dFdy(vWPos); vec3 drx = dFdx(vRoad.xzy), dry = dFdy(vRoad.xzy); float wr = 0.0, wp = 0.0;
      ${I.road.on ? /* glsl */`float rd = fld.x + (nz.g-0.5)*uRoad.z*2.0 + (nz2.b-0.5)*uRoad.z*0.7; wr = smoothstep(uRoad.y, -uRoad.y, rd); if (uRoad.w > 0.0) wr *= 1.0 - uRoad.w*smoothstep(0.30, 0.10, abs(vRoad.x) + (nz.r-0.5)*0.35)*smoothstep(0.35, 0.6, nz2.g);` : ''}
      ${I.plot.on ? 'wp = smoothstep(0.42, -0.10, fld.y + (nz.b-0.5)*0.75)*(1.0-wr*0.4);' : ''}
      float wk = (1.0-wr)*(1.0-wp); float sc[${N + 2}]; LS S[${N + 2}]; float mx = 0.0;
      ${Array.from({ length: N }, (_, i) => `{ float w = ${w(i)}*wk; sc[${i}] = -1.0; if (w > 0.012){ S[${i}] = layS(${i}, vWPos, dpx, dpy, gn0); sc[${i}] = w*1.7 + S[${i}].h*min(w*6.0, 1.0)*0.75; mx = max(mx, sc[${i}]); } }`).join('\n')}
      sc[${N}] = -1.0; sc[${N + 1}] = -1.0;
      ${I.road.on ? `if (wr > 0.012){ vec3 rp = ${I.road.aligned ? 'vec3(vRoad.x, vWPos.y, vRoad.y)' : 'vWPos'}; LS q = layS(${N}, rp, ${I.road.aligned ? 'drx, dry' : 'dpx, dpy'}, ${I.road.aligned ? 'vec3(0.0,1.0,0.0)' : 'gn0'});
        { vec2 e = 0.2/uRect.zw; vec2 go = vec2(texture2D(tField, fuv+vec2(e.x,0.0)).x - texture2D(tField, fuv-vec2(e.x,0.0)).x, texture2D(tField, fuv+vec2(0.0,e.y)).x - texture2D(tField, fuv-vec2(0.0,e.y)).x); go /= max(length(go), 1e-3);
          ${I.road.aligned ? 'vec2 lt = go*sign(vRoad.x); vec2 ln = vec2(lt.y, -lt.x); q.dn = vec3(lt.x*q.dn.x + ln.x*q.dn.z, q.dn.y, lt.y*q.dn.x + ln.y*q.dn.z);' : ''}
          float al = abs(vRoad.x); float rk = uRoad.x*(0.55 + 0.9*nz2.r); float u = (al - 0.72 - (nz2.g-0.5)*0.25)/0.17; float g = exp(-u*u); q.dn.xz += go*(-2.0*u*g*0.42)*rk; q.c *= 1.0 - 0.20*g*rk; q.h -= g*0.22*rk; q.r = mix(q.r, q.r*0.93, g*rk); q.ao *= 1.0 - 0.18*g*rk;
          float ed = smoothstep(0.55, 0.0, abs(rd+0.12)); q.dn.xz -= go*ed*0.22; q.ao *= 1.0 - 0.30*smoothstep(-0.45, 0.05, rd); q.c *= mix(1.0, 0.80, smoothstep(-0.7, 0.0, rd)); q.c *= 0.93 + 0.17*smoothstep(1.3, 0.2, al); }
        S[${N}] = q; sc[${N}] = wr*1.7 + q.h*0.75; mx = max(mx, sc[${N}]); }` : ''}
      ${I.plot.on ? `if (wp > 0.012){ S[${N + 1}] = layS(${N + 1}, vWPos, dpx, dpy, gn0); sc[${N + 1}] = wp*1.7 + S[${N + 1}].h*0.75; mx = max(mx, sc[${N + 1}]); }` : ''}
      vec3 c = vec3(0.0), dn = vec3(0.0); float r = 0.0, ao = 0.0, wt = 0.0, sel = 0.0;
      ${Array.from({ length: N + 2 }, (_, i) => `if (sc[${i}] > 0.0){ float b = max(0.0, sc[${i}] - mx + 0.12 + 0.5*uLayX[${i}].z); if (b > 0.0){ b *= b; c += S[${i}].c*b; dn += S[${i}].dn*b; r += S[${i}].r*b; ao += S[${i}].ao*b; wt += b; ${i === glowI ? `ldGlow = b*(1.0-smoothstep(0.02, 0.24, S[${i}].h));` : ''} } }`).join('\n')}
      wt = max(wt, 1e-4); c /= wt; dn /= wt; r /= wt; ao /= wt; ${glowI >= 0 ? 'ldGlow /= wt;' : 'ldGlow = 0.0;'}
      vec3 mac = landMacro(tLandNoise, vWPos.xz); c *= mix(mac, vec3(1.0), 0.6*max(wr, wp)); c *= 0.90 + 0.22*nz2.r; float cv = ex.g*2.0-1.0; c *= 1.0 + 0.16*cv; c *= mix(0.72, 1.0, ex.b);
      diffuseColor.rgb = c; ldN = normalize(gn0 + dn); ldR = r; ldAO = ao*mix(0.35, 1.0, ex.r)*ex.b;`,
    fragRough: 'roughnessFactor = ldR; metalnessFactor = 0.0;',
    fragNormal: 'normal = normalize((viewMatrix*vec4(ldN, 0.0)).xyz);',
    fragEmissive: glowI >= 0 ? 'totalEmissiveRadiance += uGlow*ldGlow*(0.75+0.25*sin(uTime*0.7+vWPos.x*0.6+vWPos.z*0.8));' : '',
    fragLight: 'reflectedLight.indirectDiffuse *= ldAO; reflectedLight.indirectSpecular *= ldAO; float cavi = mix(1.0, ldAO, 0.35); reflectedLight.directDiffuse *= cavi; reflectedLight.directSpecular *= cavi*ldAO;',
  };
  const m = patchMaterial(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), patch); m.name = 'land-terrain'; return m;
}
