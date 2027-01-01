import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Ley Lines', 'Kraftlinjer'), desc: l('Every {n} seconds lines of light run to the towers around it. It is best not to stand between.', 'Hvert {n}. sekund går det linjer av lys til tårnene rundt. Det er best å ikke stå imellom.'), cost: 420, every: 15, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'pylon', name: l('Ley Pylon', 'Kraftstein'), role: l('Lends reach and an element', 'Låner bort rekkevidde og element'),
  desc: l('', ''),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 70 }, { cost: 60 }, { cost: 90 }],
  a: { cost: 155, name: l('Ley Knot', 'Kraftknute'), desc: l('', '') },
  b: { cost: 155, name: l('Surge', 'Overtenning'), desc: l('', '') },
  element: '', modes: [0, 1, 2, 3], tier: 2, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Long Wire', 'Lang ledning'), desc: l('The nearest tower outside its reach is included too.', 'Det nærmeste tårnet utenfor rekkevidden er også med.'), v: {} },
    { name: l('Steady Hum', 'Jevn summing'), desc: l('Towers that are connected never stay stuck for more than {t} seconds.', 'Tårn som er koblet til, sitter aldri fast i mer enn {t} sekunder.'), v: {} }],
  sig: l('Towers that have borrowed use every other hit for the next element in the row.', 'Tårn som har lånt, bruker annethvert treff på det neste elementet i rekka.'), regalia: l('', ''),
};
