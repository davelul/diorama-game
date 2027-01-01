import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('Cavalry', 'Rytterangrep'), desc: l('Every {n} seconds three riders go up the road, against the current.', 'Hvert {n}. sekund rir tre ryttere opp veien, mot strømmen.'), cost: 460, every: 18, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'toybox', name: l('Toy Box', 'Lekekiste'), role: l('Holds pests up', 'Holder igjen'),
  desc: l('Tin soldiers climb out and hold one pest each, for a few seconds. The rest squeeze past.', 'Tinnsoldater klatrer ut og holder igjen ett skadedyr hver, noen sekunder. Resten smetter forbi.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 85, range: 6.8, period: 0.9, count: 3, hp: 130, dmg: 14 }, { cost: 75, range: 7.1, period: 0.9, count: 3, hp: 235, dmg: 25 }, { cost: 115, range: 7.4, period: 0.9, count: 4, hp: 340, dmg: 34 }],
  a: { cost: 200, range: 8, period: 1.1, count: 1, hp: 1900, dmg: 150, radius: 2, ap: 10, name: l('Nutcracker', 'Nøtteknekker'), desc: l('One nutcracker. He has been waiting for this since December.', 'Én nøtteknekker. Han har ventet på dette siden desember.') },
  b: { cost: 200, range: 8, period: 0.85, count: 5, hp: 290, dmg: 34, rate: 0.2, name: l('Drum Corps', 'Trommekorps'), desc: l('A full marching band. Everyone nearby works faster to be done with it.', 'Et helt korps. Alle i nærheten jobber fortere for å bli ferdige.') },
  element: '', tier: 1,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Shield Wall', 'Skjoldborg'), desc: l('They hold on for {t} seconds longer, and hit a little less hard.', 'De holder fast {t} sekunder lenger, men slår litt svakere.'), v: {} },
    { name: l('Outriders', 'Fortropp'), desc: l('They walk {n} steps further up the road to meet them.', 'De går {n} skritt lenger opp veien for å møte dem.'), v: {} }],
  sig: l('Each rider leaves a knight behind, who stays and fights for {t} seconds.', 'Hver rytter setter igjen en ridder som blir og slåss i {t} sekunder.'), regalia: l('', ''),
};
