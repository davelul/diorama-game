import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Boils Over', 'Koker over'), desc: l('Every {n} seconds the brew runs out along the road.', 'Hvert {n}. sekund renner brygget utover veien.'), cost: 460, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'lavender', name: l('Lavender Censer', 'Lavendelkar'), role: l('Poison, ignores armour', 'Gift, ignorerer panser'),
  desc: l('Slow, fragrant smoke that goes straight through armour.', 'Langsom, velduftende røyk som går rett gjennom panser.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 8.5, period: 2.6, dps: 12.5, radius: 2.4 }, { cost: 75, range: 9, period: 2.4, dps: 20, radius: 2.6 }, { cost: 115, range: 9.5, period: 2.2, dps: 32, radius: 2.8 }],
  a: { cost: 190, range: 12, period: 2.1, dmg: 132, dps: 36, radius: 2.5, bonus: 1.2, name: l('Mothball', 'Møllkule'), desc: l('Heavy mothballs. Anything with wings will mind them more.', 'Tunge møllkuler. Alt med vinger tar det ekstra ille opp.') },
  b: { cost: 190, range: 9.5, period: 2.4, dps: 34, radius: 3, stun: 1.6, name: l('Drowsy Smoke', 'Døsig røyk'), desc: l('Pests forget where they were going and wander back.', 'Skadedyrene glemmer hvor de skulle, og rusler tilbake.') },
  element: 'wild', modes: [0, 1, 2], tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Strong Brew', 'Sterkt brygg'), desc: l('Smaller clouds, {p} % more damage.', 'Mindre skyer, {p} % mer skade.'), v: {} },
    { name: l('Thin Soup', 'Tynn suppe'), desc: l('Larger clouds that last longer, a little less damage.', 'Større skyer som varer lenger, litt mindre skade.'), v: {} }],
  sig: l('Whoever falls in the brew leaves a small cloud of their own.', 'Den som faller i brygget, legger igjen en liten sky selv.'), regalia: l('', ''),
};
