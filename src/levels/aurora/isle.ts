/**
 * The island under the fjord. A glacier that broke off a mountain and never came down: the keel hangs under the ship, the open water in front on the right runs over the edge and has frozen half way, and frost crystal has grown wherever the ice was ever wounded.
 * Numbers, and what the kit's own meshes are dressed with; no renderer.
 */
import * as THREE from 'three';
import type { V3 } from '@/kit';
import { type Bay, type IslandKit, type IslandOpts, type RockLook, paintMaterial } from '@/kit/island';
import { lerp, noise2, smooth } from '@/core/math';
import { LAYER } from '@/render/shared';
import { WATER_Y, surface } from './land';

/** bites out of the edge, only where nobody can walk: open water, glacier, the cliff behind the hamlet */
export const BAYS: Bay[] = [{ x: 34.5, z: 30.5, r: 12.5 }, { x: 9.5, z: -31.5, r: 8.2 }, { x: 35.5, z: -24, r: 7.6 }, { x: -35, z: -31, r: 9 }, { x: -9.5, z: -31, r: 7 }];
/** rock that has been ice for so long that it has forgotten the difference: deep blue below, so that the snow on top is seen against the white clouds */
const GLACIER: RockLook = { top: '#c6daf4', mid: '#5a80cc', low: '#26398f', band: '#4868b6', moss: '#f2f8ff', moss2: '#ffffff' };
export const ISLE: IslandOpts = {
  look: GLACIER, crystal: 'frost', depth: 36, tones: ['#f2fdff', '#a9e6f6', '#5db4e2'], turf: false, trees: ['#5f8fc4', '#f6fbff'],
  peaks: [{ x: 7, z: -5, h: 36, r: 20 }, { x: -17, z: 3, h: 21, r: 13 }, { x: 21, z: 8, h: 14, r: 9 }], bays: BAYS,
  outcrops: [
    // in front, low, so that the whole road is seen over them
    { x: -23, z: 26, w: 9, out: 3.4, drop: 0.7, lean: 1 }, { x: -9.5, z: 26, w: 12, out: 4.6, drop: 0.5, lean: -1 }, { x: 5.5, z: 26, w: 7.5, out: 3.0, drop: 0.9, lean: 1 },
    // the open water side: bare blades of stone that the ice has polished
    { x: 30, z: 9, w: 9, out: 4.4, drop: 0.2, crystal: 2.4, lean: -1 }, { x: 30, z: -4, w: 10, out: 4.0, drop: 0.3, lean: 1 },
    // behind: needles at the glacier, a broad shoulder behind the hamlet
    { x: 21, z: -26, w: 9, out: 4.8, drop: 0.6, spire: 5.0, lean: 1 }, { x: 0, z: -26, w: 8, out: 4.2, drop: 1.6, spire: 3.6, lean: -1 }, { x: -20, z: -26, w: 12, out: 5.4, drop: 1.0, tree: 3.2, lean: 1 },
    // the left side, in the picture all the time
    { x: -30, z: -16, w: 9, out: 3.8, drop: 0.8, crystal: 1.8, lean: -1 }, { x: -30, z: -3, w: 11, out: 5.4, drop: 0.5, lean: 1 }, { x: -30, z: 7, w: 5, out: 2.2, drop: 0.8 }, { x: -30, z: 17, w: 10, out: 4.6, drop: 0.5, lantern: 1.5, lean: -1 },
  ],
  falls: [{ x: 23.5, z: 21.0, width: 6, flow: 0.5, speed: 0.5 }, { x: 15.5, z: 25.6, width: 3.4, flow: 0.45, speed: 0.5 }],
  veins: [[-16, 26], [30, 4], [-30, 10], [2, -24]],
  islets: [
    { x: -45, y: -5, z: -9, r: 4.6, tree: 2, crystal: true, lantern: true, chain: true, bob: 0.25 }, { x: 46, y: -3.5, z: -13, r: 5.4, kind: 'bare', bob: 0.2 }, { x: 43, y: -9, z: 20, r: 3.0, kind: 'bare', bob: 0.3 }, { x: -42, y: -10, z: 21, r: 3.4, kind: 'arch', crystal: true, bob: 0.3 },
    { x: -25, y: -6.5, z: -46, r: 6, tree: 2, crystal: true, tower: 6.2, roof: '#3a66b8', bob: 0.15 }, { x: 19, y: -12, z: 41, r: 2.3, kind: 'bare', bob: 0.3 },
  ],
};
/** the two stands of ice behind the ship, and what the frost has grown elsewhere: [x, z, length of the leader, lean, how many] */
export const SPIRES: [number, number, number, V3, number][] = [
  [11.5, -20.2, 6.5, [-0.10, 1, 0.16], 11], [19, -21.3, 4.2, [0.18, 1, 0.14], 8], [-28.6, -10.6, 2.2, [-0.2, 1, 0.3], 6], [3.8, -20.6, 2.0, [-0.25, 1, 0.3], 6], [27.8, 9.6, 2.0, [0.3, 1, 0.1], 6], [-27.9, 16.2, 1.5, [-0.35, 1, 0.15], 5], [29.0, -7.6, 2.4, [0.3, 1, 0.2], 6], [7.9, 4.1, 0.9, [0.3, 1, -0.2], 4],
];
export const grow = (into: THREE.Group) => (k: IslandKit): void => {
  for (const [x, z, len, lean, n] of SPIRES) { const y = surface(x, z); k.crystals.cluster({ at: [x, y - 0.2, z], dir: lean, r: len * (len > 4 ? 0.125 : 0.15), len, n, spread: len > 4 ? 0.62 : 0.6 }); k.air.halo(x, y + len * 0.42, z, len * 0.95, k.glow, len > 4 ? 0.55 : 0.6); }
  // where the lights come down and stand among the stones at night
  { const x = -5, z = 21.3, y = surface(x, z); k.air.halo(x, y + 0.5, z, 2.8, '#58ffb0', 1.1); k.air.halo(x - 0.3, y + 2.2, z, 2.1, '#58ffc8', 0.9); k.air.halo(x + 0.4, y + 3.9, z - 0.3, 1.7, '#9a7bff', 0.8); for (let i = 0; i < 16; i++) { const a = i * 2.39996, r = 1.5 * Math.sqrt((i + 0.5) / 16); k.air.mote(x + Math.cos(a) * r, y + 0.2 + k.rng.range(0, 1.2), z + Math.sin(a) * r, k.rng.range(2.5, 5), i % 3 ? '#8affc8' : '#b79bff', k.rng.range(0.06, 0.11)); } }
  const edge: number[][] = []; into.add(drifts(k, edge)); icefalls(k, edge);
};
type V2 = [number, number];
/** Snow that has blown out over the front edge and hangs there as a cornice, thick and round, with the stones coming up through it: [x, half its length, how far in, how far out]. Uneven on purpose, and nobody can walk out there. Inside it is no thicker than a hand, so nobody wades */
const DRIFTS: [number, number, number, number][] = [[-25.0, 2.9, 1.7, 1.15], [-20.0, 3.3, 1.0, 1.55], [-15.6, 1.9, 0.7, 0.8], [-11.0, 3.7, 1.9, 1.7], [-5.6, 2.4, 0.9, 1.0], [-1.0, 1.8, 0.6, 0.8], [3.9, 3.0, 1.6, 1.45], [8.4, 2.0, 0.8, 0.9]];
/** `edge` is filled with how far out the snow lies, drift by drift: an icicle under the snow is a blue chip in it */
function drifts(k: IslandKit, edge: number[][]): THREE.Mesh {
  const P: number[] = [], C: number[] = [], H: number[] = [], I: number[] = [], c = new THREE.Color(), top = new THREE.Color('#f5f8ff'), mid = new THREE.Color('#dde7fc'), deep = new THREE.Color('#9fb4ee'), NU = 46, FLAT = 8, NOSE = 7, NV = FLAT + NOSE;
  DRIFTS.forEach(([x0, half, inn, out], n) => {
    const ph = n * 7.3, base = P.length / 3, far: number[] = [];
    for (let i = 0; i <= NU; i++) { const u = (i / NU) * 2 - 1, w = Math.sqrt(Math.max(0, 1 - u * u)), x = x0 + half * u, lobe = smooth(0.25, 0.8, noise2(x * 0.95, ph + 2)), reach = out * w ** 0.6 * (0.62 + 0.55 * lobe), back = inn * w ** 0.6 * (0.75 + 0.5 * noise2(u * half * 0.6 + ph, 8.4)), thick = w ** 0.7 * (0.26 + 0.34 * lobe), g0 = surface(x, 25.9);
      // how the snow lies: on the ice no thicker than a hand, then out over the lip in one soft curve, and round the nose back under itself
      const lie = (v: number): number => (v <= 0 ? surface(x, 26 + Math.min(v, -0.1)) + 0.03 + 0.15 * w * smooth(inn, inn * 0.35, -v) : g0 + 0.03 + 0.15 * w - (0.10 * v + 0.16 * v * v)); far.push(reach + thick);
      for (let j = 0; j <= NV; j++) { const t = Math.min(1, j / FLAT), v = -back + (back + reach) * t, a = (Math.max(0, j - FLAT) / NOSE) * 3.5, y = lie(v) - thick * (1 - Math.cos(a)); P.push(x, t <= 0 || w < 0.01 ? y - 0.10 : y, 26 + v + thick * Math.sin(a)); c.copy(top).lerp(mid, 0.5 * smooth(0.25, 0, t)); if (a > 0) c.lerp(mid, smooth(0.4, 1.3, a)).lerp(deep, smooth(1.3, 2.6, a)); C.push(c.r, c.g, c.b, 0); H.push(0, 1); } }
    edge.push(far); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = base + i * (NV + 1) + j, b = a + NV + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    // and a few long icicles out of the shade under it
    for (let i = 5; i < NU - 4; i += 2 + Math.floor(k.rng.next() * 5)) { const e = far[i], x = x0 + half * ((i / NU) * 2 - 1), y = surface(x, 25.9) - 0.12 * e - 0.45, l = (0.5 + 1.1 * k.rng.next()) * Math.min(1, e), t = k.rocks.top(x, 26 + e * 0.72); if (e < 0.6 || (t !== null && t > y - l * 0.9)) continue; k.crystals.one([x, y + 0.1, 26 + e * 0.72], [0, -1, 0.04], 0.07 + l * 0.07, l, 0, 0.55); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(H, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, paintMaterial()); m.name = 'drifts'; m.layers.set(LAYER.OPAQUE); m.castShadow = false; m.userData.noFit = m.userData.noContact = true; return m;
}
/** Frozen falls. Where the ice meets the open air they hang from its lip under a cap of snow; where stone stands in front they hang from the brow of the stone, root inside it. Never on top of a stone: there an icicle is an empty glass */
function icefalls(k: IslandKit, edge: number[][]): void {
  const snowed = (x: number, z: number): boolean => DRIFTS.some(([x0, half], n) => { const u = (x - x0) / half; if (Math.abs(u) > 1.05) return false; const e = edge[n], i = Math.round((Math.min(1, Math.max(-1, u)) + 1) / 2 * (e.length - 1)); return e[i] > 0.25 && z < 26 + e[i] + 0.12; });
  const R = k.rng, free = (x: number, y: number, z: number, l: number): boolean => { const t = k.rocks.top(x, z); return t === null || t < y - l * 1.15; };
  const lip = (x0: number, z0: number, x1: number, z1: number, n: number, long: number, out: V2): void => { for (let i = 0; i < n; i++) { const t = (i + R.range(0.2, 0.8)) / n, e = Math.sin(t * Math.PI), x = x0 + (x1 - x0) * t + out[0] * R.range(0.05, 0.45), z = z0 + (z1 - z0) * t + out[1] * R.range(0.05, 0.45), l = long * (0.30 + 0.70 * e) * R.range(0.55, 1.1), y = Math.max(WATER_Y, Math.min(surface(x - out[0], z - out[1]), 0.2)) - 0.22, r = 0.10 + l * 0.085; if (!free(x, y, z, l) || snowed(x, z)) continue; k.crystals.one([x, y, z], [out[0] * 0.10, -1, out[1] * 0.10], r, l, 0, 0.55); k.paint.turn([x, y, z], [[r * 1.12, -0.16, '#dfe9fd'], [r * 1.3, -0.02, '#f4f8ff'], [r * 0.95, 0.16], [0.001, 0.24]], 6, { yaw: i }); } };
  lip(20.2, 23.6, 27.6, 18.0, 15, 4.6, [0.66, 0.75]); lip(12.4, 26, 18.6, 25.4, 9, 3.2, [0.1, 1]); lip(30.0, 4.5, 30.0, 13.2, 9, 2.2, [1, 0]); lip(-30.0, 11, -30.0, 1.5, 9, 2.2, [-1, 0]); lip(-3.4, 26, 1.4, 26, 6, 1.6, [0, 1]);
  // from the brows of the stones: looked for from outside, so that each has stone over it
  const brow = (x0: number, z0: number, x1: number, z1: number, n: number, long: number, out: V2): void => { for (let i = 0; i < n; i++) { const t = (i + R.range(0.15, 0.85)) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; let top = -99; for (let v = 0.4; v < 5; v += 0.4) top = Math.max(top, k.rocks.top(x + out[0] * v, z + out[1] * v) ?? -99); if (top < -2.2 || top > 2.5) continue; const l = long * (0.35 + 0.65 * Math.sin(t * Math.PI)) * R.range(0.5, 1.1), r = 0.09 + l * 0.075, h = k.rocks.touch([x + out[0] * 9, top - 0.42, z + out[1] * 9], [-out[0], 0, -out[1]], 10); if (!h || snowed(h[0], h[2])) continue; const under = k.rocks.top(h[0] + out[0] * 0.28, h[2] + out[1] * 0.28); if (under !== null && under > h[1] - l * 0.75) continue; /* that was a slope and not a brow */ k.crystals.one([h[0] - out[0] * r * 0.55, h[1] + 0.12, h[2] - out[1] * r * 0.55], [out[0] * 0.05, -1, out[1] * 0.05], r, l, 0, 0.55); /* a little snow on its root, or that is an open cup too */ k.paint.turn([h[0] - out[0] * r * 0.6, h[1] + 0.10, h[2] - out[1] * r * 0.6], [[r * 1.12, -0.17, '#cfdcfa'], [r * 1.34, -0.06, '#e6edff'], [r * 1.12, 0.06, '#f5f8ff'], [0.001, 0.13]], 7, { yaw: i }); } };
  brow(-27, 26, -19, 26, 11, 2.0, [0, 1]); brow(-15, 26, -4.5, 26, 13, 2.3, [0, 1]); brow(1.5, 26, 9, 26, 9, 1.9, [0, 1]); brow(30, -8.5, 30, 0.5, 8, 2.2, [1, 0]); brow(-30, -7.5, -30, 1, 8, 2.0, [-1, 0]);
}
