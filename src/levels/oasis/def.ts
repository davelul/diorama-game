/** 7 · The Oasis / Oasen — gameplay half. The land itself lives in land.ts. */
import type { Collider, LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { BOUNDS, CAMELS, COIN, DOVECOTE, FACADE, FIRE, HOUSES, ISLET, LAMP, PALMS, STALLS, WATER_Y, blocked, height, paths, plots } from './land';

const colliders: Collider[] = [
  { c: [DOVECOTE.x, DOVECOTE.z], r: DOVECOTE.r },
  { c: [FACADE.x, FACADE.z], h: [FACADE.hw + 0.6, 1.15], rot: FACADE.rot },
  ...[...Object.values(HOUSES), ...Object.values(STALLS)].map((h): Collider => ({ c: [h.x, h.z], h: [h.hx, h.hz], rot: h.rot })),
  ...CAMELS.map((c): Collider => ({ c: [c.x, c.z], r: c.pose === 'calf' ? 0.55 : 0.85 })),
  { c: [FIRE.x, FIRE.z], r: 0.5 }, { c: [COIN.x, COIN.z], r: 1.1 }, { c: [ISLET.x, ISLET.z], r: ISLET.r + 0.9 },
  { c: [-20.7, -10.9], r: 1.0 }, { c: [-12.7, -12.7], r: 0.6 }, { c: [2.5, -6.25], h: [2.2, 0.14], rot: -0.12 }, { c: [13.6, 1.3], r: 0.3 }, { c: [3.7, 6.9], r: 0.3 },   // sledge, dove-to-be, carpets out to air, braziers
  ...PALMS.slice(2).map(([x, z]): Collider => ({ c: [x, z], r: 0.32 })),
];

export const def: LevelDef = {
  id: 'oasis', index: 7,
  name: { en: 'The Oasis', no: 'Oasen' },
  place: { en: 'Fig. 7 — One day’s ride from the nearest shade, 1:87', no: 'Fig. 7 — En dagsmarsj fra nærmeste skygge, 1:87' },
  blurb: {
    en: 'Three caravan roads meet here because of the water. The market came for the roads, the doves came for the market. The coin in the dune has not been claimed.',
    no: 'Tre karavaneveier møtes her på grunn av vannet. Basaren kom for veienes skyld, duene for basarens. Mynten i sanddynen er ennå ikke avhentet.',
  },
  bounds: BOUNDS, height, waterY: WATER_Y, blocked, colliders, paths,
  airPaths: [
    { pts: [[30.5, -8], [21, -7.5], [12, -8.5], [LAMP.x, LAMP.z]], width: 4 },                    // over the dunes and the flat roofs
    { pts: [[-30.5, 14], [-18, 12], [-8.5, 3], [-2, -7], [LAMP.x, LAMP.z]], width: 4 },            // over the water, between the palms
  ],
  plots, lamp: LAMP, spawn: { x: 1.6, z: 7.4 },
  mechs: [{
    id: 'sandstorm', name: { en: 'Sandstorm', no: 'Sandstorm' },
    desc: { en: 'Comes in over the dunes when it feels like it. Everyone gets sand in the joints. Pests have more joints.', no: 'Kommer inn over sanddynene når den selv vil. Alle får sand i leddene. Skadedyr har flere ledd.' },
    kind: 'periodic', x: 21, z: -21, cd: 38, warn: 4, dur: 8,
    shapes: ['all'], effect: { slow: 0.55, dps: 3 },
  }],
  ...CAMPAIGN.oasis,
  camera: { yaw: 0, pitch: 48, dist: 46 },
};
