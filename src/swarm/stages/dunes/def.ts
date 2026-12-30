/** The Dunes: one night in a desert that has run out of an hourglass. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { COLLIDERS, HALF, PLACES as P, SPAWN, TRAILS, WATER_Y, blocked, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'dunes', index: 4, name: { en: 'The Dunes', no: 'Sanddynene' },
  place: { en: 'Fig. IV — inland, formerly at sea', no: 'Fig. IV — innlandet, tidligere til havs' },
  blurb: { en: 'All of this ran out of one hourglass. It has been reported. The caravan moves on at daybreak and has asked not to be woken before that.', no: 'Alt dette har rent ut av ett timeglass. Det er meldt fra. Karavanen drar videre ved daggry og har bedt om å ikke bli vekket før den tid.' },
  land: stageLand('dunes', { bounds: { type: 'rect', hx: HALF, hz: HALF, r: 7 }, height, waterY: WATER_Y, blocked, colliders: COLLIDERS, paths: TRAILS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.ruin), at('lamp', P.glass), at('lamp', P.stone), at('lamp', P.tree), at('lamp', P.anchor), at('cursed', P.bones), at('cursed', P.camel), at('scales', P.flags), at('fountain', P.pool), at('fountain', P.cistern), at('stall', P.stall), at('secret', P.secret)],
  crates: { kind: 'urn', spots: [
    [-3.6, -28.4], [11.6, -28.6], [-3.4, -44.6], [12.8, -44.4], [18.8, -36.4], [-10.8, -30.2], [-19.4, -37.2], [-29.6, -26.2], [-17.2, -26.6], [-34.4, -22.6],
    [-45.4, -19.4], [-30.4, -14.8], [-44.6, -8.4], [-33.4, -2.6], [-22.4, -12.6], [-52.6, 14.6], [-37.4, 8.6], [-40.4, 16.4], [-51.4, 24.4], [-22.6, 21.4],
    [-17.4, 33.4], [-24.4, 40.4], [-36.6, 43.6], [-12.4, 31.4], [-14.4, 41.4], [9.4, 40.6], [-2.6, 35.4], [22.6, 36.4], [27.4, 44.4], [16.4, 45.6],
    [31.4, 39.4], [36.4, 46.4], [52.4, 45.4], [52.4, 29.4], [43.6, 14.4], [36.4, 9.4], [30.4, 5.4], [47.4, 5.6], [39.4, -8.6], [51.6, -13.4],
    [32.6, -20.4], [44.6, -22.4], [51.4, -28.4], [47.4, -44.4], [33.4, -44.4], [19.8, -28.4], [22.4, -10.4], [-20.4, 8.4], [20.4, 23.4], [23.4, 6.4],
    [-24.6, -46.4], [-9.4, 20.4], [9.6, 24.6], [52.2, 9.6],
  ] },
  trick: { id: 'sandwall', name: { en: 'Walls of sand', no: 'Vegger av sand' }, desc: { en: 'The desert gets up now and then and moves to the other side of the room. It does not go around.', no: 'Ørkenen reiser seg av og til og går over til den andre siden av rommet. Den går ikke utenom.' }, every: 70, warn: 2.2, dur: 6.5, effect: { kind: 'lane', r: 6, len: 46, n: 2, dmg: 14, slow: 0.5, push: 5 } },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
