/**
 * A run can outlive the machine it was played on. While the pests are away the host keeps a picture of the world; when its page goes away, by mistake or for good,
 * that picture becomes a new Sim, on the same machine or on a friend's, at the beginning of the wave. Pests, arrows and coins on the ground are not part of it.
 */
import type { LevelDef } from '@/levels/types';
import { Sim } from '@/sim/sim';
import { heroMods } from '@/sim/mods';
import { makeTower, refresh } from '@/sim/towers';
import type { GameState, RunSetup } from '@/sim/types';
import { runSetup } from './protocol';

export interface Checkpoint { setup: RunSetup; state: GameState; more: { rng: number; rounds: number; drafts: number } }
/** Seconds to find one's feet after starting over. */
const BREATH = 12;

/** Only during the calm: `null` in the middle of a wave. */
export function capture(sim: Sim, setup: RunSetup): Checkpoint | null {
  const s = sim.state; if (s.phase !== 'build') return null;
  return structuredClone({ setup, state: { ...s, enemies: [], projectiles: [], pickups: [], soldiers: [], zones: [] }, more: { rng: sim.w.rng.state, rounds: sim['rounds'], drafts: sim['drafts'] } });
}
/** From storage or from a peer: the shape is checked here, the content where it is used. */
export function readCheckpoint(v: unknown): Checkpoint | null {
  const c = v as Checkpoint | null, setup = runSetup(c?.setup), s = c?.state, m = c?.more; if (!setup || typeof s !== 'object' || s === null || typeof m !== 'object' || m === null) return null;
  const list = [s.heroes, s.towers, s.plots, s.mechs, s.unlocked]; if (list.some((a) => !Array.isArray(a) || a.length > 60) || s.heroes.length !== setup.players.length) return null; const day = c!.setup as { patient?: unknown };
  return { setup: day.patient === true ? { ...setup, patient: true } : setup, state: s, more: { rng: Number(m.rng) || 1, rounds: Number(m.rounds) || 0, drafts: Math.min(9, Number(m.drafts) || 0) } };
}
/** Take over what looks like what is there already. */
function take<T extends object>(to: T, from: Partial<T> | undefined, but: readonly string[] = []): void {
  if (typeof from !== 'object' || from === null) return; for (const k in to) { const v = from[k], w = to[k]; if (but.includes(k) || typeof v !== typeof w || Array.isArray(v) !== Array.isArray(w) || (typeof v === 'number' && !Number.isFinite(v)) || (v === null) !== (w === null)) continue; to[k] = structuredClone(v) as T[typeof k]; }
}
export function revive(c: Checkpoint, def: LevelDef): Sim {
  const a = c.state, sim = new Sim(structuredClone(c.setup), def), s = sim.state, w = sim.w;
  take(s, a, ['levelId', 'mode', 'difficulty', 'seed', 'mutators', 'phase', 'heroes', 'towers', 'enemies', 'projectiles', 'pickups', 'soldiers', 'zones', 'mechs', 'plots', 'ready', 'nextWave', 'gates', 'draft', 'prices', 'speed', 'unlocked']);
  s.unlocked = [...(c.setup.unlockedTowers ?? s.unlocked)]; sim.unlock(a.unlocked); w.time = s.time; w.rng.state = c.more.rng; sim['rounds'] = c.more.rounds; sim['drafts'] = c.more.drafts; sim['dayTo'] = s.day; if (s.buildT >= 0) s.buildT = Math.max(s.buildT, BREATH);
  s.mechs.forEach((m, i) => { take(m, a.mechs[i]); m.warnT = m.activeT = 0; }); s.plots.forEach((p, i) => take(p, a.plots[i]));
  w.heroes.forEach((x, i) => {
    const h = x.h, was = a.heroes[i]; take(h, was, ['id', 'playerId', 'name', 'color', 'hero', 'state', 'flags', 'targetId', 'dashT', 'dashV']); h.px = h.x; h.pz = h.z; h.pdir = h.dir; h.charms = h.charms.filter((id) => typeof id === 'string');
    x.m = heroMods(h.hero, h.charms, x.perks); if (was?.state === 'gone') sim.removePlayer(i);
  });
  sim['reteam'](); let top = 1;
  for (const was of a.towers) {
    if (!def.plots[was?.plot] || sim.towerAt(was.plot) || !s.unlocked.includes(was.type)) continue; const x = makeTower(w, was.plot, was.type, was.invested), t = x.t; t.level = was.level; t.branch = was.branch; refresh(w, x, true);
    t.aim = was.aim; t.builtT = was.builtT; t.kills = was.kills; t.damage = was.damage; t.id = was.id; top = Math.max(top, was.id);
  }
  w.nextId = Math.max(w.nextId, top + 1); const d = a.draft; if (d && d.options?.length === s.heroes.length) s.draft = structuredClone(d);
  sim['reteam'](); sim['planKey'] = ''; sim['prepare'](); sim['plotCosts'](); w.ev = []; return sim;
}
