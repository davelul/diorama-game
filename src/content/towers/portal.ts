import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Glutton', 'Slukhals'), desc: l('Every {n} seconds it takes a deep breath, and the queue has to start again.', 'Hvert {n}. sekund trekker den pusten dypt, og køen må begynne på nytt.'), cost: 320, every: 14, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'portal', name: l('Portal Arch', 'Portalbue'), role: l('Sends them back', 'Sender dem tilbake'),
  desc: l('', ''),
  air: false, ground: true, plot: 'path',
  levels: [{ cost: 60 }, { cost: 50 }, { cost: 75 }],
  a: { cost: 140, name: l('The Long Way Round', 'Lang omvei'), desc: l('', '') },
  b: { cost: 140, name: l('The Cold Between', 'Kulda imellom'), desc: l('', '') },
  element: '', branchElement: { b: 'frost' }, tier: 4, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Bad Landing', 'Dårlig landing'), desc: l('Those who come out need a while before they walk properly again.', 'De som kommer ut, trenger en stund før de går ordentlig igjen.'), v: {} },
    { name: l('Toll', 'Bompenger'), desc: l('Everyone who is sent back leaves a coin, up to {n} in each wave.', 'Alle som sendes tilbake, legger igjen en mynt, opptil {n} i hver bølge.'), v: {} }],
  sig: l('The same one can be sent back twice.', 'Den samme kan sendes tilbake to ganger.'), regalia: l('', ''),
};
