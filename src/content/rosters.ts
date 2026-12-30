/** Who visits which diorama, for how long, and what you start with. Balance lives here:
 *  spread `...CAMPAIGN.cove` into a def (gives `roster`, `waveCount`, `startGold`). */
import type { Roster } from '@/levels/types';
import type { Difficulty, EnemyId, LevelId } from '@/sim/types';

export interface CampaignEntry {
  roster: Roster; waveCount: number; startGold: number;
  /** how tough everything on this diorama is (health up to 1.5, more pests beyond that); fitted with `node tools/balance.mjs --fit` against the real layout, so that Proper is fair at its place in the cabinet */ tune: number;
  /** on top of that for Infestation, where a diorama that is kind on purpose would otherwise stay kind */ infestation?: number;
}
/** The sim looks this up by level id, whatever the def says. */
export const tuneOf = (id: LevelId, d: Difficulty): number => { const c = (CAMPAIGN as Record<string, CampaignEntry>)[id]; return (c?.tune ?? 1) * (d === 'infestation' ? c?.infestation ?? 1 : 1); };
const I = (...a: [EnemyId, number, number][]): Roster['intro'] => a.map(([enemy, wave, weight]) => ({ enemy, wave, weight }));
export const CAMPAIGN: Record<Exclude<LevelId, 'testbed'>, CampaignEntry> = {
  cove: { waveCount: 10, startGold: 240, tune: 1.38, infestation: 1.03, roster: { threat: 1, intro: I(['silverfish', 1, 1], ['beetle', 2, 1], ['dustbunny', 3, 0.7], ['moth', 4, 0.5], ['ant', 6, 0.6], ['pillbug', 7, 0.5], ['larva', 8, 0.5]), miniboss: { enemy: 'stag', wave: 5 }, boss: { enemy: 'spider' } } },
  mill: { waveCount: 11, startGold: 235, tune: 2.92, infestation: 1.02, roster: { threat: 2, intro: I(['beetle', 1, 0.9], ['ant', 2, 0.9], ['silverfish', 3, 0.5], ['pillbug', 4, 0.6], ['dustbunny', 5, 0.5], ['moth', 5, 0.5]), miniboss: { enemy: 'hornet', wave: 6, count: 3 }, boss: { enemy: 'mouse' } } },
  stave: { waveCount: 12, startGold: 210, tune: 3.1, roster: { threat: 3, intro: I(['beetle', 1, 0.9], ['silverfish', 2, 0.6], ['woodworm', 3, 0.7], ['larva', 4, 0.7], ['moth', 5, 0.6], ['mold', 7, 0.5], ['dustbunny', 7, 0.4]), miniboss: { enemy: 'spider', wave: 6 }, boss: { enemy: 'centipede' } } },
  aurora: { waveCount: 12, startGold: 230, tune: 2.34, infestation: 0.9, roster: { threat: 4, intro: I(['silverfish', 1, 0.8], ['beetle', 1, 0.8], ['earwig', 3, 0.7], ['pillbug', 4, 0.5], ['moth', 5, 0.7], ['hornet', 8, 0.5], ['larva', 9, 0.5]), miniboss: { enemy: 'stag', wave: 6, count: 2 }, boss: { enemy: 'hawkmoth' } } },
  garden: { waveCount: 12, startGold: 240, tune: 2.55, roster: { threat: 5, intro: I(['moth', 1, 1], ['beetle', 1, 0.7], ['dustbunny', 3, 0.8], ['earwig', 4, 0.6], ['mold', 5, 0.5], ['silverfish', 7, 0.5], ['hornet', 8, 0.4]), miniboss: { enemy: 'spider', wave: 6 }, boss: { enemy: 'spider', count: 2 } } },
  temple: { waveCount: 12, startGold: 230, tune: 1.27, infestation: 0.92, roster: { threat: 6, intro: I(['ant', 1, 1], ['silverfish', 2, 0.6], ['weevil', 3, 0.7], ['larva', 5, 0.7], ['pillbug', 7, 0.5], ['hornet', 8, 0.6]), miniboss: { enemy: 'centipede', wave: 6 }, boss: { enemy: 'centipede', count: 2 } } },
  oasis: { waveCount: 12, startGold: 235, tune: 1.46, infestation: 0.93, roster: { threat: 7, intro: I(['ant', 1, 1], ['pillbug', 2, 0.7], ['woodworm', 3, 0.8], ['moth', 5, 0.5], ['earwig', 7, 0.5], ['stag', 8, 0.35]), miniboss: { enemy: 'stag', wave: 6, count: 3 }, boss: { enemy: 'mouse', with: [{ enemy: 'stag', count: 2 }] } } },
  raincity: { waveCount: 12, startGold: 235, tune: 2.48, roster: { threat: 8, intro: I(['silverfish', 1, 1], ['beetle', 1, 0.6], ['weevil', 2, 0.6], ['mold', 4, 0.5], ['earwig', 5, 0.7], ['moth', 5, 0.7], ['larva', 8, 0.5]), miniboss: { enemy: 'mouse', wave: 6 }, boss: { enemy: 'mouse', with: [{ enemy: 'spider', count: 1 }] } } },
  forge: { waveCount: 12, startGold: 240, tune: 1.27, roster: { threat: 9, intro: I(['beetle', 1, 1], ['pillbug', 2, 0.9], ['weevil', 4, 0.6], ['woodworm', 5, 0.5], ['hornet', 7, 0.5], ['stag', 8, 0.45]), miniboss: { enemy: 'stag', wave: 6, count: 2, with: [{ enemy: 'hornet', count: 3 }] }, boss: { enemy: 'centipede', with: [{ enemy: 'stag', count: 3 }] } } },
  aquarium: { waveCount: 12, startGold: 245, tune: 1.17, infestation: 0.92, roster: { threat: 10, intro: I(['silverfish', 1, 1], ['larva', 2, 0.8], ['woodworm', 3, 0.8], ['pillbug', 5, 0.6], ['moth', 5, 0.4], ['mold', 7, 0.6]), miniboss: { enemy: 'centipede', wave: 6 }, boss: { enemy: 'spider', count: 2, with: [{ enemy: 'centipede', count: 1 }] } } },
  clouds: { waveCount: 12, startGold: 250, tune: 1.47, roster: { threat: 11, intro: I(['ant', 1, 0.8], ['moth', 1, 1], ['dustbunny', 3, 0.7], ['hornet', 7, 0.45], ['silverfish', 5, 0.7], ['earwig', 7, 0.5], ['stag', 9, 0.25]), miniboss: { enemy: 'hornet', wave: 6, count: 5 }, boss: { enemy: 'hawkmoth', count: 2 } } },
  workshop: { waveCount: 14, startGold: 260, tune: 2.28, infestation: 0.93, roster: { threat: 12, intro: I(['beetle', 1, 0.7], ['silverfish', 1, 0.7], ['ant', 2, 0.6], ['pillbug', 3, 0.5], ['moth', 3, 0.6], ['earwig', 4, 0.5], ['dustbunny', 5, 0.5], ['woodworm', 5, 0.5], ['larva', 6, 0.5], ['weevil', 8, 0.45], ['mold', 9, 0.4], ['hornet', 9, 0.45], ['stag', 11, 0.3]), miniboss: { enemy: 'mouse', wave: 7 }, boss: { enemy: 'hawkmoth', with: [{ enemy: 'spider', count: 1 }, { enemy: 'mouse', count: 1 }] } } },
};
