/** The one material every plant uses: bark from the land bank, leaves from the spray bank, plain painted parts, wind hierarchy, translucency, snow dusting. */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { landBank, noiseTex } from '../terrain/bank';
import { BANK_PARS } from '../terrain/material';
import { COV_GLSL, sprayBank } from './sprays';
import { TRANS_PARS, TRANS_PHYS, WIND_GLSL, windUniforms } from './wind';
import { KIND, type Tex } from './sculpt';

export interface FloraLook { /** 0..1 snow resting on everything that faces up */ snow?: number; /** 0..1 green film on bark facing up/north */ moss?: number; /** wind response multiplier */ wind?: number; /** slow swaying under water */ underwater?: boolean; /** pushed aside by heroes (low plants) */ bend?: boolean; /** foliage glow against the sun, default 1 */ glow?: number }
const VPARS = (o: FloraLook): string => /* glsl */`
${WIND_GLSL}
attribute vec4 aCol, aF, aG; uniform vec4 uFl; varying vec4 vFc; varying vec4 vFk; varying vec3 vFuv; bool flDone = false; vec3 flP;
void flora(vec3 p, vec3 n){ if (flDone) return; flDone = true;
  #ifdef USE_INSTANCING
    mat4 im = modelMatrix*instanceMatrix;
  #else
    mat4 im = modelMatrix;
  #endif
  mat3 m3 = mat3(im); float s2 = max(1e-4, dot(m3[1], m3[1])); vec3 root = im[3].xyz; vec3 w = landWind(root.xz + p.xz*0.35); float amp = length(w.xy); vec3 dir = vec3(w.x, 0.0, w.y)/max(amp, 1e-3);
  ${o.underwater ? 'float tm = uTime*0.55; amp = 0.55; dir = normalize(vec3(sin(tm*0.6+root.x*0.13), 0.0, cos(tm*0.47+root.z*0.11)) + vec3(uWind.x, 0.0, uWind.y)*0.4); w.z = 0.25;' : 'float tm = uTime;'}
  float ph = root.x*0.71 + root.z*0.53; float sway = aF.y*(amp*(1.0 + 0.35*sin(tm*1.25+ph)) + 0.06*sin(tm*0.9+ph*1.7));
  float br = aF.w*(sin(tm*(1.6+0.7*fract(aF.z*0.37)) + aF.z + ph)*(0.25+0.75*amp)*0.6 + amp*0.8); float fl = aG.y*0.25*(sin(tm*6.3 + aF.z*5.0 + p.x*4.0 + p.y*3.0) + 0.6*sin(tm*9.7 + p.z*6.0 + aF.z*2.0))*(0.18 + 0.82*w.z)*clamp(amp*1.6, 0.1, 1.0);
  vec3 od = (dir*m3)/s2; vec3 oy = (vec3(0.0, 1.0, 0.0)*m3)/s2; vec3 dsp = od*(sway + br*0.55)*uFl.z + oy*(br*0.42*sin(tm*1.9 + aF.z*1.3) - 0.25*sway*sway)*uFl.z + n*fl*uFl.z;
  ${o.bend ? 'vec3 wp = (im*vec4(p, 1.0)).xyz; vec3 bd = landBend(root); float hh = max(0.0, wp.y - root.y); dsp += ((vec3(bd.x, 0.0, bd.z)*0.75*hh)*m3 - vec3(0.0, 0.55*bd.y*hh, 0.0)*m3)/s2;' : ''}
  flP = p + dsp; vec3 tint = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
    tint = instanceColor;
  #endif
  float kd = floor(aF.x/64.0 + 0.001); vFk = vec4(kd, aF.x - kd*64.0, aG.x, aG.w); vFc = vec4(aCol.rgb*aCol.rgb*(kd > 1.5 ? vec3(1.0) : tint), aCol.a); vFuv = vec3(uv, aG.z); }
`;
const FVARY = 'varying vec4 vFc; varying vec4 vFk; varying vec3 vFuv;';
const uniforms = (engine: Engine, o: FloraLook): Record<string, THREE.IUniform> => { const b = landBank(engine), n = noiseTex(); return { ...windUniforms(), tLandA: b.uA, tLandB: b.uB, tLandNoise: { value: n }, tSpray: sprayBank(engine).u, uCov: sprayBank(engine).cov, uFl: { value: new THREE.Vector4(o.snow ?? 0, o.moss ?? 0, o.wind ?? 1, o.glow ?? 1) } }; };

export interface FloraMat { mat: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial; resolve(t: Tex): [number, number] }
const cache = new WeakMap<THREE.WebGLRenderer, Map<string, FloraMat>>();
export function floraMaterial(engine: Engine, o: FloraLook = {}): FloraMat {
  let m = cache.get(engine.renderer); if (!m) cache.set(engine.renderer, m = new Map()); const id = JSON.stringify([o.snow ?? 0, o.moss ?? 0, o.wind ?? 1, !!o.underwater, !!o.bend, o.glow ?? 1]); const hit = m.get(id); if (hit) return hit;
  const u = uniforms(engine, o), a2c = engine.quality.msaa > 0; const snow = (o.snow ?? 0) > 0, moss = (o.moss ?? 0) > 0;
  const patch: Patch = { key: `flora:${snow ? 1 : 0}${moss ? 1 : 0}${o.underwater ? 1 : 0}${o.bend ? 1 : 0}${a2c ? 1 : 0}`, uniforms: u, vertexPars: VPARS(o), vertexPos: 'flora(transformed, objectNormal); transformed = flP;',
    fragPars: `${BANK_PARS}${TRANS_PARS} precision highp sampler2DArray; uniform sampler2DArray tSpray; ${COV_GLSL} uniform vec4 uFl; ${FVARY} vec3 flN; float flR, flAO;
      mat3 flTbn(vec3 N, vec3 p, vec2 uv){ vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 d1 = dFdx(uv), d2 = dFdy(uv); vec3 q2 = cross(dp2, N), q1 = cross(N, dp1); vec3 T = q2*d1.x + q1*d2.x, B = q2*d1.y + q1*d2.y; float m = inversesqrt(max(1e-12, max(dot(T, T), dot(B, B)))); return mat3(T*m, B*m, N); }`,
    fragColor: /* glsl */`
      vec3 N = normalize(vWNrm); mat3 tb = flTbn(N, vWPos, vFuv.xy); vec2 fx = dFdx(vFuv.xy), fy = dFdy(vFuv.xy); vec3 c = vFc.rgb; flR = vFuv.z; flAO = vFc.a; leafT = vFk.z*uFl.w; leafC = vec3(1.08, 1.08, 0.68); float up = N.y, hs = 0.5;
      if (vFk.x > 1.5){ vec4 A, B; lb_fetch(floor(vFk.y+0.5), vFuv.xy, fx, fy, 0.0, A, B); c = A.rgb*A.rgb*vFc.rgb*2.0*mix(0.8, 1.12, A.a); vec2 t = B.xy*2.0-1.0; N = normalize(tb*vec3(t*1.2, 1.0)); flR = B.b; flAO *= B.a; hs = A.a; leafT = 0.0;
        ${moss ? 'float ms = smoothstep(0.75, 0.25, texture2D(tLandNoise, vWPos.xz*0.21 + vWPos.y*0.13).g + 0.25 - uFl.y*0.7 - N.y*0.3 - 0.12*A.a); c = mix(c, vec3(0.085, 0.115, 0.022)*(0.5+A.a), ms*0.85);' : ''} }
      else if (vFk.x > 0.5){ vec4 s = textureGrad(tSpray, vec3(vFuv.xy, floor(vFk.y+0.5)), fx, fy); float a = s.a*sprayK(vFk.y+0.5, fx, fy, float(textureSize(tSpray, 0).x)); float fw = max(fwidth(a), 1e-3);
        ${a2c ? 'a = clamp((a-0.5)/fw + 0.5, 0.0, 1.0); if (a < 0.02) discard; diffuseColor.a = a;' : 'if (a < 0.45) discard;'}
        float tone = s.r*2.0; c = pow(max(c, vec3(1e-4)), vec3(mix(1.45, 0.80, clamp(s.r*1.25-0.12, 0.0, 1.0))))*mix(0.62, 1.22, s.r); vec2 t = s.gb*2.0-1.0; N = normalize(N + (tb[0]*t.x + tb[1]*t.y)*0.75); hs = s.r; flAO *= mix(0.72, 1.05, s.r); }
      ${snow ? /* rests on boughs, never on the side of a trunk; needles poke through at the rim of every spray */ 'vec4 sz = texture2D(tLandNoise, vWPos.xz*0.33 + vWPos.y*0.05); float sq = vFk.x > 1.5 ? (vWNrm.y - 0.35)*1.5 : up*0.66 + (hs - 0.45)*0.75; sq += (sz.g - 0.5)*0.30 + (texture2D(tLandNoise, vWPos.xz*1.7 + vWPos.y).b - 0.5)*0.38; float s0 = mix(0.72, 0.16, uFl.x); float sn = smoothstep(s0, s0 + 0.17, sq)*vFk.w*min(1.0, uFl.x*2.5); c = mix(c*mix(1.0, 0.72, uFl.x), vec3(0.84, 0.89, 0.96)*mix(0.80, 1.04, clamp(hs*1.4 - 0.1, 0.0, 1.0)), sn); flR = mix(flR, 0.72, sn); leafT *= 1.0 - 0.8*sn; N = normalize(mix(N, normalize(vWNrm), sn*0.5)); flAO = mix(flAO, 1.0, sn*0.25);' : ''}
      diffuseColor.rgb = c; flN = N;`,
    fragRough: 'roughnessFactor = flR; metalnessFactor = 0.0;', fragNormal: 'normal = normalize((viewMatrix*vec4(flN, 0.0)).xyz);', fragPhys: TRANS_PHYS,
    fragLight: 'reflectedLight.indirectDiffuse *= flAO; reflectedLight.indirectSpecular *= flAO*flAO; float fd = mix(0.45, 1.0, flAO); reflectedLight.directDiffuse *= fd; reflectedLight.directSpecular *= flAO; reflectedLight.indirectDiffuse += diffuseColor.rgb*leafC*leafT*uSunColor*0.035*flAO;' };
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), patch); mat.name = 'land-flora'; mat.alphaToCoverage = a2c; if (o.underwater) mat.userData.noWet = true; else mat.userData.noCaustics = true;
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depth.userData.noGlobal = depth.userData.sways = true; patchMaterial(depth, { key: patch.key + '#d', uniforms: u, vertexPars: VPARS(o), vertexPos: 'flora(transformed, normal); transformed = flP;', fragPars: `precision highp sampler2DArray; uniform sampler2DArray tSpray; ${COV_GLSL} ${FVARY}` });
  const obc = depth.onBeforeCompile; depth.onBeforeCompile = (sh, r) => { obc.call(depth, sh, r); if (!/attribute vec3 normal/.test(sh.vertexShader)) { /* three declares it in the prefix */ } sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'vec2 fdx = dFdx(vFuv.xy), fdy = dFdy(vFuv.xy); if (vFk.x > 0.5 && vFk.x < 1.5 && textureGrad(tSpray, vec3(vFuv.xy, floor(vFk.y+0.5)), fdx, fdy).a*sprayK(vFk.y+0.5, fdx, fdy, float(textureSize(tSpray, 0).x)) < 0.45) discard;'); };
  const bank = landBank(engine), spr = sprayBank(engine); const r: FloraMat = { mat, depth, resolve: (t) => (!t ? [KIND.PLAIN, 0] : 'spray' in t ? [KIND.SPRAY, spr.layer(t.spray)] : [KIND.BARK, bank.layer(t.bark)]) }; m.set(id, r); return r;
}
