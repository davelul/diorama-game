/** 8 · Rain City / Regnbyen — gameplay half. The town plan lives in plan.ts. */
import type { Collider, LevelDef, MechDef, PlotDef } from '../types';
import { pathPlot } from '../helpers';
import { CAMPAIGN } from '@/content/rosters';
import { AIR, GATE_E, GATE_W, HOUSES, HX, HZ, PATHS, R, TERRACES, TOWER, TRAM_T, UPPER, WATER_Y, canalSd, height, onBridge, railNear, tramTime, RAIL_Z } from './plan';

const plots: PlotDef[] = [
  // upper street
  { x: -23.5, z: -15.8, kind: 'std' }, { x: -16.2, z: -15.8, kind: 'std' }, { x: -9, z: -15.6, kind: 'std' }, { x: 1.7, z: -11.6, kind: 'std' },
  // quay and the corner
  { x: 1.6, z: -2.8, kind: 'std' }, { x: 2.0, z: 2.8, kind: 'std' }, { x: 4.6, z: 11.3, kind: 'std' }, { x: 16.4, z: 10.8, kind: 'std' }, { x: 6.2, z: 20.2, kind: 'std' }, { x: 14.6, z: 19.6, kind: 'std' },
  // the island
  { x: -20.3, z: 12.4, kind: 'std' }, { x: -16.4, z: 17.2, kind: 'std' },
  // east street and the square
  { x: 18.5, z: 3.4, kind: 'std' }, { x: 25.2, z: 2.6, kind: 'std' }, { x: 23.4, z: -7.2, kind: 'std' }, { x: 16.4, z: -15.4, kind: 'std' },
  // roofs and ramparts
  { x: TERRACES[0].x, z: TERRACES[0].z, kind: 'std', bonus: 'high' }, { x: TERRACES[1].x, z: TERRACES[1].z, kind: 'std', bonus: 'high' },
  pathPlot(PATHS, 0, 20), pathPlot(PATHS, 1, 20), pathPlot(PATHS, 0, 68), pathPlot(PATHS, 0, 98),
];

// The tram takes TRAM_T seconds from the first bell. Every place it runs over is its own mechanism with the same period, going off when the nose arrives.
const nose = (x: number, z: number): number => tramTime(railNear(x, z).s);
const hit = (id: string, x: number, z: number, r: number): MechDef => { const warn = Math.round(nose(x, z) * 30) / 30; return {
  id, name: { en: 'Tram Number 9', no: 'Trikken, linje 9' }, desc: { en: 'Runs on time. Has never braked for insects.', no: 'Går i rute. Har aldri bremset for insekter.' },
  kind: 'periodic', x: 9.5, z: 9.6, cd: 24, warn, dur: Math.round((TRAM_T - warn) * 30) / 30, shapes: [{ x, z, r }], effect: { burst: 150, stun: 0.6, heroes: true, air: false } }; };

const colliders: Collider[] = [
  ...HOUSES.map((h): Collider => ({ c: [h.x, h.z], h: [h.w / 2, h.d / 2], rot: h.rot })),
  { c: [TOWER.x, TOWER.z], h: [TOWER.w / 2 + 0.1, TOWER.w / 2 + 0.1], rot: 0 },
  // piers of the two tram portals; the arch itself stays shut to people
  { c: [GATE_E.x, GATE_E.z], h: [GATE_E.hx, GATE_E.hz], rot: 0 }, { c: [GATE_W.x, GATE_W.z], h: [GATE_W.hx, GATE_W.hz], rot: 0 },
];

export const def: LevelDef = {
  id: 'raincity', index: 8, name: { en: 'Rain City', no: 'Regnbyen' }, place: { en: 'Fig. 8 — The lower town, 1:87', no: 'Fig. 8 — Nedre bydel, 1:87' },
  blurb: { en: 'It has rained here since the glue dried. The residents have stopped mentioning it. Tram Number 9 is on time.', no: 'Her har det regnet siden limet tørket. Beboerne har sluttet å nevne det. Trikken går i rute.' },
  bounds: { type: 'rect', hx: HX, hz: HZ, r: R }, height, waterY: WATER_Y,
  blocked: (x, z) => Math.abs(x) > HX - 0.6 || Math.abs(z) > HZ - 0.6 || (canalSd(x, z) < 0.35 && !onBridge(x, z, -0.45)),
  colliders, paths: PATHS, airPaths: AIR, plots,
  lamp: { x: TOWER.x, z: TOWER.z + TOWER.w / 2 + 0.25, y: UPPER + TOWER.dial }, spawn: { x: 8.6, z: 11.4 },
  mechs: [hit('tram', -2.9, 0.6, 2.7), hit('tram2', -3, -4.6, 2.7), hit('tram3', -3.5, -9.7, 2.7), hit('tram4', 21.6, RAIL_Z, 3)],
  ...CAMPAIGN.raincity, camera: { yaw: 0, pitch: 48, dist: 46 },
};
