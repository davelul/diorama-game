/** What a Warden and an ability are. One file per Warden in this folder fills it in, index.ts lays them together. An ability knows nothing of its drawing: that is content/shapes.ts. */
import type { L } from '@/core/i18n';
import type { AbilityId, AbilitySlot, ElementId, HeroId, ProjectileKind } from '@/sim/types';
import { fill } from '../text';

/** by rank, 1 to 4 */
export type R4 = readonly [number, number, number, number];
/** the same at every rank */
export const same = (v: number): R4 => [v, v, v, v];
export interface FormDef { id: string; name: L; desc: L; v: Readonly<Record<string, number>>; /** only where the form changes it */ element?: ElementId }
export interface AbilityDef {
  id: AbilityId; hero: HeroId; slot: AbilitySlot; name: L; /** {x} from n: abilityText() */ desc: L;
  /** the mark it leaves. 'near' = borrowed from the nearest tower that has one (nearElement) */ element: ElementId | '' | 'near';
  /** seconds; r: seconds of fighting to charge, the same four times */ cd: R4;
  /** mul, r, dur … by rank. Damage is a multiple of the Warden's weapon damage at the cast */ n: Readonly<Record<string, R4>>;
  /** the key in n that says how long the effect stays: the floor under the rest (sim/cast.ts) */ lasts?: string;
  /** stored at once, when more than one without a form */ charges?: number;
  forms: readonly [FormDef, FormDef];
}
export interface TalentDef { id: string; level: 4 | 8 | 12 | 16 | 20; name: L; desc: L; v: Readonly<Record<string, number>> }
export type HeroUnlock = { kind: 'start' } | { kind: 'stars' | 'flyers' | 'dust'; n: number } | { kind: 'unhurt'; n: number; /** and so many stars */ stars: number };
export interface HeroDef {
  id: HeroId; name: L;
  /** two words on what this one is */ role: L;
  /** worn at mastery 20 */ title: L;
  /** one or two dry sentences */ desc: L;
  /** the ordinary attack */ bow: { name: L; desc: L };
  speed: number; range: number;
  dmg: number; period: number; arrow: ProjectileKind; arrowSpeed: number;
  crit: number; critMul: number;
  /** extra pests a shot passes through */ pierce: number;
  /** extra pests a shot jumps to */ bounce: number; bounceMul: number;
  /** armour ignored */ ap: number;
  /** burn damage per second and seconds */ burn: number; burnT: number;
  knock: number;
  /** a shot bursts: share of its damage to the others within so many steps */ splash?: number; splashR?: number;
  /** of the ordinary attack */ element: ElementId | '';
  /** hits at arm's length: nothing flies */ melee: boolean;
  /** standing still makes the hand steady (STEADY) */ steady: boolean;
  /** the ordinary attack reaches flyers well */ air: boolean;
  /** Ravn: × from behind */ behind?: number; /** Tora: speed of the way home */ home?: number; /** Ylva: × at the tip */ tip?: number;
  /** what is special about the dash; the rest in sim/heroes/dash.ts */ dash?: { dist?: number; cd?: number; over?: boolean };
  /** what the blessing echo repeats */ echo: AbilitySlot;
  /** not built yet: nobody is offered this one */ soon?: true;
  abilities: readonly [AbilityId, AbilityId, AbilityId, AbilityId];
  unlock: HeroUnlock;
  /** 1..5, for the hero sheet */
  ratings: { power: number; reach: number; crowd: number; /** slowing, stunning, pushing, holding */ control: number; support: number };
}
/** The words of an ability with its numbers at this rank put in. */
export const abilityText = (ab: AbilityDef, rank = 1): L => fill(ab.desc, Object.fromEntries(Object.entries(ab.n).map(([k, v]) => [k, v[Math.max(0, Math.min(3, rank - 1))]])));
