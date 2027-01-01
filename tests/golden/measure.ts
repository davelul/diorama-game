/**
 * Two numbers of the yardstick that are not hashes: what a guest receives in the last wave of the forge with four at the table, and what a step costs with a full house.
 * `node tools/run-ts.mjs tests/golden/measure.ts` prints them; round3.json has them for release 3.2 on the machine that made the foundation.
 */
import { Rng } from '@/core/rng';
import { ManualClock } from '@/net/clock';
import { NetClientSession } from '@/net/client';
import { NetHostSession } from '@/net/host';
import { LoopNet } from '@/net/transport-loop';
import { Sim } from '@/sim/sim';
import type { RunSetup } from '@/sim/types';
import { Bot, COMPETENT } from './bot';
import { def as forge } from './maps/forge';
import { seat, TEN } from './old';

/** The scene: every plot full with branches of all ten kinds, wave twelve, sixty seconds of it, 120 ms there and back, one packet in fifty lost. Bytes a second for each guest. */
export async function traffic(seconds = 60): Promise<{ bytes: number; pests: number; guests: number[] }> {
  const clock = new ManualClock(), rng = new Rng(21), net = new LoopNet(clock, () => rng.next(), { latency: 60, jitter: 10, loss: 0.02 });
  const setup: RunSetup = { levelId: 'forge', mode: 'campaign', difficulty: 'proper', seed: 12, mutators: [], players: (['linnea', 'tinn', 'flint', 'naal'] as const).map((h, i) => ({ ...seat(h), playerId: 'p' + i, name: 'P' + i, color: i })), unlockedTowers: [...TEN] };
  const host = new NetHostSession(setup, forge, 0, { clock }), guests: NetClientSession[] = [], room = await net.transport().listen(); let n = 0;
  room.onLink = (l) => { const id = 'g' + ++n; l.onMessage = (_, d) => { host.receive(id, d); }; host.attach(id, l, n); };
  for (let k = 1; k < 4; k++) { const c = new NetClientSession(setup, forge, k, { clock }); guests.push(c); const p = net.transport().connect(room.code); clock.advance(500); const l = await p; l.onMessage = (_, d) => { c.receive(d); }; c.setLink(l); }
  const all = [host, ...guests], bots = all.map((_, i) => new Bot(forge, i, { ...COMPETENT, build: 0.01 }, 5)); let left = 0, most = 0;
  const frame = (play: boolean): void => { clock.advance(1000 / 60); left += 0.5; if (left >= 1) { left--; if (play) all.forEach((s, i) => { for (const c of bots[i].think(s.state)) s.send(i, c); s.setInput(i, bots[i].input); }); } for (const s of all) { s.update(1 / 60); s.drainEvents(); } most = Math.max(most, host.state.enemies.length); };
  host.begin(); for (let k = 0; k < 30; k++) frame(false); host.send(0, { t: 'cheat', what: 'gold', v: 200000 }); const std = TEN.filter((t) => t !== 'pins'); let c = 0;
  forge.plots.forEach((p, i) => { host.send(0, { t: 'build', plot: i, tower: p.kind === 'path' ? 'pins' : std[c++ % std.length] }); }); for (let k = 0; k < 20; k++) frame(false);
  for (let l = 1; l < 4; l++) { forge.plots.forEach((_, i) => { host.send(0, { t: 'upgrade', plot: i, ...(l === 3 ? { branch: i % 2 ? 'b' as const : 'a' as const } : {}) }); }); for (let k = 0; k < 20; k++) frame(false); }
  host.send(0, { t: 'cheat', what: 'wave', v: 12 }); host.send(0, { t: 'cheat', what: 'start' }); for (let k = 0; k < 60; k++) frame(true); const b0 = guests.map((g) => g.stats.bytes), t0 = clock.now(); most = 0;
  for (let k = 0; k < seconds * 60; k++) { host.state.lampHp = host.state.lampMaxHp; frame(true); } const per = guests.map((g, i) => Math.round((g.stats.bytes - b0[i]) / ((clock.now() - t0) / 1000)));
  return { bytes: Math.round(per.reduce((a, v) => a + v, 0) / per.length), pests: most, guests: per };
}
/** As "carries a full house" in tests/sim-core.test.ts, ten times as long: milliseconds of a step, the median of ten goes. */
export function house(): number {
  const sim = new Sim({ levelId: 'forge', mode: 'campaign', difficulty: 'proper', seed: 7, mutators: [], players: (['linnea', 'tinn', 'flint', 'naal'] as const).map((h, i) => ({ ...seat(h), playerId: 'p' + i, color: i })), unlockedTowers: [...TEN] }, forge), s = sim.state; s.gold = 1e6; const std = TEN.filter((t) => t !== 'pins'); let c = 0;
  forge.plots.forEach((p, i) => { sim.step([], [{ slot: 0, cmd: { t: 'build', plot: i, tower: p.kind === 'path' ? 'pins' : std[c++ % std.length] } }]); for (let l = 1; l < 4; l++) sim.step([], [{ slot: 0, cmd: { t: 'upgrade', plot: i, branch: l === 3 ? (i % 2 ? 'b' : 'a') : undefined } }]); });
  sim.step([], [{ slot: 0, cmd: { t: 'cheat', what: 'start' } }]); for (let i = 0; i < 220; i++) sim.w.spawn((['beetle', 'silverfish', 'moth', 'pillbug', 'earwig', 'ant'] as const)[i % 6], i, (i % 50) + 6, { hp: 4000, out: true }); for (let i = 0; i < 60; i++) { s.lampHp = 100; sim.step([], []); }
  const all: number[] = []; for (let g = 0; g < 10; g++) { const t0 = performance.now(); for (let i = 0; i < 60; i++) { s.lampHp = 100; sim.step([], []); } all.push((performance.now() - t0) / 60); } return all.sort((a, b) => a - b)[5];
}
if (process.argv[1]?.includes('measure')) { const t = await traffic(); console.log(JSON.stringify({ traffic: t, house: Number(house().toFixed(2)) })); process.exit(0); }
