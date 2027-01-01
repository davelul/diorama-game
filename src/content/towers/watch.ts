import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. dmg: to everybody in the way; far: × the range it looks for somebody in; r: how wide; back: seconds until it returns, if it does, and half: for how much of it */
const wake: Wake = { name: l('Sky Lance', 'Himmelspyd'), desc: l('Every {n} seconds a lance of light goes straight through everything in its way.', 'Hvert {n}. sekund går en lanse av lys tvers gjennom alt som står i veien.'), cost: 380, every: 12, power: 1.25, v: { dmg: 520, far: 1.3, r: 1.4, back: 1, half: 0.5 } };
export const tower: TowerDef = {
  id: 'watch', name: l('Ballista', 'Ballista'), role: l('Single target', 'Enkeltmål'),
  desc: l('Quick bolts, one monster at a time. The sensible first tower.', 'Raske piler, ett monster om gangen. Det fornuftige første tårnet.'),
  air: true, ground: true, plot: 'std', element: '', modes: [0, 1, 2], tier: 0,
  levels: [{ cost: 50, range: 10, period: 0.8, dmg: 10 }, { cost: 45, range: 10.5, period: 0.72, dmg: 16 }, { cost: 80, range: 11, period: 0.63, dmg: 25 }],
  a: { cost: 175, range: 13.5, period: 1.9, dmg: 112, ap: 14, name: l('Dragonbane', 'Dragebane'), desc: l('One lance. Very far, very hard. Picks the largest.', 'Én lanse. Svært langt, svært hardt. Velger den største.') },
  b: { cost: 165, range: 9, period: 0.75, dmg: 15, count: 7, ap: 2, name: l('Storm of Bolts', 'Pilstorm'), desc: l('Seven bolts in a fan, all at once. Best at close quarters.', 'Sju piler i vifte, alle på én gang. Best på kloss hold.') },
  wake: { a: wake, b: wake },
  ways: [
    { name: l('Well Rested', 'Uthvilt'), desc: l('The first bolt after two seconds of rest does {x} times the damage.', 'Den første pila etter to sekunders hvile gjør {x} ganger så mye skade.'), v: { x: 3, rest: 2 } },
    { name: l('And the Next', 'Og nestemann'), desc: l('Bolts go on through one more monster, for half.', 'Pilene går videre gjennom ett monster til, for halvparten.'), v: { more: 1, mul: 0.5, middle: 3 } },
  ],
  sig: l('The lance turns at the edge of the world and comes back.', 'Lansen snur ved verdens ende og kommer tilbake.'),
  regalia: l("Gold tips on the bow's wings, two pennants in the owner's colour.", 'Gulltupper på vingene til buen, to vimpler i eierens farge.'),
};
