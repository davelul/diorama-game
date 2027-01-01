import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. few within `near` on its road, at most `most` of them, dmg each; out between `out` and `last` from the gate, where they walk at `pace` for t seconds. half: how far the same one goes the second time */
const wake: Wake = { name: l('Glutton', 'Slukhals'), desc: l('Every {n} seconds it takes a deep breath, and the queue has to start again.', 'Hvert {n}. sekund trekker den pusten dypt, og køen må begynne på nytt.'), cost: 320, every: 14, power: 1.25, v: { few: 4, near: 7, most: 8, dmg: 260, through: 10, out: 6, last: 9, pace: 0.65, t: 3, half: 0.5 } };
export const tower: TowerDef = {
  id: 'portal', name: l('Portal Arch', 'Portalbue'), role: l('Sends them back', 'Sender dem tilbake'),
  desc: l('An arch across the road. Many of those who walk through it come out further back.', 'En bue over veien. Mange av dem som går gjennom, kommer ut lenger bak.'),
  air: false, ground: true, plot: 'path',
  // count: charges, period: until there is one more
  levels: [{ cost: 60, push: 20, count: 5, period: 2.6 }, { cost: 50, push: 24, count: 8, period: 2 }, { cost: 75, push: 28, count: 11, period: 1.5 }],
  a: { cost: 140, push: 40, count: 14, period: 1.2, name: l('The Long Way Round', 'Lang omvei'), desc: l('Sends them much further back, and more of them.', 'Sender dem mye lenger tilbake, og flere av dem.') },
  b: { cost: 140, push: 28, count: 12, period: 1.5, stun: 1.6, dmg: 90, name: l('The Cold Between', 'Kulda imellom'), desc: l('It is cold in there. They come out frozen.', 'Det er kaldt der inne. De kommer ut frosset.') },
  element: '', branchElement: { b: 'frost' }, tier: 4,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Bad Landing', 'Dårlig landing'), desc: l('Those who come out need a while before they walk properly again.', 'De som kommer ut, trenger en stund før de går ordentlig igjen.'), v: { pace: 0.65, t: 3 } },
    { name: l('Toll', 'Bompenger'), desc: l('Everyone who is sent back leaves a coin, up to {n} in each wave.', 'Alle som sendes tilbake, legger igjen en mynt, opptil {n} i hver bølge.'), v: { n: 12 } }],
  sig: l('The same one can be sent back twice.', 'Den samme kan sendes tilbake to ganger.'), regalia: l("Gold keystone, cloth in the owner's colour.", 'Sluttstein av gull, tøy i eierens farge.'),
};
