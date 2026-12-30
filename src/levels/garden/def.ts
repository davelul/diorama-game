/** 5 · Moon Garden / Månehagen — gameplay half. The plan itself lives in land.ts. */
import type { LevelDef } from '../types';
import { BOUNDS, LAMP, LANTERN, WATER_Y, blocked, colliders, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'garden', index: 5,
  name: { en: 'Moon Garden', no: 'Månehagen' },
  place: { en: 'Fig. 5 — Stroll garden, Kyoto style, 1:50', no: 'Fig. 5 — Spaserhage i Kyoto-stil, 1:50' },
  blurb: {
    en: 'The gravel is raked every morning, stone side first. The mountain at the back is borrowed and must be returned.',
    no: 'Grusen rakes hver morgen, steinene først. Fjellet i bakgrunnen er lånt og skal leveres tilbake.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[-9.6, 28.6], [-10, 18], [-8.6, 7], [-2, -3.6], [6, -9], [12.9, -14.2]], width: 4 },   // up the pond, over the bridge
    { pts: [[28.6, 9.5], [23, 6], [15.6, 3], [11.6, -4], [12.9, -14.2]], width: 4 },              // over the bamboo and the court
  ],
  plots, lamp: LAMP, spawn: { x: 5.4, z: -6.4 },
  mechs: [{
    id: 'lanterns', name: { en: 'Light the Lanterns', no: 'Tenn lyktene' },
    desc: { en: 'Light the big stone lantern and all the others follow. Bows and towers work half again as fast for eight seconds.', no: 'Tenn den store steinlykta, så følger de andre etter. Buer og tårn jobber halvannen gang så fort i åtte sekunder.' },
    kind: 'interact', x: LANTERN.x, z: LANTERN.z + 1.3, cd: 40, warn: 0.6, dur: 8,
    shapes: ['all'], effect: { buffRate: 1.5 },
  }],
  roster: {
    intro: [{ enemy: 'moth', wave: 1, weight: 1.2 }, { enemy: 'dustbunny', wave: 1, weight: 1 }, { enemy: 'earwig', wave: 3, weight: 0.8 }, { enemy: 'mold', wave: 5, weight: 0.6 }],
    miniboss: { enemy: 'spider', wave: 7 }, boss: { enemy: 'spider', count: 2 }, threat: 5,
  },
  waveCount: 12, startGold: 240,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
