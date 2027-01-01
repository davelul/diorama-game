import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Sky Queen', 'Himmeldronninga'), desc: l('Every {n} seconds she sweeps the sky and brings all of them down. No wings about? She finds something else.', 'Hvert {n}. sekund feier hun over himmelen og tar alle med seg ned. Ingen vinger å se? Da finner hun noe annet.'), cost: 320, every: 12, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'falcon', name: l('Falcon Loft', 'Falkeloft'), role: l('Flyers only', 'Bare flygende'),
  desc: l('', ''),
  air: true, ground: false, plot: 'std',
  levels: [{ cost: 35 }, { cost: 30 }, { cost: 55 }],
  a: { cost: 110, name: l('Gyrfalcons', 'Jaktfalker'), desc: l('', '') },
  b: { cost: 110, name: l('Falcon Eyes', 'Falkeøyne'), desc: l('', '') },
  element: '', modes: [0, 1], tier: 1, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Retrievers', 'Hentefugler'), desc: l('When nothing flies, the birds fetch coins, up to {n} in each wave.', 'Når ingenting flyr, henter fuglene mynter, opptil {n} i hver bølge.'), v: {} },
    { name: l('Riders First', 'Ryttere først'), desc: l('Go for those that attack towers and soldiers, and hit them {p} % harder.', 'Tar dem som går løs på tårn og soldater først, og treffer dem {p} % hardere.'), v: {} }],
  sig: l('The queen has brought her mate. He comes a second later.', 'Dronninga har tatt med seg maken. Han kommer et sekund etter.'), regalia: l('', ''),
};
