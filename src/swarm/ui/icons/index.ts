/** Every picture of Night Swarm by its id. All of it is markup to be put into the page: `el(weaponIcon('globe'))`, `h('span', { html: … })`. `cls`: 'sm' for less than 32 px. */
import type { BuffId, Choice, DropKind, HeroId, PassiveId, ShrineKind, SwarmEventId, WeaponId } from '../../types';
import { ABILITY_ICON, icon as uiIcon } from '@/ui/icons';
import { wrap } from './kit';
import { EVOLVED_ART, WEAPON_ART } from './weapons';
import { PASSIVE_ART } from './passives';
import { BUFF_ART, DROP_ART, EVENT_ART, SHRINE_ART, SIGN_ART, ULT_ART, type Sign } from './finds';
import { BOON_ART, RELIC_ART, UNKNOWN } from './relics';

const get = (m: Record<string, string>, id: string, cls: string): string => wrap(m[id] ?? UNKNOWN, cls);
export const weaponIcon = (id: WeaponId, evolved = false, cls = ''): string => get(evolved ? EVOLVED_ART : WEAPON_ART, id, cls);
export const passiveIcon = (id: PassiveId, cls = ''): string => get(PASSIVE_ART, id, cls);
export const relicIcon = (id: string, cls = ''): string => get(RELIC_ART, id, cls);
export const boonIcon = (id: string, cls = ''): string => get(BOON_ART, id, cls);
export const dropIcon = (id: DropKind, cls = ''): string => get(DROP_ART, id, cls);
export const buffIcon = (id: BuffId, cls = ''): string => get(BUFF_ART, id, cls);
export const shrineIcon = (id: ShrineKind, cls = ''): string => get(SHRINE_ART, id, cls);
export const eventIcon = (id: SwarmEventId, cls = ''): string => get(EVENT_ART, id, cls);
export const sign = (id: Sign, cls = ''): string => get(SIGN_ART, id, cls);
export const choiceIcon = (c: Pick<Choice, 'kind' | 'id'>, cls = ''): string => { switch (c.kind) { case 'weapon': return weaponIcon(c.id as WeaponId, false, cls); case 'evolve': return weaponIcon(c.id as WeaponId, true, cls); case 'passive': return passiveIcon(c.id as PassiveId, cls); case 'relic': return relicIcon(c.id, cls); case 'boon': return boonIcon(c.id, cls); case 'gold': return dropIcon('coin', cls); default: return dropIcon('jam', cls); } };
export const ultIcon = (h: HeroId, cls = ''): string => (ULT_ART[h] ? wrap(ULT_ART[h], cls) : uiIcon(ABILITY_ICON[h].r, cls));
export { installInks } from './kit';
export { uiIcon };
export type { Sign };
