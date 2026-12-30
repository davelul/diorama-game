/** Uniforms shared by every material in the game. Import `U` and reference entries by identity (never copy `.value`). */
import * as THREE from 'three';

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export const BLACK_TEX = black, WHITE_TEX = white;

export const U = {
  uTime: { value: 0 },
  /** xy = direction (xz plane), z = strength 0..1, w = gust 0..1 */
  uWind: { value: new THREE.Vector4(1, 0, 0.35, 0.3) },
  /** unit vector pointing TOWARD the key light */
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
  uSunColor: { value: new THREE.Color(1, 1, 1) },
  uDay: { value: 0 },
  uNight: { value: 0 },
  uWetness: { value: 0 },
  uCloud: { value: 0 },
  uWaterY: { value: -1000 },
  /** caustics light texture projected on world xz: uv = (xz - uCausticsRect.xy) / uCausticsRect.zw */
  tCaustics: { value: black as THREE.Texture },
  uCausticsRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** water sim heights (r = water surface y, g = depth, b = foam) over the same rect as caustics; for wet shores */
  tWater: { value: black as THREE.Texture },
  /** resolved opaque pass, for refraction / soft particles / SSR (valid in REFRACT and FX layers). Mipmapped on high/ultra: textureLod(tOpaque, uv, lod) for frosted looks, plain image below */
  tOpaque: { value: black as THREE.Texture },
  tOpaqueDepth: { value: white as THREE.Texture },
  uResolution: { value: new THREE.Vector2(1, 1) },
  uCamNearFar: { value: new THREE.Vector2(0.5, 300) },
  uSkyTop: { value: new THREE.Color() }, uSkyMid: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() },
  /** falling rain 0..1: ripple rings on puddles and water. The engine derives it from uWetness unless `engine.rain` is set. */
  uRain: { value: 0 },
  uCamPos: { value: new THREE.Vector3() },
  /** prefiltered sky cube (same texture as scene.environment). Use SKY_GLSL from render/sky.ts to sample it. */
  tEnv: { value: null as unknown as THREE.Texture },
  uEnvLod: { value: 4 },
  /** 256² tiling mipmapped utility noise: r soft fbm, g fine fbm, b veins, a blobs */
  tNoise: { value: white as THREE.Texture },
  /** low-res copy of the key light's shadow map (r = nearest depth in block, g = point depth, both 2d-1). Prefer `sunShadow()` from render/sunshadow.ts. */
  tShadowLo: { value: white as THREE.Texture },
  /** world → shadow map uvz (0..1) */
  uShadowMat: { value: new THREE.Matrix4() },
  /** x = 1/low-res size, y = depth range in units, z = frustum width in units, w = 1/full-res size */
  uShadowInfo: { value: new THREE.Vector4(1 / 1024, 150, 90, 1 / 4096) },
  /** tangent of the key light's apparent radius: penumbra growth per unit of blocker distance */
  uSunSoft: { value: 0.05 },
  /** screen-space bounce light (rgb) and ambient occlusion (a) of the last completed opaque pass; reproject with uReproj */
  tAO: { value: white as THREE.Texture },
  /** x = AO strength (0 until valid), y = GI strength, z = SSR strength */
  uAO: { value: new THREE.Vector4(0, 1, 1, 0) },
  /** world → clip of the frame held by tAO / tOpaque / tOpaqueDepth */
  uReproj: { value: new THREE.Matrix4() },
};
export type SharedUniforms = typeof U;

/** Render layers. Put objects on exactly one with `setLayer`. */
export const LAYER = {
  OPAQUE: 0,    // everything solid (alpha-test ok)
  REFRACT: 1,   // water, glass, ice — drawn after the opaque copy; may sample tOpaque/tOpaqueDepth
  FX: 2,        // particles, beams, additive glows, ground decals/rings — drawn last, before post
  SHADOW: 5,    // never visible, only casts key-light shadows (cheap proxies for complex or refractive things)
} as const;
export function setLayer(o: THREE.Object3D, layer: number): void { o.traverse((c) => c.layers.set(layer)); }
