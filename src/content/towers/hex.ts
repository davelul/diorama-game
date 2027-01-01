import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. few within far × the range. Everybody under `under` in cost is a toad for `toad` seconds and takes `more`; the others are cursed by `curse` for `t` seconds and take dmg. Whoever falls as a toad: `share` of its health, never over `most`, to whoever stands within r */
const wake: Wake = { name: l('The Hour of the Toads', 'Paddenes time'), desc: l('Every {n} seconds there are suddenly a great many toads.', 'Hvert {n}. sekund er det plutselig svært mange padder.'), cost: 420, every: 16, power: 1.25, v: { few: 4, far: 1.25, under: 8, toad: 5, more: 0.5, curse: 0.35, t: 5, dmg: 450, share: 0.25, r: 1.6, most: 300 } };
export const tower: TowerDef = {
  id: 'hex', name: l('Hex Totem', 'Nidstang'), role: l('Curses', 'Forbanner'),
  desc: l('Curses the strongest, and turns small ones into toads for a while.', 'Forbanner den sterkeste, og gjør små til padder en stund.'),
  air: true, ground: true, plot: 'std',
  // cap: the dearest it can make a toad of, stun: for how long
  levels: [{ cost: 85, range: 9, period: 4.2, brittle: 0.22, dps: 10, count: 1, cap: 2.6, stun: 2.5 }, { cost: 75, range: 9.5, period: 3.7, brittle: 0.28, dps: 18, count: 1, cap: 2.6, stun: 2.8 }, { cost: 115, range: 10, period: 3.2, brittle: 0.34, dps: 28, count: 1, cap: 2.6, stun: 3.2 }],
  a: { cost: 190, range: 10.5, period: 3.4, brittle: 0.34, dps: 30, count: 4, cap: 4, stun: 3.4, name: l('Toad Summer', 'Paddesommer'), desc: l('Four at a time, and larger ones too.', 'Fire om gangen, og større også.') },
  b: { cost: 190, range: 11, period: 2, brittle: 0.45, dps: 60, count: 1, cap: 2.6, stun: 3.2, name: l('Evil Eye', 'Ondt øye'), desc: l('A worse curse, twice as often. When the cursed one falls, it moves on.', 'En verre forbannelse, dobbelt så ofte. Når den forbannede faller, flytter den videre.') },
  element: 'wild', tier: 4,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Word Gets Round', 'Det smitter'), desc: l('Those who stand close to the cursed one get half of it.', 'De som står tett ved den forbannede, får halvparten.'), v: { near: 2, half: 0.5 } },
    { name: l('Toad Skins', 'Paddeskinn'), desc: l('Everyone who falls as a toad leaves a coin, up to {n} in each wave.', 'Alle som faller som padde, legger igjen en mynt, opptil {n} i hver bølge.'), v: { n: 10 } }],
  sig: l('Toads burst. It is not pretty, but it helps.', 'Padder sprekker. Det er ikke pent, men det hjelper.'), regalia: l("Gold teeth, a feather in the owner's colour.", 'Tenner av gull, en fjær i eierens farge.'),
};
