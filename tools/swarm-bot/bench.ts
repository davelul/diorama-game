/** How long one step takes with a full field and four well-equipped figures (docs/SWARM.md: 3 ms or less). */
import type { StageDef } from '@/swarm/stages/types';
import type { HeroId, MoveInput, StageId, WeaponId } from '@/swarm/types';
import { SwarmSim } from '@/swarm/sim';
import { swarmBot } from '@/swarm/sim/bot';
import { fullKit } from './play';

/** what each of them carries: as in round three (without their own weapon), and the four who came last with everything of their own */
const OLD: HeroId[] = ['linnea', 'saga', 'rune', 'flint'], NEW: HeroId[] = ['tora', 'embla', 'ylva', 'ravn'], FRESH: WeaponId[][] = [['sledge', 'globe', 'leyden', 'planes', 'pins', 'lantern'], ['glo', 'mortar', 'censer', 'toybox', 'scissors', 'top'], ['icespear', 'lens', 'musicbox', 'cuckoo', 'marbles', 'iron'], ['ravenknives', 'needle', 'musket', 'buttons', 'globe', 'planes']];
const SETS: WeaponId[][] = [['longbow', 'globe', 'leyden', 'planes', 'pins', 'lantern'], ['opener', 'mortar', 'censer', 'toybox', 'scissors', 'top'], ['quill', 'lens', 'musicbox', 'cuckoo', 'marbles', 'iron'], ['matches', 'needle', 'musket', 'buttons', 'globe', 'planes']];
export function bench(stage: StageDef, id: StageId, foes = 450, players = 4, seconds = 40, fresh = false): { mean: number; p50: number; p95: number; max: number; cpu: number; foes: number; shots: number; areas: number } {
  const heroes = (fresh ? NEW : OLD).slice(0, players), sets = fresh ? FRESH : SETS, sim = new SwarmSim({ game: 'swarm', stage: id, night: 5, mode: 'endless', seed: 5, vows: [], players: heroes.map((hero, i) => ({ playerId: `b${i}`, name: '', hero, color: i, kit: fullKit() })) }, stage), s = sim.state, bots = heroes.map((_, i) => swarmBot(i, i, 'good')); sim.cheat(0, 'time', 780); sim.cheat(0, 'god');
  heroes.forEach((_, i) => { sets[i].forEach((w, j) => sim.cheat(i, j % 2 ? 'give' : 'evolve', 8, w)); ['whetstone', 'clockwork', 'spool', 'magnifier', 'bellows', 'candle'].forEach((p) => sim.cheat(i, 'give', 5, p)); if (!fresh) s.heroes[i].weapons.splice(0, 1); }); s.time = 720;
  const input: MoveInput[] = heroes.map(() => ({ mx: 0, mz: 0 })), l: number[] = []; let cpu = 0, nf = 0, ns = 0, na = 0, n = 0; for (let k = 0; k < seconds * 30 && s.phase !== 'defeat'; k++) {
    if (s.xp > 0) s.xp = 0; while (s.foes.length < foes) sim.cheat(k % players, 'spawn', Math.min(foes - s.foes.length, 60)); for (const m of sim.world.mobs) if (!m.boss) m.f.hp = Math.max(m.f.hp, m.f.maxHp * 0.6);
    const cmds = []; for (const b of bots) { const t = b.think(s, stage); input[b.slot] = t.move; for (const c of t.commands) cmds.push({ slot: b.slot, c }); } const c0 = process.cpuUsage(), t0 = performance.now(); sim.step(input, cmds); const d = performance.now() - t0, c1 = process.cpuUsage(c0); if (k > 90 && s.phase === 'play') { l.push(d); cpu += (c1.user + c1.system) / 1000; nf += s.foes.length; ns += s.shots.length; na += s.areas.length; n++; }
  }
  l.sort((a, b) => a - b); return { mean: l.reduce((a, b) => a + b, 0) / l.length, p50: l[l.length >> 1], p95: l[Math.floor(l.length * 0.95)], max: l[l.length - 1], cpu: cpu / n, foes: nf / n, shots: ns / n, areas: na / n };
}
