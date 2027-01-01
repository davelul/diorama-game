/** 7 · The Oasis / Oasen — gameplay half. The land itself lives in land.ts. */
import type { Collider, LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { AIR, BOUNDS, CAMELS, COIN, DOVECOTE, FACADE, FIRE, HOUSES, ISLET, LAMP, PALMS, STALLS, WATER_Y, blocked, height, paths, plots } from './land';

const colliders: Collider[] = [
  { c: [DOVECOTE.x, DOVECOTE.z], r: DOVECOTE.r },
  { c: [FACADE.x, FACADE.z], h: [FACADE.hw + 0.6, 1.15], rot: FACADE.rot },
  ...[...Object.values(HOUSES), ...Object.values(STALLS)].map((h): Collider => ({ c: [h.x, h.z], h: [h.hx, h.hz], rot: h.rot })),
  ...CAMELS.map((c): Collider => ({ c: [c.x, c.z], r: c.pose === 'calf' ? 0.55 : 0.85 })),
  { c: [FIRE.x, FIRE.z], r: 0.5 }, { c: [COIN.x, COIN.z], r: 1.1 }, { c: [ISLET.x, ISLET.z], r: ISLET.r + 0.9 },
  { c: [-20.7, -10.9], r: 1.0 }, { c: [-12.7, -12.7], r: 0.6 }, { c: [2.5, -6.25], h: [2.2, 0.14], rot: -0.12 }, { c: [13.6, 1.3], r: 0.3 }, { c: [3.7, 6.9], r: 0.3 },   // sledge, dove-to-be, carpets out to air, braziers
  { c: [-6.3, -21.2], r: 3.6 }, { c: [-26, -8.3], r: 0.9 }, { c: [-19.4, -8], r: 0.8 }, { c: [11, -22.8], r: 1.6 }, { c: [8.5, -9.5], r: 0.8 }, { c: [27, 12.3], r: 1.1 },   // bones of the wyrm, two obelisks, rose quartz, carpet post, the cat (wonders.ts, isle.ts)
  ...PALMS.slice(2).map(([x, z]): Collider => ({ c: [x, z], r: 0.32 })),
];

export const def: LevelDef = {
  id: 'oasis', index: 7,
  name: { en: 'The Oasis', no: 'Oasen' },
  place: { en: 'Where the desert keeps its stars', no: 'Der ørkenen gjemmer stjernene sine' },
  blurb: {
    en: 'At noon you can see stars at the bottom of the well. Three caravans came to find out why, and opened a market instead.',
    no: 'Midt på dagen kan du se stjerner nede i brønnen. Tre karavaner kom for å finne ut hvorfor, og så åpnet de et marked.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [...AIR[0].pts, [24.2, 0.6], [18.6, 3.6], [12.4, 0.6], [9.0, -7.4], [LAMP.x, LAMP.z]], width: 4, gate: { s: AIR[0].s, style: 'loft', w: 1.4, h: 1.4, y: AIR[0].y } },        // from the roof of the house the dune is eating, over the flat roofs
    { pts: [...AIR[1].pts, [-20.4, 16.8], [-12.6, 13.6], [-6.8, 4], [-1.6, -7], [LAMP.x, LAMP.z]], width: 4, gate: { s: AIR[1].s, style: 'loft', w: 1.4, h: 1.4, y: AIR[1].y } },     // over the water, between the palms
  ],
  plots, lamp: LAMP, spawn: { x: 0.9, z: 4.7 },
  mechs: [{
    id: 'sandstorm', name: { en: 'The Sand Spirit', no: 'Sandånden' },
    desc: { en: 'It sweeps in over the dunes when it pleases. Nobody gets through it quickly, and monsters least of all.', no: 'Den feier inn over sanddynene når den selv vil. Ingen kommer fort gjennom, og aller minst monstrene.' },
    kind: 'periodic', x: 21, z: -21, cd: 31, warn: 4, dur: 9,
    shapes: ['all'], effect: { slow: 0.55, dps: 4 },
  }],
  ...CAMPAIGN.oasis,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
