/**
 * Coloured shade: sunlight that has been through star silk. Each cloth is a small plane; sand in its shadow follows the ray back up and takes the colour it finds there, and where a star is cut out of the cloth, a star of sunlight lies on the sand.
 * Only on open sand and only right beside the stall: on roads and plots a shadow is an ordinary shadow, or somebody will take it for a rule of the game. (A patch for the terrain: it reads the terrain's own map of distances.)
 */
import * as THREE from 'three';
import { patchMaterial, type Patch } from '@/render/patch';
import type { V3 } from '@/kit';

/** c centre, u half width, v half depth. a = the colour at the front (or the edge of a round one), b = at the back (or its middle) */
export interface Cloth { c: V3; u: V3; v: V3; a: string; b: string; round?: boolean }
export const CLOTHS = 14;
export function shadePatch(list: Cloth[]): Patch {
  const V = (f: (c: Cloth) => V3, d: V3): THREE.Vector3[] => Array.from({ length: CLOTHS }, (_, i) => new THREE.Vector3(...(list[i] ? f(list[i]) : d))), col = (k: 'a' | 'b'): THREE.Color[] => Array.from({ length: CLOTHS }, (_, i) => new THREE.Color(list[i]?.[k] ?? '#000'));
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const c of list) { x0 = Math.min(x0, c.c[0]); x1 = Math.max(x1, c.c[0]); z0 = Math.min(z0, c.c[2]); z1 = Math.max(z1, c.c[2]); }
  return {
    key: 'oasis-shade4', uniforms: { uClC: { value: V((c) => c.c, [0, -99, 0]) }, uClU: { value: V((c) => c.u, [0.01, 0, 0]) }, uClV: { value: V((c) => c.v, [0, 0, 0.01]) }, uClA: { value: col('a') }, uClB: { value: col('b') }, uClN: { value: Array.from({ length: CLOTHS }, (_, i) => list[i]?.round ? -1 : 1) }, uClBox: { value: new THREE.Vector4(x0 - 8, z0 - 8, x1 + 8, z1 + 8) } },
    fragPars: /* glsl */`uniform vec3 uClC[${CLOTHS}], uClU[${CLOTHS}], uClV[${CLOTHS}], uClA[${CLOTHS}], uClB[${CLOTHS}]; uniform float uClN[${CLOTHS}]; uniform vec4 uClBox;`,
    fragLight: /* glsl */`if (gSun < 0.97 && uSunDir.y > 0.04 && vWPos.x > uClBox.x && vWPos.z > uClBox.y && vWPos.x < uClBox.z && vWPos.z < uClBox.w && vWPos.y < 5.0) {
      vec4 wy = texture2D(tField, (vWPos.xz - uRect.xy)/uRect.zw); float keep = smoothstep(0.45, 1.1, wy.x)*smoothstep(0.45, 1.1, wy.y), flat_ = length(uSunDir.xz); vec3 T = vec3(0.0); if (keep > 0.004) for (int i = 0; i < ${CLOTHS}; i++) { vec3 n = cross(uClU[i], uClV[i]); float t = dot(n, uClC[i] - vWPos)/dot(n, uSunDir); if (t < 0.12 || t > 9.0) continue; vec3 q = vWPos + uSunDir*t - uClC[i]; float a = dot(q, uClU[i])/dot(uClU[i], uClU[i]), b = dot(q, uClV[i])/dot(uClV[i], uClV[i]), e = 0.03 + 0.03*t;
        bool rd = uClN[i] < 0.0; float r = length(vec2(a, b)), k = rd ? smoothstep(1.0 + e, 1.0 - e, r) : smoothstep(1.0 + e, 1.0 - e, abs(a))*smoothstep(1.0 + e, 1.0 - e, abs(b)); k *= smoothstep(4.2, 2.2, t*flat_); if (k < 0.002) continue; vec2 m = vec2(a*length(uClU[i]), b*length(uClV[i]))*1.5 + float(i)*3.7, id = floor(m), h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3))))*43758.5), f = abs(m - id - 0.5 - (h - 0.5)*0.34) + 0.002; float sz = 0.16 + 0.15*h.x, st = sqrt(f.x) + sqrt(f.y), so = 0.03 + 0.035*t, star = smoothstep(sqrt(sz) + so, sqrt(sz) - so, st)*step(0.25, h.y);
        vec3 C = mix(mix(uClB[i], uClA[i], rd ? r : b*0.5 + 0.5), vec3(1.55, 1.34, 0.95), star*0.9); T = max(T, k*C); }
      reflectedLight.directDiffuse += T*uCelKey*diffuseColor.rgb*(0.30*keep*(1.0 - gSun)*smoothstep(0.05, 0.12, dot(normalize(vWNrm), uSunDir))); }`,
  };
}
/** Give the meshes of a built batch their own copy of the kit material with extra patches on top. */
export function repatch(root: THREE.Object3D, name: string, ...extra: Patch[]): THREE.Material[] {
  const made = new Map<THREE.Material, THREE.MeshStandardMaterial>(); root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh || mesh.name !== name) return; const src = mesh.material as THREE.MeshStandardMaterial; let m = made.get(src);
    if (!m) { m = new THREE.MeshStandardMaterial({ side: src.side, roughness: src.roughness, metalness: src.metalness }); const q = m as unknown as Record<string, unknown>, s = src as unknown as Record<string, unknown>; q.defaultAttributeValues = s.defaultAttributeValues; m.onBeforeRender = src.onBeforeRender; m.name = src.name + '+'; patchMaterial(m, ...((src.userData.patches as Patch[]) ?? []), ...extra); made.set(src, m); }
    mesh.material = m;
  }); return [...made.values()];
}
