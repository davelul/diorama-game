/** Hand-made game state and lobby for the UI lab and tests. Not used by the game. */
import type { LevelDef } from '@/levels/types';
import type { EnemyId, GameState, Hero, HeroId, Tower, TowerId } from '@/sim/types';
import { bitsOf } from '@/content/hand';
import { HEROES, heroesBuilt } from '@/content/heroes';
import { towersBuilt } from '@/content/towers';
import { blankHero, blankPlot, blankStats } from '@/sim/setup';
import type { LobbyApi, LobbyState } from './lobby-api';

/** two towers are still closed, so that the ring has something to lock */ const HAND = towersBuilt().filter((t) => !['musicbox', 'leyden'].includes(t));
const hero = (id: number, h: HeroId, name: string): Hero => blankHero({
  id, playerId: 'local' + id, name, hero: h, color: id, x: id * 2 - 2, z: id * 1.5, shotPeriod: 0.7, range: 11, rCharge: 0.62, hand: bitsOf(HAND), [`${HEROES[h].echo}R`]: 2, rR: 2,
});
export function fakeState(def: LevelDef, players = 1): GameState {
  const names = ['Ada', 'Bertil', 'Solveig', 'Olav'];
  return {
    tick: 0, time: 100, levelId: def.id, mode: 'campaign', difficulty: 'proper', seed: 1, mutators: [], phase: 'build', wave: 4, waves: def.waveCount, buildT: 18.4, ready: new Array(players).fill(false), day: 0.3, gold: 236, goldEarned: 700, dim: 0, lampShield: 0,
    lampHp: 86, lampMaxHp: 100, lampHitT: -99, lamp: { level: 0, poured: 0, cost: 110, r: 0, spare: false }, gates: [...def.paths, ...def.airPaths].map(() => ({ next: 'beetle' as const, eta: 20, left: 12, boss: false })), canCall: false, heroes: Array.from({ length: players }, (_, i) => hero(i, heroesBuilt()[i], names[i])), enemies: [], towers: [], projectiles: [], pickups: [], soldiers: [], zones: [], mechs: def.mechs.map((m) => ({ id: m.id, cd: 0, cdMax: m.cd, warnT: 0, activeT: 0, uses: 0 })), draft: null, waveLeft: 14, waveSize: 32, bossId: 0,
    nextWave: [{ enemy: 'beetle', count: 12, path: 0 }, { enemy: 'silverfish', count: 18, path: 0 }, { enemy: 'moth', count: 4, path: 0 }], speed: 1, stars: 0, score: 0,
    plots: def.plots.map(() => blankPlot()), prices: { build: 1, upgrade: 1, sell: 0.75, lamp: 1, early: 1 }, unlocked: [...HAND], xp: 0, level: 4, xpLost: 0, nextTheme: 'mixed',
    stats: { ...blankStats(), kills: 214, leaked: 3, built: 7, time: 741, byType: {}, perfect: 4, lampDmg: 14, lampBy: { beetle: 9, moth: 5 }, bosses: 1, elites: 2, sold: 0, early: 3, mechs: 2, spent: 460, stolen: 12, freed: 2, oil: 6 },
  };
}
export const fakeTower = (def: LevelDef, plot: number, type: TowerId, level: 1 | 2 | 3 | 4 = 1, branch: '' | 'a' | 'b' = ''): Tower => ({ id: 500 + plot, plot, type, level, branch, x: def.plots[plot].x, z: def.plots[plot].z, hp: 100, maxHp: 100, aim: 0, pitch: 0, targetId: 0, shotT: 0, period: 1, ramp: 0, disabledT: 0, jam: '', boost: 1, range: 10, builtT: 0, invested: 120, kills: 12, damage: 900, beams: [], by: 0, craft: 0, mode: 0, act: 0, lent: 0 });
export const fakeEnemy = (id: number, type: EnemyId, x: number, z: number): GameState['enemies'][number] => ({ id, type, x, z, px: x, pz: z, dir: 0, pdir: 0, alt: 0, hp: 60, maxHp: 100, shield: 0, maxShield: 0, path: 0, s: 0, lane: 0, speed: 2, walk: 0, flags: 0, scale: 1, hitT: -9, bornT: 0, act: '', actT: 0, actD: 0, mark: 0, held: 0 }) as GameState['enemies'][number];

/** A lobby that pretends: rooms open after half a second, a friend drops in, nobody is real. */
export class FakeLobby implements LobbyApi {
  state: LobbyState = { code: '', isHost: false, selfId: 'me', status: 'idle', players: [], levelId: 'cove', difficulty: 'proper', mode: 'campaign', game: 'guard', night: { stage: 'meadow', night: 1, mode: 'night', vows: [] } };
  setGame(game: LobbyState['game']): void { this.go({ game }); } setNight(night: LobbyState['night']): void { this.go({ night }); }
  private subs = new Set<() => void>(); private go(p: Partial<LobbyState>): void { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }
  onChange(f: () => void): () => void { this.subs.add(f); return () => this.subs.delete(f); }
  async create(p: { name: string; hero: HeroId; color?: number }): Promise<string> { this.go({ status: 'connecting', isHost: true, error: undefined }); await new Promise((r) => setTimeout(r, 30)); this.go({ status: 'open', code: 'MØLLE'.replace('Ø', 'O'), players: [{ id: 'me', name: p.name || 'Ada', hero: p.hero, color: p.color ?? 0, ready: false, isHost: true, ping: 0 }, { id: 'b', name: 'Bertil', hero: 'tinn', color: 1, ready: true, isHost: false, ping: 34 }, { id: 'c', name: 'Solveig', hero: 'flint', color: 2, ready: false, isHost: false, ping: 182 }] }); return this.state.code; }
  async join(code: string, p: { name: string; hero: HeroId }): Promise<void> { this.go({ status: 'connecting', isHost: false, error: undefined }); await new Promise((r) => setTimeout(r, 30)); if (code[0] === 'X') { const error = code.slice(1); this.go({ status: 'error', error }); throw new Error(error); } this.go({ status: 'open', code, players: [{ id: 'h', name: 'Olav', hero: 'linnea', color: 0, ready: true, isHost: true, ping: 0 }, { id: 'me', name: p.name, hero: p.hero, color: 1, ready: false, isHost: false, ping: 41 }] }); }
  leave(): void { this.go({ status: 'idle', code: '', players: [] }); }
  setProfile(p: object): void { this.go({ players: this.state.players.map((x) => (x.id === 'me' ? { ...x, ...p } : x)) }); }
  setReady(ready: boolean): void { this.go({ players: this.state.players.map((x) => (x.id === 'me' ? { ...x, ready } : x)) }); }
  kick(id: string): void { this.go({ players: this.state.players.filter((x) => x.id !== id) }); }
  setLevel(levelId: LobbyState['levelId'], difficulty: LobbyState['difficulty'], mode: LobbyState['mode']): void { this.go({ levelId, difficulty, mode }); }
  start(): void { this.go({ starting: true }); }
}
