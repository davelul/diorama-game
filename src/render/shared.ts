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
  /** resolved opaque pass, for refraction / soft particles / SSR (valid in REFRACT and FX layers) */
  tOpaque: { value: black as THREE.Texture },
  tOpaqueDepth: { value: white as THREE.Texture },
  uResolution: { value: new THREE.Vector2(1, 1) },
  uCamNearFar: { value: new THREE.Vector2(0.5, 300) },
  uSkyTop: { value: new THREE.Color() }, uSkyMid: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() },
};
export type SharedUniforms = typeof U;

/** Render layers. Put objects on exactly one with `setLayer`. */
export const LAYER = {
  OPAQUE: 0,    // everything solid (alpha-test ok)
  REFRACT: 1,   // water, glass, ice — drawn after the opaque copy; may sample tOpaque/tOpaqueDepth
  FX: 2,        // particles, beams, additive glows, ground decals/rings — drawn last, before post
} as const;
export function setLayer(o: THREE.Object3D, layer: number): void { o.traverse((c) => c.layers.set(layer)); }
