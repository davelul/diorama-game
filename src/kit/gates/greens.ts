/** Moss and turf on a gate in the greens of its diorama: two pots of paint side by side with a drawn edge, instead of one light lime from the shared palette. */
import * as THREE from 'three';
import { U } from '@/render/shared';
import { patchMaterial, type Patch } from '@/render/patch';

/** Two colours; what is green in the finished paint takes one or the other and keeps its brush strokes. Stone, wood and straw are not green enough to be touched. */
export type Greens = readonly [light: string, deep: string];
/** brightness of the palette's own turf, which the two colours stand in for */
const TURF = 0.35;

export function paintGreens(root: THREE.Object3D, [light, deep]: Greens): THREE.Material[] {
  const pot = (c: string): string => { const q = new THREE.Color(c); return `vec3(${[q.r, q.g, q.b].map((x) => (x / TURF).toFixed(4)).join(', ')})`; };
  const patch: Patch = { key: `gate-greens:${light}${deep}`, uniforms: { tNoiseG: U.tNoise }, fragPars: 'uniform sampler2D tNoiseG;',
    fragColor: /* glsl */`{ float g = max(diffuseColor.g, 1e-3), m = smoothstep(0.40, 0.60, (diffuseColor.g - diffuseColor.b)/g)*smoothstep(1.04, 0.94, diffuseColor.r/g);
      if (m > 0.01) { float w = textureLod(tNoiseG, vWPos.xz*0.10 + 0.17, 0.0).r*0.75 + textureLod(tNoiseG, vWPos.xz*0.31 + 0.3, 0.0).g*0.25, e = fwidth(w)*0.7 + 0.004;
        diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.25, 0.65, 0.10))*mix(${pot(deep)}, ${pot(light)}, smoothstep(0.49 - e, 0.49 + e, w)), m); } }` };
  const made = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh || mesh.name !== 'batch:solid') return; const src = mesh.material as THREE.MeshStandardMaterial; let m = made.get(src);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ side: src.side, roughness: src.roughness, metalness: src.metalness }); Object.assign(m.userData, src.userData); const a = m as unknown as Record<string, unknown>, b = src as unknown as Record<string, unknown>;
      if (b.defaultAttributeValues) a.defaultAttributeValues = b.defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; m.name = src.name + '+greens'; patchMaterial(m, ...((src.userData.patches as Patch[]) ?? []), patch); made.set(src, m);
    }
    mesh.material = m;
  });
  return [...made.values()];
}
