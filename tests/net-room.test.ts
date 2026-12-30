import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { ManualClock, patient } from '@/net/clock';
import { NetLobby } from '@/net/lobby';
import type { NetLaunch } from '@/net/room';
import type { NetNotice, NetSession } from '@/net/view';
import { LoopNet, type Weather } from '@/net/transport-loop';
import { cleanName, uniqueName } from '@/net/names';
import { NetError } from '@/net/errors';
import type { Transport } from '@/net/transport';
import { SIGNATURE, ctl } from '@/net/protocol';
import { def } from '@/levels/testbed/def';
import type { LobbyProfile } from '@/ui/lobby-api';

const P = (name: string, x: Partial<LobbyProfile> = {}): LobbyProfile => ({ name, hero: 'linnea', ...x });
const BAD: Partial<Weather> = { latency: 60, jitter: 40, loss: 0.05 };
/** One machine: a lobby plus the glue the app will have. */
class Pc {
  lobby: NetLobby; s: NetSession | null = null; launch: NetLaunch | null = null; playing = false; notices: NetNotice[] = []; launches = 0; over = 0; loadMs = 300; rejected = '';
  constructor(readonly w: World, key: string, transport = w.net.transport()) {
    this.lobby = new NetLobby(transport, { clock: w.clock, key: key.padEnd(32, '-') });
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
    const l = await w.wait(w.net.transport().connect(pcs[0].lobby.state.code)); let closed = false; const got: number[] = []; l.onClose = () => { closed = true; }; l.onMessage = (_, d) => got.push(d.length); l.send('ctl', ctl({ m: 'hello', sig: SIGNATURE + 1, key: 'x'.repeat(32), players: [] })); await w.run(500); expect(closed).toBe(true); expect(got.length).toBe(1);
  });
  it('a couch player sits at the same connection', async () => {
    const w = new World(), a = w.pc('A'), b = w.pc('B'); b.lobby.setCouch(P('Bjørn', { hero: 'tinn' })); const code = await w.wait(a.lobby.create(P('A'))); await w.wait(b.lobby.join(code, P('B'))); await w.run(300);
    expect(a.lobby.state.players.map((p) => p.name)).toEqual(['A', 'B', 'Bjørn']); a.lobby.setLevel('testbed', 'calm', 'campaign'); a.lobby.start(); await w.run(2500); expect(b.s!.localSlots).toEqual([1, 2]); expect(b.playing).toBe(true); expect(a.s!.state.heroes.length).toBe(3);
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
    const b2 = w.pc('B'); await w.wait(b2.lobby.join(a.lobby.state.code, P('B'))); await w.run(2500); expect(b2.launch!.late).toBe(true); expect(b2.playing).toBe(true); expect(b2.s!.localSlots).toEqual([1]); expect(a.s!.state.heroes.length).toBe(2); expect(a.s!.state.heroes[1].state).not.toBe('gone'); expect(b2.s!.state.towers.length).toBe(a.s!.state.towers.length); expect(b2.s!.state.tick).toBeGreaterThan(100);
  });
  it('a newcomer mid-run gets a new hero until the stage is full', async () => {
    const w = new World(BAD, 5), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); const c = w.pc('C'); await w.wait(c.lobby.join(a.lobby.state.code, P('C', { hero: 'naal' }))); await w.run(2500);
    expect(c.playing).toBe(true); expect(c.s!.localSlots).toEqual([2]); for (const p of [a, b, c]) expect(p.s!.state.heroes.map((h) => h.name)).toEqual(['A', 'B', 'C']); expect(c.s!.state.heroes[2].hero).toBe('naal'); expect(b.notices).toContainEqual({ t: 'joined', name: 'C' });
    const d = w.pc('D'), e = w.pc('E'); await w.wait(d.lobby.join(a.lobby.state.code, P('D'))); await w.run(2000); await expect(w.wait(e.lobby.join(a.lobby.state.code, P('E')))).rejects.toThrow('started');
  });
  it('host leaving mid-run ends the session with a reason; a guest leaving does not', async () => {
    const w = new World(BAD, 6), [a, b, c] = await party(w, ['A', 'B', 'C']); a.lobby.start(); await w.run(3000); c.lobby.leave(); await w.run(1500); expect(a.s!.state.heroes[2].state).toBe('gone'); expect(b.s!.net.phase).toBe('ok'); expect(b.notices).toContainEqual({ t: 'left', name: 'C' });
    a.lobby.leave(); await w.run(1500); expect(b.s!.net).toMatchObject({ phase: 'ended', error: 'host-left' }); expect(b.lobby.state).toMatchObject({ status: 'error', error: 'host-left' });
  });
  it('a host that vanishes without a word is given up on after a while', async () => {
    const w = new World(BAD, 7), [a, b] = await party(w, ['A', 'B']); a.lobby.start(); await w.run(3000); w.pcs = [b]; for (const l of w.net.links) if (l.open) l.drop('lost'); a.lobby['host']!['listener'].close(); await w.run(4000); expect(b.s!.net.phase).toBe('reconnecting'); await w.run(12000); expect(b.s!.net).toMatchObject({ phase: 'ended', error: 'host-left' });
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
