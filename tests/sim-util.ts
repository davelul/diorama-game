import type { LevelDef, MechDef, WaveGroup } from '@/levels/types';
import { Sim, type SlotCommand } from '@/sim/sim';
import { HEROES } from '@/content/heroes';
import { player } from '@/sim/setup';
import type { AbilitySlot, Branch, Command, EnemyId, GameState, HeroId, MoveInput, RunSetup, SimEvent, TowerId } from '@/sim/types';
import type { Mob, TowerX } from '@/sim/world';

/** a seat with nothing special about it, for whoever needs one: everything left out is at its neutral value */ export { player };
const none = { en: '', no: '' };
/** One straight road from x = -30 to the Lamp at x = 30, plots either side, a barricade spot in the middle. */
export function flat(o: Partial<LevelDef> = {}): LevelDef {
  return {
    id: 'testbed', index: 1, name: none, place: none, blurb: none, bounds: { type: 'rect', hx: 30, hz: 26, r: 3 }, height: () => 0, waterY: null, colliders: [],
    paths: [{ pts: [[-30, 0], [-10, 0], [10, 0], [30, 0]], width: 3 }], airPaths: [{ pts: [[-30, 0], [0, 0], [30, 0]], width: 3 }],
    plots: [{ x: -10, z: 4, kind: 'std' }, { x: 0, z: 4, kind: 'std' }, { x: 10, z: 4, kind: 'std' }, { x: 0, z: 0, kind: 'path' }, { x: 0, z: -4, kind: 'std', bonus: 'high' }, { x: 4, z: 4, kind: 'std' }, { x: -4, z: 4, kind: 'std' }],
    lamp: { x: 30, z: 0, y: 3 }, spawn: { x: 0, z: 14 }, mechs: [], waveCount: 6, startGold: 200,
    roster: { threat: 1, intro: [{ enemy: 'beetle', wave: 1, weight: 1 }, { enemy: 'silverfish', wave: 2, weight: 1 }], miniboss: { enemy: 'stag', wave: 3 }, boss: { enemy: 'mouse' } }, camera: { yaw: 0, pitch: 48, dist: 46 }, ...o,
  };
}
export const mech = (o: Partial<MechDef>): MechDef => ({ id: 'm', name: none, desc: none, kind: 'interact', x: 0, z: 14, cd: 10, warn: 0.5, dur: 1, shapes: ['all'], effect: {}, ...o });
export const setup = (o: Partial<RunSetup> & { hero?: HeroId; perks?: string[]; n?: number } = {}): RunSetup => {
  const { hero = 'linnea', perks = [], n = 1, ...r } = o; return { levelId: 'testbed', mode: 'campaign', difficulty: 'proper', seed: 7, mutators: [], players: Array.from({ length: n }, (_, i) => player({ playerId: `p${i}`, name: `P${i}`, hero, color: i, perks })), ...r };
};
export const idle: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0 };

/** A sim on a leash: no waves of its own unless asked, helpers to place things. */
export class Rig {
  sim: Sim; ev: SimEvent[] = []; input: MoveInput[];
  constructor(def: LevelDef = flat(), o: Parameters<typeof setup>[0] = {}, quiet = true) { this.sim = new Sim(setup(o), def); this.input = this.sim.state.heroes.map(() => ({ ...idle })); if (quiet) this.hold(); }
  get s(): GameState { return this.sim.state; }
  /** wave phase that never ends by itself */
  hold(): void { (this.sim as unknown as { waited: number[] }).waited = this.s.mechs.map(() => 0); const s = this.s; s.phase = 'wave'; s.buildT = 0; (this.sim as unknown as { queue: unknown[] }).queue = [{ t: 1e9, enemy: 'beetle', path: 0, hp: 1, elite: false }]; }
  /** the hero walks out of the picture */
  noHero(): this { for (const h of this.s.heroes) this.sim.removePlayer(h.id); return this; }
  run(sec: number, each?: () => void): SimEvent[] { const out: SimEvent[] = []; for (let i = 0, n = Math.round(sec * 30); i < n; i++) { out.push(...this.sim.step(this.input, [])); each?.(); } this.ev = out; return out; }
  cmd(cmd: Command, slot = 0): SimEvent[] { const c: SlotCommand = { slot, cmd }; return this.sim.step(this.input, [c]); }
  /** an ability of the first one here, where it is told to go or where it finds itself */
  cast(slot: AbilitySlot, x?: number, z?: number): SimEvent[] { return this.cmd({ t: 'cast', slot, ...(x === undefined ? {} : { x, z }) }); }
  /** the ability everybody had before there were four, and how long until it is back */
  q(x?: number, z?: number): SimEvent[] { return this.cast(this.first, x, z); }
  get first(): 'a' | 'b' | 'c' { return HEROES[this.s.heroes[0].hero].echo as 'a'; }
  get qCd(): number { return this.s.heroes[0][`${this.first}Cd`]; }
  /** build for free, bypassing the purse */
  tower(plot: number, type: TowerId, level = 1, branch: Branch = ''): TowerX {
    const g = this.s.gold, gone = this.s.heroes[0]?.state === 'gone'; if (gone) this.s.heroes[0].state = 'alive'; this.s.gold = 1e6; this.cmd({ t: 'build', plot, tower: type }); for (let l = 1; l < level; l++) this.cmd({ t: 'upgrade', plot, branch: l === 3 ? branch || 'a' : undefined }); this.s.gold = g; if (gone) this.s.heroes[0].state = 'gone'; const t = this.sim.towerAt(plot); if (!t) throw new Error(`no ${type}`); return t;
  }
  spawn(type: EnemyId, s = 1, o: { hp?: number; elite?: boolean; lane?: number; out?: boolean } = {}): Mob { return this.sim.w.spawn(type, 0, s, { hp: 1, lane: 0, out: true, ...o }); }
  /** a pest that will not die or move on its own accord */
  dummy(type: EnemyId, s: number, hp = 1e6): Mob { const m = this.spawn(type, s); m.e.hp = m.e.maxHp = hp; m.base = 0; m.ab = 1e9; return m; }
  has(e: SimEvent['e']): boolean { return this.ev.some((q) => q.e === e); }
}
/** Throws on NaN/Infinity anywhere in plain data. */
export function finite(o: unknown, path = 'state'): void {
  if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error(`${path} is ${o}`); return; } if (Array.isArray(o)) { o.forEach((v, i) => finite(v, `${path}[${i}]`)); return; } if (o && typeof o === 'object') for (const k in o) finite((o as Record<string, unknown>)[k], `${path}.${k}`);
}
