/** 9 · The Forge / Smia — gameplay half. The land itself lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { LevelDef } from '../types';
import { BOUNDS, FLUE, INTAKE, LAMP, PLACES as P, blocked, colliders, height, paths, plots } from './land';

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
    // out of the bellows' intake high on the back wall, over the hammer and the lake
    { pts: [[INTAKE.x - 0.5, INTAKE.z - 2.96], [INTAKE.x, INTAKE.z], [INTAKE.x + 0.2, INTAKE.z + 1.4], [-10.6, -8], [-13, 1], [-7, 10], [2, 11.6], [12, 6], [16, -4], [15.2, -15.6]], width: 4, gate: { s: 3, style: 'vent', w: 1.7, h: 1.7, y: INTAKE.y } },
    // down the flue by the slag field
    { pts: [[FLUE.x + 1.1, FLUE.z - 2.8], [FLUE.x, FLUE.z], [FLUE.x - 0.6, FLUE.z + 1.5], [21.6, 20.6], [12.6, 14.4], [2, 7], [2, -4], [9, -10], [15.2, -15.6]], width: 4, gate: { s: 3, style: 'vent', w: 1.6, h: 1.6, y: FLUE.y } },
  ],
  plots, lamp: LAMP, spawn: { x: 6.6, z: -1.6 },
  mechs: [{
    id: 'hammer', name: { en: 'The Trip-Hammer', no: 'Stanghammeren' },
    desc: { en: 'Eleven tonnes, once. Whatever is standing at the anvil will be made into something flatter.', no: 'Elleve tonn, én gang. Det som måtte stå ved ambolten, blir til noe flatere.' },
    kind: 'interact', x: P.lever.x, z: P.lever.z, cd: 24, warn: 1.25, dur: 0.9,
    shapes: [{ x: P.anvil.x + 0.6, z: P.anvil.z + 4.4, r: 8.2 }],
    effect: { burst: 80, stun: 2.4 },
  }],
  ...CAMPAIGN.forge,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
