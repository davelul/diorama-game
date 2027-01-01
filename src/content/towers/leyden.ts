import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Thunderstorm', 'Tordenvær'), desc: l('Every {n} seconds a cloud draws over, and it knows where to strike.', 'Hvert {n}. sekund trekker en sky over, og den vet hvor den skal slå.'), cost: 520, every: 14, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'leyden', name: l('Leyden Jar', 'Leidnerflaske'), role: l('Chain lightning', 'Kjedelyn'),
  desc: l('Stores a small thunderstorm. The lightning jumps from pest to pest.', 'Oppbevarer et lite tordenvær. Lynet hopper fra skadedyr til skadedyr.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 105, range: 8.5, period: 1.7, dmg: 34, count: 4 }, { cost: 90, range: 9, period: 1.6, dmg: 55, count: 5 }, { cost: 140, range: 9.5, period: 1.5, dmg: 82, count: 6 }],
  a: { cost: 220, range: 10.5, period: 1.4, dmg: 100, count: 13, name: l('Storm Jar', 'Stormflaske'), desc: l('The lightning keeps jumping until it runs out of pests.', 'Lynet hopper til det går tomt for skadedyr.') },
  b: { cost: 210, range: 8, period: 2.1, dmg: 140, stun: 0.8, name: l('Static Field', 'Statisk felt'), desc: l('Discharges in every direction and stuns whatever is close.', 'Lader ut i alle retninger og lammer alt som er nær.') },
  element: 'storm', modes: [0, 1, 2], tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Forked', 'Forgreinet'), desc: l('One jump fewer, but the first bolt strikes two at once.', 'Ett hopp færre, men det første lynet slår ned i to på én gang.'), v: {} },
    { name: l('Saved Up', 'Oppspart'), desc: l('After three seconds of rest the next bolt does double damage.', 'Etter tre sekunders hvile gjør neste lyn dobbel skade.'), v: {} }],
  sig: l('A ball of lightning stays behind and rolls along the road for a while.', 'Et kulelyn blir igjen og triller bortover veien en stund.'), regalia: l('', ''),
};
