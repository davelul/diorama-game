/**
 * The one material every plant uses. Crowns are painted, not lit leaf by leaf: normals come from the big clumps, the drawn leaves only nudge them, so the edge of light runs along leaves;
 * a second, warmer colour sits where the sun hits squarely; what hangs in the crown's own shade turns cool instead of black.
 * Wind: trunk sway, branch and clump sway, flutter of the clusters at the edge. A plant asks for its own shade from where it stands at rest, and its shadow is cast at rest, so nothing slides or flickers in a gust.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';
import { noiseTex } from '../terrain/bank';
import { BARK_COLOR, barkOf, COV_GLSL, sprayBank } from './sprays';
import { WIND_GLSL, windUniforms } from './wind';
import { KIND, type Tex, type V3 } from './sculpt';

export interface FloraLook { /** 0..1 snow resting on everything that faces up */ snow?: number; /** 0..1 green film on bark facing up/north */ moss?: number; /** wind response multiplier */ wind?: number; /** slow swaying under water */ underwater?: boolean; /** pushed aside by heroes (low plants) */ bend?: boolean; /** foliage glow against the sun, default 1 */ glow?: number }
const VPARS = (o: FloraLook, still: boolean): string => /* glsl */`
${WIND_GLSL}
attribute vec4 aCol, aF, aG, aL, aC2; uniform vec4 uFl; varying vec4 vFc, vFk, vFs; varying vec3 vFuv; vec3 flP, flRest; mat4 flM;
vec3 flLocal(vec3 v){ mat3 m = mat3(flM); return (v*m)/max(vec3(1e-6), vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]))); }
void flora(vec3 p, vec3 n){
  #ifdef USE_INSTANCING
    flM = modelMatrix*instanceMatrix;
  #else
    flM = modelMatrix;
  #endif
  float kd = floor(aF.x/64.0 + 0.001); flRest = p; vec3 dsp = vec3(0.0), root = flM[3].xyz; float turn = 0.0, ph = root.x*0.71 + root.z*0.53;
  ${still ? '' : /* glsl */`
  vec3 w = landWind(root.xz + p.xz*0.35); float amp = length(w.xy); vec3 dir = vec3(w.x, 0.0, w.y)/max(amp, 1e-3);
  ${o.underwater ? 'float tm = uTime*0.55; amp = 0.55; dir = normalize(vec3(sin(tm*0.6+root.x*0.13), 0.0, cos(tm*0.47+root.z*0.11)) + vec3(uWind.x, 0.0, uWind.y)*0.4); w.z = 0.25;' : 'float tm = uTime;'}
  float sway = aF.y*(amp*(1.0 + 0.35*sin(tm*1.25+ph)) + 0.06*sin(tm*0.9+ph*1.7));
  float br = aF.w*(sin(tm*(1.6+0.7*fract(aF.z*0.37)) + aF.z + ph)*(0.25+0.75*amp)*0.6 + amp*0.8), fk = (0.18 + 0.82*w.z)*clamp(amp*1.6, 0.1, 1.0);
  vec3 od = flLocal(dir), oy = flLocal(vec3(0.0, 1.0, 0.0)); dsp = (od*(sway + br*0.55) + oy*(br*0.42*sin(tm*1.9 + aF.z*1.3) - 0.25*sway*sway))*uFl.z;
  if (kd > 3.5) turn = aG.y*0.25*4.0*(sin(tm*4.3 + aF.z*7.0 + p.x*3.0) + 0.5*sin(tm*6.9 + aF.z*3.0 + p.y*4.0))*fk*uFl.z;
  else dsp += n*(aG.y*0.25*(sin(tm*6.3 + aF.z*5.0 + p.x*4.0 + p.y*3.0) + 0.6*sin(tm*9.7 + p.z*6.0 + aF.z*2.0))*fk*uFl.z);
  ${o.bend ? 'vec3 bd = landBend(root); float hh = max(0.0, (flM*vec4(p, 1.0)).y - root.y); dsp += flLocal(vec3(bd.x*0.75, -0.55*bd.y, bd.z*0.75)*hh);' : ''}`}
  flP = p + dsp;
  if (kd > 3.5) { // a leaf cluster: upright in the picture, leaning the way the crown grows, largest on the silhouette
    vec3 c = (flM*vec4(p, 1.0)).xyz, vb = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), e = projectionMatrix[2][3] < -0.5 ? normalize(cameraPosition - c) : vb, g = normalize(mat3(flM)*aL.xyz);
    float s = mod(aL.w, 16.0), f = dot(g, e), inner = floor(aL.w/16.0)*0.125; s *= length(flM[1].xyz);
    bool free = inner > 0.99; /* hangs in the open, no clump behind it */ if (!free) ${still ? 's *= smoothstep(0.55, 0.30, f)*smoothstep(-0.75, -0.45, f);' : 's *= mix(1.0, inner, smoothstep(0.30, 0.80, f))*smoothstep(-0.72, -0.40, f);'}
    vec3 q = g + vec3(0.0, (aG.w*2.0 - 1.0)*0.9, 0.0), ax = normalize(cross(abs(e.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0), e)), ay = cross(e, ax); q += 0.22*(ax*sin(aF.z*9.0) + ay*cos(aF.z*9.0));
    vec3 up = q - e*dot(q, e); up /= max(1e-4, length(up)); vec3 rt = cross(up, e); if (free) s *= mix(1.0, 0.55 + 0.45*length(q - e*dot(q, e))/max(1e-4, length(q)), 0.8); float ct = cos(turn), sn = sin(turn); vec3 u2 = up*ct + rt*sn, r2 = rt*ct - up*sn;
    vec3 off = (r2*(uv.x - 0.5) + u2*(uv.y - (free ? 0.04 : 0.30)) + e*${still ? '-0.10' : '0.10'})*s; flP += flLocal(off); ${still ? '' : 'flRest = p + n*0.10*mod(aL.w, 16.0);'} }
  ${still ? 'else flP = p;' : ''}
  vec3 tint = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
    tint = instanceColor;
  #endif
  bool crown = kd > 2.5; if (abs(kd - 2.0) < 0.5) tint = vec3(1.0);
  vFk = vec4(kd, aF.x - kd*64.0, aG.x, kd > 3.5 ? 1.0 : aG.w); vFc = vec4(aCol.rgb*aCol.rgb*tint, aCol.a); vFs = aC2.a < 0.5 ? vec4(aC2.rgb*aC2.rgb*tint, 1.0) : vec4(0.0); vFuv = vec3(uv, aG.z); }
`;
const FVARY = 'varying vec4 vFc, vFk, vFs; varying vec3 vFuv;';
const uniforms = (engine: Engine, o: FloraLook): Record<string, THREE.IUniform> => ({ ...windUniforms(), tLandNoise: { value: noiseTex() }, tSpray: sprayBank(engine).u, uCov: sprayBank(engine).cov, uFl: { value: new THREE.Vector4(o.snow ?? 0, o.moss ?? 0, o.wind ?? 1, o.glow ?? 1) } });

export interface FloraMat { mat: THREE.MeshStandardMaterial; /** for the shadow map: the plant at rest, cut-outs included */ depth: THREE.MeshDepthMaterial; resolve(t: Tex): [number, number, V3?] }
const cache = new WeakMap<THREE.WebGLRenderer, Map<string, FloraMat>>();
export function floraMaterial(engine: Engine, o: FloraLook = {}): FloraMat {
  let m = cache.get(engine.renderer); if (!m) cache.set(engine.renderer, m = new Map()); const id = JSON.stringify([o.snow ?? 0, o.moss ?? 0, o.wind ?? 1, !!o.underwater, !!o.bend, o.glow ?? 1]); const hit = m.get(id); if (hit) return hit;
  const u = uniforms(engine, o), a2c = engine.quality.msaa > 0; const snow = (o.snow ?? 0) > 0, moss = (o.moss ?? 0) > 0;
  const patch: Patch = { key: `flora2:${snow ? 1 : 0}${moss ? 1 : 0}${o.underwater ? 1 : 0}${o.bend ? 1 : 0}${a2c ? 1 : 0}`, uniforms: u, vertexPars: VPARS(o, false), vertexPos: 'flora(transformed, objectNormal); transformed = flP;', vertexShadow: 'worldPosition = flM*vec4(flRest, 1.0);',
    fragPars: `precision highp sampler2DArray; uniform sampler2DArray tSpray; ${moss || snow ? 'uniform sampler2D tLandNoise;' : ''} ${COV_GLSL} uniform vec4 uFl; ${FVARY} vec3 flN; float flR; float flT;
      /** a painted tone: darker strokes lean to violet, lighter ones to the sun */
      vec3 flTone(vec3 c, float t){ float k = t*2.0 - 1.0; return c*(k < 0.0 ? mix(vec3(1.0), vec3(0.30, 0.27, 0.38), min(1.0, -k*1.25)) : mix(vec3(1.0), vec3(1.75, 1.62, 1.42), min(1.0, k*1.25))); }`,
    fragColor: /* glsl */`
      vec3 N = normalize(vWNrm), c = vFc.rgb; vec2 fx = dFdx(vFuv.xy), fy = dFdy(vFuv.xy); float ly = floor(vFk.y + 0.5), kd = vFk.x, ao = vFc.a, hs = 0.5; flR = vFuv.z; flT = 0.0; gFlat = 0.0;
      bool cut = kd > 3.5 || (kd > 0.5 && kd < 1.5);
      if (cut) { vec4 s = textureGrad(tSpray, vec3(clamp(vFuv.xy, 0.004, 0.996), ly), fx, fy); float a = s.a*sprayK(ly + 0.5, fx, fy, float(textureSize(tSpray, 0).x)), fw = max(fwidth(a), 1e-3);
        ${a2c ? 'a = clamp((a - 0.5)/fw + 0.5, 0.0, 1.0); if (a < 0.02) discard; diffuseColor.a = a;' : 'if (a < 0.45) discard;'}
        hs = s.r; c = mix(c, c*c*vec3(0.75, 0.40, 0.45) + vec3(0.05, 0.02, 0.0), s.g); flT = vFk.z*uFl.w; }
      else if (kd > 0.5) hs = textureGrad(tSpray, vec3(fract(vFuv.xy), ly), fx, fy).r;
      if (kd > 2.5) { N = normalize(N + uCelDir*(hs - 0.5)*(cut ? 1.1 : 0.70)); ao = mix(ao, celStep(0.62, ao + (hs - 0.5)*(cut ? 0.9 : 0.35), 0.03), 0.6); float d = dot(N, uCelDir) + (hs - 0.5)*(cut ? 1.5 : 0.30); c = mix(c, vFs.rgb, celStep(0.86, d, 0.02)*ao); c *= 1.0 + (hs - 0.5)*(cut ? 0.7 : 0.30); }
      else if (kd < 0.5) { flT = vFk.z*uFl.w; if (vFs.a > 0.5) c = mix(c, vFs.rgb, celStep(0.72, dot(N, uCelDir), 0.02)); }
      else if (kd > 1.5) { N = normalize(N + uCelDir*(hs - 0.5)*0.35); c = flTone(c, hs); }
      else if (cut) { N = normalize(N + uCelDir*(hs - 0.5)*0.9); float d = dot(N, uCelDir); c = mix(c, vFs.a > 0.5 ? vFs.rgb : c*vec3(1.18, 1.11, 0.88), celStep(0.70, d, 0.02)); c *= 1.0 + (hs - 0.5)*1.1; }
      c = mix(c, vec3(dot(c, vec3(0.30, 0.60, 0.10))), 0.13*smoothstep(0.05, 0.30, (c.g - max(c.r, c.b))/max(c.g, 0.001))*smoothstep(0.10, 0.45, c.g)); // light greens go acid first
      c = mix(c*vec3(0.42, 0.56, 0.80), c, ao);
      ${moss ? 'if (kd > 1.5 && kd < 2.5) { float ms = texture2D(tLandNoise, vWPos.xz*0.21 + vWPos.y*0.13).g*0.55 + texture2D(tLandNoise, vec2(vWPos.x + vWPos.z, vWPos.y)*0.9).r*0.25 + (hs - 0.5)*0.35 - vWNrm.y*0.30 - uFl.y*0.42; ms = celStep(-0.05, -ms, 0.015); c = mix(c, vec3(0.20, 0.33, 0.07)*(0.75 + 0.6*hs), ms); }' : ''}
      ${snow ? /* lies in one piece on the clumps and boughs and on the root of their leaf clusters, whose tips stay green; never on the side of a trunk */ 'float sq = kd > 3.5 ? vWNrm.y*0.85 + (0.52 - vFuv.y)*0.80 + (hs - 0.5)*0.20 : kd > 2.5 ? vWNrm.y*0.85 + 0.06 + (hs - 0.5)*0.26 : (kd > 1.5 ? (vWNrm.y - 0.35)*1.4 : vWNrm.y*0.85) + (hs - 0.5)*0.55; sq += (texture2D(tLandNoise, vWPos.xz*0.21 + vWPos.y*0.05).g - 0.5)*0.34; float s0 = mix(0.85, 0.22, uFl.x), sn = celStep(s0, sq, 0.02)*step(0.02, vFk.w)*min(1.0, uFl.x*3.0); c = mix(c*mix(1.0, 0.85, uFl.x), vec3(0.90, 0.94, 1.0)*(0.92 + 0.16*hs), sn); flT *= 1.0 - sn; N = normalize(mix(N, normalize(vWNrm), sn*0.6));' : ''}
      diffuseColor.rgb = c; flN = N;`,
    fragRough: 'roughnessFactor = flR; metalnessFactor = 0.0;', fragNormal: 'normal = normalize((viewMatrix*vec4(flN, 0.0)).xyz);',
    // leaves with the sun behind them light up along the edge of the crown
    fragLight: 'if (flT > 0.0) { float bk = smoothstep(0.15, 0.90, dot(normalize(vWPos - cameraPosition), uCelDir))*(1.0 - gLit)*(vFk.x > 3.5 ? smoothstep(0.42, 0.62, vFuv.y)*0.8 : gSun); reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.05, 1.10, 0.62)*uCelKey*flT*bk*0.55; }' };
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), patch); mat.name = 'land-flora'; mat.alphaToCoverage = a2c; mat.userData.ink = 0; if (o.underwater) mat.userData.noWet = true; else mat.userData.noCaustics = true;
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depth.name = 'land-flora-shadow'; depth.userData.noGlobal = depth.userData.sways = true; patchMaterial(depth, { key: 'flora2#d', uniforms: u, vertexPars: VPARS({}, true), vertexPos: 'flora(transformed, normal); transformed = flP;', fragPars: `precision highp sampler2DArray; uniform sampler2DArray tSpray; ${COV_GLSL} ${FVARY}` });
  const obc = depth.onBeforeCompile; depth.onBeforeCompile = (sh, r) => { obc.call(depth, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'vec2 fdx = dFdx(vFuv.xy), fdy = dFdy(vFuv.xy); if ((vFk.x > 0.5 && vFk.x < 1.5) || vFk.x > 3.5) { float fl = floor(vFk.y + 0.5); if (textureGrad(tSpray, vec3(vFuv.xy, fl), fdx, fdy).a*sprayK(fl + 0.5, fdx, fdy, float(textureSize(tSpray, 0).x)) < 0.45) discard; }'); };
  const spr = sprayBank(engine), lin = (c: V3): V3 => { const t = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); return [t.r, t.g, t.b]; };
  const r: FloraMat = { mat, depth, resolve: (t) => { if (!t) return [KIND.PLAIN, 0]; if ('spray' in t) return [KIND.SPRAY, spr.layer(t.spray)]; if ('leaf' in t) return [KIND.LEAF, spr.layer(t.leaf)]; if ('mass' in t) return [KIND.HULL, spr.layer(t.mass)]; const n = barkOf(t.bark); return [KIND.BARK, spr.layer(n), lin(BARK_COLOR[n]!)]; } }; m.set(id, r); return r;
}
