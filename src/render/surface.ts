/**
 * The surface core: shading features that every Standard/Physical material in the game gets for free (patched or not).
 *   contact-hardening key-light shadows · drifting cloud shadows · caustics + wet shoreline · rain wetness, puddles, ripples ·
 *   ambient occlusion and one-bounce colour bleeding on indirect light only · specular occlusion and anti-aliasing · screen-space reflections on wet/polished surfaces
 *
 * Opt out per material (set before first render) with `mat.userData`:
 *   noGlobal (everything) · noWet · noCaustics · noClouds · noAO · noSSR
 * Later patches may read these globals:  `gSun` (0..1 key-light visibility incl. shadow, clouds; valid from fragLight on), `gWet` (x = wetness, y = puddle, z = submerged), `gAO`.
 */
import * as THREE from 'three';
import { U } from './shared';
import { CLOUD_GLSL } from './sunshadow';

/** Compile-time switches, driven by Engine from quality. Changing them needs `refreshMaterials(scene)`. */
export const SURFACE = { ao: true, ssr: true, wet: false, water: false, taps: 12, search: 6, pcss: true };
export function surfaceKey(m: THREE.Material): string {
  const d = m.userData, s = SURFACE;
  return `S${+s.ao}${+s.ssr}${+s.wet}${+s.water}${+s.pcss}.${s.taps}.${s.search}:${+!!d.noWet}${+!!d.noCaustics}${+!!d.noClouds}${+!!d.noAO}${+!!d.noSSR}`;
}
export function refreshMaterials(root: THREE.Object3D): void {
  root.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) if ((x as THREE.MeshStandardMaterial).isMeshStandardMaterial) x.needsUpdate = true; });
}

const KEYS = ['tNoise', 'tShadowLo', 'uShadowInfo', 'uSunSoft', 'tAO', 'uAO', 'uReproj', 'tOpaque', 'tOpaqueDepth', 'uCamNearFar', 'uRain', 'uResolution', 'uCamPos'] as const;

const PARS = /* glsl */`
uniform sampler2D tNoise; uniform vec4 uShadowInfo; uniform float uSunSoft; uniform vec4 uAO; uniform mat4 uReproj; uniform vec2 uCamNearFar; uniform float uRain; uniform vec2 uResolution; uniform vec3 uCamPos;
float gSun = 1.0; float gAO = 1.0; vec3 gWet = vec3(0.0); vec3 gKeyMask = vec3(1.0);
float vitIgn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
${CLOUD_GLSL}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  #ifdef VIT_PCSS
    uniform sampler2D tShadowLo;
  #endif
  float vitSunShadow(sampler2DShadow map, vec4 sc, float ndl){
    vec3 c = sc.xyz / sc.w;
    if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
    float inv = 1.0 / uShadowInfo.y, z = c.z - 0.03 * inv;
    if (ndl <= 0.0) return texture(map, vec3(c.xy, z));
    float tn = min(sqrt(max(0.0, 1.0 - ndl * ndl)) / max(ndl, 0.12), 3.5);           // slope of the receiver along the light
    float phi = vitIgn(gl_FragCoord.xy) * 6.2831853, cs = cos(phi), sn = sin(phi); mat2 R = mat2(cs, sn, -sn, cs);
    float px = 1.0 / uShadowInfo.z;                                                  // units → uv
    float w = 1.6 * uShadowInfo.w;                                                   // minimum penumbra in uv: crisp but not stair-stepped
    #ifdef VIT_PCSS
      float sr = clamp(uSunSoft * 9.0, 0.12, 0.9), sum = 0.0, n = 0.0;               // blocker search radius in units
      for (int i = 0; i < VIT_SEARCH; i++) {
        float f = float(i), r = sqrt((f + 0.35) / float(VIT_SEARCH)), a = f * 2.3999632;
        float b = textureLod(tShadowLo, c.xy + R * vec2(cos(a), sin(a)) * r * sr * px, 0.0).r * 0.5 + 0.5;
        float k = step(b, z - (0.05 + r * sr * tn) * inv); sum += b * k; n += k;
      }
      if (n < 0.5) return texture(map, vec3(c.xy, z - w * uShadowInfo.z * tn * inv));
      w = clamp((z - sum / n) * uShadowInfo.y * uSunSoft * px, w, 1.4 * px);
    #else
      w *= 1.25;
    #endif
    float s = 0.0, wu = w * uShadowInfo.z * tn * inv;
    for (int i = 0; i < VIT_TAPS; i++) {
      float f = float(i), r = sqrt((f + 0.5) / float(VIT_TAPS)), a = f * 2.3999632;
      s += texture(map, vec3(c.xy + R * vec2(cos(a), sin(a)) * r * w, z - r * wu * 0.85));
    }
    return s / float(VIT_TAPS);
  }
#endif
#ifdef VIT_AO
  uniform sampler2D tAO;
  vec3 vitMultiBounce(float ao, vec3 alb){ vec3 a = 2.0404 * alb - 0.3324, b = -4.7951 * alb + 0.6417, c = 2.7552 * alb + 0.6903; return max(vec3(ao), ((ao * a + b) * ao + c) * ao); }
#endif
#ifdef VIT_SSR
  uniform sampler2D tOpaque; uniform sampler2D tOpaqueDepth;
  float vitLinZ(vec2 uv){ float d = textureLod(tOpaqueDepth, uv, 0.0).r; return uCamNearFar.x * uCamNearFar.y / (uCamNearFar.y - d * (uCamNearFar.y - uCamNearFar.x)); }
  vec4 vitSSR(vec3 P, vec3 R, float rough){
    float jit = vitIgn(gl_FragCoord.yx + 11.0), t0 = 0.0, t = 0.10 + 0.14 * jit, hit = 0.0; vec4 q; vec2 uv = vec2(0.0);
    for (int i = 0; i < 22; i++) {
      q = uReproj * vec4(P + R * t, 1.0); uv = q.xy / q.w * 0.5 + 0.5;
      if (q.w < 0.5 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
      float dz = q.w - vitLinZ(uv);
      if (dz > 0.02 && dz < 0.7 + (t - t0) * 2.4) { hit = 1.0; break; }
      t0 = t; t += 0.14 + t * 0.15;
    }
    if (hit < 0.5) return vec4(0.0);
    for (int i = 0; i < 5; i++) { float m = 0.5 * (t0 + t); q = uReproj * vec4(P + R * m, 1.0); uv = q.xy / q.w * 0.5 + 0.5; if (q.w > vitLinZ(uv) + 0.01) t = m; else t0 = m; }
    vec2 e = smoothstep(vec2(0.0), vec2(0.09), uv) * smoothstep(vec2(0.0), vec2(0.09), 1.0 - uv);
    // cone footprint of the lobe at the hit, read from the mip chain of the last opaque image
    float lod = clamp(log2(max(1.0, rough * t * 0.9 / q.w * uResolution.y)) + 0.6, 0.6, 5.0);
    vec3 col = textureLod(tOpaque, uv, lod).rgb; if (!(col.r + col.g + col.b < 1e5)) return vec4(0.0);   // never let a broken pixel feed back into the next frame
    return vec4(min(col, vec3(12.0)), e.x * e.y * smoothstep(26.0, 12.0, t));
  }
#endif
#ifdef VIT_WET
  vec2 vitRipple(vec2 p, float t){
    vec2 g = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 c = floor(p), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
      vec2 f = fract(p) - 0.5 - (h - 0.5) * 0.45; float k = fract(t * (0.9 + 0.3 * h.y) + h.x), d = length(f) + 1e-4, x = d - k * 0.42;
      g += f / d * sin(x * 30.0) * smoothstep(0.17, 0.0, abs(x)) * (1.0 - k) * step(h.y, 0.25 + uRain * 0.75);
      p = p * 1.37 + 17.3; t += 0.37;
    }
    return g;
  }
#endif
`;

const ROUGH = /* glsl */`
{
  vec3 wn_ = vWNrm * inversesqrt(max(dot(vWNrm, vWNrm), 1e-8)); float shore_ = 0.0, rainW_ = 0.0;
  #ifdef VIT_WATER
    vec2 wuv_ = (vWPos.xz - uCausticsRect.xy) / uCausticsRect.zw;
    if (uWaterY > -999.0 && all(greaterThan(wuv_, vec2(0.0))) && all(lessThan(wuv_, vec2(1.0)))) {
      vec4 w_ = textureLod(tWater, wuv_, 0.0);
      gWet.z = smoothstep(0.0, 0.25, w_.r - vWPos.y) * step(0.001, w_.g);
      #ifdef VIT_CAUSTICS
        vec3 ca_ = textureLod(tCaustics, wuv_, 0.0).rgb;
        gKeyMask = mix(vec3(1.0), ca_, gWet.z);
        // light thrown back up onto hulls, piles and quay walls
        float ab_ = vWPos.y - w_.r;
        gCausUp = max(ca_ - 1.0, vec3(0.0)) * step(0.001, w_.g) * step(0.0, ab_) * smoothstep(3.2, 0.0, ab_) * (0.55 - 0.45 * wn_.y);
      #endif
      shore_ = w_.a * (1.0 - smoothstep(0.05, 0.35, vWPos.y - max(w_.r, uWaterY))) * (1.0 - gWet.z); gWet.x = max(gWet.z, shore_);
    }
  #endif
  #ifdef VIT_WET
    if (uWetness > 0.001) {
      float up_ = smoothstep(0.35, 0.95, wn_.y);
      float n_ = texture2D(tNoise, vWPos.xz * 0.037).a * 0.62 + texture2D(tNoise, vWPos.xz * 0.121).r * 0.38;
      rainW_ = uWetness * (0.45 + 0.55 * up_) * (1.0 - gWet.z); gWet.x = max(gWet.x, rainW_);
      gWet.y = smoothstep(0.0, 0.10, n_ - (1.02 - uWetness * 0.52)) * smoothstep(0.90, 0.985, wn_.y) * (1.0 - gWet.z);
    }
  #endif
  if (gWet.x > 0.0) {
    float por_ = (1.0 - metalnessFactor) * smoothstep(0.2, 0.75, roughnessFactor) * gWet.x;
    diffuseColor.rgb *= mix(1.0, 0.5, por_);
    diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), diffuseColor.rgb, 1.0 + 0.35 * por_));
    roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.6), shore_);                  // drained sand: sheen, never a mirror
    roughnessFactor = mix(roughnessFactor, max(0.14, roughnessFactor * 0.38), rainW_);
    roughnessFactor = mix(roughnessFactor, 0.035, gWet.y);
    diffuseColor.rgb *= 1.0 - 0.25 * gWet.y;
  }
}
`;
const NORMAL = /* glsl */`
#ifdef VIT_WET
  if (gWet.y > 0.0 || uRain > 0.01) {
    normal = normalize(mix(normal, nonPerturbedNormal, gWet.y));
    if (uRain > 0.01 && gWet.x > 0.05) {
      float fd_ = smoothstep(0.35, 0.12, fwidth(vWPos.x) + fwidth(vWPos.z));
      if (fd_ > 0.0) { vec2 g_ = vitRipple(vWPos.xz * 1.15, uTime) * uRain * fd_ * (0.03 + 0.17 * gWet.y) * smoothstep(0.7, 0.95, vWNrm.y); normal = normalize(normal + (viewMatrix * vec4(g_.x, 0.0, g_.y, 0.0)).xyz); }
    }
  }
#endif
if (!(dot(normal, normal) > 0.5)) { normal = normalize(vViewPosition); nonPerturbedNormal = normal; }   // degenerate geometry normals must not become NaN
{ // specular anti-aliasing (Kaplanyan–Tokuyoshi): widen the lobe by how much the shading normal varies across the pixel
  vec3 dx_ = dFdx(normal), dy_ = dFdy(normal); float va_ = min(0.5 * (dot(dx_, dx_) + dot(dy_, dy_)), 0.16), r2_ = roughnessFactor * roughnessFactor;
  roughnessFactor = sqrt(sqrt(clamp(r2_ * r2_ + va_, 0.0, 1.0)));
}
`;
// a film of water on stone is read by its reflections; at miniature scale the honest 2–4 % disappears, so wet surfaces reflect about three times that
const WET_F0 = /* glsl */`
#if defined( STANDARD ) && defined( VIT_WET )
{ float wf_ = (uWetness > 0.001 ? 0.03 * gWet.x * (1.0 - gWet.z) + 0.085 * gWet.y : 0.0) * (1.0 - material.metalness); material.specularColor += wf_; material.specularColorBlended += wf_; }
#endif
`;
const AFTER_MAPS = /* glsl */`
#ifdef STANDARD
{
  #ifdef VIT_AO
    if (uAO.x > 0.0) {
      vec4 rp_ = uReproj * vec4(vWPos, 1.0); vec2 ru_ = rp_.xy / rp_.w * 0.5 + 0.5;
      if (ru_.x > 0.0 && ru_.x < 1.0 && ru_.y > 0.0 && ru_.y < 1.0) {
        vec4 a_ = textureLod(tAO, ru_, 0.0); gAO = mix(1.0, a_.a, uAO.x);
        irradiance *= vitMultiBounce(gAO, diffuseColor.rgb);
        if (a_.r + a_.g + a_.b < 1e4) irradiance += a_.rgb * (PI * uAO.y);
      }
    }
  #endif
  float nv_ = saturate(dot(geometryNormal, geometryViewDir));
  float so_ = clamp(pow(nv_ + gAO, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + gAO, 0.0, 1.0);
  so_ *= 1.0 - 0.92 * gWet.z; radiance *= so_;                                                // under water there is almost no index step left
  #ifdef USE_CLEARCOAT
    clearcoatRadiance *= so_;
  #endif
  #ifdef VIT_SSR
    float sk_ = smoothstep(0.42, 0.22, material.roughness) * uAO.z;
    if (sk_ > 0.01) {
      vec3 vd_ = normalize(vWPos - uCamPos); vec3 rn_ = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix); vec3 rr_ = reflect(vd_, rn_);
      vec4 h_ = vitSSR(vWPos + rn_ * 0.04, rr_, material.roughness);
      radiance = mix(radiance, h_.rgb, h_.a * sk_ * (1.0 - gWet.z) * smoothstep(-0.8, -0.35, dot(rr_, vd_)));
    }
  #endif
}
#endif
`;
const AFTER_LIGHTS = /* glsl */`
{
  float mo_ = mix(1.0, gAO, 0.35); reflectedLight.directDiffuse *= mo_; reflectedLight.directSpecular *= mo_ * (1.0 - 0.92 * gWet.z);   // micro-contact on direct light too: reads as dust and paint in the creases
  #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect *= mo_ * (1.0 - 0.92 * gWet.z);
  #endif
  #ifdef VIT_CAUSTICS
    reflectedLight.indirectDiffuse += diffuseColor.rgb * gCausUp * uSunColor * 0.22;
  #endif
}
`;

const DIR_OLD = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
let LIGHTS_BEGIN = '';
function lightsBegin(): string {
  if (LIGHTS_BEGIN) return LIGHTS_BEGIN;
  let s = THREE.ShaderChunk.lights_fragment_begin;
  if (!s.includes(DIR_OLD)) console.warn('[v] surface: three.js light chunk changed; key-light shadows fall back to stock');
  s = s.replace(DIR_OLD, /* glsl */`
    float vis_ = receiveShadow ? vitSunShadow( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ], dot( geometryNormal, directLight.direction ) ) : 1.0;
    #ifdef VIT_CLOUDS
      vis_ *= cloudShadow( vWPos );
    #endif
    gSun = vis_; directLight.color *= vis_ * gKeyMask;`);
  // point lights: skip the BRDF where the light cannot reach (most pixels, most lights)
  const i = s.indexOf('getPointLightInfo'), j = s.indexOf('RE_Direct(', i);
  if (i > 0 && j > 0) s = s.slice(0, j) + 'if ( directLight.visible ) ' + s.slice(j);
  return (LIGHTS_BEGIN = own(s));
}

const MAPS = ['map', 'envMap', 'aoMap', 'lightMap', 'bumpMap', 'normalMap', 'emissiveMap', 'metalnessMap', 'roughnessMap', 'anisotropyMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'iridescenceMap', 'iridescenceThicknessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'transmissionMap', 'thicknessMap', 'alphaMap', 'diffuseRoughnessMap', 'transmission'];
// our uniforms get a prefix inside materials, so patches are free to declare the friendly names (tNoise, tOpaque...) themselves
const RE = new RegExp(`\\b(${KEYS.join('|')}|cloudShadow)\\b`, 'g'), own = (s: string): string => s.replace(RE, 'vit_$1');
const oPARS = own(PARS), oROUGH = own(ROUGH), oNORMAL = own(NORMAL), oMAPS = own(AFTER_MAPS), oLIGHTS = own(AFTER_LIGHTS);
export interface CoreShader { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform>; [k: string]: unknown }
/** Inject the core. `pars` = fragment declarations of the material's own patches (to count samplers). */
export function injectSurface(sh: CoreShader, mat: THREE.Material, pars: string): void {
  let f = sh.fragmentShader; if (!f.includes('#define STANDARD') || !f.includes('#include <lights_fragment_begin>')) return;
  const d = mat.userData;
  let used = 2; /* dfgLUT + shadow map */ for (const k of MAPS) if (sh[k]) used++;
  for (const m of pars.matchAll(/uniform\s+(?:lowp |mediump |highp )?\s*sampler\w+\s+([^;]+);/g)) for (const n of m[1].split(',')) used += Number(/\[\s*(\d+)\s*\]/.exec(n)?.[1] ?? 1);
  let free = 16 - used; const def: string[] = []; const need = (n: number): boolean => (free >= n ? ((free -= n), true) : false);
    need(1); // tNoise
  if (SURFACE.ao && !d.noAO && need(1)) def.push('VIT_AO');
  if (SURFACE.pcss && need(1)) def.push('VIT_PCSS');
  if (SURFACE.water && !d.noCaustics && need(1)) { def.push('VIT_WATER'); if (need(1)) def.push('VIT_CAUSTICS'); }
  if (!d.noWet) def.push('VIT_WET');
  if (!d.noClouds) def.push('VIT_CLOUDS');
  if (SURFACE.ssr && !d.noSSR && need(2)) def.push('VIT_SSR');
  if (free < 0) console.warn(`[v] material "${mat.name}" uses ${16 - free} samplers; WebGL2 guarantees 16`);
  for (const k of KEYS) sh.uniforms['vit_' + k] = U[k];
  const head = `${def.map((x) => `#define ${x}`).join('\n')}\n#define VIT_TAPS ${SURFACE.taps}\n#define VIT_SEARCH ${SURFACE.search}\nvec3 gCausUp = vec3(0.0);\n`;
  f = f.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${head}${oPARS}`);
  f = f.replace('#include <normal_fragment_begin>', `${oROUGH}\n#include <normal_fragment_begin>`);
  f = f.replace('#include <clearcoat_normal_fragment_begin>', `${oNORMAL}\n#include <clearcoat_normal_fragment_begin>`);
  f = f.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${WET_F0}`);
  f = f.replace('#include <lights_fragment_begin>', lightsBegin());
  f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${oMAPS}`);
  f = f.replace('#include <opaque_fragment>', 'if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b < 1e5)) outgoingLight = diffuseColor.rgb * 0.1;\n#include <opaque_fragment>');
  f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${oLIGHTS}`);
  sh.fragmentShader = f;
}
