/**
 * The surface core: how every Standard/Physical material in the game is painted (patched or not). See render/cel.ts for the look and docs/kit-render.md for the contract.
 *   two-tone key light with a drawn half-tone, form shade and cast shadow merged into one shape · painted cloud shadows · caustics as a bright net, wet shoreline ·
 *   rain wetness, puddles, ripples · lamps in soft bands · one hard highlight and a two-tone mirror on polished things, metal, lacquer · rim light · line strength for the ink pass
 *
 * Per material (before first render) with `mat.userData`: ink 0..1 (0.6) · rim 0..1 (0) · flat 0..1 (0) · cel: false (keep three's own lighting) · noGlobal (nothing at all) · noWet · noCaustics · noClouds
 * Per pixel, from `fragColor` on, a patch may set `gInk`, `gRim`, `gFlat`; in fragNormal it may multiply `gKeyMask` (what the key light has passed through: own caustics, coloured glass; 1 = nothing). It is drawn in steps: dimmer below about 0.55, a bright net above 1.3. From fragNormal on it may read `gWet` (x wetness, y puddle, z submerged),
 * from fragLight on `gSun` (0..1 key-light visibility: cast shadow and clouds, stepped), `gLit` (0..1 the finished ramp, form included) and `gAO` (always 1 now).
 */
import * as THREE from 'three';
import { U } from './shared';
import { CEL_UNIFORMS } from './cel';
import { CLOUD_GLSL } from './sunshadow';

/** Compile-time switches, driven by Engine from quality and level. Changing them needs `refreshMaterials(scene)`. */
export const SURFACE = { wet: false, water: false, taps: 9 as 1 | 5 | 9 };
export function surfaceKey(m: THREE.Material): string {
  const d = m.userData, s = SURFACE; if (d.cel === false) return 'C0';
  return `C${+s.wet}${+s.water}${s.taps}:${+!!d.noWet}${+!!d.noCaustics}${+!!d.noClouds}`;
}
export function refreshMaterials(root: THREE.Object3D): void {
  root.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) if ((x as THREE.MeshStandardMaterial).isMeshStandardMaterial) x.needsUpdate = true; });
}
/** line, rim and flat of a material live in one uniform, so they never cost a shader of their own. Change `userData.ink` … and set needsUpdate, or write to the vector */
export function celUniform(m: THREE.Material): THREE.IUniform<THREE.Vector4> {
  const d = m.userData, u = (d.celU ??= { value: new THREE.Vector4() }) as THREE.IUniform<THREE.Vector4>;
  u.value.set(d.ink ?? 0.6, d.rim ?? 0, d.flat ?? 0, 0); return u;
}

const KEYS = ['tNoise', 'uShadowInfo', 'uRain', 'uCamPos'] as const;

const PARS = /* glsl */`
uniform sampler2D tNoise; uniform vec4 uShadowInfo; uniform float uRain; uniform vec3 uCamPos;
float gSun = 1.0; float gLit = 1.0; float gAO = 1.0; vec3 gWet = vec3(0.0); float gNet = 0.0; float gCausUp = 0.0; vec3 gKeyMask = vec3(1.0);
${CLOUD_GLSL}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  // share of the light that gets past, blurred over a fixed little disc and cut into a crisp round edge by the ramp: no noise, nothing to crawl
  float vitSunShadow(sampler2DShadow map, vec4 sc, float ndl){
    vec3 c = sc.xyz / sc.w;
    if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
    float tn = min(sqrt(max(0.0, 1.0 - ndl * ndl)) / max(ndl, 0.16), 3.0), w = max(1.35 * uShadowInfo.w, 0.028 / uShadowInfo.z);   // step between taps in uv: at least 3 cm of diorama
    float z = c.z - (0.03 + w * uShadowInfo.z * (0.35 + 1.15 * tn)) / uShadowInfo.y;
    #if VIT_TAPS == 1
      return texture(map, vec3(c.xy, z));
    #elif VIT_TAPS == 5
      float s = texture(map, vec3(c.xy, z)) * 2.0 + texture(map, vec3(c.xy + vec2(w, w * 0.4), z)) + texture(map, vec3(c.xy + vec2(-w * 0.4, w), z)) + texture(map, vec3(c.xy + vec2(-w, -w * 0.4), z)) + texture(map, vec3(c.xy + vec2(w * 0.4, -w), z));
      return s / 6.0;
    #else
      float s = texture(map, vec3(c.xy, z)) * 4.0, d = 0.0;
      s += (texture(map, vec3(c.xy + vec2(w, 0.0), z)) + texture(map, vec3(c.xy - vec2(w, 0.0), z)) + texture(map, vec3(c.xy + vec2(0.0, w), z)) + texture(map, vec3(c.xy - vec2(0.0, w), z))) * 2.0;
      d = texture(map, vec3(c.xy + w, z)) + texture(map, vec3(c.xy - w, z)) + texture(map, vec3(c.xy + vec2(w, -w), z)) + texture(map, vec3(c.xy + vec2(-w, w), z));
      return (s + d) / 16.0;
    #endif
  }
#endif
#ifdef VIT_WET
  vec2 vitRipple(vec2 p, float t){
    vec2 g = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 c = floor(p), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
      vec2 f = fract(p) - 0.5 - (h - 0.5) * 0.45; float k = fract(t * (0.9 + 0.3 * h.y) + h.x), d = length(f) + 1e-4, x = d - k * 0.42;
      g += f / d * smoothstep(0.05, 0.02, abs(x)) * (1.0 - k) * step(h.y, 0.25 + uRain * 0.75);
      p = p * 1.37 + 17.3; t += 0.37;
    }
    return g;
  }
#endif
`;

const ROUGH = /* glsl */`
{
  float shore_ = 0.0, rainW_ = 0.0, wy_ = vWNrm.y * inversesqrt(max(dot(vWNrm, vWNrm), 1e-8));
  #ifdef VIT_WATER
    vec2 wuv_ = (vWPos.xz - uCausticsRect.xy) / uCausticsRect.zw;
    if (uWaterY > -999.0 && all(greaterThan(wuv_, vec2(0.0))) && all(lessThan(wuv_, vec2(1.0)))) {
      vec4 w_ = textureLod(tWater, wuv_, 0.0);
      gWet.z = smoothstep(0.0, 0.25, w_.r - vWPos.y) * step(0.001, w_.g);
      #ifdef VIT_CAUSTICS
        // the net of light on the bed, and its reflection dancing on hulls, piles and quay walls
        float ca_ = dot(textureLod(tCaustics, wuv_, 0.0).rgb, vec3(0.333)), cw_ = max(fwidth(ca_), 0.10), net_ = smoothstep(1.32 - cw_, 1.32 + cw_, ca_), ab_ = vWPos.y - w_.r;
        gNet = net_ * gWet.z;
        gCausUp = net_ * step(0.001, w_.g) * step(0.0, ab_) * smoothstep(2.6, 0.2, ab_) * smoothstep(0.75, 0.2, wy_);
      #endif
      shore_ = w_.a * (1.0 - smoothstep(0.12, 0.26, vWPos.y - max(w_.r, uWaterY))) * (1.0 - gWet.z); gWet.x = max(gWet.z, shore_);
    }
  #endif
  #ifdef VIT_WET
    if (uWetness > 0.001) {
      float up_ = smoothstep(0.35, 0.95, wy_);
      float n_ = texture2D(tNoise, vWPos.xz * 0.037).a * 0.62 + texture2D(tNoise, vWPos.xz * 0.121).r * 0.38;
      rainW_ = uWetness * (0.45 + 0.55 * up_) * (1.0 - gWet.z); gWet.x = max(gWet.x, rainW_);
      float pe_ = n_ - (1.05 - uWetness * 0.52), pw_ = max(fwidth(pe_), 0.006);
      gWet.y = smoothstep(-pw_, pw_, pe_) * smoothstep(0.90, 0.985, wy_) * (1.0 - gWet.z);
    }
  #endif
  if (gWet.x > 0.0) {
    float por_ = (1.0 - metalnessFactor) * smoothstep(0.2, 0.75, roughnessFactor) * gWet.x;
    diffuseColor.rgb = celDeep(diffuseColor.rgb) * mix(1.0, 0.62, por_);
    roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.45), max(rainW_, shore_ * 0.5));
    roughnessFactor = mix(roughnessFactor, 0.05, gWet.y);
  }
}
`;
const NORMAL = /* glsl */`
if (gFlat > 0.0) { vec3 fn_ = (viewMatrix * vec4(vWNrm, 0.0)).xyz; normal = normalize(mix(normal, fn_ * inversesqrt(max(dot(fn_, fn_), 1e-8)), gFlat)); }   // the author's normal, never the side of the card
#ifdef VIT_WET
  if (gWet.y > 0.0 || uRain > 0.01) {
    normal = normalize(mix(normal, nonPerturbedNormal, gWet.y));
    if (uRain > 0.01 && gWet.x > 0.05) {
      float fd_ = smoothstep(0.35, 0.12, fwidth(vWPos.x) + fwidth(vWPos.z));
      if (fd_ > 0.0) { vec2 g_ = vitRipple(vWPos.xz * 1.15, uTime) * uRain * fd_ * (0.02 + 0.30 * gWet.y) * smoothstep(0.7, 0.95, vWNrm.y); normal = normalize(normal + (viewMatrix * vec4(g_.x, 0.0, g_.y, 0.0)).xyz); }
    }
  }
#endif
if (!(dot(normal, normal) > 0.5)) { normal = normalize(vViewPosition); nonPerturbedNormal = normal; }   // degenerate geometry normals must not become NaN
`;

/** stands in for three's lights_fragment_begin + _maps + _end. The names patches know (geometry…, irradiance, radiance, directLight) stay alive. */
const LIGHTS = /* glsl */`
vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition), geometryClearcoatNormal = vec3(0.0);
#ifdef USE_CLEARCOAT
  geometryClearcoatNormal = clearcoatNormal;
#endif
vec3 irradiance = vec3(0.0), radiance = vec3(0.0), clearcoatRadiance = vec3(0.0); IncidentLight directLight;
{
  vec3 N_ = normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz), V_ = normalize((vec4(geometryViewDir, 0.0) * viewMatrix).xyz);
  float ndl_ = dot(N_, uCelDir), form_ = celForm(ndl_), cast_ = 1.0, cloud_ = 1.0;
  #if NUM_DIR_LIGHTS > 0
    directLight.direction = directionalLights[0].direction; directLight.color = directionalLights[0].color; directLight.visible = true;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if (receiveShadow && form_ > 0.2) cast_ = vitSunShadow(directionalShadowMap[0], vDirectionalShadowCoord[0], ndl_);
    #endif
  #endif
  #ifdef VIT_CLOUDS
    cloud_ = cloudShadow(vWPos);
  #endif
  gSun = celRamp(cast_) * cloud_; float ramp_ = celRamp(min(form_, cast_)); gLit = ramp_ * cloud_;
  vec3 alb_ = diffuseColor.rgb; float metal_ = metalnessFactor, wet_ = gWet.x * (1.0 - gWet.z), gloss_ = max(metal_, smoothstep(0.5, 0.16, roughnessFactor)) * (1.0 - 0.9 * gWet.z);
  // paint: light and shade
  vec3 sh_ = celShade(alb_, N_.y), all_ = mix(sh_, celPaint(alb_, ramp_, N_.y), cloud_); sh_ *= 1.0 - gLit;   // the soft edge of a cloud is no half-tone
  reflectedLight.indirectDiffuse += sh_; reflectedLight.directDiffuse += max(all_ - sh_, vec3(0.0));
  { float km_ = dot(gKeyMask, vec3(0.3333)), kw_ = max(fwidth(km_), 0.08); reflectedLight.directDiffuse *= gKeyMask / max(km_, 1e-3) * mix(0.70, 1.0, smoothstep(0.55 - kw_, 0.55 + kw_, km_));
    reflectedLight.directDiffuse += alb_ * uCelKey * 0.50 * smoothstep(1.30 - kw_, 1.30 + kw_, km_) * gSun * step(0.0, ndl_); }
  #ifdef VIT_CAUSTICS
    reflectedLight.directDiffuse += alb_ * uCelKey * (gNet * 0.55 * gSun * step(0.0, ndl_) + gCausUp * 0.32 * (0.35 + 0.65 * gSun));
  #endif
  // lamps
  #if NUM_POINT_LIGHTS > 0
    vec3 lamp_ = vec3(0.0), spark_ = vec3(0.0);
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
      vec3 l_ = pointLights[i].position - geometryPosition; float d2_ = dot(l_, l_), R_ = pointLights[i].distance; if (d2_ >= R_ * R_) continue;
      float iv_ = inversesqrt(max(d2_, 1e-4)), q_ = d2_ / (R_ * R_), f_ = mix(smoothstep(-0.15, 0.45, dot(geometryNormal, l_) * iv_), 0.75, gFlat);
      vec3 e_ = pointLights[i].color * ((1.0 - q_ * q_) * (1.0 - q_ * q_) / max(d2_, 0.35) * RECIPROCAL_PI); lamp_ += e_ * f_;
      if (gloss_ > 0.05) { // the same hard spark, drawn long in a wet street
        vec3 h_ = normalize(l_ * iv_ + geometryViewDir); float w_ = 0.05 + 0.25 * roughnessFactor * roughnessFactor; spark_ += e_ * celStep(1.0 - w_ * 0.22, dot(geometryNormal, h_), 0.002) * f_;
      }
    }
    lamp_ = celBands(lamp_); reflectedLight.indirectDiffuse += alb_ * lamp_ * (1.0 - 0.35 * gLit); reflectedLight.directSpecular += spark_ * gloss_ * mix(vec3(1.0), alb_, metal_) * 1.6;
  #endif
  // polish: one hard highlight, two-tone mirror
  if (gloss_ > 0.02) {
    float fr_ = 1.0 - max(dot(N_, V_), 0.0); fr_ *= fr_; fr_ *= fr_; vec3 m_ = celMirror(reflect(-V_, N_)), tint_ = mix(vec3(1.0), celDeep(alb_), metal_);
    float k_ = gloss_ * mix(0.05 + 0.45 * fr_ + 0.16 * gWet.y, 0.85, metal_);
    reflectedLight.directDiffuse *= 1.0 - 0.45 * metal_; reflectedLight.indirectDiffuse *= 1.0 - 0.30 * metal_;
    m_ *= tint_ * k_ * mix(0.7, 1.0, gLit); reflectedLight.indirectSpecular += m_ * metal_; reflectedLight.directSpecular += m_ * (1.0 - metal_);   // a wet street's sheen stays out of what level patches scale (indirectSpecular)
    // a highlight belongs on something round: on a flat board it would light up the whole board, so there it is only a breath
    float cv_ = length(fwidth(N_)) / max(length(fwidth(vWPos)), 1e-5), rd_ = mix(0.10 + 0.25 * metal_, 1.0, smoothstep(0.10, 0.9, cv_));
    reflectedLight.directSpecular += celGlint(N_, V_, roughnessFactor, gLit) * rd_ * mix(0.75, 1.15, metal_) * mix(vec3(1.0), sqrt(max(alb_, vec3(0.0))), 0.5 * metal_);
  }
  #ifdef USE_CLEARCOAT
    if (material.clearcoat > 0.02) {
      vec3 C_ = normalize((vec4(geometryClearcoatNormal, 0.0) * viewMatrix).xyz); float fc_ = 1.0 - max(dot(C_, V_), 0.0); fc_ *= fc_; fc_ *= fc_;
      clearcoatSpecularIndirect += celMirror(reflect(-V_, C_)) * (0.03 + 0.35 * fc_) * (1.0 - material.clearcoatRoughness) * (1.0 - gWet.z);
      clearcoatSpecularDirect += celGlint(C_, V_, material.clearcoatRoughness, celRamp(min(celForm(dot(C_, uCelDir)), cast_)) * cloud_) * 0.8 * (1.0 - gWet.z);
    }
  #endif
  if (gRim > 0.0) reflectedLight.directSpecular += celRim(N_, V_, gRim, gSun) * (0.35 + 0.65 * alb_);
}
`;
const INK = /* glsl */`
#ifdef OPAQUE
  gl_FragColor.a = celInk(gInk, nonPerturbedNormal);
#endif
`;

const MAPS = ['map', 'envMap', 'aoMap', 'lightMap', 'bumpMap', 'normalMap', 'emissiveMap', 'metalnessMap', 'roughnessMap', 'anisotropyMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'iridescenceMap', 'iridescenceThicknessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'transmissionMap', 'thicknessMap', 'alphaMap', 'diffuseRoughnessMap', 'transmission'];
// our uniforms get a prefix inside materials, so patches are free to declare the friendly names (tNoise, tOpaque...) themselves
const RE = new RegExp(`\\b(${KEYS.join('|')}|cloudShadow)\\b`, 'g'), own = (s: string): string => s.replace(RE, 'vit_$1');
const oPARS = own(PARS), oROUGH = own(ROUGH), oNORMAL = own(NORMAL), oLIGHTS = own(LIGHTS);
/** line, rim and flat: declared early so that patches can set them */
export const CEL_MAT_GLSL = 'uniform vec4 uCelMat; float gInk = 0.6; float gRim = 0.0; float gFlat = 0.0;\n';
export interface CoreShader { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform>; [k: string]: unknown }
/** Inject the core. `pars` = fragment declarations of the material's own patches (to count samplers). */
export function injectSurface(sh: CoreShader, mat: THREE.Material, pars: string): void {
  let f = sh.fragmentShader; if (!f.includes('#define STANDARD') || !f.includes('#include <lights_fragment_begin>')) return;
  const d = mat.userData; Object.assign(sh.uniforms, CEL_UNIFORMS); sh.uniforms.uCelMat = celUniform(mat); if (d.cel === false) return;
  let used = 2; /* dfgLUT + shadow map */ for (const k of MAPS) if (sh[k]) used++;
  for (const m of pars.matchAll(/uniform\s+(?:lowp |mediump |highp )?\s*sampler\w+\s+([^;]+);/g)) for (const n of m[1].split(',')) used += Number(/\[\s*(\d+)\s*\]/.exec(n)?.[1] ?? 1);
  let free = 16 - used; const def: string[] = []; const need = (n: number): boolean => (free >= n ? ((free -= n), true) : false);
  need(1); // tNoise
  if (SURFACE.water && !d.noCaustics && need(1)) { def.push('VIT_WATER'); if (need(1)) def.push('VIT_CAUSTICS'); }
  if (SURFACE.wet && !d.noWet) def.push('VIT_WET');
  if (!d.noClouds) def.push('VIT_CLOUDS');
  if (free < 0) console.warn(`[v] material "${mat.name}" uses ${16 - free} samplers; WebGL2 guarantees 16`);
  for (const k of KEYS) sh.uniforms['vit_' + k] = U[k];
  // what is not a solid leaves the line channel alone; a cut-out with soft edges (alpha to coverage) is never outlined
  const m = mat as THREE.MeshStandardMaterial;
  if (m.blending === THREE.NormalBlending && (m.transparent || m.alphaToCoverage)) {
    const t = m.transparent; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = t ? (m.premultipliedAlpha ? THREE.OneFactor : THREE.SrcAlphaFactor) : THREE.OneFactor; m.blendDst = t ? THREE.OneMinusSrcAlphaFactor : THREE.ZeroFactor;
    m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = t ? THREE.OneFactor : THREE.ZeroFactor;
  }
  const head = `${def.map((x) => `#define ${x}`).join('\n')}\n#define VIT_TAPS ${SURFACE.taps}\n`;
  f = f.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity ); gInk = uCelMat.x; gRim = uCelMat.y; gFlat = uCelMat.z;');
  f = f.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${head}${oPARS}`);
  f = f.replace('#include <normal_fragment_begin>', `${oROUGH}\n#include <normal_fragment_begin>`);
  f = f.replace('#include <clearcoat_normal_fragment_begin>', `${oNORMAL}\n#include <clearcoat_normal_fragment_begin>`);
  f = f.replace('#include <lights_fragment_begin>', oLIGHTS).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');
  f = f.replace('#include <opaque_fragment>', `if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b < 1e5)) outgoingLight = diffuseColor.rgb * 0.1;\n#include <opaque_fragment>\n${INK}`);
  sh.fragmentShader = f;
}
