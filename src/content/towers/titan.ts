import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. wide: × the range it shakes, rim: what is left of it there; back: units. Then the other hand: after so many seconds, for so much of it */
const wake: Wake = { name: l('The Giant Wakes', 'Jotunen våkner'), desc: l('Every {n} seconds he tries to get up.', 'Hvert {n}. sekund prøver han å reise seg.'), cost: 480, every: 18, power: 1.25, v: { dmg: 1150, wide: 1.6, rim: 0.7, through: 30, hold: 1.6, back: 2, after: 1, half: 0.5 } };
export const tower: TowerDef = {
  id: 'titan', name: l("Titan's Fist", 'Jotunneve'), role: l('Shakes the ground', 'Rister bakken'),
  desc: l('An arm of stone that strikes the ground. Everyone on their feet nearby notices.', 'En arm av stein som slår i bakken. Alle som står på beina i nærheten, merker det.'),
  air: false, ground: true, plot: 'std',
  levels: [{ cost: 90, range: 5.2, period: 3.4, dmg: 46, stun: 0.35, ap: 5 }, { cost: 80, range: 5.5, period: 3.2, dmg: 78, stun: 0.4, ap: 5 }, { cost: 125, range: 5.8, period: 3, dmg: 120, stun: 0.5, ap: 5 }],
  a: { cost: 205, range: 7.2, period: 3.2, dmg: 165, stun: 0.6, ap: 14, brittle: 0.2, name: l('Mountain King', 'Bergekongen'), desc: l('Waits for a crowd, or for somebody large. The more of them, the harder he strikes, and armour cracks with it.', 'Venter på en flokk, eller på én stor. Jo flere, jo hardere slår han, og panseret sprekker på kjøpet.') },
  b: { cost: 200, range: 5.8, period: 2.8, dmg: 170, stun: 0.5, ap: 5, name: l('Shock Waves', 'Sjokkbølger'), desc: l('The blow runs on along the road, in both directions.', 'Slaget løper videre langs veien, i begge retninger.') },
  element: '', tier: 4,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Slow and Heavy', 'Tung hånd'), desc: l('Strikes less often, and a good deal harder.', 'Slår sjeldnere, og en god del hardere.'), v: { dmg: 1.38 }, less: { period: 1.28 } },
    { name: l('Impatient', 'Utålmodig'), desc: l('Strikes at once when {n} are standing there.', 'Slår med en gang når det står {n} der.'), v: { n: 5, gone: 0.6 }, less: { few: 0.92 } }],
  sig: l('He has another hand.', 'Han har en hånd til.'), regalia: l("A gold ring on the finger with a stone in the owner's colour.", 'En gullring på fingeren med en stein i eierens farge.'),
};
