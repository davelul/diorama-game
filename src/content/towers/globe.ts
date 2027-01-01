import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Midwinter', 'Midtvinter'), desc: l('Every {n} seconds everything around it freezes solid, and the ground stays cold.', 'Hvert {n}. sekund fryser alt rundt det til is, og bakken blir liggende kald.'), cost: 430, every: 18, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'globe', name: l('Snow Globe', 'Snøkule'), role: l('Slows', 'Bremser'),
  desc: l('It is always winter nearby. Pests slow down.', 'I nærheten er det alltid vinter. Skadedyrene sakker farten.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 75, range: 6.2, slow: 0.65, dps: 8 }, { cost: 65, range: 6.8, slow: 0.56, dps: 14 }, { cost: 100, range: 7.4, slow: 0.48, dps: 22 }],
  a: { cost: 180, range: 7.6, slow: 0.48, dps: 21, period: 4.5, stun: 1.5, dmg: 58, name: l('Blizzard', 'Snøstorm'), desc: l('Shakes itself every few seconds and freezes the lot.', 'Rister på seg med få sekunders mellomrom og fryser hele gjengen.') },
  b: { cost: 170, range: 7.6, slow: 0.47, dps: 21, brittle: 0.33, name: l('Frostglass', 'Frostglass'), desc: l('Cold pests turn brittle and take more damage from everything.', 'Kalde skadedyr blir sprø og tar mer skade av alt.') },
  element: 'frost', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Black Ice', 'Holke'), desc: l('Slowed monsters are pushed {p} % further by anything that pushes.', 'Alt som dytter, dytter kalde monstre {p} % lenger.'), v: {} },
    { name: l('Lingering Cold', 'Kulda henger i'), desc: l('They stay cold for {t} seconds after they have got away.', 'De er kalde i {t} sekunder etter at de har kommet seg unna.'), v: {} }],
  sig: l('Whoever falls while frozen bursts, and the splinters hit the others.', 'Den som faller mens den er frosset, sprekker, og splintene treffer de andre.'), regalia: l('', ''),
};
