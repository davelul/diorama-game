import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went */
const wake: Wake = { name: l('The Grand Finale', 'Storslått finale'), desc: l("Every {n} seconds it is New Year's Eve.", 'Hvert {n}. sekund er det nyttårsaften.'), cost: 480, every: 18, power: 1.25, v: {} };
export const tower: TowerDef = {
  id: 'mortar', name: l('Star Mortar', 'Stjernemorter'), role: l('Bursts in the air', 'Sprenger i lufta'),
  desc: l('', ''),
  air: true, ground: true, plot: 'std',
  levels: [{ cost: 95 }, { cost: 80 }, { cost: 125 }],
  a: { cost: 210, name: l('Chrysanthemum', 'Krysantemum'), desc: l('', '') },
  b: { cost: 205, name: l('Blinding Light', 'Blendende lys'), desc: l('', '') },
  element: 'fire', tier: 3, soon: true,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Low Burst', 'Lavt smell'), desc: l('Bursts lower. More for those on the ground, a little less for those above.', 'Smeller lavere. Mer til dem på bakken, litt mindre til dem i lufta.'), v: {} },
    { name: l('Wide Burst', 'Stort smell'), desc: l('Reaches wider in the air, and not as far away.', 'Rekker videre ut i lufta, men ikke så langt av sted.'), v: {} }],
  sig: l('The last four rockets have other colours, and they mean it.', 'De fire siste rakettene har andre farger, og de mener det.'), regalia: l('', ''),
};
