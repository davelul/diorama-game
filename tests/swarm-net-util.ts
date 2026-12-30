import { Rng } from '@/core/rng';
import { ManualClock } from '@/net/clock';
import { LoopNet, type LoopLink, type Weather } from '@/net/transport-loop';

import { SwarmHostSession } from '@/swarm/net/host';
import { SwarmClientSession } from '@/swarm/net/client';
import { stage } from '@/swarm/stages/meadow/def';
import { swarmBot, type SwarmBot } from '@/swarm/sim/bot';
import { PASSIVE_IDS, WEAPON_IDS, type HeroId, type SwarmEvent, type SwarmSetup, type SwarmState } from '@/swarm/types';

export { stage };
const HEROES: HeroId[] = ['linnea', 'tinn', 'flint', 'naal'];
export const nightSetup = (n: number, seed = 5): SwarmSetup => ({ game: 'swarm', stage: 'meadow', night: 1, mode: 'night', seed, vows: [], players: Array.from({ length: n }, (_, i) => ({ playerId: 'p' + i, name: 'P' + i, hero: HEROES[i], color: i, kit: { meta: {}, mastery: 1, trait: 0, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics: [] } })) });
export const q = (a: number[], p: number): number => { const l = [...a].sort((x, y) => x - y); return l[Math.min(l.length - 1, Math.floor(l.length * p))] ?? 0; };
type At = { x: number; z: number };
/** A host and its guests over a bad line, with bots at every table and a notebook. */
export class Table {
  readonly clock = new ManualClock(); readonly rng: Rng; readonly net: LoopNet; readonly host: SwarmHostSession; readonly guests: SwarmClientSession[] = []; readonly links: LoopLink[] = []; readonly bots: SwarmBot[]; playing = true;
  events: { host: SwarmEvent[]; guests: SwarmEvent[][] }; frames = 0; cpu = { host: 0, guests: 0 };
  /** per second, kB */ readonly down: number[] = []; readonly up: number[] = []; readonly out: number[] = [];
  /** units between picture and truth */ readonly foeErr: number[] = []; readonly nearErr: number[] = []; readonly shotErr: number[] = []; readonly ownErr: number[] = []; /** change of speed from one frame to the next, u: guests, and the host's own picture for comparison */ readonly jerk: number[] = []; readonly truthJerk: number[] = []; readonly ownJerk: number[] = []; pops = 0; most = 0; shotsMost = 0; private fix0 = 0;
  private past = new Map<number, { foes: Map<number, At>; shots: Map<number, At> }>(); private asked: { g: number; p: number; f: number; id: number; x: number; z: number; near: boolean; shot: boolean }[] = []; private last: Map<number, { x: number; z: number; vx: number; vz: number; n: number }>[]; private ownLast: { x: number; z: number; vx: number; vz: number; n: number }[]; private sec = 0; private was = { down: [] as number[], up: [] as number[], out: 0 }; private left = 0; private nid = 0;
  constructor(players: number, weather: Partial<Weather>, seed = 5, readonly setup = nightSetup(players, seed)) {
    this.rng = new Rng(seed + 77); this.net = new LoopNet(this.clock, () => this.rng.next(), weather); this.host = new SwarmHostSession(setup, stage, 0, { clock: this.clock }); this.bots = setup.players.map((_, i) => swarmBot(i, seed + i)); this.events = { host: [], guests: setup.players.slice(1).map(() => []) }; this.last = setup.players.map(() => new Map()); this.ownLast = setup.players.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, n: 0 }));
  }
  async join(slot: number, resume = false): Promise<SwarmClientSession> {
    const id = 'g' + slot, c = resume ? this.guests[slot - 1] : new SwarmClientSession(this.setup, stage, slot, { clock: this.clock }), room = await this.net.transport().listen(); if (!resume) this.guests[slot - 1] = c;
    room.onLink = (l) => { l.onMessage = (_, d) => { if (!this.host.receive(id, d)) throw new Error('host refused a packet'); }; this.host.attach(id, l, slot, resume); }; const p = this.net.transport().connect(room.code); this.clock.advance(this.net.weather.latency * 4 + 10); const l = (await p) as LoopLink; l.onMessage = (_, d) => { if (!c.receive(d)) throw new Error('guest refused a packet'); }; c.setLink(l); this.links[slot - 1] = l; void this.nid++; return c;
  }
  async open(): Promise<this> { for (let i = 1; i < this.setup.players.length; i++) await this.join(i); this.host.begin(); return this; }
  private think(i: number): void {
    const s = i ? this.guests[i - 1] : this.host; if (!s) return; if (!this.playing) { s.setInput({ mx: 0, mz: 0 }); return; } const st = s.state, r = this.bots[i].think(st, stage); s.setInput(r.move); for (const c of r.commands) s.send(c);
    const d = st.draft; if (d && d.picked[i] === null && d.options[i]?.length && this.frames % 50 === 7 * i) s.send({ t: 'pick', seq: d.seq, i: 0 }); if (st.chest && st.chest.by === i && this.frames % 60 === 0) s.send({ t: 'close', seq: st.chest.seq }); if (st.shop && st.shop.by === i) s.send({ t: 'close', seq: st.shop.seq });
  }
  frame(): void {
    this.clock.advance(1000 / 60); this.frames++; this.left += 0.5; if (this.left >= 1) { this.left--; for (let i = 0; i < this.bots.length; i++) this.think(i); }
    let t = performance.now(); const p0 = this.host.watch.p; this.host.update(1 / 60); this.cpu.host += performance.now() - t; const h = this.host.state, W = this.host.watch; if (W.p !== p0) { this.past.set(W.p, { foes: new Map(h.foes.map((f) => [f.id, { x: f.x, z: f.z }])), shots: new Map(h.shots.map((f) => [f.id, { x: f.x, z: f.z }])) }); this.past.delete(W.p - 90); }
    t = performance.now(); for (const g of this.guests) g?.update(1 / 60); this.cpu.guests += performance.now() - t; this.events.host.push(...this.host.drain()); this.guests.forEach((g, i) => g && this.events.guests[i].push(...g.drain())); this.look();
    if (this.clock.now() - this.sec >= 1000) { this.sec = this.clock.now(); this.guests.forEach((g, i) => { if (!g) return; const d = g.stats.bytes, u = g.stats.sent; this.down.push((d - (this.was.down[i] ?? 0)) / 1000); this.up.push((u - (this.was.up[i] ?? 0)) / 1000); this.was.down[i] = d; this.was.up[i] = u; }); this.out.push((this.host.sent - this.was.out) / 1000); this.was.out = this.host.sent; }
  }
  private look(): void {
    const hs = this.host.state; this.most = Math.max(this.most, hs.foes.length); this.shotsMost = Math.max(this.shotsMost, hs.shots.length); if (this.guests.some((g) => g && g.net.phase !== 'ok')) return;
    [this.host, ...this.guests].forEach((s, i) => {
      if (!s) return; const st = s.state, a = s.alpha, me = st.heroes[i], mx = me.px + (me.x - me.px) * a, mz = me.pz + (me.z - me.pz) * a, L = this.last[i], seen = new Set<number>(), g = i ? (s as SwarmClientSession) : null, still = st.phase !== 'play';
      const o = this.ownLast[i], vx = mx - o.x, vz = mz - o.z, steady = me.moving > 0.9 && me.dashT <= 0 && me.state === 'alive' && Math.abs(Math.atan2(vx, vz) - Math.atan2(o.vx, o.vz)) < 0.04; o.n = steady && !still ? o.n + 1 : 0; if (o.n > 12 && i) this.ownJerk.push(Math.hypot(vx - o.vx, vz - o.vz)); Object.assign(o, { x: mx, z: mz, vx, vz });
      for (const f of st.foes) {
        const x = f.px + (f.x - f.px) * a, z = f.pz + (f.z - f.pz) * a, d = Math.hypot(x - mx, z - mz); seen.add(f.id); let q = L.get(f.id); if (!q) { L.set(f.id, (q = { x, z, vx: 0, vz: 0, n: 0 })); if (g && d < 12 && !(f.flags & 1024) && st.time - f.bornT > 0.6 && this.frames > 400) this.pops++; }
        const wx = x - q.x, wz = z - q.z; if (q.n++ > 8 && !still && d < 22) (g ? this.jerk : this.truthJerk).push(Math.hypot(wx - q.vx, wz - q.vz)); q.x = x; q.z = z; q.vx = wx; q.vz = wz; if (g && !still && this.frames % 6 === 0) { const F = g['p'] - 1 + a + g['lead']; this.asked.push({ g: i, p: Math.floor(F), f: F - Math.floor(F), id: f.id, x, z, near: d < 12, shot: false }); }
      }
      for (const id of L.keys()) if (!seen.has(id)) L.delete(id); if (g && !still && this.frames % 6 === 0) for (const f of st.shots) { const F = g['p'] - 1 + a; this.asked.push({ g: i, p: Math.floor(F), f: F - Math.floor(F), id: f.id, x: f.px + (f.x - f.px) * a, z: f.pz + (f.z - f.pz) * a, near: st.time - f.bornT > 0.3, shot: true }); }
      if (g && !still && st.heroes[i].state === 'alive') this.ownErr.push(g.own.error);
    });
    const now = this.host.watch.p; this.asked = this.asked.filter((k) => { if (k.p + 1 > now) return true; const a = this.past.get(k.p), b = this.past.get(k.p + 1), u = (k.shot ? a?.shots : a?.foes)?.get(k.id), v = (k.shot ? b?.shots : b?.foes)?.get(k.id); if (!u || !v) return false; const e = Math.hypot(u.x + (v.x - u.x) * k.f - k.x, u.z + (v.z - u.z) * k.f - k.z); if (k.shot) { if (k.near) this.shotErr.push(e); } else (k.near ? this.nearErr : this.foeErr).push(e); return false; });
  }
  run(seconds: number, each?: () => boolean | void): void { for (let i = 0; i < seconds * 60; i++) { this.frame(); if (each?.() === false) return; } }
  /** everybody carries four evolved weapons, some minutes into the night */
  arm(): void { const c = (slot: number, what: string, v?: number, id?: string): void => { this.host['cmds'].push({ slot, c: { t: 'cheat', what, v, id } }); }, W = ['longbow', 'quill', 'mortar', 'pins', 'leyden', 'buttons', 'lantern', 'scissors']; c(0, 'god'); c(0, 'time', 500); c(0, 'level', 30); for (let i = 0; i < this.setup.players.length; i++) for (const w of W.slice(i, i + 5)) c(i, 'evolve', undefined, w); }
  crowd(n: number): void { const have = this.host.state.foes.length; if (this.frames % 30 === 0 && have < n) this.host.send({ t: 'cheat', what: 'spawn', v: Math.min(60, n - have) }); }
  /** nobody moves, nothing is lost any more */
  rest(seconds = 3): void { this.playing = false; this.net.weather.loss = 0; this.run(0.5); this.host.paused = true; this.run(seconds); }
  reset(): void { for (const l of [this.down, this.up, this.out, this.foeErr, this.nearErr, this.shotErr, this.ownErr, this.jerk, this.truthJerk, this.ownJerk]) l.length = 0; this.pops = 0; this.most = 0; this.shotsMost = 0; this.cpu = { host: 0, guests: 0 }; this.frames = 401; this.fix0 = this.guests.reduce((s, c) => s + c.foeStats.fixes, 0); }
  report(label: string): string {
    const n = (v: number, d = 2): string => v.toFixed(d), row = (a: number[], d = 2): string => `${n(q(a, 0.5), d)} / ${n(q(a, 0.95), d)} / ${n(q(a, 1), d)}`, g = this.guests.filter(Boolean);
    return `${label}: up to ${this.most} foes, ${this.shotsMost} shots, level ${this.host.state.level}, ${n(this.host.state.time, 0)} s\n  kB/s down per guest ${row(this.down, 1)} (median / p95 / max), up ${row(this.up, 1)}, host out ${row(this.out, 1)}\n  foes off by, near ${row(this.nearErr)}, far ${row(this.foeErr)}; shots ${row(this.shotErr)}; own figure ${row(this.ownErr, 3)}\n  jerk u/frame p50/p99/max: guests ${n(q(this.jerk, 0.5), 3)} / ${n(q(this.jerk, 0.99), 3)} / ${n(q(this.jerk, 1), 2)}, host's own picture ${n(q(this.truthJerk, 0.5), 3)} / ${n(q(this.truthJerk, 0.99), 3)} / ${n(q(this.truthJerk, 1), 2)}; own figure ${n(q(this.ownJerk, 0.5), 4)} / ${n(q(this.ownJerk, 0.99), 4)} / ${n(q(this.ownJerk, 1), 3)}\n  popped up near: ${this.pops}; jumps ${g.reduce((s, c) => s + c.foeStats.jumps, 0)}; per guest and second ${n((g.reduce((s, c) => s + c.foeStats.fixes, 0) - this.fix0) / g.length / Math.max(1, (this.frames - 401) / 60), 0)} fixes; lead ${g.map((c) => n(c['lead'], 1)).join(' ')} ticks, delay ${g.map((c) => n(c.head.delay, 0)).join(' ')} ms, loss seen ${g.map((c) => n(c.head.loss * 100, 1)).join(' ')} %\n  ms per tick: host ${n(this.cpu.host / (this.frames / 2))}, guest ${n(this.cpu.guests / g.length / (this.frames / 2))}`;
  }
}
/** what all tables must agree on once everything has arrived */
export const ledger = (s: SwarmState): object => ({ phase: s.phase, level: s.level, foes: s.foes.map((f) => `${f.id} ${f.type} ${f.flags}`).sort(), crates: s.crates.map((c) => c.id), shrines: s.shrines.map((q) => [q.id, q.kind, q.state]), draft: s.draft && [s.draft.seq, s.draft.picked, s.draft.options], chest: s.chest && s.chest.seq, shop: s.shop && s.shop.seq, bosses: s.bosses, heroes: s.heroes.map((h) => [h.playerId, h.name, h.hero, h.state, Math.round(h.hp * 4) /* as fine as it travels */, h.gold, h.weapons.map((w) => [w.id, w.level, w.evolved]), h.passives, h.relics]) });
/** What lies and walks about: a guest hears of drops within 60 units and of helpers within 38. Ids that are missing, and ids that should not be there. */
export function lying(host: SwarmState, guest: SwarmState, slot: number): string[] {
  const h = host.heroes[slot], out: string[] = []; for (const [k, far] of [['drops', 55], ['helpers', 32]] as const) { const there = new Map(host[k].map((d) => [d.id, d.kind as string])), here = new Map(guest[k].map((d) => [d.id, d.kind as string])); for (const d of host[k]) if (Math.abs(d.x - h.x) < far && Math.abs(d.z - h.z) < far && here.get(d.id) !== d.kind) out.push(`${k} ${d.id} missing`); for (const d of guest[k]) if (there.get(d.id) !== d.kind) out.push(`${k} ${d.id} left over`); } return out;
}
