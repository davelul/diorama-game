/** 4 · Aurora Fjord / Nordlysfjorden — gameplay half. The land itself lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { LevelDef } from '../types';
import { BOUNDS, LAMP, SAW, WATER_Y, blocked, colliders, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'aurora', index: 4,
  name: { en: 'Aurora Fjord', no: 'Nordlysfjorden' },
  place: { en: 'Fig. 4 — Finnmark, polar night, 1:87', no: 'Fig. 4 — Finnmark, mørketid, 1:87' },
  blurb: {
    en: 'The polar ship Patience, beset since October. The crew describe the situation as stable. The northern lights are hand-dyed silk and may not be touched, although everyone tries.',
    no: 'Polarskuta «Tålmod», innefrosset siden oktober. Mannskapet beskriver situasjonen som stabil. Nordlyset er håndfarget silke og skal ikke berøres, men alle prøver.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[30.5, -4], [20, 4], [9, 9], [-2, 7], [-4, -1], [LAMP.x, LAMP.z]], width: 4 },
    { pts: [[-30.5, 16], [-20, 11], [-12, 6], [-8, -2], [LAMP.x, LAMP.z]], width: 4 },
  ],
  plots, lamp: LAMP, spawn: { x: -8, z: 1.6 },
  mechs: [{
    id: 'icebreak', name: { en: 'Break the Ice', no: 'Knus isen' },
    desc: { en: 'The crew keep an ice saw rigged over the tide crack. One good pull, and the road is a fjord again for a while.', no: 'Mannskapet har issaga klar over tidevannssprekken. Ett godt drag, og veien er fjord igjen en stund.' },
    kind: 'interact', x: SAW.x, z: SAW.z, cd: 38, warn: 1.1, dur: 5.5,
    shapes: [{ path: 0, from: 73, to: 77.2 }, { path: 1, from: 62.8, to: 66.8 }, { path: 1, from: 32.8, to: 37.2 }],
    effect: { burst: 46, slow: 0.4, air: false },
  }],
  ...CAMPAIGN.aurora,
  camera: { yaw: 0, pitch: 47, dist: 46 },
};
