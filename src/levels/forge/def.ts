/** 9 · The Forge / Smia — gameplay half. The land itself lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { LevelDef } from '../types';
import { BOUNDS, LAMP, PLACES as P, blocked, colliders, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'forge', index: 9,
  name: { en: 'The Forge', no: 'Smia' },
  place: { en: 'Fig. 9 — Beneath the mountain, 1:60', no: 'Fig. 9 — Under fjellet, 1:60' },
  blurb: {
    en: 'The fire has been burning since the diorama was built. The insurance company has been informed. Production: buttons, one at a time.',
    no: 'Ilden har brent siden dioramaet ble bygget. Forsikringsselskapet er informert. Produksjon: knapper, én om gangen.',
  },
  bounds: BOUNDS, height, waterY: null, blocked, colliders, paths,
  airPaths: [
    { pts: [[-4.8, -26.5], [-7, -17], [-13, -4], [-9, 9], [2, 12], [12, 6], [16, -4], [15.2, -15.6]], width: 4 },  // in by the opening, with the moonlight
    { pts: [[30.5, 20], [21, 19], [12, 12], [2, 6], [2, -4], [9, -10], [15.2, -15.6]], width: 4 },                  // over the slag field
  ],
  plots, lamp: LAMP, spawn: { x: 6.6, z: -1.6 },
  mechs: [{
    id: 'hammer', name: { en: 'The Trip-Hammer', no: 'Stanghammeren' },
    desc: { en: 'Eleven tonnes, once. Whatever is standing at the anvil will be made into something flatter.', no: 'Elleve tonn, én gang. Det som måtte stå ved ambolten, blir til noe flatere.' },
    kind: 'interact', x: P.lever.x, z: P.lever.z, cd: 32, warn: 1.25, dur: 0.9,
    shapes: [{ x: P.anvil.x + 0.6, z: P.anvil.z + 4.4, r: 8.2 }],
    effect: { burst: 46, stun: 2.2 },
  }],
  ...CAMPAIGN.forge,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
