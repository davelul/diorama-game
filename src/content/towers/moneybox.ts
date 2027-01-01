import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Motherlode', 'Hovedåra'), desc: l('Every {n} seconds they find something large, and throw it at the largest monster. There is money in it.', 'Hvert {n}. sekund finner de noe stort og kaster det på det største monsteret. Det er penger i det.'), cost: 320, every: 20, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'moneybox', name: l('Money Box', 'Sparebøsse'), role: l('Income', 'Inntekt'),
  desc: l('Pays out after every wave. Does nothing else, and does it well.', 'Betaler ut etter hver bølge. Gjør ingenting annet, og gjør det godt.'),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 80, range: 0, income: 22 }, { cost: 60, range: 0, income: 38 }, { cost: 90, range: 0, income: 58 }],
  a: { cost: 130, range: 0, income: 69, bonus: 0.1, name: l('Interest', 'Rentes rente'), desc: l('Also pays interest on whatever you have not spent.', 'Gir også rente av det du ikke har brukt.') },
  b: { cost: 140, range: 11, income: 58, bonus: 0.4, name: l('Magnet', 'Magnet'), desc: l('Fetches coins by itself. Pests nearby are worth more.', 'Henter mynter på egen hånd. Skadedyr i nærheten er mer verdt.') },
  element: '', tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Overtime', 'Overtid'), desc: l('Pays {p} % more after a wave you called early. Otherwise a little less.', 'Gir {p} % mer etter en bølge du har kalt inn tidlig. Ellers litt mindre.'), v: {} },
    { name: l('Deeper and Deeper', 'Dypere og dypere'), desc: l('A little less now, {n} coins more for every wave it has stood.', 'Litt mindre nå, {n} mynter mer for hver bølge den har stått.'), v: {} }],
  sig: l('Once a wave they find something that lies on the ground as a chest of coins.', 'Én gang i hver bølge finner de noe som blir liggende som en kiste med mynter.'), regalia: l('', ''),
};
