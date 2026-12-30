/** 11 · Cloud Isles / Skyøyene — gameplay half. The islands themselves live in land.ts. */
import type { LevelDef } from '../types';
import { CAMPAIGN } from '@/content/rosters';
import { BOUNDS, LAMP, PLACES as P, airPaths, blocked, colliders, height, paths, plots } from './land';

export const def: LevelDef = {
  id: 'clouds', index: 11,
  name: { en: 'Cloud Isles', no: 'Skyøyene' },
  place: { en: 'Fig. 11 — Altitude uncertain, 1:200', no: 'Fig. 11 — Usikker høyde, 1:200' },
  blurb: {
    en: 'Held up by brass rods. The catalogue asks us not to mention them. The sheep have been counted several times, with different results.',
    no: 'Holdes oppe av messingstenger. Katalogen ber oss om ikke å nevne dem. Sauene er talt flere ganger, med ulikt resultat.',
  },
  bounds: BOUNDS, height, waterY: null, blocked, colliders, paths, airPaths, plots,
  lamp: LAMP, spawn: { x: 0.9, z: 5.2 },
  mechs: [{
    id: 'storm', name: { en: 'Turn the Weathercock', no: 'Vri værhanen' },
    desc: { en: 'The weather follows the cock, not the other way round. Turn it to thunder, and stand somewhere low.', no: 'Været retter seg etter hanen, ikke omvendt. Vri den til torden, og stå et sted som er lavt.' },
    kind: 'interact', x: P.cock.x + 1.1, z: P.cock.z + 0.2, cd: 45, warn: 1.4, dur: 1.2,
    shapes: ['all'], effect: { burst: 30, stun: 1 },
  }],
  ...CAMPAIGN.clouds,
  camera: { yaw: 0, pitch: 47, dist: 46 },
};
