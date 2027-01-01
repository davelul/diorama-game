/**
 * Finds every pictogram. They are drawn in `icons/<topic>.ts`, one file a topic, all with the same pen (`icons/pen.ts`).
 * A tower or a Warden may be known to the rules before anybody has drawn it: it is a plain hammer, or a plain person, until then.
 */
import type { PLAYER_SHAPES } from '@/view/figures';
import type { HeroId, TowerId } from '@/sim/types';
import { b, c, f, find, k, o, p, s, wrap } from './icons/pen';
import * as abilities from './icons/abilities';
import * as air from './icons/air';
import * as common from './icons/common';
import * as heroes from './icons/heroes';
import * as towers from './icons/towers';
import { lay } from './lay';

export { ABILITY_ICON, ARMS } from './icons/abilities';
export { airBadge } from './icons/air';

/** what goes by a name of its own; towers, Wardens, charms, stars, distinctions and islands have a shelf each, where the same word may stand for something else */
const UI = lay('icons', common.art, abilities.art, air.art);
export type UiIcon = keyof typeof UI;
export const UI_ICONS = Object.keys(UI) as UiIcon[];
export const hasUiIcon = (n: string): n is UiIcon => n in UI;
export const icon = (n: UiIcon, cls = ''): string => find(n, cls, common, abilities, air) ?? icon('star', cls);
export const towerIcon = (t: TowerId, branch: '' | 'a' | 'b' = '', cls = ''): string => (branch && find(`${t}:${branch}`, cls, towers)) || (find(t, cls, towers) ?? icon('hammer', cls));
export const heroIcon = (x: HeroId, cls = ''): string => find(x, cls, heroes) ?? icon('person', cls);
/** Every player has a shape besides the colour. It goes by the seat (`Hero.id`, the slot), not by the colour, exactly as the ring on the ground and the label over the head: the type makes sure the order stays the same. */
const SHAPES: typeof PLAYER_SHAPES = ['circle', 'square', 'triangle', 'diamond'], SHAPE_ART: Record<(typeof PLAYER_SHAPES)[number], string> = { circle: '<circle cx="12" cy="12" r="8"/>', square: '<rect x="4.500" y="4.500" width="15" height="15" rx="2"/>', triangle: '<path d="M12 3.500 21 19.500H3Z"/>', diamond: '<path d="M12 2.500 21.500 12 12 21.500 2.500 12Z"/>' };
export const playerSign = (slot: number): string => `<svg class="sign" viewBox="0 0 24 24" aria-hidden="true">${SHAPE_ART[SHAPES[((slot % 4) + 4) % 4]]}</svg>`;
/** For icon sets that live in other files (pests, islands, the night) and share this hand. */
export const draw = { p, f, k, s, c, b, o, wrap };
