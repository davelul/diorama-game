import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('All Hallows', 'Allehelgensnatt'), desc: l('Every {n} seconds the largest stand quite still while their souls have a look around.', 'Hvert {n}. sekund står de største bom stille mens sjelene deres ser seg om.'), cost: 430, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'souls', name: l('Soul Lantern', 'Sjelelykt'), role: l('Pays back what falls', 'Betaler tilbake det som faller'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 90 }, { cost: 75 }, { cost: 120 }],
  a: { cost: 200, name: l('Ghost Watch', 'Gjengangere'), desc: l('', '') },
  b: { cost: 195, name: l('Fit to Burst', 'Sprengfull'), desc: l('', '') },
  element: '', light: true, tier: 4, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Long Memory', 'Langt minne'), desc: l('Gathers from {n} steps further away than it shoots.', 'Samler fra {n} skritt lenger unna enn den skyter.'), v: {} },
    { name: l('Heavy Hearts', 'Tunge hjerter'), desc: l('Large ones and crowned ones give twice as many. Small ones only now and then.', 'Store og kronede gir dobbelt så mange. Små bare av og til.'), v: {} }],
  sig: l('A light that fells somebody comes back with company.', 'Et lys som feller noen, kommer tilbake med selskap.'), regalia: l('', ''),
};
