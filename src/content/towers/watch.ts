import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Sky Lance', 'Himmelspyd'), desc: l('Every {n} seconds a lance of light goes straight through everything in its way.', 'Hvert {n}. sekund går en lanse av lys tvers gjennom alt som står i veien.'), cost: 380, every: 12, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'watch', name: l('Watchtower', 'Utkikkstårn'), role: l('Single target', 'Enkeltmål'),
  desc: l('Quick pins, one pest at a time. The sensible first purchase.', 'Raske nåler, ett skadedyr om gangen. Det fornuftige førstekjøpet.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 50, range: 10, period: 0.8, dmg: 10 }, { cost: 45, range: 10.5, period: 0.72, dmg: 16 }, { cost: 80, range: 11, period: 0.63, dmg: 25 }],
  a: { cost: 175, range: 13.5, period: 1.9, dmg: 112, ap: 14, name: l("Marksman's Nest", 'Skarpskytterrede'), desc: l('One shot. Very far, very hard. Picks the largest.', 'Ett skudd. Svært langt, svært hardt. Velger den største.') },
  b: { cost: 165, range: 9, period: 0.75, dmg: 15, count: 7, ap: 2, name: l('Pincushion', 'Nålepute'), desc: l('A whole fan of pins at once. Best at close quarters.', 'En hel vifte av nåler på én gang. Best på kloss hold.') },
  element: '', modes: [0, 1, 2], tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Well Rested', 'Uthvilt'), desc: l('The first bolt after two seconds of rest does {x} times the damage.', 'Den første pila etter to sekunders hvile gjør {x} ganger så mye skade.'), v: {} },
    { name: l('And the Next', 'Og nestemann'), desc: l('Bolts go on through one more monster, for half.', 'Pilene går videre gjennom ett monster til, for halvparten.'), v: {} }],
  sig: l('The lance turns at the edge of the world and comes back.', 'Lansen snur ved verdens ende og kommer tilbake.'), regalia: l('', ''),
};
