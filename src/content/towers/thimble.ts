import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. dmg: in the middle, 60 % at the rim; far: × the range it looks for a crowd in; r: how wide; lasts and slow: how long the ground stays broken, and the pace that is left there */
const wake: Wake = { name: l('Falling Mountain', 'Fjellet faller'), desc: l('Every {n} seconds a mountain comes down where they stand closest.', 'Hvert {n}. sekund kommer et fjell ned der de står tettest.'), cost: 480, every: 16, power: 1.25, v: { dmg: 1200, far: 1.2, r: 4.8, ap: 30, stun: 1.5, knock: 1, lasts: 5, slow: 0.6 } };
export const tower: TowerDef = {
  id: 'thimble', name: l('Stone-thrower', 'Steinkaster'), role: l('Hits an area', 'Treffer et område'),
  desc: l('Throws a stone in a high arc and hits everything where it lands. Cannot aim at the sky.', 'Kaster en stein i høy bue og treffer alt der den lander. Kan ikke sikte mot himmelen.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 10.5, period: 2.3, dmg: 27, radius: 2.1 }, { cost: 75, range: 11, period: 2.15, dmg: 44, radius: 2.3 }, { cost: 120, range: 11.5, period: 2, dmg: 67, radius: 2.5 }],
  a: { cost: 200, range: 12, period: 2, dmg: 66, radius: 2.5, count: 6, name: l('Gravel Hail', 'Steinregn'), desc: l('The stone breaks on the way down, and then the pieces break too.', 'Steinen sprekker på vei ned, og så sprekker bitene også.') },
  b: { cost: 210, range: 11.5, period: 4.2, dmg: 260, radius: 3.4, stun: 1.2, ap: 14, name: l('Boulder', 'Kampestein'), desc: l('One very large stone from a great height. Everyone nearby needs a moment.', 'Én svært stor stein fra stor høyde. Alle i nærheten må samle seg litt.') },
  element: '', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Two Smaller Ones', 'To mindre'), desc: l('Throws two stones at two different places, each for {p} %.', 'Kaster to steiner på to forskjellige steder, hver med {p} %.'), v: { p: 58, apart: 3 } },
    { name: l('Keeps Rolling', 'Ruller videre'), desc: l('The stone rolls on along the road for a bit and takes those it meets.', 'Steinen ruller et stykke bortover veien og tar med seg dem den møter.'), v: { roll: 3.5, pace: 7, half: 0.9, mul: 0.4 } }],
  sig: l('The ground stays broken where the mountain fell. Nobody gets across in a hurry.', 'Bakken blir liggende i stykker der fjellet falt. Ingen kommer fort over.'), regalia: l("The arm bound in gold, a banner in the owner's colour on the counterweight.", 'Armen bundet med gull, et banner i eierens farge på motvekta.'),
};
