/** The Attic: the last arena, and the first without a frame round it. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { COLLIDERS, HALF, LOOP, PLACES as P, SPAWN, TRACK, TRAIN, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'attic', index: 6, name: { en: 'The Attic', no: 'Loftet' },
  place: { en: 'Fig. VI — above the cabinet, under the roof', no: 'Fig. VI — over kabinettet, under taket' },
  blurb: { en: 'The floor above all the other floors. Everything here has been put away for later. The train still keeps its timetable.', no: 'Gulvet over alle de andre gulvene. Alt her er satt bort til senere. Toget holder fremdeles rutetiden.' },
  land: stageLand('attic', { bounds: { type: 'rect', hx: HALF, hz: HALF, r: 2 }, height, waterY: null, colliders: COLLIDERS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.dolls), at('lamp', P.gramophone), at('lamp', P.books), at('lamp', P.table), at('lamp', P.chess), at('lamp', P.marbles), at('cursed', P.wardrobe), at('cursed', P.jack), at('scales', P.moon), at('fountain', P.leak), at('stall', P.stall), at('secret', P.mouse)],
  crates: { kind: 'hatbox', spots: [
    [-28.4, -44.4], [-29.6, -33.4], [-45.4, -40.4], [-52.4, -42.6], [-52.0, -33.4], [-42.6, -29.4], [-25.4, -28.6], [-13.4, -41.8], [-12.6, -31.0], [-3.4, -46.4],
    [5.4, -43.6], [6.4, -51.8], [19.8, -52.6], [21.4, -44.6], [16.6, -36.4], [12.4, -29.4], [23.4, -29.6], [28.4, -41.4], [43.6, -39.4], [46.6, -33.4],
    [43.4, -25.4], [37.4, -19.6], [52.6, -21.4], [52.4, -4.4], [38.0, 5.6], [47.4, 6.6], [52.8, 9.8], [38.2, 13.4], [38.4, 23.4], [50.4, 25.6],
    [53.0, 31.8], [28.6, 32.6], [29.6, 39.6], [24.6, 50.4], [35.6, 50.4], [18.4, 49.0], [11.4, 40.6], [-9.6, 36.2], [-16.4, 40.6], [-26.6, 52.4],
    [-31.6, 51.4], [-38.4, 48.4], [-49.6, 50.4], [-52.6, 45.6], [-29.6, 31.6], [-45.0, 22.4], [-51.6, 13.8], [-38.4, 13.0], [-38.6, 2.4], [-52.4, 1.6],
    [-35.8, -26.6], [22.4, 15.6], [-22.6, 14.4], [-21.4, -11.6],
  ] },
  trick: { id: 'train', name: { en: 'The night train', no: 'Nattoget' }, desc: { en: 'Leaves the tunnel now and then and goes once round the carpet. It has right of way, and knows it.', no: 'Går ut av tunnelen av og til og kjører én gang rundt teppet. Det har forkjørsrett, og vet det.' }, every: 75, warn: 2.6, dur: 15, effect: { kind: 'lane', r: TRACK.r1, n: 1, len: TRAIN, dmg: 90, push: 8, path: LOOP } },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
