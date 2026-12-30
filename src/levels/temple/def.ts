/** 6 · Drowned Temple / Det druknede tempelet — gameplay half. The plan itself lives in land.ts. */
import type { LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { BOUNDS, LAMP, WATER_Y, WAY, WHEEL, blocked, colliders, height, paths, plots, toWorld } from './land';

export const def: LevelDef = {
  id: 'temple', index: 6,
  name: { en: 'Drowned Temple', no: 'Det druknede tempelet' },
  place: { en: 'Fig. 6 — The upper lagoon, 1:72', no: 'Fig. 6 — Øvre lagune, 1:72' },
  blurb: {
    en: 'The builders could make water do anything except stop. The faces have been holding their breath ever since.',
    no: 'Byggmestrene fikk vannet til å gjøre alt unntatt å stoppe. Ansiktene har holdt pusten siden.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[17, 26.6], [13.4, 17], [6.6, 7], [4.6, -3], toWorld(0, 4.6)], width: 4 },        // in over the front cut, across the lagoon
    { pts: [[-30.6, 0], [-22, 3.4], [-13.5, 3], [-5.6, -2.6], toWorld(0, 4.6)], width: 4 },    // out of the jungle, past the dam
  ],
  plots, lamp: LAMP, spawn: { x: 1.4, z: -6.8 },
  mechs: [{
    id: 'sluice', name: { en: 'Open the Sluice', no: 'Åpne slusa' },
    desc: { en: 'Turn the stone wheel. The basin empties itself down the processional way, and whoever is walking there goes with it.', no: 'Drei på steinhjulet. Bassenget tømmer seg nedover prosesjonsveien, og den som går der, blir med.' },
    kind: 'interact', x: WHEEL.sx, z: WHEEL.sz, cd: 34, warn: 1.5, dur: 4.5,
    shapes: [{ path: 0, from: WAY.s0 - 6, to: WAY.s1 + 1.5 }], effect: { burst: 52, push: 3.2, slow: 0.4, air: false },
  }],
  ...CAMPAIGN.temple,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
