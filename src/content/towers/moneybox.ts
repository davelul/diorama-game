import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. dmg: within r of where it lands, and `coins` lie there afterwards. chest: what they find once a wave */
const wake: Wake = { name: l('Motherlode', 'Hovedåra'), desc: l('Every {n} seconds they find something large, and throw it at the largest monster. There is money in it.', 'Hvert {n}. sekund finner de noe stort og kaster det på det største monsteret. Det er penger i det.'), cost: 320, every: 20, power: 1.25, v: { dmg: 520, r: 1.8, through: 20, fly: 0.9, coins: 8, chest: 25 } };
export const tower: TowerDef = {
  id: 'moneybox', name: l('Gnome Mine', 'Nissegruve'), role: l('Income', 'Inntekt'),
  desc: l('Gnomes dig, and hand over after every wave. They want to be left alone.', 'Nisser graver, og leverer etter hver bølge. De vil helst være i fred.'),
  air: false, ground: false, plot: 'std',
  levels: [{ cost: 80, range: 0, income: 22 }, { cost: 60, range: 0, income: 38 }, { cost: 90, range: 0, income: 58 }],
  a: { cost: 130, range: 0, income: 69, bonus: 0.1, name: l('The Hoard', 'Skattkista'), desc: l('Also pays interest on whatever you have not spent.', 'Gir også rente av det du ikke har brukt.') },
  b: { cost: 140, range: 11, income: 58, bonus: 0.4, name: l('Coin Snatchers', 'Myntsankere'), desc: l('Fetch coins by themselves. Monsters nearby are worth more.', 'Henter mynter på egen hånd. Monstre i nærheten er mer verdt.') },
  element: '', tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Overtime', 'Overtid'), desc: l('Pays {p} % more after a wave you called early. Otherwise a little less.', 'Gir {p} % mer etter en bølge du har kalt inn tidlig. Ellers litt mindre.'), v: { p: 45 }, less: { otherwise: 0.92 } },
    { name: l('Deeper and Deeper', 'Dypere og dypere'), desc: l('A little less now, {n} coins more for every wave it has stood.', 'Litt mindre nå, {n} mynter mer for hver bølge den har stått.'), v: { n: 1.5, most: 18 }, less: { '+income': -5 } }],
  sig: l('Once a wave they find something that lies on the ground as a chest of coins.', 'Én gang i hver bølge finner de noe som blir liggende som en kiste med mynter.'), regalia: l("Gold rails, caps in the owner's colour.", 'Skinner av gull, luer i eierens farge.'),
};
