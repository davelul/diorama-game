/** Nobody trusts a stranger's bag: what a player says they bring is checked against what exists, and cut to size. */
import { PASSIVE_IDS, WEAPON_IDS, type HeroId, type PassiveId, type SwarmKit, type WeaponId } from '../types';
import { FIGURES, MASTERY_MAX } from './figures';
import { META_BY } from './meta';
import { RELICS } from './relics';
import { START_PASSIVES, START_WEAPONS } from './start';

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, 80) : []);
const whole = (v: unknown, lo: number, hi: number): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
export const emptyKit = (): SwarmKit => ({ meta: {}, mastery: 1, trait: 0, weapons: [], passives: [], relics: [] });
/** Never throws. Unknown things out, levels clamped, what everybody has from the start in, a trait only when its mastery has been reached. */
export function checkKit(kit: unknown, hero: HeroId): SwarmKit {
  const k = (kit && typeof kit === 'object' ? kit : {}) as Partial<Record<keyof SwarmKit, unknown>>, meta: Record<string, number> = {}, raw = (k.meta && typeof k.meta === 'object' ? k.meta : {}) as Record<string, unknown>;
  for (const id of Object.keys(META_BY)) if (Object.prototype.hasOwnProperty.call(raw, id)) { const n = whole(raw[id], 0, META_BY[id].max); if (n) meta[id] = n; }
  const mastery = whole(k.mastery, 1, MASTERY_MAX), want = whole(k.trait, 0, 2), trait = want && mastery >= FIGURES[hero].traits[want - 1].at ? want : 0, w = list(k.weapons), p = list(k.passives), r = list(k.relics);
  return { meta, mastery, trait, weapons: WEAPON_IDS.filter((id: WeaponId) => START_WEAPONS.includes(id) || id === FIGURES[hero].weapon || w.includes(id)), passives: PASSIVE_IDS.filter((id: PassiveId) => START_PASSIVES.includes(id) || p.includes(id)), relics: Object.keys(RELICS).filter((id) => !RELICS[id].start && r.includes(id)) };
}
