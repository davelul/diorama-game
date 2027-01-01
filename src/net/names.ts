/** Cleans everything a stranger may type about themselves before it reaches anyone's screen. */
import { heroesBuilt, TALENTS } from '@/content/heroes';
import { CRAFT0, towersBuilt } from '@/content/towers';
import { mendPerks, PERKS } from '@/content/workbench';
import { HERO_IDS, TOWER_IDS, type HeroId, type LevelId, type PlayerSetup, type TowerId } from '@/sim/types';
import type { LobbyProfile } from '@/ui/lobby-api';

export const NAME_MAX = 16;
/** Printable, single-spaced, no markup, no direction overrides, no stacks of combining marks, at most 16 characters. */
export function cleanName(v: unknown, fallback = 'Archer'): string {
  if (typeof v !== 'string') return fallback;
  let s = v.slice(0, 200); try { s = s.normalize('NFC'); } catch { /* lone surrogates */ }
  s = s.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}<>&"`\\]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/^\p{M}+/u, '').replace(/\s+/gu, ' ').trim();
  s = [...s].slice(0, NAME_MAX).join('').trim();
  return s || fallback;
}
/** "Ola", "Ola 2", "Ola 3"… compared without regard to case. */
export function uniqueName(name: string, taken: readonly string[]): string {
  const has = (n: string): boolean => taken.some((t) => t.toLowerCase() === n.toLowerCase()); if (!has(name)) return name;
  for (let i = 2; ; i++) { const suf = ' ' + i, n = [...name].slice(0, NAME_MAX - suf.length).join('').trimEnd() + suf; if (!has(n)) return n; }
}
export const LEVELS: LevelId[] = ['cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop', 'testbed'];
export interface CleanProfile { name: string; hero: HeroId; color: number; perks: string[]; /** what they have achieved, for the seat in the lobby and for what the room can build */ stars: number; towers: TowerId[]; cleared: LevelId[]; /** what they bring into a run (PlayerSetup) */ hand: TowerId[]; craft: string; talents: string[]; outfit: 0 | 1 | 2; mastery: number; /** for Night Swarm, as it came: that game checks it before anybody plays with it */ kit?: unknown }
const among = <T extends string>(v: unknown, all: readonly T[]): T[] => (Array.isArray(v) ? all.filter((x) => v.includes(x)) : []);
/** Known ids in the order they came, none twice. */
const known = <T extends string>(v: unknown, ok: (x: T) => boolean, most: number): T[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is T => typeof x === 'string' && ok(x as T)))].slice(0, most) : []);
const whole = (v: unknown, lo: number, hi: number, d: number): number => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : d);
const perksOf = (v: unknown): string[] => known(v, (id: string) => Object.hasOwn(PERKS, id), 45);
/** At most one a level, five in all. */
const talentsOf = (v: unknown, ok: (id: string) => boolean): string[] => { const at = new Set<number>(); return known(v, (id: string) => Object.hasOwn(TALENTS, id) && ok(id), 60).filter((id) => { const l = TALENTS[id].level; return !at.has(l) && !!at.add(l); }).slice(0, 5); };
const craftOf = (v: unknown): string => (typeof v === 'string' && /^[0-5cdew]{24}$/.test(v) ? v : CRAFT0);
/** everybody can build these, whatever their card says they have learned */
export const BASICS: readonly TowerId[] = ['watch', 'thimble', 'pins', 'globe'];
/** What somebody says about themselves at the door. Nothing that is not built, not learned or not paid for comes in. An empty hand is filled by the game that knows the island (guard.ts). */
export function cleanProfile(v: unknown): CleanProfile {
  const p = (typeof v === 'object' && v !== null ? v : {}) as Partial<LobbyProfile>, hero = heroesBuilt().includes(p.hero as HeroId) ? (p.hero as HeroId) : 'linnea';
  const stars = whole(p.stars, 0, 999, 0), perks = mendPerks(perksOf(p.perks), stars), towers = among(p.towers, TOWER_IDS), built = towersBuilt(), mastery = whole(p.mastery, 1, 20, 1);
  return { name: cleanName(p.name), hero, color: whole(p.color, 0, 3, -1), perks, stars, towers, cleared: among(p.cleared, LEVELS),
    hand: known<TowerId>(p.hand, (t) => built.includes(t) && (towers.includes(t) || BASICS.includes(t)), perks.includes('hammer4') ? 9 : 8), craft: craftOf(p.craft), talents: talentsOf(p.talents, (id) => (TALENTS[id].hero || hero) === hero && TALENTS[id].level <= mastery), outfit: whole(p.outfit, 0, 2, 0) as 0 | 1 | 2, mastery,
    ...(typeof p.kit === 'object' && p.kit !== null ? { kit: p.kit } : {}) };
}
/** A seat in a run that somebody else has made: only things that exist. Whether they were paid for was asked at the door, and cannot be seen here. */
export function cleanSeat(v: unknown): PlayerSetup {
  const p = (typeof v === 'object' && v !== null ? v : {}) as Partial<PlayerSetup>;
  return { playerId: (typeof p.playerId === 'string' ? p.playerId.slice(0, 24) : '') || 'p', name: cleanName(p.name), hero: HERO_IDS.includes(p.hero as HeroId) ? (p.hero as HeroId) : 'linnea', color: whole(p.color, 0, 3, 0), perks: perksOf(p.perks),
    hand: handFrom(p.hand), craft: craftOf(p.craft), talents: talentsOf(p.talents, () => true), outfit: whole(p.outfit, 0, 2, 0) as 0 | 1 | 2, mastery: whole(p.mastery, 1, 20, 1) };
}
/** A hand that has been looked at before. */
export const handFrom = (v: unknown): TowerId[] => known<TowerId>(v, (t) => TOWER_IDS.includes(t), 9);
