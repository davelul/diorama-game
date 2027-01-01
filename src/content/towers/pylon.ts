import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. lines: to so many towers at most, `beats` blows of dmg over t seconds to whoever stands within r of one; the towers at the ends hit `harder` for `hold` seconds. wait: for somebody on a line, at most so long. more: borrowers on top of the branch, as long as it is awake */
const wake: Wake = { name: l('Ley Lines', 'Kraftlinjer'), desc: l('Every {n} seconds lines of light run to the towers around it. It is best not to stand between.', 'Hvert {n}. sekund går det linjer av lys til tårnene rundt. Det er best å ikke stå imellom.'), cost: 420, every: 15, power: 1.25, v: { lines: 6, beats: 3, t: 1.5, dmg: 120, r: 0.8, through: 10, harder: 0.3, hold: 4, wait: 6, more: 2 } };
export const tower: TowerDef = {
  id: 'pylon', name: l('Ley Pylon', 'Kraftstein'), role: l('Lends reach and an element', 'Låner bort rekkevidde og element'),
  desc: l('Towers nearby reach further. The nearest of those without an element borrow one. You choose which.', 'Tårn i nærheten når lenger. De nærmeste av dem som ikke har noe element, får låne ett. Du velger hvilket.'),
  air: false, ground: false, plot: 'std',
  // bonus: reach for the others, count: how many of them borrow, quick: off their clock for reactions, hit: on their damage
  levels: [{ cost: 70, range: 6.5, bonus: 0.1, count: 1, quick: 0.2 }, { cost: 60, range: 7, bonus: 0.14, count: 2, quick: 0.3 }, { cost: 90, range: 7.5, bonus: 0.18, count: 3, quick: 0.45 }],
  a: { cost: 155, range: 8.5, bonus: 0.3, count: 6, quick: 0.5, name: l('Ley Knot', 'Kraftknute'), desc: l('Much longer reach, and elements for six.', 'Mye lengre rekkevidde, og element til seks.') },
  b: { cost: 155, range: 8.5, bonus: 0.18, count: 3, quick: 0.6, hit: 0.2, name: l('Surge', 'Overtenning'), desc: l('They hit harder, and reactions come more often. It hums a little.', 'De slår hardere, og reaksjonene kommer oftere. Det summer litt.') },
  element: '', modes: [0, 1, 2, 3], tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Long Wire', 'Lang ledning'), desc: l('The nearest tower outside its reach is included too.', 'Det nærmeste tårnet utenfor rekkevidden er også med.'), v: { wire: 1 } },
    { name: l('Steady Hum', 'Jevn summing'), desc: l('Towers that are connected never stay stuck for more than {t} seconds.', 'Tårn som er koblet til, sitter aldri fast i mer enn {t} sekunder.'), v: { t: 2.5 } }],
  sig: l('Towers that have borrowed use every other hit for the next element in the row.', 'Tårn som har lånt, bruker annethvert treff på det neste elementet i rekka.'), regalia: l("Gold claws, runes in the owner's colour.", 'Klør av gull, runer i eierens farge.'),
};
