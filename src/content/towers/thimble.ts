import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Falling Mountain', 'Fjellet faller'), desc: l('Every {n} seconds a mountain comes down where they stand closest.', 'Hvert {n}. sekund kommer et fjell ned der de står tettest.'), cost: 480, every: 16, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'thimble', name: l('Thimble Mortar', 'Fingerbølmorter'), role: l('Area damage', 'Områdeskade'),
  desc: l('Lobs buttons in an arc and hits everything where they land. Cannot aim at the sky.', 'Kaster knapper i bue og treffer alt der de lander. Kan ikke sikte mot himmelen.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 10.5, period: 2.3, dmg: 27, radius: 2.1 }, { cost: 75, range: 11, period: 2.15, dmg: 44, radius: 2.3 }, { cost: 120, range: 11.5, period: 2, dmg: 67, radius: 2.5 }],
  a: { cost: 200, range: 12, period: 2, dmg: 66, radius: 2.5, count: 6, name: l('Bead Hail', 'Perlehagl'), desc: l('The button bursts into beads, and then the beads burst too.', 'Knappen sprekker i perler, og så sprekker perlene også.') },
  b: { cost: 210, range: 11.5, period: 4.2, dmg: 260, radius: 3.4, stun: 1.2, ap: 14, name: l('Flatiron', 'Strykejern'), desc: l('A flatiron, dropped from a great height. Creases are removed.', 'Et strykejern, sluppet fra stor høyde. Alle folder forsvinner.') },
  element: '', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Two Smaller Ones', 'To mindre'), desc: l('Throws two stones at two different places, each for {p} %.', 'Kaster to steiner på to forskjellige steder, hver med {p} %.'), v: {} },
    { name: l('Keeps Rolling', 'Ruller videre'), desc: l('The stone rolls on along the road for a bit and takes those it meets.', 'Steinen ruller et stykke bortover veien og tar med seg dem den møter.'), v: {} }],
  sig: l('The ground stays broken where the mountain fell. Nobody gets across in a hurry.', 'Bakken blir liggende i stykker der fjellet falt. Ingen kommer fort over.'), regalia: l('', ''),
};
