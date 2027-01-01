import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Everybody Out', 'Alle mann ut'), desc: l('Every {n} seconds all of them come out.', 'Hvert {n}. sekund kommer alle sammen ut.'), cost: 460, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'pixie', name: l('Pixie Tree', 'Alvetre'), role: l('Lights that find their own way', 'Lys som finner veien selv'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 80 }, { cost: 70 }, { cost: 110 }],
  a: { cost: 185, name: l('Stingers', 'Stikkere'), desc: l('', '') },
  b: { cost: 185, name: l('Fairy Dance', 'Alvedans'), desc: l('', '') },
  element: 'wild', modes: [0, 1, 2], tier: 3, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Curious', 'Nysgjerrige'), desc: l('Lights that lose their target go on to the next one, as often as they have to.', 'Lys som mister målet sitt, flyr videre til det neste, så ofte de må.'), v: {} },
    { name: l('Homebodies', 'Hjemmekjære'), desc: l('Reaches {n} steps less far, hits harder.', 'Når {n} skritt kortere, treffer hardere.'), v: {} }],
  sig: l('When everybody is out, their mark stays twice as long.', 'Når alle er ute, sitter merket deres dobbelt så lenge.'), regalia: l('', ''),
};
