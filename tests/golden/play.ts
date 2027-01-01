/** Plays the golden runs: three frozen maps, the six Wardens of round three, one seed each, the frozen player. The input knows nothing of `aim`, `atk` and `hold`: these runs say what a game without a hand does. */
import { hashStr } from '@/core/rng';
import type { LevelDef } from '@/levels/types';
import { Sim } from '@/sim/sim';
import type { GameState, HeroId, RunSetup } from '@/sim/types';
import { Bot, COMPETENT } from './bot';
import { def as cove } from './maps/cove';
import { def as forge } from './maps/forge';
import { def as stave } from './maps/stave';
import { qCd, seat, TEN } from './old';

export const MAPS: Record<string, LevelDef> = { cove, stave, forge };
export const SIX: HeroId[] = ['linnea', 'saga', 'rune', 'tinn', 'flint', 'naal'];
/** one hash every so many ticks */ export const EVERY = 300;
const r = (v: number): number => Math.round(v * 1024) / 1024;
/** The named list, nothing else, so that a new field cannot move it. */
export function picture(s: GameState, rng: number): number {
  const a: (number | string)[] = [s.tick, s.phase, s.wave, r(s.gold), r(s.lampHp)];
  for (const h of s.heroes) a.push(r(h.x), r(h.z), r(h.rCharge), r(qCd(h)));
  for (const e of s.enemies) a.push(e.id, e.type, r(e.x), r(e.z), r(e.s), r(e.hp), r(e.shield));
  for (const t of s.towers) a.push(t.plot, t.type, t.level, t.branch, t.kills, r(t.damage));
  a.push(s.stats.kills, s.stats.leaked, r(s.stats.spent), rng); return hashStr(a.join());
}
export interface Golden { map: string; hero: HeroId; end: string; hashes: number[] }
export function play(map: string, hero: HeroId): Golden {
  const def = MAPS[map], k = Object.keys(MAPS).indexOf(map) * 6 + SIX.indexOf(hero), setup: RunSetup = { levelId: def.id, mode: 'campaign', difficulty: 'proper', seed: 4001 + k * 97, mutators: [], players: [seat(hero)], unlockedTowers: [...TEN] };
  const sim = new Sim(setup, def), s = sim.state, bot = new Bot(def, 0, COMPETENT, 31 + k), hashes: number[] = [];
  while (s.tick < 60000 && s.phase !== 'victory' && s.phase !== 'defeat') { const cmds = bot.think(s).map((cmd) => ({ slot: 0, cmd })); sim.step([bot.input], cmds); if (s.tick % EVERY === 0) hashes.push(picture(s, sim.w.rng.state)); }
  hashes.push(picture(s, sim.w.rng.state)); return { map, hero, end: `${s.phase} ${s.wave} ${s.tick}`, hashes };
}
