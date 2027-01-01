/**
 * Clouds that carry. The rails leave the island on a causeway of them at both ends and run on into a long low bank, so the dragon comes out of a cloud and goes back into one; a stair of them in the town ends in the air; and the root of the island stands in a broken collar of them.
 * Every cloud is a handful of round lobes of clearly different sizes on a flat foot, melted together into one skin (a distance field, meshed once), painted by pkCloud like the clouds in the sky: near and far are the same stuff. Solid. One mesh, one draw call.
 */
import * as THREE from 'three';
import { HANG_FRAG, HANG_VERT, hangUniforms } from '@/kit/island';
import { LAYER } from '@/render/shared';
import { Lobes, type Lobe } from './lobes';
import { RAIL_N, RAIL_Z, UPPER, pavement } from './plan';

type V3 = [number, number, number];
/** the stair in the air by the old wall: seven steps. Middle of each, for marvels.ts to lay a slab on */
export const STEPS: V3[] = Array.from({ length: 7 }, (_, k): V3 => { const t = k / 6, a = -0.9 + t * 2.5; return [22.4 + Math.cos(a) * 1.42 * (1 - 0.1 * t) - 0.1, pavement(22.5, -14) + 0.28 + t * 2.2, -14 - Math.sin(a) * 1.42]; });
export const STAIR_AT = { x: 22.5, z: -14, r: 2.2 };

/** painted by pkCloud, like the clouds in the sky. Solid; one draw call */
function paint(g: THREE.BufferGeometry): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ name: 'raincity-clouds', toneMapped: false, uniforms: hangUniforms(),
    vertexShader: /* glsl */`${HANG_VERT} attribute vec3 aC; varying vec3 vW, vN, vC; void main(){ vec3 p = hang(position, aC.x); vW = p; vN = normal; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */`${HANG_FRAG} varying vec3 vW, vN, vC;
      float lump(vec3 p){ return sin(p.x * 2.1 + 1.3 * sin(p.z * 1.7)) * sin(p.y * 2.7 + sin(p.x * 1.9)) * sin(p.z * 2.3 + 1.1 * sin(p.y * 2.1)); }
      void main(){ vec3 n = normalize(vN); n = normalize(n + 0.11 * vec3(lump(vW * 1.1), lump(vW.zxy * 1.1 + 4.0), lump(vW.yzx * 1.1 + 9.0))); float h = clamp((vW.y - vC.y) / max(0.1, vC.z - vC.y), 0.0, 1.0);
        vec3 c = pkCloud(n, normalize(hangLight(vW) + vec3(0.0, 0.45, 0.0)), h, mix(0.62, 1.0, hangSun(vW))); gl_FragColor = vec4(hangFar(c, vW), 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'clouds that carry'; mesh.layers.set(LAYER.FX); mesh.renderOrder = -3; mesh.castShadow = false; mesh.userData.noFit = true; mesh.userData.noContact = true; return mesh;
}

/** the dragon is drawn no further out than this: here it is deep inside the bank */
export const INSIDE = 38.2;
/** how far out the rails are laid on the causeway; from 34 on the bank stands over them */
export const TRACK = 36;
export function clouds(lite: boolean): THREE.Mesh {
  const c = new Lobes('clouds that carry'); for (const [s, y, z] of [[1, pavement(29, RAIL_Z), RAIL_Z], [-1, UPPER, RAIL_N]] as V3[]) {
    // the bank: one narrow dome stands where the dragon goes in (everything between x 36 and 38.2 up to 3.3 over the rails must be inside it), and from there it runs out long and ever lower. Nothing of it is wider than the gate or as high, so from every side the roofs of the gate stand over it and the rails go in under it
    const B: Lobe[] = [[37.9, 1.5, 0, 2.3, 2.2, 2.15], [40.6, 0.7, 0.5, 2.5, 1.7, 2.0], [43.8, 0.25, -0.4, 2.4, 1.25, 1.75], [47.2, 0.0, 0.3, 2.0, 0.85, 1.3], [50.0, -0.15, -0.1, 1.2, 0.55, 0.9], [36.6, 0.1, 2.5, 1.5, 1.15, 1.05], [36.4, 0.15, -2.5, 1.7, 1.3, 1.15], [34.9, -0.5, 2.6, 0.9, 0.62, 0.72], [34.4, -0.5, -2.65, 0.85, 0.6, 0.72], [39.6, 0.1, -2.3, 1.5, 1.1, 1.0], [40.2, -0.1, 2.5, 1.2, 0.9, 0.85], [43.2, -0.2, 1.7, 1.1, 0.75, 0.8],
      [37.4, 3.05, 0.55, 0.95, 0.85, 0.95], [38.7, 3.15, -0.5, 1.05, 0.9, 0.95], [39.5, 2.35, 0.95, 0.85, 0.75, 0.8], [36.2, 2.55, -0.7, 0.72, 0.68, 0.75], [36.1, 2.1, 1.1, 0.66, 0.62, 0.66], [36.3, 1.25, -1.75, 0.66, 0.62, 0.62], [37.2, 1.35, 1.95, 0.72, 0.66, 0.62], [41.3, 1.95, -0.3, 0.9, 0.72, 0.85], [42.7, 1.35, 0.7, 0.72, 0.6, 0.7], [44.6, 1.2, -0.5, 0.75, 0.6, 0.7], [46.5, 0.65, 0.4, 0.66, 0.5, 0.6], [38.6, 1.35, -1.9, 0.75, 0.66, 0.6], [41.8, 0.9, 1.7, 0.66, 0.56, 0.55], [48.6, 0.35, -0.1, 0.5, 0.4, 0.5]];
    c.form(B.map(([x, dy, dz, a, b, e]): Lobe => [s * x, y + dy, z + s * dz, a, b, e]), { k: 0.26, foot: y - 0.95, soft: 0.45, cell: 0.3, top: y + 4, way: [z, y - 0.03, 2.35, s > 0 ? 29.2 : -36.5, s > 0 ? 36.5 : -29.2] });
  }
  // the root stands in cloud: a broken collar, each heap so close that the points of the rock go down into it; highest behind and at the sides. Three gaps: under the widest home and the stair in front, and where the canal comes down in front and in the west
  const F = lite ? 0.72 : 0.42; for (const [x, y, z, w, h, d, t, crest] of [
    [-21, -14.2, 21.5, 19, 9.2, 9.5, 0.06, -0.12], [4.5, -14.6, 22, 17, 8.2, 9, -0.05, 0.16], [21.5, -14.2, 21, 18, 9.6, 9.5, -0.1, 0.05],   // front
    [29, -14.2, 5, 17, 9.2, 9, 1.4, -0.1], [28.5, -13.6, -13, 17, 9.4, 9, 1.72, 0.12], [-29.5, -14.2, 12, 14, 8.6, 9, 1.7, 0.1], [-28.5, -13.6, -14, 17, 9.4, 9, 1.35, -0.12],   // sides
    [17, -13.6, -24, 19, 9.4, 9, 0.06, 0.14], [-3.5, -14.4, -25, 17, 8.2, 9, -0.05, -0.1], [-21.5, -13.8, -23.5, 16, 9.6, 9, 0.1, 0.05], [0, -15.6, 2, 24, 9.4, 18, 0.4, 0],   // behind, and the heart of it
  ] as [number, number, number, number, number, number, number, number][]) c.heap(x, y, z, w, h, d, { turn: t, cell: F, crest });
  // further out and lower, single heads with air between them: each half in the sea
  for (const [x, z, w, h, d, t] of [[-41, 31, 17, 6.4, 8, 0.3], [13, 41, 14, 4.8, 7, -0.1], [43, 27, 18, 7, 9, -0.5], [-50, -6, 15, 6.4, 8, 1.4], [49, -12, 16, 7.2, 8, 1.7], [34, -41, 18, 6.8, 9, 0.5], [-4, -46, 20, 7.4, 9, 0], [-40, -38, 17, 7, 8, -0.6]] as const) c.heap(x, -18.8, z, w, h, d, { turn: t, cell: F * 1.35, fine: 6, bob: 0.14 });
  // where the canal goes: low heaps that take the whole fall
  for (const [x, z, w, h, t] of [[-9.5, 29.4, 8.4, 2.8, 0], [-33.4, -0.5, 7, 2.8, 1.57], [33, 20, 5.2, 2.2, 1.4]] as const) c.heap(x, -14.6, z, w, h, 4.6, { turn: t, cell: 0.36, crest: 0.05 });
  STEPS.forEach((p, k) => { const L: Lobe[] = [[p[0], p[1] - 0.24, p[2], 0.62, 0.26, 0.5], [p[0] - 0.42, p[1] - 0.30, p[2] + 0.16, 0.34, 0.24, 0.32], [p[0] + 0.40, p[1] - 0.32, p[2] + 0.10, 0.36, 0.25, 0.32], [p[0] + 0.05, p[1] - 0.42, p[2] + 0.22, 0.40, 0.24, 0.30]]; if (k === 0) L.push([p[0] + 0.1, p[1] - 0.34, p[2] + 0.5, 0.5, 0.2, 0.34]); c.form(L, { k: 0.06, cell: 0.1, top: p[1] + 0.3 }); });
  const z = STEPS[6]; for (const [dx, dy, dz, r] of [[-0.55, 0.02, -0.3, 0.26], [-0.95, 0.22, -0.25, 0.15], [-1.2, 0.42, -0.2, 0.08]]) c.form([[z[0] + dx, z[1] + dy, z[2] + dz, r, r * 0.86, r]], { k: 0.05, cell: r * 0.34, top: z[1] + dy + r });
  return paint(c.skin(lite));
}
