import { describe, expect, it } from 'vitest';
import { emptySwarm, type SwarmProfile } from '@/swarm/content/profile';
import { nextNight } from '@/swarm/ui/rules';

const had = (nights: SwarmProfile['nights']): SwarmProfile => ({ ...emptySwarm(), nights });
describe('where to after a won night', () => {
  it('is the next night in the same arena', () => { expect(nextNight(had({ meadow: 3 }), { stage: 'meadow', night: 3, unlocked: [] })).toEqual({ stage: 'meadow', night: 4 }); expect(nextNight(had({ meadow: 10 }), { stage: 'meadow', night: 2, unlocked: [] })).toEqual({ stage: 'meadow', night: 3 }); });
  it('stays there although an arena opened', () => { expect(nextNight(had({ meadow: 1 }), { stage: 'meadow', night: 1, unlocked: [{ kind: 'stage', id: 'pines' }] })).toEqual({ stage: 'meadow', night: 2 }); });
  it('is the arena that opened after the last night, or the nearest with nights left', () => {
    expect(nextNight(had({ meadow: 10 }), { stage: 'meadow', night: 10, unlocked: [{ kind: 'stage', id: 'pines' }] })).toEqual({ stage: 'pines', night: 1 });
    expect(nextNight(had({ meadow: 10, pines: 4 }), { stage: 'meadow', night: 10, unlocked: [] })).toEqual({ stage: 'pines', night: 5 }); expect(nextNight(had({ meadow: 4, pines: 10, fells: 10, dunes: 10, cinders: 10, attic: 10 }), { stage: 'attic', night: 10, unlocked: [] })).toEqual({ stage: 'meadow', night: 5 });
  });
  it('is nowhere when everything is won', () => { expect(nextNight(had({ meadow: 10, pines: 10, fells: 10, dunes: 10, cinders: 10, attic: 10 }), { stage: 'attic', night: 10, unlocked: [] })).toBeNull(); });
});
