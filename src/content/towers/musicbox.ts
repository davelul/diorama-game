import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Great Bell', 'Storklokka'), desc: l('Every {n} seconds it strikes once, and for {t} seconds all towers that hear it work as if it were a race.', 'Hvert {n}. sekund slår den ett slag, og i {t} sekunder jobber alle tårn som hører den, som om det var et kappløp.'), cost: 360, every: 15, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'musicbox', name: l('Music Box', 'Spilledåse'), role: l('Support', 'Støtte'),
  desc: l('Towers nearby keep better time. So do figures.', 'Tårn i nærheten holder takten bedre. Det gjør figurer også.'),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 70, range: 8, rate: 0.3, bow: 0.15 }, { cost: 60, range: 8.8, rate: 0.47, bow: 0.22 }, { cost: 90, range: 9.6, rate: 0.66, bow: 0.3 }],
  a: { cost: 160, range: 11, rate: 1.2, bow: 0.55, name: l('Waltz', 'Vals'), desc: l('Faster still, in three-four time.', 'Enda raskere, i trefjerdedelstakt.') },
  b: { cost: 160, range: 11, rate: 0.66, bow: 0.3, period: 6, count: 9, stun: 2.8, name: l('Lullaby', 'Vuggesang'), desc: l('Every so often a few pests lie down and sleep.', 'Med jevne mellomrom legger noen skadedyr seg ned og sover.') },
  element: '', tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Close Harmony', 'Tett klang'), desc: l('Much stronger for the two nearest, a little weaker for the rest.', 'Mye sterkere for de to nærmeste, litt svakere for resten.'), v: {} },
    { name: l('Carries Far', 'Bærer langt'), desc: l('Heard {n} steps further.', 'Høres {n} skritt lenger.'), v: {} }],
  sig: l('The stroke shakes all stuck towers loose.', 'Slaget rister løs alle tårn som sitter fast.'), regalia: l('', ''),
};
