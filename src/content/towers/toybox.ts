import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. riders, one each `apart` seconds, from `from` behind the post `road` units against the traffic at `pace`, half a row `half` wide. t: seconds the knight stays whom each of them leaves behind */
const wake: Wake = { name: l('Cavalry', 'Rytterangrep'), desc: l('Every {n} seconds three riders go up the road, against the current.', 'Hvert {n}. sekund rir tre ryttere opp veien, mot strømmen.'), cost: 460, every: 18, power: 1.25, v: { riders: 3, apart: 0.4, from: 6, road: 30, pace: 13, half: 1.9, dmg: 230, through: 10, stop: 0.6, back: 1, t: 10 } };
export const tower: TowerDef = {
  id: 'toybox', name: l("Knights' Hall", 'Ridderhall'), role: l('Holds monsters up', 'Holder igjen'),
  desc: l('Knights come out and hold one monster each, for a few seconds. The rest squeeze past.', 'Riddere kommer ut og holder igjen ett monster hver, noen sekunder. Resten smetter forbi.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 6.8, period: 0.9, count: 3, hp: 130, dmg: 14 }, { cost: 75, range: 7.1, period: 0.9, count: 3, hp: 235, dmg: 25 }, { cost: 115, range: 7.4, period: 0.9, count: 4, hp: 340, dmg: 34 }],
  a: { cost: 200, range: 8, period: 1.1, count: 1, hp: 1900, dmg: 150, radius: 2, ap: 10, name: l('Iron Champion', 'Jernkjempe'), desc: l('One knight in full plate. He has been looking forward to this.', 'Én ridder i full rustning. Han har gledet seg til dette.') },
  b: { cost: 200, range: 8, period: 0.85, count: 5, hp: 290, dmg: 34, rate: 0.2, name: l('War Drums', 'Krigstrommer'), desc: l('A whole company, with a drum. Everyone nearby works faster.', 'En hel tropp med tromme. Alle i nærheten jobber fortere.') },
  element: '', tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Shield Wall', 'Skjoldborg'), desc: l('They hold on for {t} seconds longer, and hit a little less hard.', 'De holder fast {t} sekunder lenger, men slår litt svakere.'), v: { t: 1.5 }, less: { dmg: 0.85 } },
    { name: l('Outriders', 'Fortropp'), desc: l('They walk {n} steps further up the road to meet them.', 'De går {n} skritt lenger opp veien for å møte dem.'), v: { n: 4 } }],
  sig: l('Each rider leaves a knight behind, who stays and fights for {t} seconds.', 'Hver rytter setter igjen en ridder som blir og slåss i {t} sekunder.'), regalia: l("Gold helmets, cloaks in the owner's colour.", 'Gullhjelmer, kapper i eierens farge.'),
};
