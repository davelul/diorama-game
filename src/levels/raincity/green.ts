/** Late October: small lindens in iron collars, the leaves they have dropped, and strings of bulbs over the clock square. */
import type * as THREE from 'three';
import type { Engine } from '@/render/engine';
import { Rng } from '@/core/rng';
import { plant } from '@/kit/flora';
import { ball, box, cyl, ring, sheet, tube, type Batch, type V3 } from '@/kit';
import { TOWER, UPPER, canalSd, pavement } from './plan';
import { houseD, railD, roadD } from './paving';
import type { Glow } from './glow';

/** x, z, size: none of them stands between the camera and a road or a plot */
export const TREES: [number, number, number][] = [[-26.4, 6.2, 0.74], [-14.2, 6.6, 0.66], [3.4, -14.6, 0.7], [8.2, -9.4, 0.66], [21.8, -15.4, 0.74], [25.0, -11.6, 0.68], [-4.2, 22.4, 0.58]];
export function trees(engine: Engine): THREE.Group {
  return plant(engine, 'roundTree', TREES.map(([x, z, s], i) => ({ x, y: pavement(x, z) - 0.02, z, scale: s, rot: i * 2.3, nx: 0, ny: 1, nz: 0, r: (i * 0.37) % 1 })), { leaf: '#b5701c', leaf2: '#e6ad3c', vary: 0.2, variants: 3 });
}
export function litter(b: Batch, glow: Glow[]): void {
  const R = new Rng('october'); for (const [x, z] of TREES) b.at([x, pavement(x, z), z], 0, () => { b.add(ring(0.62, 0.03, 24, 5), 'iron', { at: [0, 0.03, 0], color: '#2b3a37' }); for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.2832; b.add(box(0.4, 0.03, 0.03, { bevel: 0.006 }), 'iron', { at: [Math.cos(a) * 0.42, 0.03, Math.sin(a) * 0.42], rot: -a, color: '#2b3a37' }); } b.add(cyl(0.6, 0.6, 0.02, 24), 'dirt', { at: [0, 0.0, 0], color: '#5a4636' }); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832; b.add(cyl(0.012, 0.012, 1.0, 5), 'iron', { at: [Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], color: '#2b3a37' }); } for (const y of [0.35, 0.98]) b.add(ring(0.2, 0.014, 16, 4), 'iron', { at: [0, y, 0], color: '#2b3a37' }); });
  // leaves: thick under the trees, thin along kerbs and walls, none on the carriageway where the pests walk
  const C = ['#c9822a', '#e0ab3c', '#a4521f', '#d8952f', '#8a6a2a']; const leaf = (x: number, z: number): void => { if (canalSd(x, z) < 0.25 || roadD(x, z) < 1.66 || railD(x, z) < 1.0 || houseD(x, z) < 0.1 || Math.abs(x) > 29.4 || Math.abs(z) > 25.4) return; const s = R.range(0.07, 0.115), cu = R.range(0.1, 0.35); b.add(sheet(2, 2, (u, v): V3 => { const w = 1 - Math.abs(v * 2 - 1) ** 1.6; return [(u - 0.5) * 1.5 * s * w, cu * s * Math.abs(u - 0.5) * 2 * w + 0.035, (v - 0.5) * 2.1 * s]; }), 'paper', { at: [x, pavement(x, z), z], rot: R.next() * 6.283, color: R.pick(C), jitter: 0.1 }); };
  for (const [x, z, k] of TREES) for (let i = 0; i < 70; i++) { const a = R.next() * 6.283, r = 0.3 + Math.pow(R.next(), 0.7) * 3.1 * k * 1.25; leaf(x + Math.cos(a) * r - 0.4, z + Math.sin(a) * r * 0.85 + 0.2); }
  for (let i = 0; i < 900; i++) { const x = R.range(-29, 29), z = R.range(-20, 25), d = roadD(x, z), h = houseD(x, z); if (Math.abs(d - 1.95) < 0.2 ? R.chance(0.5) : h < 0.7 ? R.chance(0.45) : R.chance(0.05)) leaf(x, z); }
  // bulbs from the tower to the back of the corner house and across to the east row
  const y0 = UPPER + 4.7, w = TOWER.w / 2; for (const [a, c, sag] of [[[TOWER.x - w, y0, TOWER.z + w], [7.6, 5.2, -5.05], 1.25], [[TOWER.x + w, y0, TOWER.z + w], [15.4, 5.2, -5.05], 1.25], [[TOWER.x + w, y0 + 0.1, TOWER.z + w - 0.6], [27.1, pavement(26, -13) + 5.2, -13.2], 1.5]] as [V3, V3, number][]) {
    const P = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t], n = 15; b.add(tube(Array.from({ length: 19 }, (_, k) => P(k / 18)), 0.012, { around: 4, smooth: false }), 'rope.dark', { color: '#2a2a2c' });
    for (let k = 1; k < n; k++) { const p = P(k / n); b.add(cyl(0.022, 0.03, 0.06, 6), 'brass', { at: [p[0], p[1] - 0.06, p[2]] }); b.add(ball(0.052, 8), ['glow', { emissive: 7 }], { at: [p[0], p[1] - 0.1, p[2]], color: k % 5 === 2 ? '#ffb070' : '#ffd596' }); glow.push({ x: p[0], y: p[1] - 0.1, z: p[2], color: '#ffc880', i: k % 2 ? 2.6 : 0, r: 5, halo: 0.42, haloOnly: k % 2 === 0 }); }
  }
}
