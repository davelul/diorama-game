import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. t: seconds it rings on; faster: on their pace, and `roof`: how fast they may work meanwhile; stop: for monsters that hear it */
const wake: Wake = { name: l('The Great Bell', 'Storklokka'), desc: l('Every {n} seconds it strikes once, and for {t} seconds all towers that hear it work as if it were a race.', 'Hvert {n}. sekund slår den ett slag, og i {t} sekunder jobber alle tårn som hører den, som om det var et kappløp.'), cost: 360, every: 15, power: 1.25, v: { t: 8, faster: 1.5, roof: 4, stop: 0.9 } };
export const tower: TowerDef = {
  id: 'musicbox', name: l('Bell Shrine', 'Klokkehov'), role: l('Helps the others', 'Hjelper de andre'),
  desc: l('Towers that hear the bell keep better time. So do Wardens.', 'Tårn som hører klokka, holder takten bedre. Det gjør voktere også.'),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 70, range: 8, rate: 0.3, bow: 0.15 }, { cost: 60, range: 8.8, rate: 0.47, bow: 0.22 }, { cost: 90, range: 9.6, rate: 0.66, bow: 0.3 }],
  a: { cost: 160, range: 11, rate: 1.2, bow: 0.55, name: l('Battle Bell', 'Stridsklokke'), desc: l('Faster still. It is hard to stand still beside it.', 'Enda raskere. Det er vanskelig å stå i ro ved siden av den.') },
  b: { cost: 160, range: 11, rate: 0.66, bow: 0.3, period: 6, count: 9, stun: 2.8, name: l('Evensong', 'Kveldssang'), desc: l('Every so often a few monsters lie down and sleep.', 'Med jevne mellomrom legger noen monstre seg ned og sover.') },
  element: '', tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Close Harmony', 'Tett klang'), desc: l('Much stronger for the two nearest, a little weaker for the rest.', 'Mye sterkere for de to nærmeste, litt svakere for resten.'), v: { two: 2, close: 1.3 }, less: { others: 0.85 } },
    { name: l('Carries Far', 'Bærer langt'), desc: l('Heard {n} steps further.', 'Høres {n} skritt lenger.'), v: { n: 2, '+range': 2 }, less: { '+rate': -0.04 } }],
  sig: l('The stroke shakes all stuck towers loose.', 'Slaget rister løs alle tårn som sitter fast.'), regalia: l("Gold bell rope, ribbons in the owner's colour.", 'Klokketau av gull, bånd i eierens farge.'),
};
