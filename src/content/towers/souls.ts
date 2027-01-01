import type { TowerDef, Wake } from './def';
import { l } from '../text';

/** the same great moment whichever way it went. The `most` largest within far × the range stand still for `stop` seconds and take `more` (bosses `bossMore`) for t seconds, and the lantern gets `lights`. back: lights that come along with one that has felled somebody */
const wake: Wake = { name: l('All Hallows', 'Allehelgensnatt'), desc: l('Every {n} seconds the largest stand quite still while their souls have a look around.', 'Hvert {n}. sekund står de største bom stille mens sjelene deres ser seg om.'), cost: 430, every: 16, power: 1.25, v: { most: 8, far: 1.2, stop: 3, more: 0.5, bossMore: 0.3, t: 4, lights: 20, back: 2 } };
export const tower: TowerDef = {
  id: 'souls', name: l('Soul Lantern', 'Sjelelykt'), role: l('Pays back what falls', 'Betaler tilbake det som faller'),
  desc: l('Gathers a light from everyone who falls nearby, and sends it after the next ones. Sees those who hide.', 'Samler et lys fra alle som faller i nærheten, og sender det etter de neste. Ser dem som gjemmer seg.'),
  air: true, ground: true, plot: 'std',
  // cap: how many lights it holds
  levels: [{ cost: 90, range: 9, period: 0.45, dmg: 30, cap: 20, ap: 4 }, { cost: 75, range: 9.5, period: 0.4, dmg: 50, cap: 25, ap: 4 }, { cost: 120, range: 10, period: 0.36, dmg: 84, cap: 30, ap: 4 }],
  // count, hp: of the ghosts
  a: { cost: 200, range: 10.5, period: 0.36, dmg: 86, cap: 36, ap: 4, count: 5, hp: 560, name: l('Ghost Watch', 'Gjengangere'), desc: l('Six lights become a knight. He does not remember what he is angry about.', 'Seks lys blir til én ridder. Han husker ikke hva han er sint for.') },
  b: { cost: 195, range: 11, dmg: 98, cap: 30, ap: 20, radius: 3.2, name: l('Fit to Burst', 'Sprengfull'), desc: l('Saves up, and gives somebody large all of it at once.', 'Sparer opp, og gir en av de store alt på én gang.') },
  element: '', light: true, tier: 4,
  wake: { a: wake, b: wake },
  ways: [{ name: l('Long Memory', 'Langt minne'), desc: l('Gathers from {n} steps further away than it shoots.', 'Samler fra {n} skritt lenger unna enn den skyter.'), v: { n: 4 } },
    { name: l('Heavy Hearts', 'Tunge hjerter'), desc: l('Large ones and crowned ones give twice as many. Small ones only now and then.', 'Store og kronede gir dobbelt så mange. Små bare av og til.'), v: { heavy: 2 }, less: { small: 3 } }],
  sig: l('A light that fells somebody comes back with company.', 'Et lys som feller noen, kommer tilbake med selskap.'), regalia: l("Gold cage, ribbon in the owner's colour.", 'Bur av gull, bånd i eierens farge.'),
};
