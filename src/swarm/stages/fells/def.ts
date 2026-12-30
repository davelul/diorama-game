/** The Fells: a winter night on the mountain plain. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { BOUNDS, COLLIDERS, PLACES as P, SPAWN, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'fells', index: 3, name: { en: 'The Fells', no: 'Vidda' },
  place: { en: 'Fig. III — above the tree line, January', no: 'Fig. III — over tregrensa, i januar' },
  blurb: { en: 'Follow the sticks and you will find people. Leave them and you will find the wind. The lake is safe to walk on; something large has checked it from below.', no: 'Følg kvistene, så finner du folk. Forlat dem, så finner du vinden. Isen på vannet er trygg; noe stort har kontrollert den fra undersiden.' },
  land: stageLand('fells', { bounds: BOUNDS, height, waterY: null, colliders: COLLIDERS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.summit), at('lamp', P.camp), at('lamp', P.ring), at('lamp', P.birches), at('lamp', P.boathouse), at('cursed', P.cave), at('cursed', P.boulder), at('scales', P.sign), at('fountain', P.spring), at('fountain', P.snowhole), at('stall', P.stall), at('secret', P.rowboat)],
  crates: { kind: 'snowlantern', spots: [
    [-23.9, -52.7], [13.7, -52.3], [-0.2, -50.5], [-37.4, -45.6], [-15.4, -45.4], [27.1, -40.2], [-50, -39.3], [14.3, -38.4], [-8.5, -33.2], [-40.9, -32.1],
    [-22.8, -31.3], [41.3, -28.6], [-52.9, -27.2], [22.5, -26.9], [52.4, -24.8], [-25.2, -19.2], [-38.7, -19.1], [-13.8, -17.8], [36.5, -17.7], [9.4, -16.1],
    [-2.6, -13.4], [47.5, -11.2], [-52.7, -11.1], [24.3, -8.3], [-21.9, -7.7], [-10.4, -4.6], [-18.1, 3.4], [24.8, 3.5], [49.1, 5.2], [-31.4, 7],
    [-48.9, 7.3], [-4.6, 10], [13, 14], [-18, 14.5], [39.2, 14.6], [-32.2, 18.9], [-48.2, 19.9], [22.5, 21.4], [6.2, 24.8], [-18.4, 27.2],
    [33.8, 28.2], [-6.3, 29.2], [49.2, 31], [17.6, 32.1], [-42, 34.5], [45.6, 41.5], [24.2, 43], [-51.7, 43.2], [8.4, 44.5], [-3.5, 45.6],
    [-37.5, 46], [-22.2, 47.2], [33.2, 51.2], [50.4, 51.7],
  ] },
  trick: { id: 'gust', name: { en: 'Snow squall', no: 'Snøkov' }, desc: { en: 'The wind crosses the plain with an armful of snow. It takes everyone along, and asks nobody.', no: 'Vinden går over vidda med fanget fullt av snø. Den tar med seg alle, og spør ingen.' }, every: 55, warn: 2.2, dur: 5, effect: { kind: 'wind', r: 9, len: 90, n: 1, push: 5, slow: 0.55 } },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
