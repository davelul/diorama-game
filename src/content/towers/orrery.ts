import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. comets, one each `apart` seconds, within far × the ring: dmg within r. Then everything goes round `fast` times as quickly for t seconds */
const wake: Wake = { name: l('All in Line', 'Alle på linje'), desc: l('Every {n} seconds the moons stand in line, and then things fall down.', 'Hvert {n}. sekund står månene på linje, og da faller det ned ting.'), cost: 500, every: 16, power: 1.25, v: { comets: 6, apart: 0.3, far: 2, dmg: 240, r: 2.2, through: 10, fast: 2, t: 4 } };
export const tower: TowerDef = {
  id: 'orrery', name: l('Orrery', 'Himmelur'), role: l('Hits whoever crosses', 'Treffer den som krysser'),
  desc: l('Small cold moons in a ring around it. Whoever crosses the ring is hit, on the ground or in the air.', 'Små, kalde måner i ring rundt det. Den som krysser ringen, blir truffet, på bakken eller i lufta.'),
  air: true, ground: true, plot: 'std',
  // range: the ring itself, count: moons, radius: how near one of them has to come
  levels: [{ cost: 100, range: 5, count: 3, dmg: 20, radius: 0.75, ap: 3 }, { cost: 85, range: 5.3, count: 4, dmg: 32, radius: 0.75, ap: 3 }, { cost: 130, range: 5.6, count: 5, dmg: 48, radius: 0.75, ap: 3 }],
  a: { cost: 215, range: 8, count: 2, dmg: 175, radius: 1.15, ap: 10, push: 1, name: l('Comets', 'Kometer'), desc: l('Two heavy ones in a wide ring. They do not look where they are going.', 'To tunge i en vid ring. De ser seg ikke for.') },
  b: { cost: 210, range: 6.5, count: 8, dmg: 76, radius: 0.75, ap: 3, name: l('Belt of Stars', 'Stjernebelte'), desc: l('Eight small ones that go out and in, like breath.', 'Åtte små som går ut og inn, som et åndedrag.') },
  element: 'frost', tier: 4,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Inner Ring', 'Indre ring'), desc: l('One more moon, close in.', 'Én måne til, tett innpå.'), v: { ring: 0.5, share: 0.7 } },
    { name: l('Ebb and Flow', 'Flo og fjære'), desc: l('Whoever has been hit walks more slowly for a moment.', 'Den som er truffet, går saktere et øyeblikk.'), v: { pace: 0.8, t: 1 } }],
  sig: l('For a while afterwards everything goes round twice as fast.', 'En stund etterpå går alt rundt dobbelt så fort.'), regalia: l("Gold rings, one moon wears the owner's colour.", 'Ringer av gull, og én måne bærer eierens farge.'),
};
