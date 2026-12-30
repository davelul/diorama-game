/** The Meadow: a Midsummer night by the sea. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { COLLIDERS, HALF, PLACES as P, SPAWN, TRAILS, WATER_Y, blocked, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'meadow', index: 1, name: { en: 'The Meadow', no: 'Enga' },
  place: { en: 'Fig. I — by the sea, Midsummer Eve', no: 'Fig. I — ved sjøen, sankthansaften' },
  blurb: { en: 'The hay is in, the fiddler has gone home, and the bonfire is nobody’s in particular. The night is short here. It will not feel that way.', no: 'Høyet er i hus, spellemannen har gått hjem, og bålet er ikke noens i særdeleshet. Natta er kort her. Den kommer ikke til å føles sånn.' },
  land: stageLand('meadow', { bounds: { type: 'rect', hx: HALF, hz: HALF, r: 8 }, height, waterY: WATER_Y, blocked, colliders: COLLIDERS, paths: TRAILS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.barn), at('lamp', P.glade), at('lamp', P.dance), at('lamp', P.hay), at('lamp', P.bay), at('cursed', P.mound), at('cursed', P.orchard), at('scales', P.scales), at('fountain', P.well), at('fountain', P.spring), at('stall', P.stall), at('secret', P.reeds)],
  crates: { kind: 'milkcan', spots: [
    [-26.6, -38.6], [-38.4, -39.6], [-43.6, -38.2], [-22.6, -34.4], [-25.4, -25.2], [-46.8, -33.6], [-46.6, -10.4], [-38.2, -9.4], [-49.6, -1.6], [-35.6, 1.6],
    [-24.4, 5.6], [-26.4, 13.8], [-37.4, 13.2], [-48.4, 15.4], [-45.4, 24.2], [-33.2, 24.8], [-42.4, 34.4], [-30.4, 34.8], [-22.4, 31.6], [-15.4, 24.4],
    [-8.4, 40], [-3.2, 30.4], [13.4, 38.2], [3.4, 37.6], [10.2, 28.2], [19.6, 20.4], [24.6, 35], [33.6, 31.4], [40.4, 23.4], [45.6, 14.4],
    [51.4, 5.8], [40.6, 6.4], [50.6, -8.8], [38.4, -11.6], [47.6, -20.6], [41.6, -24.6], [34.8, -32.6], [49.4, -40.2], [36.6, -43.2], [30.6, -39.6],
    [28.4, -13.2], [15.8, -23.4], [16.8, -39.4], [10.2, -44], [-2.6, -44.6], [-6.8, -36.4], [-16.6, -42.6], [9.4, -34.2], [-14.8, -12.4], [15.6, -7.4],
    [16.2, 6.4], [-15.8, 9.4], [28.6, 6.2], [-27.6, -11.8],
  ] },
  trick: { id: 'hay', name: { en: 'Loose hay', no: 'Løst høy' }, desc: { en: 'Bales come loose at the top of the hill. They have never learned to stop.', no: 'Baller løsner øverst i bakken. De har aldri lært å stoppe.' }, every: 75, warn: 1.6, dur: 3, effect: { kind: 'lane', r: 2, len: 40, n: 2, dmg: 60, push: 6, dir: 0 } },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
