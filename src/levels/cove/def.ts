/** 1 · Lighthouse Cove / Kystfyret — gameplay half. The land itself lives in land.ts. */
import { CAMPAIGN } from '@/content/rosters';
import type { Collider, LevelDef } from '../types';
import { BOUNDS, LAMP, LOW_ROAD, PLACES as P, WATER_Y, blocked, height, paths, plots, type Place } from './land';

const site = (p: Place): Collider => ({ c: [p.x, p.z], h: [p.hx, p.hz], rot: p.rot });
const colliders: Collider[] = [{ c: [P.lighthouse.x, P.lighthouse.z], r: P.lighthouse.r }, ...[P.keeper, P.naust, P.house, P.barn, ...P.rorbuer, ...P.racks].map(site)];

export const def: LevelDef = {
  id: 'cove', index: 1,
  name: { en: 'Lighthouse Cove', no: 'Kystfyret' },
  place: { en: 'Fig. 1 — Outer coast, Lofoten, 1:87', no: 'Fig. 1 — Yttersida, Lofoten, 1:87' },
  blurb: {
    en: 'Fishing village, nine inhabitants. The sea is cast resin and has not been told. The keeper has asked for a quiet night since 1911.',
    no: 'Fiskevær, ni innbyggere. Havet er støpt i harpiks, men ingen har sagt det til havet. Fyrvokteren har bedt om en rolig natt siden 1911.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[15, 27], [8.5, 17], [3, 8.5], [4.6, -1.5], [11.5, -9.2], [19.2, -12.6]], width: 4 },      // in from the open sea, over the beach
    { pts: [[-30.5, 12], [-20, 14], [-9, 9], [2, 2], [12, -7], [19.2, -12.6]], width: 4 },  // over the harbour roofs
  ],
  plots, lamp: LAMP, spawn: { x: -4.4, z: 0.8 },
  mechs: [{
    id: 'tide', name: { en: 'Spring Tide', no: 'Springflo' },
    desc: { en: 'The sea draws back. Then it returns for the low road, and for whatever is walking on it.', no: 'Havet trekker seg tilbake. Så kommer det og henter lavveien, og det som måtte gå på den.' },
    kind: 'periodic', x: 8, z: 0, cd: 34, warn: 4.5, dur: 5,
    shapes: [{ path: 0, from: LOW_ROAD.from, to: LOW_ROAD.to }],
    effect: { burst: 34, slow: 0.45, push: 1.6, air: false },
  }],
  ...CAMPAIGN.cove,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
