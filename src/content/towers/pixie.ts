import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. n lights within `over` seconds, each at somebody by lot within far × the range. marks: × how long the mark of one of these lasts */
const wake: Wake = { name: l('Everybody Out', 'Alle mann ut'), desc: l('Every {n} seconds all of them come out.', 'Hvert {n}. sekund kommer alle sammen ut.'), cost: 460, every: 16, power: 1.25, v: { n: 40, over: 2.4, far: 1.2, dmg: 78, through: 5, marks: 2 } };
export const tower: TowerDef = {
  id: 'pixie', name: l('Pixie Tree', 'Alvetre'), role: l('Lights that find their own way', 'Lys som finner veien selv'),
  desc: l('Many small lights. Up in the air or down on the road is all the same to them.', 'Mange små lys. Oppe i lufta eller nede på veien er det samme for dem.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 80, range: 10, period: 2, count: 5, dmg: 10 }, { cost: 70, range: 10.5, period: 1.9, count: 7, dmg: 13 }, { cost: 110, range: 11, period: 1.8, count: 9, dmg: 17 }],
  a: { cost: 185, range: 12, period: 1.9, count: 6, dmg: 48, ap: 14, name: l('Stingers', 'Stikkere'), desc: l('Six sharp ones at the same target. Wings first.', 'Seks spisse på samme mål. Vinger først.') },
  b: { cost: 185, range: 11.5, period: 1.7, count: 18, dmg: 17, name: l('Fairy Dance', 'Alvedans'), desc: l('Eighteen at once. Hard to count, and hard to get away from.', 'Atten på én gang. Vanskelige å telle, og vanskelige å komme unna.') },
  element: 'wild', modes: [0, 1, 2], tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Curious', 'Nysgjerrige'), desc: l('Lights that lose their target go on to the next one, as often as they have to.', 'Lys som mister målet sitt, flyr videre til det neste, så ofte de må.'), v: { lives: 3 } },
    { name: l('Homebodies', 'Hjemmekjære'), desc: l('Reaches {n} steps less far, hits harder.', 'Når {n} skritt kortere, treffer hardere.'), v: { n: 2, dmg: 1.12 }, less: { '+range': -2 } }],
  sig: l('When everybody is out, their mark stays twice as long.', 'Når alle er ute, sitter merket deres dobbelt så lenge.'), regalia: l("Small gold lanterns in the branches, and the lights have the owner's colour at the core.", 'Små gullykter i greinene, og lysene har eierens farge i kjernen.'),
};
