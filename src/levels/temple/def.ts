/** 6 · Drowned Temple / Det druknede tempelet — gameplay half. The plan itself lives in land.ts. */
import type { LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { AIR, BOUNDS, LAMP, SWEPT, WATER_Y, WAY, WHEEL, blocked, colliders, height, paths, plots, toWorld } from './land';

export const def: LevelDef = {
  id: 'temple', index: 6,
  name: { en: 'Drowned Temple', no: 'Det druknede tempelet' },
  place: { en: 'Older than the clouds', no: 'Eldre enn skyene' },
  blurb: {
    en: 'The builders could make water do anything except stay. The stone faces have held their breath for a thousand years. One of them is getting tired.',
    no: 'De som bygde her, kunne få vannet til å gjøre alt unntatt å bli. Steinansiktene har holdt pusten i tusen år. Ett av dem begynner å bli sliten.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [...AIR[0].pts, [24.6, -2.6], [20.8, 4.4], [15, 9], [9.2, 8], [5.4, 0.6], toWorld(0, 4.6)], width: 4, gate: { s: AIR[0].s, style: 'hollow', w: 1.5, h: 1.5, y: AIR[0].y } },     // out of the hollow kapok, over the drowned court on the right
    { pts: [...AIR[1].pts, [-21.4, -0.4], [-15.4, 4], [-8.4, 4], [-2.8, -2.4], toWorld(0, 4.6)], width: 4, gate: { s: AIR[1].s, style: 'nest', w: 1.4, h: 1.4, y: AIR[1].y } },   // out of the nest above the basin, past the dam
  ],
  plots, lamp: LAMP, spawn: { x: 1.4, z: -6.8 },
  mechs: [{
    id: 'sluice', name: { en: 'Breath of the Stone', no: 'Steinens pust' },
    desc: { en: 'Turn the wheel, and the old face lets go of its breath. The whole basin comes with it, down the road and over everyone on it.', no: 'Drei på hjulet, så slipper det gamle ansiktet pusten. Hele bassenget følger med, nedover veien og over alle som går der.' },
    kind: 'interact', x: WHEEL.sx, z: WHEEL.sz, cd: 22, warn: 1.5, dur: 8,
    shapes: [{ path: 0, from: WAY.s0 - 6, to: WAY.s1 + 1.5 }, SWEPT], effect: { burst: 60, dps: 14, push: 6, slow: 0.3, air: false },
  }],
  ...CAMPAIGN.temple,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
