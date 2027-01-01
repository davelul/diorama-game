import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. n clouds r wide over `road` units of it, half each way; the front runs so fast; each lies so long and takes dps, and slows to so much. small, leaves, half, cap: how wide the cloud is that somebody leaves, for how long, share of the tower's own dps, so many at a time */
const wake: Wake = { name: l('Boils Over', 'Koker over'), desc: l('Every {n} seconds the brew runs out along the road.', 'Hvert {n}. sekund renner brygget utover veien.'), cost: 460, every: 16, power: 1.25, v: { n: 9, road: 24, pace: 14, r: 2.1, lasts: 6, dps: 90, slow: 0.75, small: 1.2, leaves: 2.5, half: 0.5, cap: 6 } };
export const tower: TowerDef = {
  id: 'lavender', name: l("Witch's Cauldron", 'Heksegryte'), role: l('Poison, goes through armour', 'Gift, går gjennom panser'),
  desc: l('Green smoke that goes straight through armour. Smells of cabbage.', 'Grønn røyk som går rett gjennom panser. Lukter kål.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 8.5, period: 2.6, dps: 12.5, radius: 2.4 }, { cost: 75, range: 9, period: 2.4, dps: 20, radius: 2.6 }, { cost: 115, range: 9.5, period: 2.2, dps: 32, radius: 2.8 }],
  a: { cost: 190, range: 12, period: 2.1, dmg: 165, dps: 42, radius: 2.5, bonus: 0.75, ap: 6, name: l('Wyvern Bane', 'Vingebane'), desc: l('Throws bottles as well. Anything with wings minds them more.', 'Kaster flasker også. Alt med vinger tar det ekstra ille opp.') },
  b: { cost: 190, range: 9.5, period: 2.4, dps: 34, radius: 3, stun: 1.6, name: l('Fumes of Forgetting', 'Glemselsdamp'), desc: l('They forget where they were going, and wander back.', 'De glemmer hvor de skulle, og rusler tilbake.') },
  element: 'wild', modes: [0, 1, 2], tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Strong Brew', 'Sterkt brygg'), desc: l('Smaller clouds, {p} % more damage.', 'Mindre skyer, {p} % mer skade.'), v: { p: 25, dps: 1.25, dmg: 1.25 }, less: { radius: 0.82 } },
    { name: l('Thin Soup', 'Tynn suppe'), desc: l('Larger clouds that last longer, a little less damage.', 'Større skyer som varer lenger, litt mindre skade.'), v: { radius: 1.2, longer: 1.5 }, less: { dps: 0.9 } }],
  sig: l('Whoever falls in the brew leaves a small cloud of their own.', 'Den som faller i brygget, legger igjen en liten sky selv.'), regalia: l("Gold rim on the kettle, a ladle in the owner's colour that stirs.", 'Gullkant på gryta, en øse i eierens farge som rører.'),
};
