/**
 * Kit materials. `mat(name, opts)` → cached material for ordinary meshes. `kitMaterial(variant)` → the shared batch materials.
 * Everything opaque uses one shader (see uber.ts); windows and glass have their own.
 */
import * as THREE from 'three';
import { patchMaterial, depthMaterialFor } from '@/render/patch';
import { LAYER } from '@/render/shared';
import { forge } from '../textures';
import { SURFACES, type SurfaceDef, type SurfaceName, type TopKind } from './surfaces';
import { surfaceId, toPalette, topId, uberPatch } from './uber';
import { glassPatch, windowPatch } from './glass';

export { SURFACES, TOPS, TOP_KINDS, type SurfaceDef, type SurfaceName, type TopKind } from './surfaces';
export { EDGE_MAX, surfaceId, setWorldTop, toPalette, topId } from './uber';

export interface MatOpts extends Partial<SurfaceDef> {
  /** texture size multiplier for this mesh: 0.5 = twice as fine. Small models (heroes, pests, towers' gears) want ~0.3–0.6 */
  scale?: number;
  /** project by the mesh's uv (metric: 1 uv = 1 unit) instead of triplanar */
  uv?: boolean;
  top?: TopKind; topAmount?: number;
  side?: THREE.Side;
  /** extra wear for this mesh, -1..1 */
  wearBy?: number;
  /** for 'glass': index-of-refraction bend 0..1 and tint strength */
  bend?: number; density?: number;
}
const cache = new Map<string, THREE.MeshStandardMaterial>();
const DEFAULTS = { color: [1, 1, 1, 1], aSurf: [0, 0, 0, 0], aLoc: [0, 0, 0], aLN: [0, 1, 0, 0], aEdge: [1, 1, 1, 1], aSway: [0, 0, 0, 0] };
/** paints missing texture layers right before first use */
function hook(m: THREE.Material): void {
  (m as unknown as { defaultAttributeValues: object }).defaultAttributeValues = DEFAULTS;
  m.onBeforeRender = () => { if (forge.pending) forge.flush(); };
}
function uber(v: { sway?: boolean; cut?: boolean }, plain: THREE.Vector4, tint: THREE.Vector4, ptop: THREE.Vector4, side: THREE.Side): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ side, roughness: 1, metalness: 0 });
  patchMaterial(m, uberPatch(v, { uKitPlain: { value: plain }, uKitTint: { value: tint }, uKitPlainTop: { value: ptop } })); hook(m); return m;
}

/**
 * A cached painted material for a plain mesh, e.g. `new THREE.Mesh(geo, mat('brass', { scale: 0.4 }))`.
 * Object-space triplanar by default (wood grain along the object's X axis). A `color` vertex attribute (linear) multiplies the tint.
 * Glass: `mat('glass', { color })` — also call `setLayer(mesh, LAYER.REFRACT)`.
 */
export function mat(name: SurfaceName | 'glass' | (string & {}), opts: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = name + JSON.stringify(opts); const old = cache.get(key); if (old) return old;
  const { scale = 1, uv = false, top, topAmount = 0.7, side = THREE.FrontSide, wearBy = 0, bend, density, color, ...over } = opts; let m: THREE.MeshStandardMaterial;
  if (name === 'glass') { m = glassMaterial(color ?? '#dff2ee', bend ?? 0.5, density ?? 0.5, side); }
  else {
    const c = toPalette(new THREE.Color(color ?? SURFACES[name]?.color ?? '#ffffff'));
    m = uber({}, new THREE.Vector4(surfaceId(name, over), uv ? 1 : 2, 1 / scale, wearBy), new THREE.Vector4(c.r, c.g, c.b, 1), new THREE.Vector4(top ? topId(top) : 0, topAmount * 255, 0, 0), side);
  }
  m.name = 'kit:' + name; cache.set(key, m); return m;
}

function glassMaterial(color: THREE.ColorRepresentation, bend: number, density: number, side: THREE.Side): THREE.MeshStandardMaterial {
  const c = new THREE.Color(color); const m = new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0, side });
  patchMaterial(m, glassPatch({ uKitGlass: { value: new THREE.Vector4(c.r, c.g, c.b, density) }, uKitBend: { value: bend } })); hook(m); return m;
}

export type Variant = 'solid' | 'sheet' | 'cut' | 'window' | 'glass';
const shared: Partial<Record<Variant, THREE.MeshStandardMaterial>> = {}; const depth: Partial<Record<Variant, THREE.MeshDepthMaterial>> = {};
/** The material a Batch bucket uses. solid = everything; sheet = double-sided cloth in the wind; cut = alpha-tested; window; glass. */
export function kitMaterial(v: Variant): THREE.MeshStandardMaterial {
  const old = shared[v]; if (old) return old; let m: THREE.MeshStandardMaterial; const z = (): THREE.Vector4 => new THREE.Vector4();
  if (v === 'window') { m = new THREE.MeshStandardMaterial({ roughness: 0.07, metalness: 0 }); patchMaterial(m, windowPatch()); hook(m); }
  else if (v === 'glass') m = glassMaterial('#ffffff', 0.5, 0.5, THREE.FrontSide);
  else m = uber({ sway: v !== 'solid', cut: v === 'cut' }, z(), z(), z(), v === 'solid' ? THREE.FrontSide : THREE.DoubleSide);
  m.name = 'kit#' + v; m.userData.sways = true; shared[v] = m; return m;
}
export function kitDepthMaterial(v: Variant): THREE.MeshDepthMaterial | undefined { return v === 'sheet' || v === 'cut' ? (depth[v] ??= depthMaterialFor(kitMaterial(v))) : undefined; }
/** Put batch-bucket on its proper render layer */
export const variantLayer = (v: Variant): number => (v === 'glass' ? LAYER.REFRACT : LAYER.OPAQUE);
/** Paint all texture layers requested so far now (call during loading for a hitch-free first frame). */
export function bakeKit(_r?: THREE.WebGLRenderer): void { forge.flush(); }
