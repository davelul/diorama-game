import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Mother Comes', 'Mora kommer'), desc: l('Every {n} seconds the whole road gets to know whose children these are.', 'Hvert {n}. sekund får hele veien vite hvem sine unger dette er.'), cost: 540, every: 20, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'roost', name: l('Dragon Roost', 'Dragerede'), role: l('Fire along the road', 'Ild langs veien'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 110 }, { cost: 95 }, { cost: 145 }],
  a: { cost: 225, name: l('The Old One', 'Den gamle'), desc: l('', '') },
  b: { cost: 220, name: l('Two Sisters', 'To søstre'), desc: l('', '') },
  element: 'fire', tier: 3, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Low Pass', 'Lavt over'), desc: l('Flies so low that flyers go down with it.', 'Flyr så lavt at flygende blir med ned.'), v: {} },
    { name: l('Hot Temper', 'Varmt gemytt'), desc: l('Burns longer, but stings a little less at first.', 'Brenner lenger, men svir litt mindre med en gang.'), v: {} }],
  sig: l('When the mother has passed, the young ones fly straight after her.', 'Når mora har passert, flyr ungene rett etter henne.'), regalia: l('', ''),
};
