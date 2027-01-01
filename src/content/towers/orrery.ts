import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('All in Line', 'Alle på linje'), desc: l('Every {n} seconds the moons stand in line, and then things fall down.', 'Hvert {n}. sekund står månene på linje, og da faller det ned ting.'), cost: 500, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'orrery', name: l('Orrery', 'Himmelur'), role: l('Hits whoever crosses', 'Treffer den som krysser'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 100 }, { cost: 85 }, { cost: 130 }],
  a: { cost: 215, name: l('Comets', 'Kometer'), desc: l('', '') },
  b: { cost: 210, name: l('Belt of Stars', 'Stjernebelte'), desc: l('', '') },
  element: 'frost', tier: 4, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Inner Ring', 'Indre ring'), desc: l('One more moon, close in.', 'Én måne til, tett innpå.'), v: {} },
    { name: l('Ebb and Flow', 'Flo og fjære'), desc: l('Whoever has been hit walks more slowly for a moment.', 'Den som er truffet, går saktere et øyeblikk.'), v: {} }],
  sig: l('For a while afterwards everything goes round twice as fast.', 'En stund etterpå går alt rundt dobbelt så fort.'), regalia: l('', ''),
};
