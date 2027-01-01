import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. n rockets within `over` seconds, far: × the range it looks for a flock in; r: how wide each bursts; ground: share of it for those on their feet; last: so many of them carry other elements */
const wake: Wake = { name: l('The Grand Finale', 'Storslått finale'), desc: l("Every {n} seconds it is New Year's Eve.", 'Hvert {n}. sekund er det nyttårsaften.'), cost: 480, every: 18, power: 1.25, v: { n: 10, over: 2.2, far: 1.1, dmg: 210, r: 3, ground: 0.5, through: 8, last: 4 } };
export const tower: TowerDef = {
  id: 'mortar', name: l('Star Mortar', 'Stjernemorter'), role: l('Bursts in the air', 'Sprenger i lufta'),
  desc: l('Fires upwards, and it bursts right across the sky. Those on the ground get the sparks.', 'Skyter opp, og så smeller det over hele himmelen. De på bakken får gnistene.'),
  air: true, ground: true, plot: 'std',
  /** bonus: share of the damage for those on the ground */
  levels: [{ cost: 95, range: 12, period: 2.6, dmg: 42, radius: 3, bonus: 0.4, ap: 4 }, { cost: 80, range: 12.5, period: 2.4, dmg: 68, radius: 3.3, bonus: 0.4, ap: 4 }, { cost: 125, range: 13, period: 2.2, dmg: 104, radius: 3.6, bonus: 0.4, ap: 4 }],
  a: { cost: 210, range: 13.5, period: 2.2, dmg: 104, radius: 3.6, bonus: 0.5, ap: 4, count: 7, name: l('Chrysanthemum', 'Krysantemum'), desc: l('Seven stars fall out of every burst, and they land.', 'Sju stjerner faller ut av hvert smell, og de lander.') },
  b: { cost: 205, range: 14, period: 2.2, dmg: 124, radius: 4, bonus: 0.4, ap: 4, stun: 1, name: l('Blinding Light', 'Blendende lys'), desc: l('So bright that wings forget what they are for.', 'Så lyst at vinger glemmer hva de er til for.') },
  element: 'fire', tier: 3,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Low Burst', 'Lavt smell'), desc: l('Bursts lower. More for those on the ground, a little less for those above.', 'Smeller lavere. Mer til dem på bakken, litt mindre til dem i lufta.'), v: { '+bonus': 0.16 }, less: { air: 0.9 } },
    { name: l('Wide Burst', 'Stort smell'), desc: l('Reaches wider in the air, and not as far away.', 'Rekker videre ut i lufta, men ikke så langt av sted.'), v: { wide: 0.5 }, less: { '+range': -1.5 } }],
  sig: l('The last four rockets have other colours, and they mean it.', 'De fire siste rakettene har andre farger, og de mener det.'), regalia: l("Gold tubes, the burst has the owner's colour in its heart.", 'Gullrør, og smellet har eierens farge i hjertet.'),
};
