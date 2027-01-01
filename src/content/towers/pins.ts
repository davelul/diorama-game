import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. ahead and behind: how far along the road the roots come up, against the traffic and with it; hold: seconds; slow and slowFor: what a boss gets instead; mend: share of its health the wall gets back. Then the signature: after so many seconds, with so much of its health */
const wake: Wake = { name: l('The Old Wood', 'Urskogen'), desc: l('Every {n} seconds roots come up along the road and hold whoever stands there. The wall grows together again.', 'Hvert {n}. sekund kommer røtter opp langs veien og holder fast alle som står der. Hekken gror sammen igjen.'), cost: 300, every: 14, power: 1.5, v: { dmg: 260, through: 10, ahead: 12, behind: 4, hold: 1.8, slow: 0.65, slowFor: 1, mend: 0.3, after: 4, again: 0.5 } };
export const tower: TowerDef = {
  id: 'pins', name: l('Bramble Wall', 'Tornehekk'), role: l('Blocks the road', 'Sperrer veien'),
  desc: l('Thorns right across the road. Monsters have to chew their way through. As good as new after every wave.', 'Torner tvers over veien. Monstrene må gnage seg gjennom. Som ny etter hver bølge.'),
  air: false, ground: true, plot: 'path',
  levels: [{ cost: 30, range: 1.8, hp: 200, dmg: 6 }, { cost: 40, range: 1.8, hp: 370, dmg: 11 }, { cost: 65, range: 1.8, hp: 620, dmg: 18 }],
  a: { cost: 120, range: 2.6, hp: 700, dmg: 34, period: 0.8, name: l('Rose Thorns', 'Rosentorner'), desc: l('Long thorns that bite back, all the time.', 'Lange torner som biter igjen, hele tiden.') },
  b: { cost: 120, range: 3.4, hp: 780, dmg: 12, slow: 0.38, name: l('Clinging Vines', 'Klengeranker'), desc: l('Vines all over the road in front. Nobody is in a hurry there.', 'Ranker utover veien foran. Der har ingen det travelt.') },
  element: 'wild', tier: 0,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Grows Back', 'Gror til'), desc: l('Mends {p} % a second when nobody has bitten it for three seconds.', 'Tetter seg {p} % i sekundet når ingen har bitt i den på tre sekunder.'), v: { p: 3, rest: 3 } },
    { name: l('Last Word', 'Siste ord'), desc: l('When it is torn down, it does not go quietly.', 'Når den blir revet, går den ikke stille for seg.'), v: { share: 0.45, near: 2.6, through: 10 } }],
  sig: l('Torn down in the middle of a wave, it sprouts again once, at half its height.', 'Blir den revet midt i en bølge, skyter den opp igjen én gang, halvt så høy.'), regalia: l("Gold thorns, roses in the owner's colour.", 'Gulltorner, roser i eierens farge.'),
};
