/** One night played by bots, in plain Node. */
import { PASSIVE_IDS, WEAPON_IDS, type EnemyId, type HeroId, type SwarmKit, type SwarmMode, type StageId, type SwarmEvent } from '@/swarm/types';
import { SwarmSim } from '@/swarm/sim';
import type { MoveInput } from '@/swarm/types';
import { swarmBot, type Skill } from '@/swarm/sim/bot';
import type { Mob } from '@/swarm/sim/world';
import type { StageDef } from '@/swarm/stages/types';

export interface Play { stage: StageDef; id: StageId; night: number; mode?: SwarmMode; seed: number; heroes: HeroId[]; kits: SwarmKit[]; skill: Skill; vows?: string[]; until?: number; god?: boolean; /** what to do without: cast, react, hand */ no?: readonly string[]; before?: (sim: SwarmSim) => void }
export interface Result { won: boolean; time: number; level: number; kills: number; gold: number; score: number; levels: number[] /* when each level came */; second: number /* time of the second weapon */; share: Record<string, number>; /** damage by what it came from, minutes 4 to 12 */ work: Record<string, number>; by: EnemyId | ''; perMin: number[]; foes: number[]; hurts: Record<string, number>; hp: number[]; ms: number; worst: number; weapons: string[]; evolved: string[]; relics: string[]; downs: number; events: number; /** when each evolution came */ grown: number[]; sim: SwarmSim }
export const fullKit = (meta: Record<string, number> = {}, relics: string[] = []): SwarmKit => ({ meta, mastery: 1, trait: 0, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics });
export function play(o: Play): Result {
  const sim = new SwarmSim({ game: 'swarm', stage: o.id, night: o.night, mode: o.mode ?? 'night', seed: o.seed, vows: o.vows ?? [], players: o.heroes.map((hero, i) => ({ playerId: `b${i}`, name: `B${i}`, hero, color: i, kit: o.kits[i] ?? o.kits[0] })) }, o.stage), s = sim.state, bots = o.heroes.map((_, i) => swarmBot(i, o.seed * 31 + i, o.skill, { hand: o.no?.includes('hand'), cast: o.no?.includes('cast') })), until = o.until ?? 1500, r: Result = { won: false, time: 0, level: 1, kills: 0, gold: 0, score: 0, levels: [], second: 0, share: {}, work: {}, by: '', perMin: [], foes: [], hurts: {}, hp: [], ms: 0, worst: 0, weapons: [], evolved: [], relics: [], downs: 0, events: 0, grown: [], sim };
  if (o.no?.includes('react')) sim.world.elements = false; o.before?.(sim); if (o.god) sim.cheat(0, 'god'); // who does the work: only what was really taken from somebody, and what burns or ails is put down to whoever lit it
  const W = sim.world, hurt = W.hurt.bind(W); W.hurt = (m, d, h) => { const was = Math.max(0, m.f.hp), q = m as Mob, src = h.src === 'burn' ? q.burnSrc : h.src === 'poison' ? q.poisonSrc : h.src, fell = hurt(m, d, h); if (s.time >= 240 && s.time < 720 && h.by >= 0) r.work[src] = (r.work[src] ?? 0) + was - Math.max(0, m.f.hp); return fell; };
  const input: MoveInput[] = o.heroes.map(() => ({ mx: 0, mz: 0 })), type = new Map<number, EnemyId>(); let ev: readonly SwarmEvent[] = [], steps = 0, min = 0, k0 = 0;
  while (s.time < until && s.phase !== 'defeat' && s.phase !== 'victory' && steps < 90000) {
    const cmds = []; for (const b of bots) { b.hear?.(ev); const t = b.think(s, o.stage); input[b.slot] = t.move; for (const c of t.commands) cmds.push({ slot: b.slot, c }); } const t0 = performance.now(); ev = sim.step(input, cmds); const d = performance.now() - t0; r.ms += d; if (steps > 200 && d > r.worst) r.worst = d; steps++;
    for (const e of ev) { if (e.e === 'level') r.levels.push(s.time); else if (e.e === 'evolve') r.grown.push(s.time); else if (e.e === 'hurt') { const f = sim.world.byId(e.from), k = f ? f.type : e.from === -1 ? 'ground' : type.get(e.from) ?? 'gone'; r.hurts[k] = (r.hurts[k] ?? 0) + e.dmg; } else if (e.e === 'boss') type.set(e.id, e.type); }
    if (!r.second && s.heroes[0].weapons.length > 1) r.second = s.time; if (s.time >= min * 60 + 60) { r.perMin.push(s.kills - k0); k0 = s.kills; r.foes.push(s.foes.length); r.hp.push(Math.round(s.heroes[0].hp / s.heroes[0].maxHp * 100)); min++; }
  }
  r.won = s.phase === 'victory'; r.time = s.time; r.level = s.level; r.kills = s.kills; r.gold = Math.round(s.heroes.reduce((a, h) => a + h.gold, 0) / s.heroes.length); r.score = s.score; r.by = s.stats.hurtBy?.[0] ?? ''; r.ms /= Math.max(1, steps); r.downs = s.stats.downs; r.events = s.stats.events;
  for (const h of s.heroes) { for (const w of h.weapons) { r.share[w.id] = (r.share[w.id] ?? 0) + w.damage; r.weapons.push(`${w.id}${w.evolved ? '*' : w.level}`); if (w.evolved) r.evolved.push(w.id); } r.relics.push(...h.relics); } return r;
}
