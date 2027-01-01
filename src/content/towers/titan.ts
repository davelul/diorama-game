import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Giant Wakes', 'Jotunen våkner'), desc: l('Every {n} seconds he tries to get up.', 'Hvert {n}. sekund prøver han å reise seg.'), cost: 480, every: 18, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'titan', name: l("Titan's Fist", 'Jotunneve'), role: l('Shakes the ground', 'Rister bakken'),
  desc: l('', ''),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 90 }, { cost: 80 }, { cost: 125 }],
  a: { cost: 205, name: l('Mountain King', 'Bergekongen'), desc: l('', '') },
  b: { cost: 200, name: l('Shock Waves', 'Sjokkbølger'), desc: l('', '') },
  element: '', tier: 4, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Slow and Heavy', 'Tung hånd'), desc: l('Strikes less often, and a good deal harder.', 'Slår sjeldnere, og en god del hardere.'), v: {} },
    { name: l('Impatient', 'Utålmodig'), desc: l('Strikes at once when {n} are standing there.', 'Slår med en gang når det står {n} der.'), v: {} }],
  sig: l('He has another hand.', 'Han har en hånd til.'), regalia: l('', ''),
};
