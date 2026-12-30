import type { LevelDef } from '../types';
import { fbm2, smooth } from '@/core/math';
import { Path } from '@/sim/path';

/** Neutral proving ground: a road, a hill, a beach with real water on the +X side. */
const paths = [{ pts: [[-28, -20], [-14, -18], [-6, -8], [-12, 2], [-4, 10], [6, 6], [8, -4], [2, -14]] as [number, number][], width: 3 }];
const P = paths.map((p) => new Path(p.pts, p.width));
const cache = new Map<number, number>();
function height(x: number, z: number): number {
  let h = 1.2 + fbm2(x * 0.06, z * 0.06, 4) * 1.6;
  h += smooth(-14, -30, z) * 5 * (0.6 + 0.4 * fbm2(x * 0.1, z * 0.1));
  const beach = smooth(10, 24, x + fbm2(z * 0.08, 3.1) * 4);
  h = h * (1 - beach) + -3.2 * beach;
  const d = P[0].nearest(x, z).d; const k = smooth(4.5, 1.6, d);
  return h * (1 - k) + 0.9 * k;
}
export const def: LevelDef = {
  id: 'testbed', index: 0, name: { en: 'Testbed', no: 'Prøvebenk' }, place: { en: 'Fig. 0', no: 'Fig. 0' }, blurb: { en: 'Not for display.', no: 'Ikke for utstilling.' },
  bounds: { type: 'rect', hx: 30, hz: 26, r: 3 },
  height: (x, z) => { const k = Math.round((x + 64) * 8) * 4096 + Math.round((z + 64) * 8); let v = cache.get(k); if (v === undefined) { v = height(Math.round((x + 64) * 8) / 8 - 64, Math.round((z + 64) * 8) / 8 - 64); if (cache.size < 300000) cache.set(k, v); } return v; },
  waterY: -0.2, blocked: (x, z) => Math.abs(x) > 29 || Math.abs(z) > 25 || height(x, z) < -1.0,
  colliders: [], paths, airPaths: [{ pts: [[-28, 10], [-10, 14], [2, -14]], width: 4 }],
  plots: [{ x: -10, z: -14, kind: 'std' }, { x: -13, z: -6, kind: 'std' }, { x: -7, z: -2, kind: 'std', bonus: 'high' }, { x: -10, z: 9, kind: 'std' }, { x: 1, z: 4, kind: 'std' }, { x: 4, z: 11, kind: 'std' }, { x: 3, z: -4, kind: 'std' }, { x: 12, z: 0, kind: 'std' }, { x: 6, z: -11, kind: 'std' }, { x: -2, z: -12, kind: 'std' }, { x: 7, z: 2, kind: 'path' }, { x: -8, z: -11, kind: 'path' }],
  lamp: { x: 2, z: -14, y: 4 }, spawn: { x: -2, z: 0 }, mechs: [],
  roster: { intro: [{ enemy: 'beetle', wave: 1, weight: 1 }], miniboss: { enemy: 'stag', wave: 6 }, boss: { enemy: 'mouse' }, threat: 1 },
  waveCount: 12, startGold: 200, camera: { yaw: 0, pitch: 48, dist: 46 },
};
