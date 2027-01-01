import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. dmg: to everybody that flies within far × the range, and down they come for `down` seconds; no wings: `ground` to the strongest on its feet. back: seconds until the mate comes, half: for how much of it */
const wake: Wake = { name: l('The Sky Queen', 'Himmeldronninga'), desc: l('Every {n} seconds she sweeps the sky and brings all of them down. No wings about? She finds something else.', 'Hvert {n}. sekund feier hun over himmelen og tar alle med seg ned. Ingen vinger å se? Da finner hun noe annet.'), cost: 320, every: 12, power: 1.25, v: { dmg: 320, far: 1.3, down: 2, ground: 510, through: 20, back: 1, half: 0.5 } };
export const tower: TowerDef = {
  id: 'falcon', name: l('Falcon Loft', 'Falkeloft'), role: l('Flyers only', 'Bare flygende'),
  desc: l('Hunts everything with wings, and nothing else. Cheap to feed.', 'Jakter på alt med vinger, og ikke noe annet. Billig i drift.'),
  air: true, ground: false, plot: 'std',
  levels: [{ cost: 35, range: 13, period: 1.5, count: 1, dmg: 26 }, { cost: 30, range: 14, period: 1.4, count: 2, dmg: 32 }, { cost: 55, range: 15, period: 1.3, count: 3, dmg: 42 }],
  a: { cost: 110, range: 16, period: 1.7, count: 2, dmg: 200, ap: 12, stun: 2.2, name: l('Gyrfalcons', 'Jaktfalker'), desc: l('A pair of large ones. What they take comes down to the ground.', 'Et par store. Det de tar, må ned på bakken.') },
  b: { cost: 110, range: 16, period: 1.3, count: 4, dmg: 44, brittle: 0.3, name: l('Falcon Eyes', 'Falkeøyne'), desc: l('Four birds that point out the target. Flyers take more damage from everybody.', 'Fire fugler som peker ut målet. Flygende tar mer skade av alle.') },
  element: '', modes: [0, 1], tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Retrievers', 'Hentefugler'), desc: l('When nothing flies, the birds fetch coins, up to {n} in each wave.', 'Når ingenting flyr, henter fuglene mynter, opptil {n} i hver bølge.'), v: { n: 8, rest: 2, each: 1.2 } },
    { name: l('Riders First', 'Ryttere først'), desc: l('Go for those that attack towers and soldiers, and hit them {p} % harder.', 'Tar dem som går løs på tårn og soldater først, og treffer dem {p} % hardere.'), v: { p: 25 }, less: { others: 0.92 } }],
  sig: l('The queen has brought her mate. He comes a second later.', 'Dronninga har tatt med seg maken. Han kommer et sekund etter.'), regalia: l("Small gold hoods, jesses in the owner's colour.", 'Små hetter av gull, fotremmer i eierens farge.'),
};
