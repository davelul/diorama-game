import type { LevelDef, PathDef, PlotDef } from '../types';
import { gridHeight, pathPlot, shapeGround } from '../helpers';
import { fbm2, smooth } from '@/core/math';

/** Neutral proving ground: a road, a hill, a beach with real water on the +X side. */
const paths: PathDef[] = [{ pts: [[-30.4, -20], [-16, -18], [-6, -8], [-12, 2], [-4, 10], [6, 6], [8, -4], [2, -14]], width: 3 }];
const plots: PlotDef[] = [
  { x: -13, z: -12.5, kind: 'std' }, { x: -13.5, z: -5, kind: 'std' }, { x: -6, z: 0.5, kind: 'std', bonus: 'high' }, { x: -13, z: 9, kind: 'std' }, { x: -0.5, z: 4.6, kind: 'std' }, { x: 5, z: 11.6, kind: 'std' }, { x: 3.6, z: -1.5, kind: 'std' }, { x: 12, z: 0.5, kind: 'std' },
  { x: 11, z: -10.5, kind: 'std' }, { x: -2, z: -12.5, kind: 'std' }, { x: -20, z: -14, kind: 'std' }, { x: -4, z: -4.6, kind: 'std' }, pathPlot(paths, 0, 66), pathPlot(paths, 0, 34),
];
function terrain(x: number, z: number): number {
  let h = 1.2 + fbm2(x * 0.06, z * 0.06, 4) * 1.6 + smooth(-14, -30, z) * 5 * (0.6 + 0.4 * fbm2(x * 0.1, z * 0.1));
  const beach = smooth(12, 24, x + fbm2(z * 0.08, 3.1) * 4); h = h * (1 - beach) - 3.2 * beach; return h;
}
const height = gridHeight(shapeGround(terrain, paths, plots), 30, 26);
export const def: LevelDef = {
  id: 'testbed', index: 0, name: { en: 'Testbed', no: 'Prøvebenk' }, place: { en: 'Fig. 0', no: 'Fig. 0' }, blurb: { en: 'Not for display.', no: 'Ikke for utstilling.' },
  bounds: { type: 'rect', hx: 30, hz: 26, r: 3 },
  height,
  waterY: -0.2, blocked: (x, z) => Math.abs(x) > 29 || Math.abs(z) > 25 || height(x, z) < -1.0,
  colliders: [], paths, airPaths: [{ pts: [[-30.4, 10], [-10, 14], [2, -14]], width: 4 }],
  plots,
  lamp: { x: 2, z: -14, y: 4 }, spawn: { x: -2, z: 0 }, mechs: [],
  roster: { intro: [{ enemy: 'beetle', wave: 1, weight: 1 }], miniboss: { enemy: 'stag', wave: 6 }, boss: { enemy: 'mouse' }, threat: 1 },
  waveCount: 12, startGold: 200, camera: { yaw: 0, pitch: 48, dist: 46 },
};
