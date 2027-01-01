import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. n bolts within `over` seconds, far: × the range they fall in; r: how wide each strikes. Then the ball: seconds, how wide, units a second against the traffic, what it does every `beat` seconds */
const wake: Wake = { name: l('Thunderstorm', 'Tordenvær'), desc: l('Every {n} seconds a cloud draws over, and it knows where to strike.', 'Hvert {n}. sekund trekker en sky over, og den vet hvor den skal slå.'), cost: 520, every: 14, power: 1.25, v: { dmg: 260, far: 1.4, n: 8, over: 2, r: 1.9, through: 20, ball: 4, wide: 1.2, pace: 4, sting: 60, beat: 0.5 } };
export const tower: TowerDef = {
  id: 'leyden', name: l('Thunder Spire', 'Tordenspir'), role: l('Chain lightning', 'Kjedelyn'),
  desc: l('Keeps a small thunderstorm in the top. The lightning jumps from one monster to the next.', 'Har et lite tordenvær i toppen. Lynet hopper fra det ene monsteret til det neste.'),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 105, range: 8.5, period: 1.7, dmg: 34, count: 4, ap: 3 }, { cost: 90, range: 9, period: 1.6, dmg: 55, count: 5, ap: 3 }, { cost: 140, range: 9.5, period: 1.5, dmg: 82, count: 6, ap: 3 }],
  a: { cost: 220, range: 10.5, period: 1.4, dmg: 100, count: 13, ap: 3, name: l('Stormcaller', 'Stormkaller'), desc: l('The lightning keeps jumping until it runs out of monsters.', 'Lynet hopper til det går tomt for monstre.') },
  b: { cost: 210, range: 8, period: 2.1, dmg: 125, stun: 0.8, ap: 4, name: l('Ring of Thunder', 'Tordenring'), desc: l('Saves up while nobody is near. The first ones in get all of it, in every direction.', 'Sparer opp mens ingen er i nærheten. De første som kommer, får alt sammen, i alle retninger.') },
  element: 'storm', modes: [0, 1, 2], tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Forked', 'Forgreinet'), desc: l('One jump fewer, but the first bolt strikes two at once.', 'Ett hopp færre, men det første lynet slår ned i to på én gang.'), /** first: how many are struck at once; fewer: links of a chain it costs. Not written as '+count', for the other branch has no chain. out: what the Ring of Thunder gives to somebody outside it */ v: { first: 2, out: 0.5 }, less: { fewer: 1 } },
    { name: l('Saved Up', 'Oppspart'), desc: l('After three seconds of rest the next bolt does double damage.', 'Etter tre sekunders hvile gjør neste lyn dobbel skade.'), v: { x: 2, rest: 3, full: 2.5 } }],
  sig: l('A ball of lightning stays behind and rolls along the road for a while.', 'Et kulelyn blir igjen og triller bortover veien en stund.'), regalia: l("Gold rings, sparks in the owner's colour.", 'Gullringer, gnister i eierens farge.'),
};
