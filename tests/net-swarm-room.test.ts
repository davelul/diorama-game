import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { def } from '@/levels/testbed/def';
import { ManualClock } from '@/net/clock';
import type { NetError } from '@/net/errors';
import { guard } from '@/net/guard';
import { NetLobby } from '@/net/lobby';
import type { NetLaunch, NightLaunch } from '@/net/room';
import { LoopNet, type Weather } from '@/net/transport-loop';
import type { NetNotice, NetSession, SwarmNetSession } from '@/net/view';
import { LocalSwarmSession } from '@/swarm/session';
import { stage } from '@/swarm/stages/meadow/def';
import { swarm } from '@/swarm/net/game';
import type { LobbyProfile, NightPick } from '@/ui/lobby-api';
import { ledger, lying, nightSetup } from './swarm-net-util';

const P = (name: string, x: Partial<LobbyProfile> = {}): LobbyProfile => ({ name, hero: 'linnea', ...x }), BAD: Partial<Weather> = { latency: 60, jitter: 40, loss: 0.05 }, NIGHT: NightPick = { stage: 'meadow', night: 2, mode: 'night', vows: [] };
/** one machine: a lobby and the little an app does with it, for both games */
class Pc {
  lobby: NetLobby; n: SwarmNetSession | null = null; g: NetSession | null = null; launch: NightLaunch | NetLaunch | null = null; playing = false; nights = 0; towers = 0; over = 0; handed: (string | null)[] = []; notices: NetNotice[] = []; rejected = ''; asleep = false;
  constructor(readonly w: World, key: string) {
    this.lobby = new NetLobby(w.net.transport(), { clock: w.clock, key: key.padEnd(32, '-'), games: { guard, swarm } });
    const open = (l: NightLaunch | NetLaunch, make: () => { net: SwarmNetSession['net'] }): void => { this.launch = l; this.playing = false; w.clock.after(300, () => { if (this.launch !== l) return; l.progress(0.5); make().net.on((n) => { if (n) this.notices.push(n); }); l.ready().then(() => { this.playing = true; }, (e: NetError) => { this.rejected = e.message; }); }); };
    this.lobby.onNight = (l) => { this.nights++; this.g = null; open(l, () => (this.n = l.createSession(stage))); }; this.lobby.onLaunch = (l) => { this.towers++; this.n = null; open(l, () => (this.g = l.createSession(def))); }; this.lobby.onRunOver = () => { this.over++; }; this.lobby.onHanded = (_, to) => { this.handed.push(to); };
  }
}
class World {
  clock = new ManualClock(); rng: Rng; net: LoopNet; pcs: Pc[] = [];
  constructor(w: Partial<Weather> = {}, seed = 1) { this.rng = new Rng(seed); this.net = new LoopNet(this.clock, () => this.rng.next(), w); }
  pc(key: string): Pc { const p = new Pc(this, key); this.pcs.push(p); return p; }
  async run(ms: number, each?: () => void): Promise<void> { const end = this.clock.now() + ms; while (this.clock.now() < end) { this.clock.advance(1000 / 60); for (let i = 0; i < 6; i++) await Promise.resolve(); for (const p of this.pcs) { if (p.asleep) continue; p.n?.update(1 / 60); p.n?.drain(); p.g?.update(1 / 60); p.g?.drainEvents(); const d = p.n?.state.draft, me = p.n?.slot ?? 0; if (d && d.picked[me] === null && d.options[me]?.length) p.n!.send({ t: 'pick', seq: d.seq, i: 0 }); } each?.(); } }
  async wait<T>(p: Promise<T>, ms = 30000): Promise<T> { let done = false; const q = p.finally(() => { done = true; }); q.catch(() => {}); for (let t = 0; t < ms && !done; t += 50) await this.run(50); if (!done) throw new Error('test: still pending'); return q; }
}
async function party(w: World, names: string[], x: Partial<LobbyProfile>[] = []): Promise<Pc[]> { await swarm.load!(); const pcs = names.map((n) => w.pc(n)), code = await w.wait(pcs[0].lobby.create(P(names[0], x[0]))); for (let i = 1; i < pcs.length; i++) await w.wait(pcs[i].lobby.join(code, P(names[i], x[i]))); pcs[0].lobby.setGame('swarm'); pcs[0].lobby.setNight(NIGHT); await w.run(400); return pcs; }
const out = async (w: World, pcs: Pc[], ms = 8000): Promise<void> => { pcs[0].lobby.start(); await w.run(ms); for (const p of pcs) expect([p.rejected, p.playing, p.nights]).toEqual(['', true, 1]); };
const god = (p: Pc): void => p.n!.send({ t: 'cheat', what: 'god' });
/** once nothing is on its way any more, all tables agree. Not over open cards: a guest sees its own choice at once, a host who pauses hears of it afterwards */
async function agree(w: World, pcs: Pc[]): Promise<void> { const l = w.net.weather.loss; w.net.weather.loss = 0; for (let i = 0; i < 200 && pcs.some((p) => p.n!.state.phase !== 'play'); i++) { const c = pcs[0].n!.state.chest, q = pcs[0].n!.state.shop; if (c) pcs[0].n!.send({ t: 'close', seq: c.seq }); if (q) pcs[0].n!.send({ t: 'close', seq: q.seq }); await w.run(100); } pcs[0].n!.paused = true; await w.run(2500); const truth = ledger(pcs[0].n!.state); for (const p of pcs.slice(1)) { expect(ledger(p.n!.state)).toEqual(truth); expect(lying(pcs[0].n!.state, p.n!.state, p.n!.slot)).toEqual([]); } pcs[0].n!.paused = false; w.net.weather.loss = l; }

describe('a room for two games', { timeout: 120000 }, () => {
  it('the host chooses the game, everybody sees it and has to be ready anew', async () => {
    const w = new World(), [a, b] = await party(w, ['Ola', 'Kari']); b.lobby.setReady(true); await w.run(300); expect(a.lobby.state.players[1].ready).toBe(true);
    a.lobby.setGame('guard'); await w.run(300); expect(b.lobby.state.game).toBe('guard'); expect(a.lobby.state.players[1].ready).toBe(false); a.lobby.setGame('swarm'); a.lobby.setNight({ ...NIGHT, night: 4, vows: ['x'] }); await w.run(300); expect(b.lobby.state.night).toEqual({ ...NIGHT, night: 4, vows: ['x'] }); expect(b.lobby.state.game).toBe('swarm');
  });
  it('one game after the other in the same room', async () => {
    const w = new World(BAD), pcs = await party(w, ['Ola', 'Kari']), [a, b] = pcs; await out(w, pcs); expect(b.n!.state.time).toBeGreaterThan(2); a.lobby.endRun(); await w.run(600); expect(b.over).toBe(1); expect(b.n!.net.phase).toBe('ended');
    a.lobby.setGame('guard'); a.lobby.setLevel('testbed', 'proper', 'campaign'); await w.run(300); a.lobby.start(); await w.run(3000); expect([b.towers, b.nights, b.g !== null, b.playing]).toEqual([1, 1, true, true]); a.lobby.endRun(); await w.run(500);
    a.lobby.setGame('swarm'); await w.run(300); a.lobby.start(); await w.run(4000); expect([b.towers, b.nights, b.n !== null, b.playing]).toEqual([1, 2, true, true]); expect(b.n!.state.heroes.length).toBe(2);
  });
  it('a bag is checked by the host, and the night is the one that was chosen', async () => {
    const kit = { meta: { nonsense: 99 }, mastery: 1e9, trait: 7, weapons: ['bazooka'], passives: [], relics: ['nope'] } as never, w = new World(), pcs = await party(w, ['Ola', 'Kari'], [{}, { kit, hero: 'naal' }]); await out(w, pcs, 1500); const p = pcs[0].launch!.setup.players[1] as { hero: string; kit: { meta: object; mastery: number; weapons: string[]; relics: string[] } };
    expect(p.hero).toBe('naal'); expect(p.kit.meta).toEqual({}); expect(p.kit.weapons).not.toContain('bazooka'); expect(p.kit.relics).toEqual([]); expect(p.kit.mastery).toBeLessThan(200); expect(pcs[1].n!.state.night).toBe(2); expect(pcs[1].n!.state.stage).toBe('meadow');
  });
  it('coming late, with a fair start', async () => {
    const w = new World(BAD), pcs = await party(w, ['Ola', 'Kari']); await out(w, pcs); const [a] = pcs; god(a); a.n!.send({ t: 'cheat', what: 'level', v: 8 }); await w.run(9000); const c = w.pc('Per'); await w.wait(c.lobby.join(a.lobby.state.code, P('Per', { hero: 'flint' }))); expect(c.lobby.state.run?.level).toBe(a.n!.state.level); await w.run(12000);
    expect([c.playing, c.nights, (c.launch as NightLaunch).late, c.n!.slot]).toEqual([true, 1, true, 2]); const me = a.n!.state.heroes[2]; expect(me.hero).toBe('flint'); expect(me.weapons.length + me.passives.length).toBeGreaterThan(1); expect(pcs[1].notices.some((n) => n.t === 'joined')).toBe(true); await agree(w, [...pcs, c]);
  });
  it('a line that breaks: the figure waits, is taken away, and stands again', async () => {
    const w = new World(BAD), pcs = await party(w, ['Ola', 'Kari', 'Per']); await out(w, pcs); const [a, b] = pcs; god(a); const slot = b.n!.slot, t0 = a.n!.state.time; const nudge = b.lobby['guest']! as unknown as { dial: () => Promise<void> }, dial = nudge.dial; nudge.dial = () => Promise.reject(new Error('no net')); b.lobby['guest']!['link']!.close();
    await w.run(5000); expect(a.n!.state.heroes[slot].state).toBe('gone'); expect(a.n!.state.time - t0).toBeGreaterThan(2); expect(b.n!.net.phase).not.toBe('ok'); nudge.dial = dial; await w.run(9000); expect(a.n!.state.heroes[slot].state).not.toBe('gone'); expect(b.nights).toBe(1); expect(b.n!.net.phase).toBe('ok'); await agree(w, pcs);
  });
  it('a page that is loaded anew finds its figure', async () => {
    const w = new World(BAD), pcs = await party(w, ['Ola', 'Kari']); await out(w, pcs); const [a, b] = pcs; god(a); a.n!.send({ t: 'cheat', what: 'level', v: 5 }); await w.run(6000); const had = a.n!.state.heroes[1].weapons.map((x) => x.id); b.asleep = true; b.n = null; b.lobby['guest']!['link']!.close(); (b.lobby['guest'] as unknown as { closed: boolean }).closed = true; w.pcs.splice(1, 1);
    const again = new Pc(w, 'Kari'); w.pcs.push(again); await w.wait(again.lobby.join(a.lobby.state.code, P('Kari'))); await w.run(6000); expect([again.playing, again.n!.slot]).toEqual([true, 1]); expect(a.n!.state.heroes.length).toBe(2); expect(a.n!.state.heroes[1].weapons.map((x) => x.id)).toEqual(expect.arrayContaining(had)); await agree(w, [a, again]);
  });
  it('the host leaves and the night goes on at a friend’s table', async () => {
    const w = new World(BAD), pcs = await party(w, ['Ola', 'Kari', 'Per']); await out(w, pcs); const [a, b, c] = pcs; god(a); a.n!.send({ t: 'cheat', what: 'level', v: 6 }); await w.run(16000); const was = a.n!.state, t = was.time, arms = was.heroes.map((h) => h.weapons.map((x) => x.id + x.level)), level = was.level; const code = a.lobby.state.code;
    expect(a.lobby.handOver()).toBe('Kari'); a.n = null; const old = c.n; let ghosts = 0; await w.run(20000, () => { if (c.n && c.n !== old && c.n.state.heroes[0].state !== 'gone') ghosts++; }); expect(ghosts, 'the one who left never flashes up at the new table').toBe(0); expect(b.handed).toEqual([null]); expect(c.handed).toEqual(['Kari']); expect([b.lobby.state.isHost, b.lobby.state.code, b.playing, c.playing, b.nights, c.nights]).toEqual([true, code, true, true, 2, 2]); const s = b.n!.state;
    expect(s.time).toBeGreaterThan(t - 8); expect(s.level).toBeGreaterThanOrEqual(level); for (const i of [1, 2]) for (const x of arms[i]) expect(s.heroes[i].weapons.map((q) => q.id)).toContain(x.replace(/\d+$/, '')); expect(s.heroes[0].state).toBe('gone'); await agree(w, [b, c]);
  });
  it('a night that is going on alone is opened to a friend', async () => {
    const w = new World(BAD), a = w.pc('Ola'), b = w.pc('Kari'), local = new LocalSwarmSession(nightSetup(1), stage); for (let i = 0; i < 900; i++) { local.update(1 / 60); local.drain(); const d = local.state.draft; if (d && d.picked[0] === null) local.send({ t: 'pick', seq: d.seq, i: 0 }); } const before = local.state.time; expect(before).toBeGreaterThan(5);
    const s = await w.wait(a.lobby.openNight(P('Ola'), () => ({ setup: local.sim.setup, stage, slot: 0, sim: local.sim, alpha: local.alpha, paused: false }))); a.n = s; expect(s.state).toBe(local.state); expect(a.lobby.state.game).toBe('swarm'); await w.wait(b.lobby.join(a.lobby.state.code, P('Kari'))); await w.run(8000); expect(b.playing).toBe(true); expect(s.state.time).toBeGreaterThan(before + 1); expect(s.state.heroes.length).toBe(2); await agree(w, [a, b]);
  });
  it('the place of somebody who has gone is given to the next one', async () => {
    const w = new World(), pcs = await party(w, ['A', 'B', 'C', 'D']); await out(w, pcs, 3000); const [a, b] = pcs; b.lobby.leave(); b.n = null; await w.run(1000); expect(a.n!.state.heroes[1].state).toBe('gone'); const e = w.pc('E'); await w.wait(e.lobby.join(a.lobby.state.code, P('E', { hero: 'rune' }))); await w.run(5000); expect([e.playing, e.n!.slot, a.n!.state.heroes[1].hero, a.n!.state.heroes[1].name, a.n!.state.heroes.length]).toEqual([true, 1, 'rune', 'E', 4]); await agree(w, [a, pcs[2], pcs[3], e]);
  });
});
describe('a night in a box', () => {
  it('is believed only when it is whole', async () => {
    await swarm.load!(); const s = new LocalSwarmSession(nightSetup(2), stage); for (let i = 0; i < 600; i++) { s.update(1 / 60); const d = s.state.draft; if (d) for (const k of [0]) s.send({ t: 'pick', seq: d.seq, i: k }); } const c = JSON.parse(JSON.stringify({ ...s.sim.save(), p: 2 })) as ReturnType<typeof s.sim.save> & { p: number };
    expect(swarm.readCheck(c)).not.toBeNull(); const bad = (f: (x: typeof c) => void): void => { const x = structuredClone(c); f(x); expect(swarm.readCheck(x)).toBeNull(); };
    bad((x) => { x.p = 1; }); bad((x) => { delete (x as { p?: number }).p; }); bad((x) => { x.state.time = NaN; }); bad((x) => { x.state.heroes.pop(); }); bad((x) => { x.hands.pop(); }); bad((x) => { x.state.heroes[0].weapons[0].id = 'bazooka' as never; }); bad((x) => { (x.state as { level: unknown }).level = 'x'; }); bad((x) => { x.setup.players = []; }); bad((x) => { x.setup.stage = 'nowhere' as never; }); bad((x) => { x.state.crates = Array(5000).fill(0) as never; }); expect(swarm.readCheck(null)).toBeNull(); expect(swarm.readCheck('x')).toBeNull();
  });
});
