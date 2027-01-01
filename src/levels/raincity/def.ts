/** 8 · Rain City / Regnbyen — gameplay half. The town plan lives in plan.ts. */
import type { Collider, LevelDef, MechDef, PlotDef } from '../types';
import { pathPlot } from '../helpers';
import { CAMPAIGN } from '@/content/rosters';
import { AIR, GATE_E, GATE_W, HOUSES, HX, HZ, PATHS, R, TERRACES, TOWER, STOP, STOP_X, TRAM_T, UPPER, WATER_Y, canalSd, height, onBridge, railNear, tramTime, RAIL_Z } from './plan';

const plots: PlotDef[] = [
  // upper street: the first ones a good stone's throw from the drain
  { x: -16.4, z: -16.1, kind: 'std' }, { x: -10.0, z: -16.1, kind: 'std' }, { x: 1.7, z: -11.6, kind: 'std' },
  // along the tramline, where Number 9 does half the work
  { x: 0.9, z: -5.4, kind: 'std' }, { x: TERRACES[0].x, z: TERRACES[0].z, kind: 'std', bonus: 'high' }, { x: 4.6, z: 11.3, kind: 'std' }, { x: -0.6, z: 19.2, kind: 'std' },
  // the front: both roads pass here
  { x: 6.2, z: 20.2, kind: 'std' }, { x: 14.6, z: 19.6, kind: 'std' }, { x: 16.4, z: 10.8, kind: 'std' },
  // the island: the inside of the loop
  { x: -19.8, z: 11.6, kind: 'std' }, { x: TERRACES[1].x, z: TERRACES[1].z, kind: 'std', bonus: 'high' }, { x: -18.4, z: 23.6, kind: 'std' },
  // east street and the square
  { x: 18.2, z: 3.4, kind: 'std' }, { x: 25.2, z: 2.6, kind: 'std' }, { x: 23.4, z: -7.2, kind: 'std' }, { x: 13.6, z: -8.9, kind: 'std' }, { x: 16.4, z: -15.4, kind: 'std' },
  pathPlot(PATHS, 0, 21), pathPlot(PATHS, 1, 34), pathPlot(PATHS, 0, 68), pathPlot(PATHS, 0, 93),
];

// The tram takes TRAM_T seconds from the first bell. Every place it runs over is its own mechanism with the same period, going off when the nose arrives.
const nose = (x: number, z: number): number => tramTime(railNear(x, z).s);
const hit = (id: string, x: number, z: number, r: number): MechDef => { const warn = Math.round(nose(x, z) * 30) / 30; return {
  id, name: { en: 'Tram Number 9', no: 'Trikken, linje 9' }, desc: { en: 'Runs on time. Has never braked for insects.', no: 'Går i rute. Har aldri bremset for insekter.' },
  kind: 'periodic', x: 9.5, z: 9.6, cd: 24, warn, dur: Math.round((TRAM_T - warn) * 30) / 30, shapes: [{ x, z, r }], effect: { burst: 150, stun: 0.6, air: false } }; };

const colliders: Collider[] = [
  ...HOUSES.map((h): Collider => ({ c: [h.x, h.z], h: [h.w / 2, h.d / 2], rot: h.rot })),
  // the stop: rails, railings, cattle grids at both ends, and most of the time a tram
  { c: [STOP_X, RAIL_Z], h: [STOP.hx, STOP.hz], rot: 0 },
  { c: [TOWER.x, TOWER.z], h: [TOWER.w / 2 + 0.1, TOWER.w / 2 + 0.1], rot: 0 },
  // pillars of the two gates; between them it stays shut to people, nobody walks on a cloud
  { c: [GATE_E.x, GATE_E.z], h: [GATE_E.hx, GATE_E.hz], rot: 0 }, { c: [GATE_W.x, GATE_W.z], h: [GATE_W.hx, GATE_W.hz], rot: 0 },
  // the rain dragon, the stair of clouds, the moon well, the tree of lanterns, two herons, noodles, the splinter of a storm (marvels.ts)
  { c: [-2.3, -16.3], r: 1.6 }, { c: [22.5, -14], r: 2.2 }, { c: [7.5, -9.5], r: 1.0 }, { c: [-22, -17.6], r: 0.9 }, { c: [-13.6, 22.6], r: 0.6 }, { c: [-3, 23.6], r: 0.6 }, { c: [20.5, 21.8], r: 1.6 }, { c: [26.5, 22.8], r: 0.8 },
];

export const def: LevelDef = {
  id: 'raincity', index: 8, name: { en: 'Rain City', no: 'Regnbyen' }, place: { en: 'Fig. 8 — The lower town, 1:87', no: 'Fig. 8 — Nedre bydel, 1:87' },
  blurb: { en: 'It has rained here since the glue dried. The residents have stopped mentioning it. Tram Number 9 is on time.', no: 'Her har det regnet siden limet tørket. Beboerne har sluttet å nevne det. Trikken går i rute.' },
  bounds: { type: 'rect', hx: HX, hz: HZ, r: R }, height, waterY: WATER_Y,
  blocked: (x, z) => Math.abs(x) > HX - 0.6 || Math.abs(z) > HZ - 0.6 || (canalSd(x, z) < 0.35 && !onBridge(x, z, -0.45)),
  colliders, paths: PATHS, airPaths: AIR, plots,
  lamp: { x: TOWER.x, z: TOWER.z + TOWER.w / 2 + 0.25, y: UPPER + TOWER.dial }, spawn: { x: 8.6, z: 11.4 },
  mechs: [hit('tram', -2.9, 0.6, 2.7), hit('tram2', -3, -4.6, 2.7), hit('tram3', -3.7, -9.7, 2.7), hit('tram4', 21.6, RAIL_Z, 3)],
  ...CAMPAIGN.raincity, camera: { yaw: 0, pitch: 48, dist: 46 },
};
