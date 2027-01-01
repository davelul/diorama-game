import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Long Sentence', 'Den lange setningen'), desc: l('Every {n} seconds it writes the whole way, and reads it aloud.', 'Hvert {n}. sekund skriver det hele veien full, og leser høyt.'), cost: 460, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'runes', name: l('Rune Stones', 'Runesteiner'), role: l('Traps on the road', 'Feller på veien'),
  desc: l('', ''),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 80 }, { cost: 70 }, { cost: 105 }],
  a: { cost: 185, name: l('Thunder Runes', 'Tordenruner'), desc: l('', '') },
  b: { cost: 190, name: l('The Great Rune', 'Storruna'), desc: l('', '') },
  element: 'storm', tier: 2, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Old Writing', 'Gammel skrift'), desc: l('Runes that have lain for {t} seconds hit {p} % harder.', 'Runer som har ligget i {t} sekunder, slår {p} % hardere.'), v: {} },
    { name: l('First Page', 'Første side'), desc: l('Writes as close to the gate as it can reach.', 'Skriver så nær porten som det rekker.'), v: {} }],
  sig: l('Every word of it crackles for a while.', 'Hvert ord av den knitrer en stund etterpå.'), regalia: l('', ''),
};
