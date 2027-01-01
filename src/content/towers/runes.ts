import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. `runes` over `road` units of road within far × the range, `apart` seconds from one to the next, each dmg within r after `wait`. Then each crackles for `lasts` seconds within `wide`, `spark` each half second */
const wake: Wake = { name: l('The Long Sentence', 'Den lange setningen'), desc: l('Every {n} seconds it writes the whole way, and reads it aloud.', 'Hvert {n}. sekund skriver det hele veien full, og leser høyt.'), cost: 460, every: 16, power: 1.25, v: { runes: 8, road: 14, far: 1.5, apart: 0.14, wait: 0.6, dmg: 360, r: 2, through: 15, lasts: 3, wide: 1.6, spark: 25 } };
export const tower: TowerDef = {
  id: 'runes', name: l('Rune Stones', 'Runesteiner'), role: l('Traps on the road', 'Feller på veien'),
  desc: l('Writes runes on the road. They wait until somebody steps on them. Works between waves as well.', 'Skriver runer på veien. De venter til noen tråkker på dem. Jobber mellom bølgene også.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 80, range: 9, period: 2.8, dmg: 56, radius: 2, cap: 4, ap: 4 }, { cost: 70, range: 9.5, period: 2.6, dmg: 94, radius: 2.1, cap: 5, ap: 4 }, { cost: 105, range: 10, period: 2.4, dmg: 140, radius: 2.2, cap: 6, ap: 4 }],
  a: { cost: 185, range: 10.5, period: 2, dmg: 205, radius: 2.4, cap: 9, ap: 4, stun: 0.7, name: l('Thunder Runes', 'Tordenruner'), desc: l('More of them, and whoever is close stands still for a moment.', 'Flere av dem, og den som er nær, blir stående et øyeblikk.') },
  b: { cost: 190, range: 10.5, period: 9, dmg: 1150, radius: 3.6, cap: 2, ap: 20, name: l('The Great Rune', 'Storruna'), desc: l('Two at most. Waits for somebody large, or for five at once.', 'Høyst to. Venter på noen store, eller på fem på én gang.') },
  element: 'storm', tier: 2,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Old Writing', 'Gammel skrift'), desc: l('Runes that have lain for {t} seconds hit {p} % harder.', 'Runer som har ligget i {t} sekunder, slår {p} % hardere.'), v: { t: 10, p: 30 } },
    { name: l('First Page', 'Første side'), desc: l('Writes as close to the gate as it can reach.', 'Skriver så nær porten som det rekker.'), v: { first: 1 }, less: { dmg: 0.96 } }],
  sig: l('Every word of it crackles for a while.', 'Hvert ord av den knitrer en stund etterpå.'), regalia: l("The runes are written in the owner's colour with gold edges.", 'Runene er skrevet i eierens farge, med kanter av gull.'),
};
