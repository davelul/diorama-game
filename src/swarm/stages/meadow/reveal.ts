/**
 * Trees step aside for whoever fights under them. Where ../kit/see.ts cuts a hole in the picture, this asks each tree as a whole: does any of it stand between the camera and the hero? Then trunk, branches and needles thin out together, leaf by leaf, and a short dark foot is left standing.
 * The question is put per tree (root and size of the instance), so a tree is either there, going, or gone: never half a crown in the air. Shadows and the light on the ground stay.
 * For groups from kit/flora only. The twins differ from one another in numbers alone: one more shader for all of them. Apply it while building, before the warm-up. Both arenas use it.
 */
import * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { patchMaterial, type Patch } from '@/render/patch';

export interface RevealOpts { /** how near the hero, or the ray to him, a crown may come before it goes: units of clear ground round him */ open?: number; /** units over which it goes */ band?: number; /** what is left standing, units */ foot?: number }
const VERT = /* glsl */`uniform vec4 uRvAt, uRvTree; uniform vec3 uRvWay; varying vec3 vRv; varying float vRvFoot;
  /** 0 = stands, 1 = gone. The tree covers the ground from its foot to where the ray over its crown comes down */
  float rvGone(vec3 root, float sc){ float H = uRvTree.x*sc, top = root.y + H*0.86; vec2 f = root.xz, g = cameraPosition.xz + (root.xz - cameraPosition.xz)*((uRvAt.y - cameraPosition.y)/min(top - cameraPosition.y, -1.0)); vec2 a = uRvAt.xz - f, b = g - f; float t = clamp(dot(a, b)/max(dot(b, b), 1e-3), 0.0, 1.0);
    float d = length(a - b*t) - uRvTree.y*sc*mix(0.25, 1.0, smoothstep(0.0, 0.45, t)); return (1.0 - smoothstep(uRvWay.x, uRvWay.x + uRvWay.y, d))*uRvAt.w; }
  float rvHash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }`;
const NOISE = /* glsl */`float rvH(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
  float rvN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(rvH(i), rvH(i + vec3(1,0,0)), f.x), mix(rvH(i + vec3(0,1,0)), rvH(i + vec3(1,1,0)), f.x), f.y), mix(mix(rvH(i + vec3(0,0,1)), rvH(i + vec3(1,0,1)), f.x), mix(rvH(i + vec3(0,1,1)), rvH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Call `update()` every frame. */
export function reveal(root: THREE.Object3D, engine: Engine, o: RevealOpts = {}): { update(): void } {
  const at = { value: new THREE.Vector4(0, 0, 0, 0) }, way = { value: new THREE.Vector3(o.open ?? 4, o.band ?? 2.4, o.foot ?? 1.2) };
  root.traverse((q) => {
    const m = q as THREE.Mesh, old = m.material as THREE.Material, ps = old?.userData?.patches as Patch[] | undefined; if (!m.isMesh || !(m.layers.mask & 1) || Array.isArray(m.material) || !ps?.some((p) => p.key.startsWith('flora2:'))) return;
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, H = b.max.y, r = 0.25 * (b.max.x - b.min.x + b.max.z - b.min.z);
    const patch: Patch = { key: 'reveal', uniforms: { uRvAt: at, uRvWay: way, uRvTree: { value: new THREE.Vector2(H, r) } }, vertexPars: VERT.replace('uniform vec4 uRvAt, uRvTree;', 'uniform vec4 uRvAt; uniform vec2 uRvTree;'),
      // a leaf cluster goes as one: it draws together where it sits
      vertexPos: /* glsl */`float sc = length(flM[1].xyz), gone = rvGone(flM[3].xyz, sc), hi = clamp((flM*vec4(position, 1.0)).y - flM[3].y, 0.0, 99.0)/max(uRvTree.x*sc, 0.1); vRv = vec3(gone, hi, 1.0); vRvFoot = hi*uRvTree.x*sc;
        if (gone > 0.0 && floor(aF.x/64.0 + 0.001) > 3.5) { float ord = rvHash(floor((flM*vec4(position, 1.0)).xyz*7.0))*0.62 + (1.0 - hi)*0.26, k = 1.0 - smoothstep(ord, ord + 0.12, gone); transformed = mix(position, transformed, k); vRv.z = k; }`,
      fragPars: /* glsl */`uniform vec3 uRvWay; varying vec3 vRv; varying float vRvFoot; ${NOISE}`,
      fragColor: /* glsl */`if (vRv.x > 0.001) { if (vRv.z < 0.02) discard; bool bark = vFk.x > 1.5 && vFk.x < 2.5; float ft = uRvWay.z*(0.86 + 0.34*rvN(vWPos*1.7));
        if (!bark || vRvFoot > ft) { float ord = rvN(vWPos*1.15)*0.62 + (1.0 - vRv.y)*0.26, w = max(fwidth(ord)*1.2, 0.015); float k = vFk.x > 3.5 ? 1.0 : 1.0 - smoothstep(ord + 0.04 - w, ord + 0.04 + w, vRv.x); diffuseColor.a *= k; if (diffuseColor.a < ${engine.quality.msaa > 0 ? '0.02' : '0.5'}) discard; }
        // what is left of the trunk stands in the shade of the crown one does not see, and is darkest where it is open
        if (bark) { float dk = vRv.x*smoothstep(0.0, uRvWay.z*0.8, vRvFoot); diffuseColor.rgb = gl_FrontFacing ? mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.50, 0.46, 0.60), dk) : vec3(0.030, 0.020, 0.042); } }` };
    const { patches: _p, ...ud } = old.userData; void _p; const keep = old.userData; old.userData = {}; const t = (old as THREE.MeshStandardMaterial).clone(); old.userData = keep; Object.assign(t.userData, ud); t.name = old.name + '+reveal'; patchMaterial(t, ...ps, patch); m.material = t;
  });
  return { update() { const f = engine.focus, c = engine.camera.position, d = c.distanceTo(f); at.value.set(f.x, f.y - 0.8, f.z, d > 90 || (c.y - f.y) / d < 0.6 ? 0 : 1); /* they stand for pictures taken from elsewhere */ } };
}
