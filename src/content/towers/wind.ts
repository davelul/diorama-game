import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The North Wind', 'Nordavinden'), desc: l('Every {n} seconds the door in the north is opened.', 'Hvert {n}. sekund går døra i nord opp.'), cost: 430, every: 18, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'wind', name: l('Wind Shrine', 'Vindhov'), role: l('Pushes back, brings wings down', 'Dytter tilbake, tar ned vinger'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 80 }, { cost: 65 }, { cost: 100 }],
  a: { cost: 175, name: l('Whirlwind', 'Virvelvind'), desc: l('', '') },
  b: { cost: 170, name: l('Downdraught', 'Fallvind'), desc: l('', '') },
  element: 'storm', tier: 2, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('At Your Back', 'Vind i ryggen'), desc: l('Wardens near it run faster, and are ready to dash again sooner.', 'Voktere i nærheten løper fortere og kan bykse igjen tidligere.'), v: {} },
    { name: l('Cold Front', 'Kaldfront'), desc: l('Whoever has been pushed walks more slowly for a while.', 'Den som er blitt dyttet, går saktere en stund.'), v: {} }],
  sig: l('After the North Wind nobody runs for a while, and nobody flies.', 'Etter nordavinden er det ingen som løper på en stund, og ingen som flyr.'), regalia: l('', ''),
};
