/** The shape of everything one can own in a night. `arms` fills weapons.ts, passives.ts, relics.ts and boons.ts with these; drafts, the interface and the album (core, hud) read them. Pure data plus tiny pure functions. */
import type { L } from '@/core/i18n';
import type { HeroId, HeroStats, PassiveId, SwarmHero, WeaponId } from '../types';

/** The plain numbers of a weapon before anybody holds it. `area`, `speed`, `dur` mean what the weapon says they mean; 0 = it has none. */
export interface ArmNums { dmg: number; /** seconds between uses */ cd: number; area: number; speed: number; dur: number; amount: number; pierce: number; bounce: number; knock: number; crit: number; critMul: number; /** whatever else the weapon needs */ v: Record<string, number> }
/** Added to the numbers (`v` key by key). `mul` multiplies afterwards. */
export type ArmStep = Partial<Omit<ArmNums, 'v'>> & { v?: Record<string, number>; mul?: Partial<Record<'dmg' | 'cd' | 'area' | 'speed' | 'dur' | 'knock', number>> };
export interface WeaponDef {
  id: WeaponId; name: L; /** what it does, one or two short sentences: the first card */ desc: L;
  /** what levels 2 … 8 add, one short line each (7 of them) */ levels: L[];
  evo: { name: L; desc: L; with: PassiveId };
  /** the figure that starts with it; missing = from a drawer */ hero?: HeroId;
  /** how often it is dealt, 1 = usual */ weight: number; rarity: 0 | 1 | 2 | 3;
  base: ArmNums; /** steps for levels 2 … 8 */ steps: ArmStep[]; /** on top of level 8 */ evolved: ArmStep;
  /** which of the general figures matter to it, for the interface and for sensible drafts: a passive that does nothing for any weapon in hand is dealt less often */ uses: (keyof HeroStats)[];
  /** last word after everything has been worked in */ fix?(s: ArmNums, h: HeroStats): void;
}
export interface PassiveDef { id: PassiveId; name: L; desc: L; /** what each of the 5 levels gives */ levels: L[]; weight: number; rarity: 0 | 1 | 2 | 3; stats(st: HeroStats, level: number): void; /** more health in all at this level */ hp?(level: number): number }
export interface RelicDef { id: string; name: L; desc: L; /** a dry line for the album */ note: L; rarity: 1 | 2 | 3; /** everybody can find it from the start; the others come from errands */ start?: boolean; stats?(st: HeroStats, h: SwarmHero): void; hp?: number; /** times all health, last of all */ hpMul?: number; /** never offered to somebody for whom it does nothing */ only?(h: SwarmHero): boolean }
export interface BoonDef { id: string; name: L; desc: L; weight: number; rarity: 0 | 1 | 2 | 3; /** can be had more than once in a night */ stacks?: boolean; stats?(st: HeroStats, n: number): void; hp?: number; only?(h: SwarmHero): boolean }
