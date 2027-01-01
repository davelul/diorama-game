import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. It starts so many units on the Hearth's side of the gate and rolls `road` units against the traffic, half so wide each side; far: × the range it waits for somebody in. burn, burnFor: a second, and for how long. Behind it the road burns: dps, for so many seconds */
const wake: Wake = { name: l('Wall of Flame', 'Flammevegg'), desc: l('Every {n} seconds a wall of fire rolls up the road.', 'Hvert {n}. sekund ruller en vegg av ild oppover veien.'), cost: 440, every: 14, power: 1.25, v: { dmg: 780, far: 1.6, before: 3, road: 17, pace: 8, half: 1.9, burn: 20, burnFor: 3, dps: 30, lasts: 4 } };
export const tower: TowerDef = {
  id: 'brazier', name: l('Flame Gate', 'Flammeport'), role: l('Fire, close range', 'Ild på kort hold'),
  desc: l('Breathes fire in a broad cone. Stands beside the road, or right across it.', 'Puster ild i en bred kjegle. Står ved siden av veien, eller midt over den.'),
  air: false, ground: true, plot: 'both',
  levels: [{ cost: 75, range: 6, arc: 70, dps: 15 }, { cost: 65, range: 6.3, arc: 74, dps: 26 }, { cost: 100, range: 6.6, arc: 78, dps: 41 }],
  a: { cost: 175, range: 9.5, arc: 40, dps: 84, ap: 6, name: l("Dragon's Mouth", 'Dragegap'), desc: l('A narrow flame that reaches far.', 'En smal flamme som når langt.') },
  /** period and dmg are the strip: how often, and what it takes from whoever crosses it */ b: { cost: 170, range: 6.6, arc: 78, dps: 41, period: 5, dmg: 90, name: l('Line of Fire', 'Ildlinja'), desc: l('Draws a line of fire across the road. Nobody gets past without being warmed.', 'Trekker en strek av ild tvers over veien. Ingen kommer forbi uten å bli varm.') },
  element: 'fire', tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Bellows', 'Blåsebelg'), desc: l('The flame grows for as long as it may go on. It starts a little smaller.', 'Flammen vokser så lenge den får holde på. Den begynner litt mindre.'), v: { grow: 0.12, most: 1.35, back: 1.5 }, less: { start: 0.85 } },
    { name: l('Pilot Light', 'Vaktbluss'), desc: l('After three seconds of rest, the first one in gets all of it.', 'Etter tre sekunders hvile får den første som kommer, alt på én gang.'), v: { rest: 3, x: 3.5 } }],
  sig: l('The road burns behind the wall.', 'Veien brenner etter veggen.'), regalia: l("Gold horns, a strip of cloth in the owner's colour on each post.", 'Gullhorn, en strimmel tøy i eierens farge på hver stolpe.'),
};
