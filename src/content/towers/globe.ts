import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. far: × its range; few: how many it takes, or one large one; freeze: seconds; then slow for so many more. Whoever falls frozen: share of its health to those within r, never more than most */
const wake: Wake = { name: l('Midwinter', 'Midtvinter'), desc: l('Every {n} seconds everything around it freezes solid, and the ground stays cold.', 'Hvert {n}. sekund fryser alt rundt det til is, og bakken blir liggende kald.'), cost: 430, every: 18, power: 1.25, v: { dmg: 520, far: 1.5, few: 3, through: 10, freeze: 2.5, slow: 0.5, lasts: 6, share: 0.12, r: 1.8, most: 400 } };
export const tower: TowerDef = {
  id: 'globe', name: l('Frost Spire', 'Frostspir'), role: l('Slows', 'Bremser'),
  desc: l('Winter in a ring around it. Monsters slow down.', 'Vinter i en ring rundt seg. Monstrene sakker farten.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 75, range: 6.2, slow: 0.74, dps: 6 }, { cost: 65, range: 6.8, slow: 0.56, dps: 14 }, { cost: 100, range: 7.4, slow: 0.48, dps: 22 }],
  a: { cost: 180, range: 7.6, slow: 0.48, dps: 21, period: 4.5, stun: 1.2, dmg: 46, name: l('Blizzard', 'Snøstorm'), desc: l('Every few seconds the cold comes in one blow and freezes all of them.', 'Med få sekunders mellomrom kommer kulda i ett slag og fryser hele gjengen.') },
  b: { cost: 170, range: 7.6, slow: 0.47, dps: 21, brittle: 0.33, name: l('Brittle Ice', 'Stålis'), desc: l('The cold makes them brittle. They take more damage from everything.', 'Kulda gjør dem sprø. De tar mer skade av alt.') },
  element: 'frost', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Black Ice', 'Holke'), desc: l('Slowed monsters are pushed {p} % further by anything that pushes.', 'Alt som dytter, dytter kalde monstre {p} % lenger.'), v: { p: 50 } },
    { name: l('Lingering Cold', 'Kulda henger i'), desc: l('They stay cold for {t} seconds after they have got away.', 'De er kalde i {t} sekunder etter at de har kommet seg unna.'), v: { t: 1.5 } }],
  sig: l('Whoever falls while frozen bursts, and the splinters hit the others.', 'Den som faller mens den er frosset, sprekker, og splintene treffer de andre.'), regalia: l("Gold on the ribs, a scarf of light in the owner's colour round the crystal.", 'Gull på ribbene, et skjerf av lys i eierens farge rundt krystallen.'),
};
