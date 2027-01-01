import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Wall of Flame', 'Flammevegg'), desc: l('Every {n} seconds a wall of fire rolls up the road.', 'Hvert {n}. sekund ruller en vegg av ild oppover veien.'), cost: 440, every: 14, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'brazier', name: l('Flame Gate', 'Flammeport'), role: l('Fire, close range', 'Ild på kort hold'),
  desc: l('', ''),
  air: false, ground: true, plot: 'both',
  levels: [{ cost: 75 }, { cost: 65 }, { cost: 100 }],
  a: { cost: 175, name: l("Dragon's Mouth", 'Dragegap'), desc: l('', '') },
  b: { cost: 170, name: l('Line of Fire', 'Ildlinja'), desc: l('', '') },
  element: 'fire', tier: 1, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Bellows', 'Blåsebelg'), desc: l('The flame grows for as long as it may go on. It starts a little smaller.', 'Flammen vokser så lenge den får holde på. Den begynner litt mindre.'), v: {} },
    { name: l('Pilot Light', 'Vaktbluss'), desc: l('After three seconds of rest, the first one in gets all of it.', 'Etter tre sekunders hvile får den første som kommer, alt på én gang.'), v: {} }],
  sig: l('The road burns behind the wall.', 'Veien brenner etter veggen.'), regalia: l('', ''),
};
