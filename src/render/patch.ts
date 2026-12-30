/**
 * Composable shader patches on top of MeshStandard/MeshPhysicalMaterial.
 * Several systems (triplanar textures, wind, wetness, caustics, hit-flash...) can add code to the same material without fighting over onBeforeCompile.
 *
 * Always available in patched materials:
 *   vertex:   `vWPos`, `vWNrm` varyings are written for you (world space, after your displacement)
 *   fragment: `vWPos`, `vWNrm`, all shared uniforms `U` (uTime, uSunDir, ...)
 *   fragment, everywhere: all of CEL_GLSL (render/cel.ts); from fragColor on you may SET `gInk`, `gRim`, `gFlat` (0..1, start values from mat.userData.ink/rim/flat)
 *   fragment, from fragLight on: `gSun` (key-light visibility 0..1: cast shadow × clouds, stepped), `gLit` (0..1 the finished light/shade ramp); from fragNormal on: `gWet` (x wetness, y puddle, z submerged)
 *     reflectedLight.directDiffuse = the lit part, .indirectDiffuse = the shaded part and the lamps, both already multiplied by the albedo
 * The surface core (render/surface.ts: cel light, wetness, caustics, ink) is added to every Standard/Physical material automatically, patched or not.
 * Opt out with mat.userData: cel: false | noGlobal | noWet | noCaustics | noClouds.
 */
import * as THREE from 'three';
import { U } from './shared';
import { CEL_GLSL } from './cel';
import { CEL_MAT_GLSL, injectSurface, surfaceKey, type CoreShader } from './surface';

export interface Patch {
  /** unique cache key; include option values that change the generated code */
  key: string;
  uniforms?: Record<string, THREE.IUniform>;
  defines?: Record<string, string | number>;
  vertexPars?: string;
  /** after beginnormal_vertex: may modify `objectNormal` */
  vertexNormal?: string;
  /** after begin_vertex: may modify `transformed` (object space) */
  vertexPos?: string;
  /** after worldpos_vertex, only where shadows are read: may overwrite `worldPosition` (vec4), the point that asks "am I in the shade?". Swaying things ask from where they stand at rest */
  vertexShadow?: string;
  fragPars?: string;
  /** after color_fragment: may modify `diffuseColor` */
  fragColor?: string;
  /** after metalnessmap_fragment: may modify `roughnessFactor`, `metalnessFactor` */
  fragRough?: string;
  /** after normal_fragment_maps: may modify view-space `normal` */
  fragNormal?: string;
  /** after emissivemap_fragment: may modify `totalEmissiveRadiance` */
  fragEmissive?: string;
  /** after lights_physical_fragment: may modify the PhysicalMaterial `material` (clearcoat, sheenColor, iridescence... need the matching material feature on) */
  fragPhys?: string;
  /** after lights_fragment_end: may modify `reflectedLight` */
  fragLight?: string;
  /** before opaque_fragment: may modify `outgoingLight` */
  fragOut?: string;
}

const SHARED_DECL = /* glsl */`
uniform float uTime; uniform vec4 uWind; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uDay; uniform float uNight;
uniform float uWetness; uniform float uCloud; uniform float uWaterY; uniform sampler2D tCaustics; uniform vec4 uCausticsRect; uniform sampler2D tWater;
uniform vec3 uSkyTop; uniform vec3 uSkyMid; uniform vec3 uSkyLow;
`;
const SHARED_KEYS = ['uTime', 'uWind', 'uSunDir', 'uSunColor', 'uDay', 'uNight', 'uWetness', 'uCloud', 'uWaterY', 'tCaustics', 'uCausticsRect', 'tWater', 'uSkyTop', 'uSkyMid', 'uSkyLow'] as const;

const join = (ps: Patch[], k: keyof Patch): string => ps.map((p) => (p[k] ? `{ ${p[k]} }\n` : '')).join('');
const raw = (ps: Patch[], k: keyof Patch): string => ps.map((p) => p[k] ?? '').join('\n');

/** Global patches applied to every patched material (cloud shadows, wetness, caustics...). Filled by the render module. */
export const GLOBAL_PATCHES: Patch[] = [];

function apply(mat: THREE.Material, patches: Patch[], sh: THREE.WebGLProgramParametersWithUniforms): void {
  if (mat.shadowSide === null && mat.side === THREE.FrontSide) mat.shadowSide = THREE.FrontSide; // light-facing casters: contact shadows stay attached (our filter handles acne)
  const global = !(mat.userData.noGlobal as boolean), ps = global ? [...patches, ...GLOBAL_PATCHES] : patches;
  for (const k of SHARED_KEYS) sh.uniforms[k] = U[k];
  for (const p of ps) { if (p.uniforms) Object.assign(sh.uniforms, p.uniforms); if (p.defines) Object.assign((sh as any).defines ??= {}, p.defines); }
  let v = sh.vertexShader, f = sh.fragmentShader;
  v = v.replace('#include <common>', `#include <common>\n${SHARED_DECL}\nvarying vec3 vWPos; varying vec3 vWNrm;\n${raw(ps, 'vertexPars')}`);
  v = v.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${join(ps, 'vertexNormal')}`);
  v = v.replace('#include <begin_vertex>', `#include <begin_vertex>\n${join(ps, 'vertexPos')}`);
  v = v.replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
      { vec4 wp_ = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          wp_ = batchingMatrix * wp_;
        #endif
        #ifdef USE_INSTANCING
          wp_ = instanceMatrix * wp_;
        #endif
        vWPos = (modelMatrix * wp_).xyz;
        #ifdef HAS_NORMAL_
          vWNrm = inverseTransformDirection(transformedNormal, viewMatrix);
        #else
          vWNrm = vec3(0.0, 1.0, 0.0);
        #endif
      }`);
  if (ps.some((p) => p.vertexShadow)) v = v.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n${join(ps, 'vertexShadow')}#endif\n`);
  if (v.includes('#include <defaultnormal_vertex>')) v = '#define HAS_NORMAL_\n' + v;
  const fp = raw(ps, 'fragPars');
  const cel = global && f.includes('#define STANDARD') ? CEL_GLSL + CEL_MAT_GLSL : '';
  f = f.replace('#include <common>', `#include <common>\n${SHARED_DECL}${cel}\nvarying vec3 vWPos; varying vec3 vWNrm;\n${fp}`);
  f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${join(ps, 'fragColor')}`);
  f = f.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${join(ps, 'fragRough')}`);
  f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${join(ps, 'fragNormal')}`);
  f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${join(ps, 'fragEmissive')}`);
  f = f.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${join(ps, 'fragPhys')}`);
  f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${join(ps, 'fragLight')}`);
  f = f.replace('#include <opaque_fragment>', `${join(ps, 'fragOut')}\n#include <opaque_fragment>`);
  sh.vertexShader = v; sh.fragmentShader = f;
  if (global) injectSurface(sh as unknown as CoreShader, mat, fp);
}

export function patchMaterial<T extends THREE.Material>(mat: T, ...patches: Patch[]): T {
  mat.userData.patches = patches;
  mat.onBeforeCompile = (sh) => apply(mat, patches, sh);
  mat.customProgramCacheKey = () => (mat.userData.noGlobal ? patches : [...patches, ...GLOBAL_PATCHES]).map((p) => p.key).join('|') + (mat.userData.noGlobal ? '' : surfaceKey(mat));
  return mat;
}

// Plain MeshStandard/PhysicalMaterials get the surface core as well, so nothing in the scene looks out of place.
{
  const proto = THREE.MeshStandardMaterial.prototype;
  proto.onBeforeCompile = function (this: THREE.MeshStandardMaterial, sh: THREE.WebGLProgramParametersWithUniforms): void { if (!this.userData.noGlobal) apply(this, [], sh); };
  proto.customProgramCacheKey = function (this: THREE.MeshStandardMaterial): string { return this.userData.noGlobal ? 'plain' : 'core' + GLOBAL_PATCHES.map((p) => p.key).join('|') + surfaceKey(this); };
}

/** Depth material carrying the same vertex displacement (and alpha test via fragColor when `alpha`), so shadows match wind/animation.
 *  Assign to mesh.customDepthMaterial. If the source says `userData.sways` (it only stirs in the wind, never travels), its shadow is redrawn a few times a second instead of every frame. */
export function depthMaterialFor(src: THREE.Material): THREE.MeshDepthMaterial {
  const d = new THREE.MeshDepthMaterial({ side: src.side });
  const ps = ((src.userData.patches as Patch[]) ?? []).filter((p) => p.vertexPos).map((p) => ({ key: p.key + '#d', uniforms: p.uniforms, defines: p.defines, vertexPars: p.vertexPars, vertexPos: p.vertexPos }));
  d.userData.noGlobal = true; d.userData.sways = !!src.userData.sways;
  patchMaterial(d, ...ps);
  return d;
}
