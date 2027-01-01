import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Hour of the Toads', 'Paddenes time'), desc: l('Every {n} seconds there are suddenly a great many toads.', 'Hvert {n}. sekund er det plutselig svært mange padder.'), cost: 420, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'hex', name: l('Hex Totem', 'Nidstang'), role: l('Curses', 'Forbanner'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 85 }, { cost: 75 }, { cost: 115 }],
  a: { cost: 190, name: l('Toad Summer', 'Paddesommer'), desc: l('', '') },
  b: { cost: 190, name: l('Evil Eye', 'Ondt øye'), desc: l('', '') },
  element: 'wild', tier: 4, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Word Gets Round', 'Det smitter'), desc: l('Those who stand close to the cursed one get half of it.', 'De som står tett ved den forbannede, får halvparten.'), v: {} },
    { name: l('Toad Skins', 'Paddeskinn'), desc: l('Everyone who falls as a toad leaves a coin, up to {n} in each wave.', 'Alle som faller som padde, legger igjen en mynt, opptil {n} i hver bølge.'), v: {} }],
  sig: l('Toads burst. It is not pretty, but it helps.', 'Padder sprekker. Det er ikke pent, men det hjelper.'), regalia: l('', ''),
};
