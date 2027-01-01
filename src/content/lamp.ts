/** The Hearth as something to improve: three steps, paid in coins, bought by standing at it (docs/round4/growth.md 4). Rules in sim/lamp.ts. In the code it is still called lamp. */
import type { L } from '@/core/i18n';
import type { GameState } from '@/sim/types';
import { fill, l } from './text';

export interface LampStep {
  name: L; desc: L; icon: string; cost: number;
  /** more health (and mended by as much on the spot) */ hp: number;
  /** reach of the light, units from the Hearth */ r: number;
  /** share of their speed that monsters in the light lose */ dazzle: number;
  /** burn per second on wave-1 monsters; grows with their health */ burn: number;
  /** what else they take, from everything, while they stand in it */ expose: number;
  /** blazes up once instead of going out */ spare: boolean;
}
const S = (n: number, cost: number, hp: number, r: number, dazzle: number, burn: number, expose: number, spare: boolean, name: L, desc: L): LampStep => { const p = (v: number): string => `${Math.round(v * 100)} %`, full = (s: string): string => s.replace(/\{dazzle%\}/g, p(dazzle)).replace(/\{expose%\}/g, p(expose)); return { cost, icon: `hearth${n}`, hp, r, dazzle, burn, expose, spare, name, desc: fill({ en: full(desc.en), no: full(desc.no) }, { hp, r }) }; };
export const LAMP_STEPS: readonly LampStep[] = [
  S(1, 130, 10, 7, 0.25, 0, 0, false, l('Clear Light', 'Klart lys'), l('{hp} more health. Monsters within {r} steps walk {dazzle%} slower, and none of them can hide.', '{hp} mer helse. Monstre innen {r} skritt går {dazzle%} saktere, og ingen av dem kan gjemme seg.')),
  S(2, 230, 15, 8.5, 0.3, 4, 0.06, false, l('Ring of Light', 'Lysring'), l('{hp} more health. The light reaches {r} steps and burns. Everything in it takes {expose%} more damage.', '{hp} mer helse. Lyset når {r} skritt og brenner. Alt som står i det, tar {expose%} mer skade.')),
  S(3, 370, 25, 10, 0.35, 8, 0.06, true, l('Twin Star', 'Tvillingstjerne'), l('{hp} more health. The light reaches {r} steps and burns twice as hot. A second star is born above the first, and lights it again if it goes out. Once.', '{hp} mer helse. Lyset når {r} skritt og brenner dobbelt så varmt. En ny stjerne blir født over den første og tenner den igjen hvis den slokner. Én gang.')),
];
/** After the flare: health left, seconds of stun, units thrown back. */
export const LAMP_FLARE = { hp: 0.3, r: 14, stun: 2.5, knock: 6 };
/** No defeat out of the blue: a Hearth with more than `from` of its health when a wave without a boss begins does not go out in that wave. It stops at `hp`, and whatever bites the embers burns up on it (and pays nothing); when the wave is over it is back at `back` of its health. The next wave keeps no such promise. */
export const EMBER = { from: 0.6, hp: 1, back: 0.25 };
/** A boss at the Hearth: `warn` seconds of gaping, then one bite of `share` of its full health (less when several came, times the difficulty, never more than `most`), then it is dazzled and walks `back` units the wrong way, `pace` times as fast as it came, before it tries again. */
export const JAWS = { warn: 2.4, share: 0.3, most: 1 / 3, back: 18, pace: 2.4 };
/** How close a hero must be. Hearths on towers and rocks add the distance to the nearest spot one can stand on. */
export const LAMP_REACH = 3.2;
/** Price of the next step for this team right now; 0 when finished. */
export const lampCost = (s: GameState): number => { const st = LAMP_STEPS[s.lamp.level]; return st ? Math.max(1, Math.round(st.cost * s.prices.lamp)) : 0; };
