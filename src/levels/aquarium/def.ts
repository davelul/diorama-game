/** 10 · The Aquarium / Akvariet — gameplay half. The bottom of the tank lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { LevelDef } from '../types';
import { BOUNDS, LAMP, airPaths, PLACES as P, blocked, colliders, crossing, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'aquarium', index: 10,
  name: { en: 'The Aquarium', no: 'Akvariet' },
  place: { en: 'Fig. 10 — Sea level, 1:1', no: 'Fig. 10 — Havnivå, 1:1' },
  blurb: {
    en: 'Filled in 1911 and never emptied. The diver has stopped waving. The pests have learned to hold their breath.',
    no: 'Fylt i 1911 og aldri tømt. Dykkeren har sluttet å vinke. Skadedyrene har lært seg å holde pusten.',
  },
  // no waterY: there is no shore down here. Everything is under it.
  bounds: BOUNDS, height, waterY: null, blocked, colliders, paths,
  airPaths,
  plots, lamp: LAMP, spawn: { x: 1.4, z: 6.4 },
  mechs: [{
    id: 'pump', name: { en: 'The Air Pump', no: 'Luftpumpa' },
    desc: { en: 'Open the valve. A curtain of bubbles goes up right through the middle, across both roads twice, and nothing with six legs passes through it with dignity.', no: 'Skru opp ventilen. Et teppe av bobler reiser seg tvers gjennom midten, over begge veiene to ganger, og ingenting med seks bein går gjennom det med verdigheten i behold.' },
    kind: 'interact', x: P.valve.x, z: P.valve.z, cd: 32, warn: 1.0, dur: 3.2,
    shapes: crossing.flatMap((at, path) => at.map((s) => ({ path, from: s - 4.8, to: s + 2.4 }))),
    effect: { stun: 1.7, push: 2.6, burst: 18 },
  }],
  ...CAMPAIGN.aquarium,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
