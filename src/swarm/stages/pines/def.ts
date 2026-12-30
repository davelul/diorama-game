/** The Pines: a forest at night, with a church in it that somebody still rings. Numbers only; the picture is in art.ts. */
import { stageLand, type StageDef } from '../types';
import { CHURCH, COLLIDERS, HALF, PLACES as P, SPAWN, TRAILS, WATER_Y, blocked, height } from './land';

const at = <K extends string>(kind: K, p: readonly [number, number]): { kind: K; x: number; z: number } => ({ kind, x: p[0], z: p[1] });
export const stage: StageDef = {
  id: 'pines', index: 2, name: { en: 'The Pines', no: 'Furuskogen' },
  place: { en: 'Fig. II — inland, a parish without parishioners', no: 'Fig. II — innover i landet, et sogn uten sognebarn' },
  blurb: { en: 'Old pines, a small church, a charcoal kiln nobody has dared to leave. Mist by midnight. The bell is rung by hand; whose is not recorded.', no: 'Gamle furuer, en liten kirke, en kullmile ingen har våget å gå fra. Tåke ved midnatt. Det ringes for hånd; hvem sin er ikke notert.' },
  land: stageLand('pines', { bounds: { type: 'rect', hx: HALF, hz: HALF, r: 8 }, height, waterY: WATER_Y, blocked, colliders: COLLIDERS, paths: TRAILS }),
  spawn: SPAWN,
  shrines: [at('lamp', P.church), at('lamp', P.kiln), at('lamp', P.trunk), at('lamp', P.tarn), at('lamp', P.store), at('cursed', P.ants), at('cursed', P.struck), at('scales', P.scales), at('fountain', P.well), at('fountain', P.spring), at('stall', P.stall), at('secret', P.troll)],
  crates: { kind: 'lantern', spots: [
    [-9.4, -28], [3.8, -27.6], [-10.4, -40.6], [5.4, -42.4], [14.6, -36.6], [17.6, -28], [22.6, -34.6], [22, -45.4], [41.4, -42.6], [49.6, -45.6],
    [40.4, -27.6], [28, -14.8], [38.4, -13.4], [43, -20.4], [52.4, -8.8], [39.4, 1.4], [51, 3.6], [30, 3.4], [21.4, 9.8], [50.6, 14.4],
    [52.6, 23.4], [40.6, 33.4], [29.4, 33.4], [22.4, 32], [35.4, 45.4], [25.6, 40.4], [50.4, 50], [11.6, 34.6], [-1.4, 44.6], [-5.6, 33],
    [-20.4, 44.6], [-23.4, 47.4], [-37.4, 36.4], [-50.4, 37.6], [-41.4, 28.8], [-30.4, 25.6], [-45.6, 20.4], [-51.4, 28.4], [-39.4, 9.4], [-51.6, 2.4],
    [-35.4, -1.4], [-39.6, -14.6], [-49.4, -15.6], [-29.4, -13.4], [-44.6, -26.4], [-50.4, -32.4], [-27.4, -39.4], [-34.4, -46], [-18.6, -44.4], [-15.4, -18],
    [15.4, -13.6], [-15.6, 13.4], [14.2, 4.4], [-12.4, 24.4], [12.6, 19.4], [-19.6, 2.6],
  ] },
  trick: { id: 'bell', name: { en: 'The church bell', no: 'Kirkeklokka' }, desc: { en: 'It rings on its own account. Everybody within hearing loses the thread for a moment.', no: 'Den ringer for egen regning. Alle innen hørevidde mister tråden et øyeblikk.' }, every: 80, warn: 1.8, dur: 1.6, effect: { kind: 'zone', r: 34, n: 1, dmg: 0, stun: 1.6, push: 3, at: [[CHURCH.x, CHURCH.z + 6]] } },
  camera: { yaw: 0, pitch: 56, dist: 48 },
};
