import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Old Wood', 'Urskogen'), desc: l('Every {n} seconds roots come up along the road and hold whoever stands there. The wall grows together again.', 'Hvert {n}. sekund kommer røtter opp langs veien og holder fast alle som står der. Hekken gror sammen igjen.'), cost: 300, every: 14, power: 1.5, v: {} };
export const tower: TowerDef = {
  id: 'pins', name: l('Pin Barricade', 'Knappenålsperre'), role: l('Barricade', 'Sperring'),
  desc: l('Goes across the road. Pests must chew their way through. Mended after every wave.', 'Settes tvers over veien. Skadedyrene må gnage seg gjennom. Repareres etter hver bølge.'),
  air: false, ground: true, plot: 'path',
  levels: [{ cost: 30, range: 1.8, hp: 200, dmg: 6 }, { cost: 40, range: 1.8, hp: 370, dmg: 11 }, { cost: 65, range: 1.8, hp: 620, dmg: 18 }],
  a: { cost: 120, range: 2.6, hp: 700, dmg: 34, period: 0.8, name: l('Thorns', 'Torner'), desc: l('Everything that bites it regrets it.', 'Alt som biter i den, angrer.') },
  b: { cost: 120, range: 3.4, hp: 780, dmg: 12, slow: 0.38, name: l('Flypaper', 'Fluepapir'), desc: l('Sticky on all sides. Nobody leaves in a hurry.', 'Klissete på alle kanter. Ingen har det travelt herfra.') },
  element: 'wild', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Grows Back', 'Gror til'), desc: l('Mends {p} % a second when nobody has bitten it for three seconds.', 'Tetter seg {p} % i sekundet når ingen har bitt i den på tre sekunder.'), v: {} },
    { name: l('Last Word', 'Siste ord'), desc: l('When it is torn down, it does not go quietly.', 'Når den blir revet, går den ikke stille for seg.'), v: {} }],
  sig: l('Torn down in the middle of a wave, it sprouts again once, at half its height.', 'Blir den revet midt i en bølge, skyter den opp igjen én gang, halvt så høy.'), regalia: l('', ''),
};
