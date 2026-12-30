/** The Lamp as something to improve: three steps, paid in coins, bought by standing at it. Rules in sim/lamp.ts. */
import type { L } from '@/core/i18n';
import type { GameState } from '@/sim/types';
import { fill, l } from './text';

export interface LampStep {
  name: L; desc: L; icon: string; cost: number;
  /** more health (and mended by as much on the spot) */ hp: number;
  /** reach of the light, units from the Lamp */ r: number;
  /** share of their speed that dazzled pests lose */ dazzle: number;
  /** burn per second on wave-1 pests; grows with their health */ burn: number;
  /** blazes up once instead of going out */ spare: boolean;
}
const S = (cost: number, icon: string, hp: number, r: number, dazzle: number, burn: number, spare: boolean, name: L, desc: L): LampStep => ({ cost, icon, hp, r, dazzle, burn, spare, name, desc: fill({ en: desc.en.replace(/\{dazzle%\}/g, `${Math.round(dazzle * 100)} %`), no: desc.no.replace(/\{dazzle%\}/g, `${Math.round(dazzle * 100)} %`) }, { hp, r, burn }) });
export const LAMP_STEPS: readonly LampStep[] = [
  S(130, 'wick', 10, 7, 0.25, 0, false, l('Trimmed Wick', 'Klippet veke'), l('{hp} more health. Pests within {r} steps are dazzled and walk {dazzle%} slower.', '{hp} mer helse. Skadedyr innen {r} skritt blendes og går {dazzle%} saktere.')),
  S(230, 'reflector', 15, 8.5, 0.3, 4, false, l('Reflector', 'Reflektor'), l('{hp} more health. The light reaches {r} steps, and now it burns them as well.', '{hp} mer helse. Lyset når {r} skritt, og nå brenner det dem også.')),
  S(370, 'greatlens', 25, 10, 0.35, 8, true, l('Great Lens', 'Den store linsen'), l('{hp} more health. The light reaches {r} steps and burns twice as hot. Should the Lamp go out, it blazes up again. Once.', '{hp} mer helse. Lyset når {r} skritt og brenner dobbelt så varmt. Skulle Lampen slukne, blusser den opp igjen. Én gang.')),
];
/** After the flare: health left, seconds of stun, units thrown back. */
export const LAMP_FLARE = { hp: 0.3, r: 14, stun: 2.5, knock: 6 };
/** No defeat out of the blue: a Lamp with more than `from` of its health when an ordinary wave begins does not go straight out in that wave; it stops at `hp` and glows for `dur` seconds, time enough to clear the pests away from it. Waves with somebody big in them (that much wave-composer money apiece) keep no such promise. */
export const EMBER = { from: 0.6, hp: 1, dur: 45, big: 12 };
/** How close a hero must be. Lamps on towers and rocks add the distance to the nearest spot one can stand on. */
export const LAMP_REACH = 3.2;
/** Price of the next step for this team right now; 0 when finished. */
export const lampCost = (s: GameState): number => { const st = LAMP_STEPS[s.lamp.level]; return st ? Math.max(1, Math.round(st.cost * s.prices.lamp)) : 0; };
