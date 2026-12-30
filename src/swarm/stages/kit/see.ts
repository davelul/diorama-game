/**
 * Tall things must not hide the crowd. `seeThrough(group, engine, …)` gives everything below `group` a twin of its material in which whatever stands higher than a figure dissolves, in islands like gaps between leaves,
 * inside an oval of the picture around the player's figure (`engine.focus`). Shapes, shadows and the light on the ground stay as they are; toward the rim of the picture crowns close into a frame.
 * Works for the plant kit and for Batches. The twins are shaders of their own: apply it while building, before the warm-up.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';

export interface SeeOpts { /** half width and half depth of the opening, in units on the ground */ rx?: number; rz?: number; /** heights over the ground between which things begin to dissolve */ from?: number; to?: number; /** size of the islands, units */ leaf?: number }
interface Hole { at: { value: THREE.Vector4 }; r: { value: THREE.Vector4 }; leaf: { value: number }; twins: Map<THREE.Material, THREE.Material> }
const holes = new WeakMap<THREE.WebGLRenderer, Map<string, Hole>>();
/** Call `update()` every frame. */
export function seeThrough(root: THREE.Object3D, engine: Engine, o: SeeOpts = {}): { update(): void } {
  const key = JSON.stringify([o.rx, o.rz, o.from, o.to, o.leaf]); let all = holes.get(engine.renderer); if (!all) holes.set(engine.renderer, (all = new Map()));
  let h = all.get(key); if (!h) all.set(key, (h = { at: { value: new THREE.Vector4(0, 0, 0, 1) }, r: { value: new THREE.Vector4(o.rx ?? 7, o.rz ?? 5.5, o.from ?? 1.7, o.to ?? 3.0) }, leaf: { value: 1 / (o.leaf ?? 0.55) }, twins: new Map() }));
  const H = h, patch: Patch = { key: 'see-through', uniforms: { uSeeAt: H.at, uSeeR: H.r, uSeeLeaf: H.leaf },
    fragPars: /* glsl */`uniform vec4 uSeeAt, uSeeR; uniform float uSeeLeaf;
      float seeHash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
      float seeNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(seeHash(i), seeHash(i + vec3(1,0,0)), f.x), mix(seeHash(i + vec3(0,1,0)), seeHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(seeHash(i + vec3(0,0,1)), seeHash(i + vec3(1,0,1)), f.x), mix(seeHash(i + vec3(0,1,1)), seeHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`,
    // the place on the ground that this bit of leaf or roof covers decides, not the bit itself
    fragColor: /* glsl */`{ float sup = vWPos.y - uSeeAt.y; if (sup > uSeeR.z) { vec3 sd = vWPos - cameraPosition; vec2 sg = cameraPosition.xz + sd.xz*((uSeeAt.y - cameraPosition.y)/min(sd.y, -1e-3)); float sk = length((sg - uSeeAt.xz)/uSeeR.xy);
      if (sk < 1.0) { float sh = (1.0 - smoothstep(0.66, 1.0, sk))*smoothstep(uSeeR.z, uSeeR.w, sup)*uSeeAt.w; if (seeNoise(vWPos*uSeeLeaf)*0.8 + 0.1 < sh) discard; } } }` };
  const twin = (m: THREE.Material): THREE.Material => {
    const had = H.twins.get(m); if (had) return had; const ps = (m.userData.patches as Patch[]) ?? []; if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial || m.transparent || ps.some((p) => p.key === 'see-through')) return m;
    const own = m.userData, { patches: _p, ...ud } = own; void _p; m.userData = {}; const t = m.clone(); m.userData = own; Object.assign(t.userData, ud); t.name = m.name + '+see'; patchMaterial(t, ...ps, patch); H.twins.set(m, t); return t; };
  root.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.layers.mask & 1 && !Array.isArray(m.material)) m.material = twin(m.material); });
  return { update() { const f = engine.focus, c = engine.camera.position, d = c.distanceTo(f); H.at.value.set(f.x, f.y - 0.8, f.z, d > 90 || (c.y - f.y) / d < 0.6 ? 0 : 1); /* closed for pictures taken from elsewhere */ } };
}
