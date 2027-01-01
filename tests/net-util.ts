import { ENEMY_IDS, type GameState, type HeroId, type RunSetup } from '@/sim/types';
import { player } from '@/sim/setup';
import { Sim } from '@/sim/sim';
import { def } from '@/levels/testbed/def';

const FOUR: HeroId[] = ['linnea', 'tinn', 'flint', 'naal'];
export const runSetup = (n: number, heroes: readonly HeroId[] = FOUR): RunSetup => ({ levelId: 'testbed', mode: 'campaign', difficulty: 'proper', seed: 11, mutators: [], players: Array.from({ length: n }, (_, i) => player({ playerId: 'p' + i, name: 'P' + i, hero: heroes[i % heroes.length], color: i })) });
/** A crowded, hand-made state, independent of how the sim balances things. */
export function bigState(players: number, enemies: number): GameState {
  const sim = new Sim(runSetup(players), def); sim.step([], []); const s = sim.state;
  const template = { px: 0, pz: 0, dir: 0, pdir: 0, alt: 0, hp: 40, maxHp: 40, shield: 0, maxShield: 0, path: 0, s: 0, lane: 0, speed: 2, walk: 0, flags: 0, scale: 1, hitT: -9, bornT: 0, act: '', actT: -9, actD: 0, mark: 0, held: 0 } as const;
  s.enemies = Array.from({ length: enemies }, (_, i) => { const d = (i * 7 % 100) / 100 * 6 - 3; return { ...template, id: 1000 + i, type: ENEMY_IDS[i % ENEMY_IDS.length], x: (i * 13 % 50) - 25 + i / 99, z: (i * 29 % 44) - 22, dir: d, pdir: d, s: i / 3, lane: 0.3, speed: 1.5 + (i % 9) / 8, walk: i / 3 }; });
  s.pickups = Array.from({ length: 30 }, (_, i) => ({ id: 3000 + i, kind: 'coin' as const, x: i, z: -i / 2, px: i, pz: -i / 2, value: 1, bornT: 0, to: -1 }));
  s.towers = Array.from({ length: 6 }, (_, i) => ({ id: 5000 + i, plot: i, type: 'watch' as const, level: 1 as const, branch: '' as const, x: i, z: i, hp: 100, maxHp: 100, aim: 0, pitch: 0, targetId: 0, shotT: -9, period: 1, ramp: 0, disabledT: 0, jam: '' as const, boost: 1, range: 10, builtT: 0, invested: 50, kills: 0, damage: 0, beams: [], by: 0, craft: 0, mode: 0, act: 0, lent: 0 }));
  return s;
}
