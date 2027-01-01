import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. pace: how fast she flies the whole road, half: how wide to each side; then they burn for `time` seconds. long: how much longer the next pass of the young ones is */
const wake: Wake = { name: l('The Mother Comes', 'Mora kommer'), desc: l('Every {n} seconds the whole road gets to know whose children these are.', 'Hvert {n}. sekund får hele veien vite hvem sine unger dette er.'), cost: 540, every: 20, power: 1.25, v: { pace: 24, half: 2.4, dmg: 620, through: 15, burn: 30, time: 3, long: 2 } };
export const tower: TowerDef = {
  id: 'roost', name: l('Dragon Roost', 'Dragerede'), role: l('Fire along the road', 'Ild langs veien'),
  desc: l('A small dragon. Flies out, breathes fire along the road and comes home again.', 'En liten drage. Flyr ut, puster ild langs veien og kommer hjem igjen.'),
  air: true, ground: true, plot: 'std',
  // count: how long a stretch it flies, radius: how wide to each side, dps: what the road burns with afterwards
  levels: [{ cost: 110, range: 11, period: 7, dmg: 44, count: 9, radius: 1.6, ap: 6 }, { cost: 95, range: 11.5, period: 6.6, dmg: 76, count: 10, radius: 1.7, ap: 6 }, { cost: 145, range: 12, period: 6.2, dmg: 112, count: 11, radius: 1.8, ap: 6 }],
  a: { cost: 225, range: 13, period: 6.5, dmg: 140, count: 16, radius: 2, ap: 6, dps: 20, name: l('The Old One', 'Den gamle'), desc: l('One great dragon, one long flight. The road burns afterwards.', 'Én stor drage, én lang tur. Veien brenner etterpå.') },
  b: { cost: 220, range: 13, period: 2.2, dmg: 78, count: 6, radius: 1.6, ap: 6, name: l('Two Sisters', 'To søstre'), desc: l('They take turns, and they are never far away.', 'De bytter på, og de er aldri langt unna.') },
  element: 'fire', tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Low Pass', 'Lavt over'), desc: l('Flies so low that flyers go down with it.', 'Flyr så lavt at flygende blir med ned.'), v: { down: 1.2, again: 6 } },
    { name: l('Hot Temper', 'Varmt gemytt'), desc: l('Burns longer, but stings a little less at first.', 'Brenner lenger, men svir litt mindre med en gang.'), v: { burn: 2.5, time: 4.5 }, less: { first: 0.85 } }],
  sig: l('When the mother has passed, the young ones fly straight after her.', 'Når mora har passert, flyr ungene rett etter henne.'), regalia: l("Gold in the hoard, a ribbon in the owner's colour round each neck.", 'Gull i skatten, et bånd i eierens farge rundt hver hals.'),
};
