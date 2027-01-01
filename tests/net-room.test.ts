import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ManualClock, patient, type Clock } from '@/net/clock';
import { NetLobby } from '@/net/lobby';
import type { NetLaunch } from '@/net/room';
import type { NetNotice, NetSession } from '@/net/view';
import { LoopNet, type Weather } from '@/net/transport-loop';
import { cleanName, uniqueName } from '@/net/names';
import { NetError } from '@/net/errors';
import type { Transport } from '@/net/transport';
import { SIGNATURE, ctl } from '@/net/protocol';
import type { Release } from '@/game/release';
import { def } from '@/levels/testbed/def';
import { LocalSession } from '@/game/session';
import { bitsOf } from '@/content/hand';
import { TALENTS } from '@/content/heroes';
import { mendPerks, PERK_IDS } from '@/content/workbench';
import { handOf } from '@/sim/setup';
import { TOWER_IDS, type HeroId, type RunSetup, type TowerId } from '@/sim/types';
import { runSetup } from './net-util';
import type { LobbyProfile } from '@/ui/lobby-api';

const P = (name: string, x: Partial<LobbyProfile> = {}): LobbyProfile => ({ name, hero: 'linnea', ...x });
const BAD: Partial<Weather> = { latency: 60, jitter: 40, loss: 0.05 };
/** A page that can fall asleep: nothing it says gets out, and it does not dial either. */
function sleeper(w: World): { asleep: boolean; pc: (key: string) => Pc } {
  const wire = w.net.transport(), o = { asleep: false, pc: (key: string): Pc => { const p = new Pc(w, key, { ...wire, connect: (code) => (o.asleep ? new Promise((_, no) => { w.clock.after(15000, () => no(new NetError('timeout'))); }) : wire.connect(code).then((l) => { const send = l.send.bind(l); l.send = (lane, d) => { if (!o.asleep) send(lane, d); }; return l; })) }); w.pcs.push(p); return p; } }; return o;
}
/** One machine: a lobby plus the glue the app will have. */
class Pc {
  lobby: NetLobby; s: NetSession | null = null; launch: NetLaunch | null = null; playing = false; notices: NetNotice[] = []; launches = 0; over = 0; loadMs = 300; rejected = '';
  constructor(readonly w: World, key: string, transport = w.net.transport(), release?: Release, clock: Clock = w.clock) {
    this.lobby = new NetLobby(transport, { clock, key: key.padEnd(32, '-'), release });
    this.lobby.onLaunch = (l) => { this.launches++; this.launch = l; this.playing = false; this.w.clock.after(this.loadMs, () => { if (this.launch !== l) return; l.progress(0.5); this.s = l.createSession(def); this.s.net.on((n) => { if (n) this.notices.push(n); }); l.ready().then(() => { this.playing = true; }, (e: Error) => { this.rejected = e.message; }); }); };
    this.lobby.onRunOver = () => { this.over++; };
  }
}
class World {
  clock = new ManualClock(); rng: Rng; net: LoopNet; pcs: Pc[] = [];
  constructor(w: Partial<Weather> = {}, seed = 1) { this.rng = new Rng(seed); this.net = new LoopNet(this.clock, () => this.rng.next(), w); }
  pc(key: string): Pc { const p = new Pc(this, key); this.pcs.push(p); return p; }
  async run(ms: number): Promise<void> { const end = this.clock.now() + ms; while (this.clock.now() < end) { this.clock.advance(1000 / 60); for (let i = 0; i < 4; i++) await Promise.resolve(); for (const p of this.pcs) { p.s?.update(1 / 60); p.s?.drainEvents(); } } }
  async wait<T>(p: Promise<T>, ms = 30000): Promise<T> { let done = false; const q = p.finally(() => { done = true; }); q.catch(() => {}); for (let t = 0; t < ms && !done; t += 50) await this.run(50); if (!done) throw new Error('test: still pending'); return q; }
}
async function party(w: World, names: string[]): Promise<Pc[]> { const pcs = names.map((n) => w.pc(n)); const code = await w.wait(pcs[0].lobby.create(P(names[0]))); for (let i = 1; i < pcs.length; i++) await w.wait(pcs[i].lobby.join(code, P(names[i]))); pcs[0].lobby.setLevel('testbed', 'proper', 'campaign'); await w.run(400); return pcs; }

describe('names', { timeout: 60000 }, () => {
  it('are cleaned', () => {
    expect(cleanName('  Kari \u202e  Nord\u0007mann ')).toBe('Kari Nordmann'); expect(cleanName('<img src=x onerror=1>')).toBe('img src=x onerro'); expect(cleanName('Å' + '\u0301'.repeat(40) + 'se').length).toBeLessThan(8);
    expect(cleanName('')).toBe('Archer'); expect(cleanName(42)).toBe('Archer'); expect([...cleanName('🏹'.repeat(40))].length).toBe(16);
  });
  it('are unique', () => { expect(uniqueName('Ola', ['ola', 'Ola 2'])).toBe('Ola 3'); expect(uniqueName('Abcdefghijklmnop', ['Abcdefghijklmnop'])).toBe('Abcdefghijklmn 2'); });
});

describe('patience', () => {
  it('a frozen page does not run into its own timeouts, but gives up in the end', () => {
    // `skew` = a freeze: timers fire late, all at once
    const run = (steps: number[], rest = 0): number => { const c = new ManualClock(), now = c.now.bind(c); let at = -1, skew = 0; c.now = () => now() + skew; patient(c, 10000, () => { at = c.now(); }); for (let k = 0; k < 1000 && at < 0; k++) { skew += steps[k] ?? rest; c.advance(500); } return at; };
    expect(run([])).toBe(10000); expect(run([10000, 0, 40000])).toBeGreaterThan(58000); // two freezes as measured on a software renderer
    const zeros = Array<number>(19).fill(0); expect(run([...zeros, 30000])).toBeGreaterThan(40000); // not in the very moment it wakes up
    expect(run([], 500)).toBeLessThan(16000); expect(run([], 60000)).toBeLessThan(400000); // a hidden tab still gives up
  });
});
describe('lobby', { timeout: 60000 }, () => {
  it('create, join, ready, change level, duplicate names and colours, kick', async () => {
    const w = new World(BAD), [a, b, c] = await party(w, ['Ola', 'Ola', 'Kari']);
    expect(a.lobby.state.code).toMatch(/^[A-Z]{5}$/); for (const p of [a, b, c]) { const s = p.lobby.state; expect(s.status).toBe('open'); expect(s.players.map((q) => q.name)).toEqual(['Ola', 'Ola 2', 'Kari']); expect(new Set(s.players.map((q) => q.color)).size).toBe(3); expect(s.levelId).toBe('testbed'); }
    expect(b.lobby.state.selfId).toBe(b.lobby.state.players[1].id); expect(b.lobby.state.isHost).toBe(false); b.lobby.setReady(true); b.lobby.setProfile({ hero: 'flint' }); await w.run(500);
    expect(a.lobby.state.players[1]).toMatchObject({ ready: true, hero: 'flint' }); await w.run(5000); expect(a.lobby.state.players[1].ping).toBeGreaterThan(80); expect(a.lobby.state.players[1].ping).toBeLessThan(700);
    a.lobby.kick(c.lobby.state.selfId); await w.run(1000); expect(c.lobby.state).toMatchObject({ status: 'error', error: 'kicked' }); expect(a.lobby.state.players.length).toBe(2);
    await expect(w.wait(c.lobby.join(a.lobby.state.code, P('Kari')))).rejects.toThrow('kicked');
  });
  it('refuses wrong codes, a fifth player and other versions', async () => {
    const w = new World(), pcs = await party(w, ['A', 'B', 'C', 'D']); const e = w.pc('E'); await expect(w.wait(e.lobby.join('QQQQQ', P('E')))).rejects.toThrow('not-found'); expect(e.lobby.state).toMatchObject({ status: 'error', error: 'not-found' });
    await expect(w.wait(e.lobby.join(pcs[0].lobby.state.code, P('E')))).rejects.toThrow('full'); await expect(w.wait(e.lobby.join('nope', P('E')))).rejects.toThrow('not-found');
    const l = await w.wait(w.net.transport().connect(pcs[0].lobby.state.code)); let closed = false; const got: number[] = []; l.onClose = () => { closed = true; }; l.onMessage = (_, d) => got.push(d.length); l.send('ctl', ctl({ m: 'hello', sig: SIGNATURE + 1, key: 'x'.repeat(32), player: null })); await w.run(500); expect(closed).toBe(true); expect(got.length).toBe(1);
  });
  it('everyone sees who the others are and what they have achieved', async () => {
    const w = new World(BAD), a = w.pc('A'), b = w.pc('B'); const code = await w.wait(a.lobby.create(P('A', { stars: 9, towers: ['watch', 'pins'], cleared: ['cove'], perks: PERK_IDS.filter((id) => mendPerks([id], 4).length).slice(0, 2) }))); await w.wait(b.lobby.join(code, P('B', { stars: 41, towers: ['watch', 'lens'], cleared: ['cove', 'mill'] }))); await w.run(400);
    for (const p of [a, b]) { const s = p.lobby.state; expect(s.players.map((q) => [q.stars, q.perks, q.cleared])).toEqual([[9, 2, ['cove']], [41, 0, ['cove', 'mill']]]); expect(s.towers).toEqual(TOWER_IDS.filter((t) => ['watch', 'pins', 'lens'].includes(t))); }
  });

  it('two clicks on start give one run, with the cards of this moment', async () => {
    const w = new World(BAD, 31), [a, b] = await party(w, ['A', 'B']), own = (n: string, hero: HeroId): LobbyProfile => P(n, { hero, stars: 9, mastery: 4, towers: ['watch', 'lens'], hand: ['watch', 'lens'] }); a.lobby.card = () => own('A', 'saga'); b.lobby.card = () => own('B', 'rune');
    a.lobby.start(); a.lobby.start(); await w.run(40); a.lobby.start(); expect(a.launches).toBe(0); expect(a.lobby.state.starting).toBe(true); await w.run(3000); expect([a.launches, b.launches, a.playing, b.playing]).toEqual([1, 1, true, true]);
    for (const p of [a, b]) expect(p.s!.state.heroes.map((h) => [h.name, h.hero, TOWER_IDS.filter((_, i) => h.hand >> i & 1)])).toEqual([['A', 'saga', ['watch', 'lens']], ['B', 'rune', ['watch', 'lens']]]);
  });
  it('who says nothing when the run begins plays with the card from before, after a second', async () => {
    const w = new World({ latency: 40 }, 32), a = w.pc('A'), nap = sleeper(w), c = nap.pc('C'), code = await w.wait(a.lobby.create(P('A'))); await w.wait(c.lobby.join(code, P('C', { hero: 'flint' }))); a.lobby.setLevel('testbed', 'proper', 'campaign'); await w.run(400); c.lobby.card = () => P('C', { hero: 'naal' });
    nap.asleep = true; a.lobby.start(); await w.run(900); expect(a.launches).toBe(0); await w.run(200); expect(a.launches).toBe(1); nap.asleep = false; await w.run(4000); expect([a.playing, c.playing]).toEqual([true, true]); expect(a.s!.state.heroes.map((h) => h.hero)).toEqual(['linnea', 'flint']);
  });
  it('who leaves while the cards are gathered has no seat', async () => {
    const w = new World({ latency: 40 }, 33), a = w.pc('A'), nap = sleeper(w), b = w.pc('B'), c = nap.pc('C'), code = await w.wait(a.lobby.create(P('A'))); await w.wait(c.lobby.join(code, P('C'))); await w.wait(b.lobby.join(code, P('B'))); a.lobby.setLevel('testbed', 'proper', 'campaign'); await w.run(400);
    nap.asleep = true; a.lobby.start(); await w.run(300); expect(a.launches).toBe(0); nap.asleep = false; c.lobby.leave(); await w.run(3000); expect([a.playing, b.playing, c.launches]).toEqual([true, true, 0]); expect(a.s!.state.heroes.map((h) => h.name)).toEqual(['A', 'B']);
  });
  it('host leaving closes the room for everyone', async () => { const w = new World(BAD), [a, b] = await party(w, ['A', 'B']); a.lobby.leave(); await w.run(1500); expect(b.lobby.state).toMatchObject({ status: 'error', error: 'host-left' }); expect(a.lobby.state.status).toBe('idle'); });
  it('a guest leaving frees the place; a dropped link in the lobby heals by itself', async () => {
    const w = new World(BAD), [a, b, c] = await party(w, ['A', 'B', 'C']); c.lobby.leave(); await w.run(800); expect(a.lobby.state.players.length).toBe(2);
    for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(200); expect(b.lobby.state.reconnecting).toBe(true); await w.run(4000); expect(b.lobby.state.reconnecting).toBe(false); expect(a.lobby.state.players.map((p) => [p.name, p.away])).toEqual([['A', false], ['B', false]]);
  });
});

describe('run', { timeout: 60000 }, () => {
  it('loading barrier: nobody starts before the slowest is ready, then all start together', async () => {
    const w = new World(BAD), pcs = await party(w, ['A', 'B', 'C']); pcs[0].loadMs = 200; pcs[1].loadMs = 500; pcs[2].loadMs = 3000; pcs[0].lobby.start(); await w.run(2500);
    expect(pcs.map((p) => p.launches)).toEqual([1, 1, 1]); expect(pcs.map((p) => p.playing)).toEqual([false, false, false]); expect(pcs[0].s!.state.tick).toBe(0); expect(pcs[1].s!.net.phase).toBe('waiting'); expect(pcs[1].lobby.state.players.map((p) => p.progress)).toEqual([1, 1, 0]);
    await w.run(2500); expect(pcs.map((p) => p.playing)).toEqual([true, true, true]); expect(pcs[0].s!.state.tick).toBeGreaterThan(20); expect(pcs[2].s!.state.tick).toBeGreaterThan(20); expect(pcs[2].s!.net.phase).toBe('ok'); expect(pcs[1].s!.net.players.map((p) => [p.name, p.isSelf, p.link])).toEqual([['A', false, 'ok'], ['B', true, 'ok'], ['C', false, 'ok']]);
  });
  it('a broken link mid-run: hero waits, comes back on the same page without reloading', async () => {
    const w = new World(BAD, 3), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(100); expect(b.s!.net.phase).toBe('reconnecting'); await w.run(3500);
    expect(b.launches).toBe(1); expect(b.s!.net.phase).toBe('ok'); expect(a.s!.state.heroes[1].state).toBe('alive'); expect(a.notices.map((n) => n.t)).toEqual(['away', 'back']); const x = a.s!.state.heroes[1].x; b.s!.setInput(1, { mx: 1, mz: 0, pour: false, focus: 0 }); await w.run(700); expect(a.s!.state.heroes[1].x).toBeGreaterThan(x + 1);
  });
  it('a reloaded page gets the same hero back, even after the hero stepped off stage', async () => {
    const w = new World(BAD, 4), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); a.s!.send(0, { t: 'build', plot: 0, tower: 'watch' }); await w.run(500);
    w.pcs = [a]; for (const l of w.net.links) if (l.open && l.remote) l.drop('closed'); b.lobby['turn']++; b.lobby['guest']!['closed'] = true; await w.run(6000); expect(a.s!.state.heroes[1].state).toBe('gone');
    const b2 = w.pc('B'); await w.wait(b2.lobby.join(a.lobby.state.code, P('B'))); await w.run(2500); expect(b2.launch!.late).toBe(true); expect(b2.playing).toBe(true); expect(b2.s!.slot).toBe(1); expect(a.s!.state.heroes.length).toBe(2); expect(a.s!.state.heroes[1].state).not.toBe('gone'); expect(b2.s!.state.towers.length).toBe(a.s!.state.towers.length); expect(b2.s!.state.tick).toBeGreaterThan(100);
  });
  it('a newcomer mid-run gets a new hero until the stage is full', async () => {
    const w = new World(BAD, 5), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); const c = w.pc('C'); await w.wait(c.lobby.join(a.lobby.state.code, P('C', { hero: 'naal' }))); await w.run(2500);
    expect(c.playing).toBe(true); expect(c.s!.slot).toBe(2); for (const p of [a, b, c]) expect(p.s!.state.heroes.map((h) => h.name)).toEqual(['A', 'B', 'C']); expect(c.s!.state.heroes[2].hero).toBe('naal'); expect(b.notices).toContainEqual({ t: 'joined', name: 'C' });
    const d = w.pc('D'), e = w.pc('E'); await w.wait(d.lobby.join(a.lobby.state.code, P('D'))); await w.run(2000); await expect(w.wait(e.lobby.join(a.lobby.state.code, P('E')))).rejects.toThrow('started');
  });
  it('host leaving mid-run ends the session with a reason; a guest leaving does not', async () => {
    const w = new World(BAD, 6), [a, b, c] = await party(w, ['A', 'B', 'C']); a.lobby.start(); await w.run(3000); c.lobby.leave(); await w.run(1500); expect(a.s!.state.heroes[2].state).toBe('gone'); expect(b.s!.net.phase).toBe('ok'); expect(b.notices).toContainEqual({ t: 'left', name: 'C' });
    a.lobby.leave(); await w.run(1500); expect(b.s!.net).toMatchObject({ phase: 'ended', error: 'host-left' }); expect(b.lobby.state).toMatchObject({ status: 'error', error: 'host-left' });
  });
  it('a host that vanishes without a word is given up on after a while', async () => {
    const w = new World(BAD, 7), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); w.pcs = [b]; for (const l of w.net.links) if (l.open) l.drop('lost'); a.lobby['host']!['listener'].close(); await w.run(4000); expect(b.s!.net.phase).toBe('reconnecting'); await w.run(25000); expect(b.s!.net.phase).toBe('reconnecting'); await w.run(25000); expect(b.s!.net).toMatchObject({ phase: 'ended', error: 'host-left' });
  });
  it('a connection that breaks during the greeting is tried again', async () => {
    const w = new World({}, 17), a = w.pc('A'), b = w.pc('B'); const made = a.lobby.create({ name: 'A', hero: 'linnea', color: 0 }); await w.run(500); const code = await made; let cuts = 0; const join = b.lobby.join(code, { name: 'B', hero: 'tinn', color: 1 }); join.catch(() => {});
    for (let k = 0; k < 400 && b.lobby.state.status !== 'open'; k++) { await w.run(16); if (cuts < 2) for (const l of w.net.links) if (l.open) { l.drop('lost'); cuts++; break; } } await join; expect(cuts).toBe(2); expect(b.lobby.state.status).toBe('open'); await w.run(200); expect(a.lobby.state.players.length).toBe(2);
  });
  it('a page that froze during the handshake dials again by itself, a network without a route does not', async () => {
    for (const freeze of [true, false]) {
      const w = new World({}, 19), a = w.pc('A'); const made = a.lobby.create({ name: 'A', hero: 'linnea', color: 0 }); await w.run(500); const code = await made; const real = w.net.transport(); let dials = 0, skew = 0; const now = w.clock.now.bind(w.clock); w.clock.now = () => now() + skew;
      const slow: Transport = { kind: 'slow', listen: () => real.listen(), connect: async (c) => { if (dials++ === 0) { await new Promise<void>((ok) => { w.clock.after(3000, ok); }); if (freeze) skew += 20000; await new Promise<void>((ok) => { w.clock.after(2000, ok); }); throw new NetError('timeout', 'no direct route'); } return real.connect(c); } };
      const b = new Pc(w, 'B', slow); w.pcs.push(b); const join = b.lobby.join(code, { name: 'B', hero: 'tinn', color: 1 }).then(() => 'in', (e: NetError) => e.code); await w.run(freeze ? 40000 : 9000); // the freeze eats 20 s of it
      expect(await join).toBe(freeze ? 'in' : 'timeout'); expect(dials).toBe(freeze ? 2 : 1);
    }
  });
  it('a hiccup in the lobby does not cost anyone their "ready"', async () => {
    const w = new World(BAD, 16), [a, b] = await party(w, ['A', 'B']); b.lobby.setReady(true); await w.run(400); expect(a.lobby.state.players[1].ready).toBe(true);
    for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(50); expect(a.lobby.state.players[1]).toMatchObject({ ready: false, away: true }); await w.run(4000); expect(a.lobby.state.players[1]).toMatchObject({ ready: true, away: false }); expect(b.lobby.state.players[1].ready).toBe(true);
  });
  it('a line that breaks while a guest is loading does not make them load again', async () => {
    const w = new World(BAD, 18), [a, b] = await party(w, ['A', 'B']); b.loadMs = 12000; a.lobby.start(); await w.run(3000); for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(4000); for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(9000);
    expect(b.launches).toBe(1); expect(b.playing).toBe(true); expect(a.playing).toBe(true); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.state.tick).toBeGreaterThan(10);
    // and once more while already waiting at the barrier
    a.lobby.endRun(); await w.run(500); b.loadMs = 300; a.loadMs = 8000; a.lobby.start(); await w.run(2000); for (const l of w.net.links) if (l.open) l.drop('lost'); await w.run(9000); expect(b.launches).toBe(2); expect(b.playing).toBe(true); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.state.tick).toBeGreaterThan(10);
  });
  it('a host session thrown away mid-run sends the guests to the lobby instead of leaving them hanging', async () => {
    const w = new World(BAD, 15), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); expect(b.playing).toBe(true); a.s!.dispose(); await w.run(800); expect(b.over).toBe(1); expect(b.s!.net.phase).toBe('ended'); expect(b.s!.net.error).toBeUndefined(); expect(a.lobby.state).toMatchObject({ status: 'open', starting: false });
    a.lobby.start(); a.lobby.endRun(); a.lobby.start(); await w.run(3000); expect(b.playing).toBe(true); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.state.tick).toBeGreaterThan(20);
  });
  it('back to the lobby and into a second run', async () => {
    const w = new World(BAD, 8), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); const first = b.s!; a.lobby.endRun(); await w.run(800); expect(b.over).toBe(1); expect(first.net.phase).toBe('ended'); expect(first.net.error).toBeUndefined(); expect(b.lobby.state).toMatchObject({ status: 'open', starting: false });
    b.lobby.setReady(true); await w.run(300); a.lobby.start(); await w.run(3000); expect(b.launches).toBe(2); expect(b.s).not.toBe(first); expect(b.playing).toBe(true); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.state.tick).toBeGreaterThan(20);
  });
  it('a different build of the diorama is refused at load time', async () => {
    const w = new World({}, 9), [a, b] = await party(w, ['A', 'B']); b.lobby.onLaunch = (l) => { const s = l.createSession({ ...def, startGold: def.startGold + 1 }); void s; l.ready().catch((e: Error) => { b.rejected = e.message; }); }; a.lobby.start(); await w.run(3000); expect(b.lobby.state.error).toBe('version'); expect(b.rejected).toBe('version'); expect(a.playing).toBe(true);
  });
  it('a flood of junk gets the sender thrown out and nobody else hurt', async () => {
    const w = new World({}, 10), [a, b, c] = await party(w, ['A', 'B', 'C']); a.lobby.start(); await w.run(2000); const l = w.net.links.filter((x) => x.open)[2]; for (let i = 0; i < 400; i++) l.send(i % 2 ? 'fast' : 'ctl', new Uint8Array(40).map(() => w.rng.int(0, 255)) as Uint8Array<ArrayBuffer>); await w.run(3000);
    expect(a.s!.net.players.length).toBe(2); expect(a.s!.net.phase).toBe('ok'); expect([b, c].filter((p) => p.s!.net.phase === 'ok').length).toBe(1);
  });
});

describe('a run that is going already', { timeout: 60000 }, () => {
  /** Somebody playing alone, some way into the first wave. */
  async function alone(w: World, players = 1): Promise<{ a: Pc; local: LocalSession; setup: ReturnType<typeof runSetup> }> {
    const a = w.pc('A'), setup = { ...runSetup(players), unlockedTowers: ['watch' as const] }, local = new LocalSession(setup, def, 0); a.s = local as unknown as NetSession;
    await w.run(500); local.send(0, { t: 'build', plot: 0, tower: 'watch' }); local.send(0, { t: 'ready', on: true }); await w.run(6000); expect(local.state.phase).toBe('wave'); return { a, local, setup };
  }
  it('is opened to friends without starting over; they come in as latecomers and bring their towers', async () => {
    const w = new World(BAD, 21), { a, local, setup } = await alone(w); local.paused = true; const tick = local.state.tick, state = local.state;
    const s = await w.wait(a.lobby.openRun(P('Ola', { towers: ['watch'] }), () => ({ setup, def, slot: 0, sim: local.sim, alpha: local.alpha, paused: true }))); a.s = s; expect(s.state).toBe(state); expect(a.lobby.state).toMatchObject({ status: 'open', isHost: true, levelId: 'testbed', run: { wave: 1 } }); expect(a.launches).toBe(0);
    const b = w.pc('B'); await w.wait(b.lobby.join(a.lobby.state.code, P('Kari', { hero: 'tinn', towers: ['watch', 'lens'] }))); await w.run(1500); expect(s.state.tick).toBe(tick); expect(b.playing).toBe(true); expect(b.s!.net.hostPaused).toBe(true); expect(b.launch!.late).toBe(true); expect(b.s!.state.towers.length).toBe(1);
    s.paused = false; await w.run(2000); expect(s.state.tick).toBeGreaterThan(tick + 50); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.state.enemies.length).toBeGreaterThan(0); expect(s.state.heroes.map((h) => [h.name, h.hero])).toEqual([[setup.players[0].name, 'linnea'], ['Kari', 'tinn']]); expect(s.state.unlocked).toEqual(['watch', 'lens']); expect(b.s!.state.unlocked).toEqual(['watch', 'lens']);
    a.lobby.endRun(); await w.run(600); expect(b.over).toBe(1); a.lobby.start(); await w.run(2500); expect(b.playing).toBe(true); expect(b.s!.state.heroes.length).toBe(2);
  });
  it('a room that cannot be opened leaves the lonely run alone', async () => {
    const w = new World({}, 22), { a, local, setup } = await alone(w); const dead: Transport = { kind: 'dead', listen: () => Promise.reject(new NetError('network', 'x', { en: 'e', no: 'n' })), connect: () => Promise.reject(new NetError('network')) }; const lobby = new NetLobby(dead, { clock: w.clock, key: 'k'.repeat(32) });
    await expect(w.wait(lobby.openRun(P('A'), () => ({ setup, def, slot: 0, sim: local.sim, alpha: 0, paused: false })))).rejects.toThrow('network'); expect(lobby.state).toMatchObject({ status: 'error', advice: { en: 'e' } }); const t = local.state.tick; await w.run(500); expect(local.state.tick).toBeGreaterThan(t + 10); void a;
  });
  it('four places, however many come and go: a newcomer carries on with the figure of someone who left', async () => {
    const w = new World({}, 23), [a, b, c, d] = await party(w, ['A', 'B', 'C', 'D']); a.lobby.start(); await w.run(2500); a.s!.state.heroes[2].charms.push('x'); c.lobby.leave(); await w.run(500); expect(a.s!.state.heroes[2].state).toBe('gone');
    const e = w.pc('E'); await w.wait(e.lobby.join(a.lobby.state.code, P('Eva', { hero: 'flint' }))); await w.run(2500); expect(e.s!.slot).toBe(2); for (const p of [a, e]) expect(p.lobby.state.players.find((q) => q.name === 'Eva')!.slot).toBe(2); expect(e.playing).toBe(true); expect(a.s!.state.heroes.map((h) => [h.name, h.state])).toEqual([['A', 'alive'], ['B', 'alive'], ['Eva', 'alive'], ['D', 'alive']]); expect(e.s!.state.heroes[2].charms).toEqual(['x']); expect(a.lobby.state.players.length).toBe(4); void b; void d;
    await expect(w.wait(w.pc('C').lobby.join(a.lobby.state.code, P('C')))).rejects.toThrow('started');
  });
  it('five people with five hands on four places: what the world goes by is what stands in the setup, also for the one who takes over as host', async () => {
    const own = Object.values(TALENTS).filter((t) => t.hero === 'flint' && t.level <= 12).map((t) => t.id).slice(0, 1), craft = (k: number): string => '1' + String(k).repeat(5) + '0'.repeat(18), hands: TowerId[][] = [['watch', 'lens'], ['watch', 'pins'], ['thimble', 'globe'], ['globe', 'lens'], ['pins', 'lens']], root = PERK_IDS.filter((id) => mendPerks([id], 60).length === 1), stars = [[root[0]], [root[1]], [root[2]], [root[0], root[1]], [root[1], root[2]]], gifts = [[], ['dash12b'], ['dash12c'], [], ['dash12a', ...own]];
    const card = (k: number, x: Partial<LobbyProfile> = {}): LobbyProfile => P('ABCDE'[k], { towers: [...hands[k]], hand: hands[k], craft: craft(k), perks: stars[k], stars: 60, mastery: 12, talents: gifts[k], ...x });
    const w = new World({}, 31), pcs: Pc[] = []; for (let k = 0; k < 4; k++) pcs.push(w.pc('ABCD'[k])); const [a, b, c] = pcs, code = await w.wait(a.lobby.create(card(0))); for (let k = 1; k < 4; k++) await w.wait(pcs[k].lobby.join(code, card(k))); a.lobby.setLevel('testbed', 'proper', 'campaign'); await w.run(400); a.lobby.start(); await w.run(2500);
    const same = (p: Pc, who: string[]): void => {
      const setup = (p.lobby as unknown as { host: { run: { setup: RunSetup } } }).host.run.setup, sim = (p.s as unknown as { sim: { w: { heroes: { h: { hand: number; craft: string }; perks: string[]; talents: Set<string> }[] } } }).sim; expect(setup.players.map((q) => q.name)).toEqual(who);
      setup.players.forEach((q, i) => { const x = sim.w.heroes[i]; expect([x.h.hand, x.h.craft, [...x.perks], [...x.talents]], q.name).toEqual([bitsOf(handOf(setup, i)), q.craft, q.perks, q.talents]); const k = 'ABCDE'.indexOf(q.name); expect([handOf(setup, i), q.craft, q.perks], q.name).toEqual([hands[k], craft(k), stars[k]]); });
    };
    same(a, ['A', 'B', 'C', 'D']); for (const [i, p] of pcs.entries()) p.s!.send(i, { t: 'ready', on: true }); await w.run(3000); expect(a.s!.state.phase).toBe('wave');   // so the picture the next host gets was taken while C was still there
    c.lobby.leave(); await w.run(500); const e = w.pc('E'); await w.wait(e.lobby.join(code, card(4, { hero: 'flint' }))); await w.run(2500); expect(e.s!.slot).toBe(2); same(a, ['A', 'B', 'E', 'D']);
    const h = a.s!.state.heroes[2]; expect(h.hero).toBe('linnea'); expect((a.lobby as unknown as { host: { run: { setup: RunSetup } } }).host.run.setup.players[2].talents).toEqual(['dash12a']); expect(e.s!.state.heroes[2]).toMatchObject({ hand: h.hand, craft: h.craft }); expect(a.s!.state.unlocked).toEqual(expect.arrayContaining(hands.flat()));
    expect(a.lobby.handOver()).toBe('B'); w.pcs = [b, pcs[3], e]; await w.run(9000); expect(b.lobby.state.isHost).toBe(true); expect(b.s!.state.phase).toBe('build'); same(b, ['A', 'B', 'E', 'D']);
  });
  it('a phone that slept for five minutes, and has no Wi-Fi at first, finds its way back to the same figure', async () => {
    const w = new World({}, 28), [a] = await party(w, ['A']); let asleep = false; const held: (() => void)[] = [], clock: Clock = { now: () => w.clock.now(), after: (ms, fn) => { let off = false; const stop = w.clock.after(ms, () => { if (asleep) held.push(() => { if (!off) fn(); }); else fn(); }); return () => { off = true; stop(); }; } };
    const b = new Pc(w, 'B', w.net.transport(), undefined, clock); w.pcs.push(b); await w.wait(b.lobby.join(a.lobby.state.code, P('B'))); b.lobby.setReady(true); await w.run(300); a.lobby.start(); await w.run(2500); expect(b.playing).toBe(true);
    asleep = true; w.pcs = [a]; for (const l of w.net.links) l.drop('lost'); for (let k = 0; k < 10; k++) await w.run(30000); expect(a.s!.state.heroes[1].state).toBe('gone');
    asleep = false; w.pcs = [a, b]; w.net.cut = true; for (const f of held.splice(0)) f(); await w.run(4000); expect(b.lobby.state.status).not.toBe('error'); w.net.cut = false; await w.run(8000); expect(b.s!.net.phase).toBe('ok'); expect(b.s!.slot).toBe(1); expect(a.s!.state.heroes[1].state).toBe('alive'); expect(b.launches).toBe(1);
  });
  it('a host who is there but too busy to answer is waited for', async () => {
    const w = new World({}, 29), [a] = await party(w, ['A']), wire = w.net.transport(); let busy = false; const b = new Pc(w, 'B', { ...wire, connect: (code) => (busy ? new Promise((_, no) => { w.clock.after(25000, () => no(new NetError('timeout'))); }) : wire.connect(code)) }); w.pcs.push(b);
    await w.wait(b.lobby.join(a.lobby.state.code, P('B'))); b.lobby.setReady(true); await w.run(300); a.lobby.start(); await w.run(2500); expect(b.playing).toBe(true); busy = true; for (const l of w.net.links) l.drop('lost'); await w.run(90000); expect(b.s!.net.phase).toBe('reconnecting');
    busy = false; await w.run(35000); expect(b.s!.net.phase).toBe('ok'); expect(b.launches).toBe(1);
  });
  it('a tab that was closed without a word keeps its place for a minute, not for ever', async () => {
    const w = new World({}, 27), [a, b, c] = await party(w, ['A', 'B', 'C']); const wire = w.net.transport(); let dead = false; const d = new Pc(w, 'D', { ...wire, connect: (code) => (dead ? new Promise(() => {}) : wire.connect(code)) }); w.pcs.push(d);
    await w.wait(d.lobby.join(a.lobby.state.code, P('D'))); await w.run(300); for (const p of [b, c, d]) p.lobby.setReady(true); await w.run(300); a.lobby.start(); await w.run(2500); expect(d.playing).toBe(true); expect(a.s!.state.heroes.length).toBe(4);
    dead = true; w.pcs = [a, b, c]; for (const l of w.net.links.slice(-2)) l.drop('lost'); await w.run(8000); expect(a.s!.state.heroes[3].state).toBe('gone'); await expect(w.wait(w.pc('E').lobby.join(a.lobby.state.code, P('E')))).rejects.toThrow('started');
    await w.run(56000); const f = w.pc('F'); await w.wait(f.lobby.join(a.lobby.state.code, P('F'))); await w.run(2500); expect(f.playing).toBe(true); expect(f.s!.slot).toBe(3); expect(a.s!.state.heroes.map((h) => [h.name, h.state])).toEqual([['A', 'alive'], ['B', 'alive'], ['C', 'alive'], ['F', 'alive']]);
  });
  it('a tab that went silent in the lobby holds nobody up, even when the host stutters', async () => {
    const w = new World({}, 31), stutter: Clock = { now: () => w.clock.now(), after: (ms, fn) => { const at = w.clock.now() + ms, k = Math.ceil(at / 5000) * 5000; return w.clock.after(k - w.clock.now(), fn); } }, a = new Pc(w, 'A', undefined, undefined, stutter); w.pcs.push(a); // our page moves once in five seconds only
    const code = await w.wait(a.lobby.create(P('A')), 60000), b = w.pc('B'); await w.wait(b.lobby.join(code, P('B')), 60000); const nap = sleeper(w), c = nap.pc('C'); await w.wait(c.lobby.join(code, P('C')), 60000); a.lobby.setLevel('testbed', 'proper', 'campaign'); b.lobby.setReady(true); await w.run(6000);
    const seen = (name: string) => a.lobby.state.players.find((p) => p.name === name); expect(seen('C')!.away).toBe(false); nap.asleep = true;
    await w.run(26000); expect(seen('C')!.away).toBe(true); expect(seen('B')!.away).toBe(false); expect(seen('B')!.ready).toBe(true);
    a.lobby.start(); await w.run(15000); expect(b.playing).toBe(true); expect(a.s!.state.heroes.map((h) => h.name).slice(0, 2)).toEqual(['A', 'B']); nap.asleep = false; await w.run(30000); expect(c.playing).toBe(true); expect(c.s!.slot).toBe(2);
  });
  it('a silent tab leaves the lobby in the end, also when the host stutters', async () => {
    const w = new World({}, 32), stutter: Clock = { now: () => w.clock.now(), after: (ms, fn) => { const at = w.clock.now() + ms, k = Math.ceil(at / 4000) * 4000; return w.clock.after(k - w.clock.now(), fn); } }, a = new Pc(w, 'A', undefined, undefined, stutter); w.pcs.push(a);
    const code = await w.wait(a.lobby.create(P('A')), 60000), nap = sleeper(w), c = nap.pc('C'); await w.wait(c.lobby.join(code, P('C')), 60000); nap.asleep = true; await w.run(24000); expect(a.lobby.state.players.map((p) => p.away)).toEqual([false, true]); await w.run(160000); expect(a.lobby.state.players.map((p) => p.name)).toEqual(['A']);
  });
  it('someone who comes while the host is still loading gets a place too', async () => {
    const w = new World({}, 24), [a, b] = await party(w, ['A', 'B']); a.loadMs = 4000; a.lobby.start(); await w.run(500); const c = w.pc('C'); await w.wait(c.lobby.join(a.lobby.state.code, P('C'))); await w.run(6000); expect(c.playing).toBe(true); expect(b.playing).toBe(true); expect(a.s!.state.heroes.map((h) => h.name)).toEqual(['A', 'B', 'C']); expect(c.s!.slot).toBe(2); expect(c.s!.net.phase).toBe('ok');
  });
  it('outlives a host who has to go: a friend keeps the room, the others follow, the wave starts over', async () => {
    const w = new World(BAD, 25), [a, b, c] = await party(w, ['A', 'B', 'C']); a.lobby.start(); await w.run(2500); const s = a.s!; s.send(0, { t: 'build', plot: 0, tower: 'watch' }); await w.run(1200); s.send(0, { t: 'cheat', what: 'gold', v: 500 }); s.send(0, { t: 'upgrade', plot: 0 }); await w.run(1500);
    for (const [i, p] of [a, b, c].entries()) p.s!.send(i, { t: 'ready', on: true }); await w.run(5000); expect(s.state.phase).toBe('wave'); const gold = s.state.gold, code = a.lobby.state.code, handed: (string | null)[] = []; for (const p of [b, c]) p.lobby.onHanded = (_from, to) => handed.push(to); s.state.heroes[1].charms.push('x');
    expect(a.lobby.handOver()).toBe('B'); w.pcs = [b, c]; await w.run(9000); expect(handed.sort()).toEqual(['B', null]); expect(b.lobby.state).toMatchObject({ status: 'open', isHost: true, code }); expect(c.lobby.state).toMatchObject({ status: 'open', isHost: false, code }); expect(b.playing && c.playing).toBe(true); expect(c.launches).toBe(2);
    for (const p of [b, c]) { const t = p.s!.state; expect(p.s!.net.phase).toBe('ok'); expect(t).toMatchObject({ phase: 'build', wave: 1 }); expect(t.gold).toBeGreaterThan(gold - 100); expect(t.towers.map((q) => [q.type, q.level, q.plot])).toEqual([['watch', 2, 0]]); expect(t.heroes.map((h) => h.state)).toEqual(['gone', 'alive', 'alive']); }
    expect([b.s!.slot, c.s!.slot]).toEqual([1, 2]); const t0 = b.s!.state.tick; await w.run(20000); expect(c.s!.state.tick).toBeGreaterThan(t0 + 500); expect(b.s!.state.phase).toBe('wave');
    // the one who left may come back like anyone else
    const a2 = w.pc('A'); await w.wait(a2.lobby.join(code, P('A'))); await w.run(2500); expect(a2.playing).toBe(true); expect(b.s!.state.heroes.filter((h) => h.state === 'alive').length).toBe(3);
  });
  it('with nobody to take over, leaving simply closes the room', async () => { const w = new World({}, 26), { a, local, setup } = await alone(w); a.s = await w.wait(a.lobby.openRun(P('A'), () => ({ setup, def, slot: 0, sim: local.sim, alpha: 0, paused: false }))); await w.run(2000); expect(a.lobby.handOver()).toBe(null); expect(a.lobby.state.status).toBe('idle'); });
});

describe('releases', { timeout: 60000 }, () => {
  const old: Release = { build: '2026-01-01', rules: 'r1' }, young: Release = { build: '2026-02-01', rules: 'r2' };
  it('another release with the same rules may play along, one with others is told who has to reload', async () => {
    for (const [ha, gu, ok, who] of [[old, { ...young, rules: 'r1' }, true, ''], [old, young, false, 'your friend has not'], [young, old, false, 'Reload this page']] as const) {
      const w = new World({}, 30), a = new Pc(w, 'A', w.net.transport(), ha), b = new Pc(w, 'B', w.net.transport(), gu); let outdated = 0; b.lobby.onOutdated = () => { outdated++; }; w.pcs.push(a, b); const code = await w.wait(a.lobby.create(P('A'))), j = w.wait(b.lobby.join(code, P('B'))); if (ok) { await j; continue; }
      await expect(j).rejects.toThrow('version'); expect(b.lobby.state.advice!.en).toContain(who); expect(outdated).toBe(gu === old ? 1 : 0); expect(a.lobby.state.advice?.en ?? '').toContain(gu === young ? 'Reload this page' : ''); expect(a.lobby.state.status).toBe('open');
    }
  });
});
