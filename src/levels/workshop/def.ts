/** 12 · The Workshop / Verkstedet — gameplay half. The desk itself lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { LevelDef } from '../types';
import { BOUNDS, CROSSING, LAMP, PROPS, SPAWN, blocked, colliders, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'workshop', index: 12,
  name: { en: 'The Workshop', no: 'Verkstedet' },
  place: { en: 'Fig. 12 — This desk, 1:1', no: 'Fig. 12 — Dette bordet, 1:1' },
  blurb: {
    en: 'The conservator\'s own desk, at actual size. The coffee is still warm. Everything the pests have learned in the other eleven, they learned from here.',
    no: 'Konservatorens eget skrivebord, i full størrelse. Kaffen er fortsatt varm. Alt skadedyrene kan fra de elleve andre, lærte de her.',
  },
  bounds: BOUNDS, height, waterY: null, blocked, colliders, paths,
  airPaths: [
    { pts: [[-13, -26.5], [-12, -16], [-6, -5], [4, 3], [13, 3], [18, -5], [LAMP.x, LAMP.z]], width: 4 },     // from the window, over the atlas
    { pts: [[-30.5, 20], [-18, 15], [-6, 12], [5, 6], [11, -4], [LAMP.x, LAMP.z]], width: 4 },               // over the stack
    { pts: [[30.5, 20], [21, 15], [12, 9], [9, -1], [11, -9], [LAMP.x, LAMP.z]], width: 4 },                 // past the coffee
  ],
  plots, lamp: LAMP, spawn: SPAWN,
  mechs: [
    {
      id: 'glue', name: { en: 'The Glue Tube', no: 'Limtuben' },
      desc: { en: 'Step on the end. A slow squeeze of glue across the crossing. Nothing leaves in a hurry.', no: 'Tråkk på enden. Limet siger ut over krysset. Ingen går fort derfra.' },
      kind: 'interact', x: PROPS.glue.b[0] + 0.9, z: PROPS.glue.b[1] + 0.9, cd: 36, warn: 1.1, dur: 8,
      shapes: [{ x: CROSSING.x, z: CROSSING.z, r: CROSSING.r }], effect: { slow: 0.25, air: false },
    },
    {
      id: 'tape', name: { en: 'Tug the Tape', no: 'Rykk i målebåndet' },
      desc: { en: 'One good tug at the brass end. The ripple travels the whole last stretch, and so does everyone on it.', no: 'Ett godt rykk i messingenden. Bølgen går gjennom hele siste stykket, og alle som står på det, blir med.' },
      kind: 'interact', x: 10.4, z: -18.6, cd: 48, warn: 0.5, dur: 1.6,
      shapes: [{ path: 1, from: 60, to: 104 }], effect: { burst: 26, stun: 1.2, push: 3.2, air: false },
    },
  ],
  ...CAMPAIGN.workshop,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
