/** The host's end of a room: who is here, who may come in, and what happens to them. */
import { RELEASE, type Release } from '@/game/release';
import type { LevelDef } from '@/levels/types';
import type { Sim } from '@/sim/sim';
import type { Difficulty, GameMode, LevelId, PlayerSetup, RunSetup } from '@/sim/types';
import type { SwarmSim } from '@/swarm/sim';
import type { StageDef } from '@/swarm/stages/types';
import type { SwarmSetup } from '@/swarm/types';
import { every, patient, type Clock } from './clock';
import { NetError, netAdvice, type LobbyError } from './errors';
import { NetHostSession } from './host';
import { cleanProfile, uniqueName, type CleanProfile } from './names';
import { MAX_PLAYERS, SIGNATURE, ctl, defHash, difficulty, int, level, mode, num, readCtl, text, type Dict } from './protocol';
import { capture, revive, type Checkpoint } from './revive';
import { infoToWire, notices, rosterToWire, sameRoster, together, type NetLaunch, type RoomHooks, type RoomInfo, type RoomPlayer } from './room';
import { Bucket, type Lane, type Link, type Listener, type Transport } from './transport';
import type { NetPlayer } from './view';

interface Member {
  id: string; key: string; link: Link | null; player: CleanProfile; color: number; ready: boolean; ping: number; heard: number; /** how many times we looked in vain for a word from them: time that our own page slept through does not count */ quiet: number; loaded: boolean; progress: number; left: boolean;
  rate: Bucket; fast: Bucket; strikes: number; bye: (() => void) | null;
}
interface Run { id: number; setup: RunSetup; slots: Map<string, number>; session: NetHostSession | null; hash: number; hostReady: boolean; live: boolean; go: (() => void)[]; fail: ((e: NetError) => void)[]; timer: (() => void) | null; late: Set<string>; from: Checkpoint | null }
const LOBBY_SILENCE = 45000, RUN_SILENCE = 10000, LOADING_SILENCE = 150000, LOAD_LIMIT = 45000, LONG_GONE = 60000, LOBBY_AWAY = 8000, GATHER = 8000;

/** A run that is going on already, to be opened to friends. */
export interface Going { setup: RunSetup; def: LevelDef; slot: number; sim: Sim; alpha: number; paused: boolean }
/** The same for a night: `setup` and `sim` as LocalSwarmSession has them. */
export interface GoingNight { setup: SwarmSetup; stage: StageDef; slot: number; sim: SwarmSim; alpha: number; paused: boolean }
/** What a room needs to rise again under the same code: on the host's own machine after a reload, or on a friend's when the host has to go. */
export interface Legacy { code: string; /** number of the run that broke off */ run: number; check: Checkpoint; members: { id: string; key: string; slot: number; player: CleanProfile; color: number }[] }

export class HostRoom {
  readonly selfId: string; levelId: LevelId = 'cove'; difficulty: Difficulty = 'proper'; mode: GameMode = 'campaign';
  /** extra RunSetup fields from the app at start time: seed, mutators, unlocked towers */
  extras: () => Partial<RunSetup> = () => ({});
  private members: Member[]; private listener!: Listener; private n = 1; private run: Run | null = null; private runs = 0; private banned = new Set<string>(); private visitors = 0; private timers: (() => void)[] = []; private roster: NetPlayer[] = []; private closed = false; private swept = 0; private told = -1e9;
  constructor(private readonly clock: Clock, private readonly hooks: RoomHooks, player: CleanProfile, private readonly o: { release?: Release; selfId?: string; key?: string } = {}) {
    this.selfId = o.selfId ?? 'p0'; this.members = [this.member(this.selfId, '', null, player)]; this.recolor();
  }
  private get release(): Release { return this.o.release ?? RELEASE; }
  private member(id: string, key: string, link: Link | null, player: CleanProfile): Member { const now = this.clock.now(); return { id, key, link, player, color: -1, ready: false, ping: 0, heard: now, quiet: 0, loaded: false, progress: 0, left: false, rate: new Bucket(20, 60, now), fast: new Bucket(120, 240, now), strikes: 0, bye: null }; }
  async open(t: Transport, code?: string): Promise<string> {
    this.listener = await t.listen(code); if (this.closed) { this.listener.close(); throw new NetError('unknown', 'cancelled'); }
    this.listener.onLink = (l) => this.greet(l); this.listener.onReachable = () => { if (!this.closed) this.hooks.changed(); }; let k = 0; this.swept = this.clock.now();
    this.timers.push(every(this.clock, 1000, () => { this.sweep(); if (++k % 2 === 0) { for (const m of this.members) this.tell(m, { m: 'ping', t: Math.floor(this.clock.now()) }); if (!this.run) this.changed(); } }));
    return this.listener.code;
  }
  get code(): string { return this.listener?.code ?? ''; }
  get reachable(): boolean { return this.listener?.reachable ?? false; }
  get info(): RoomInfo { const s = this.run?.session?.state; return { code: this.code, levelId: this.levelId, difficulty: this.difficulty, mode: this.mode, running: this.run !== null, wave: s?.wave ?? 0, waves: s?.waves ?? 0, players: this.players }; }
  get players(): RoomPlayer[] {
    return this.members.filter((m) => !m.left).map((m): RoomPlayer => { const p = m.player, me = m === this.self; return { id: m.id, name: p.name, hero: p.hero, color: m.color, ready: me || (m.ready && !!m.link), isHost: me, ping: Math.round(m.ping), progress: m.progress, away: !me && (!m.link || (!this.run && this.silent(m, LOBBY_AWAY))), stars: p.stars, towers: p.towers, perks: p.perks.length, cleared: p.cleared, slot: this.run?.slots.get(m.id) }; });
  }
  private get self(): Member { return this.members[0]; }
  /** Nothing heard for so long, and we were awake to hear it (we look once a second). */
  private silent(m: Member, ms: number): boolean { return m !== this.self && this.clock.now() - m.heard > ms && m.quiet >= Math.min(45, ms / 2000); }
  private get seats(): number { return this.members.reduce((n, m) => n + (m.left ? 0 : 1), 0); }
  private tell(m: Member, d: Record<string, unknown>): void { m.link?.send('ctl', ctl(d)); }
  private changed(): void { const w = ctl({ m: 'lobby', info: infoToWire(this.info) }); for (const m of this.members) m.link?.send('ctl', w); this.hooks.changed(); }

  // ---------- host's own controls ----------
  setPlayer(p: CleanProfile): void { this.self.player = p; this.recolor(); this.changed(); }
  setLevel(l: LevelId, d: Difficulty, m: GameMode): void { this.levelId = level(l); this.difficulty = difficulty(d); this.mode = mode(m); if (!this.run) for (const x of this.members) x.ready = false; this.changed(); }
  kick(id: string): void { const m = this.members.find((x) => x.id === id); if (!m || m === this.self) return; if (m.key) this.banned.add(m.key); this.expel(m, 'kicked'); }
  private expel(m: Member, why: LobbyError): void { this.tell(m, { m: 'bye', why, build: this.release.build }); m.link?.close(); m.link = null; this.remove(m); }
  private remove(m: Member): void {
    m.bye?.(); m.bye = null; const s = this.run?.session;
    if (this.run) { m.left = true; m.link = null; s?.detach(m.id, true); this.barrier(); } else { this.members = this.members.filter((x) => x !== m); this.recolor(); }
    this.changed(); this.publish();
  }
  /** Names and colours must be unique; earlier arrivals keep theirs. */
  private recolor(): void {
    const names: string[] = [], used = new Set<number>();
    for (const m of this.members) { if (m.left) continue; const name = uniqueName(m.player.name, names); names.push(name); m.player = { ...m.player, name }; m.color = [this.run ? m.color : m.player.color, m.color, m.player.color, 0, 1, 2, 3].find((x) => x >= 0 && !used.has(x)) ?? 0; used.add(m.color); }
  }

  // ---------- arrivals ----------
  private greet(link: Link): void {
    if (this.visitors >= 8) { link.close(); return; } this.visitors++; let m: Member | null = null; let first = true;
    const done = (): void => { if (first) { first = false; this.visitors--; stop(); } }; const stop = patient(this.clock, 30000, () => { if (first) { done(); link.close(); } });
    link.onClose = () => { done(); if (m && m.link === link) this.lost(m); };
    link.onMessage = (lane, d) => {
      if (m) { if (m.link === link) this.receive(m, lane, d); return; }
      if (lane !== 'ctl' || !first || d.length > 16384) return; const h = readCtl(d); if (!h) return; if (h.m !== 'hello') return; done();
      const why = this.admit(link, h); if (typeof why === 'string') { link.send('ctl', ctl({ m: 'bye', why, build: this.release.build })); link.close(); } else m = why;
    };
  }
  private admit(link: Link, h: Dict): Member | LobbyError {
    const mine = this.release, rules = text(h.rules, 40), build = text(h.build, 40), now = this.clock.now(), run = this.run;
    if (h.sig !== SIGNATURE || (rules !== mine.rules && rules !== 'dev' && mine.rules !== 'dev')) { if (build > mine.build && mine.build !== 'dev' && now - this.told > 5000) { this.told = now; this.hooks.advice?.(netAdvice.hostOld); } return 'version'; }
    const key = text(h.key, 64), p = cleanProfile(h.player); if (key.length < 8) return 'unknown'; if (this.banned.has(key)) return 'kicked';
    let m = this.members.find((x) => x !== this.self && x.key === key);
    if (m) { // the same page or the same player again: replace the old connection
      if (m.left && this.seats >= MAX_PLAYERS) return run ? 'started' : 'full';
      m.bye?.(); m.bye = null; const old = m.link; m.link = null; old?.close(); m.link = link; m.heard = now; m.quiet = 0; m.left = false; m.rate = new Bucket(20, 60, now); m.fast = new Bucket(120, 240, now); m.strikes = 0; if (!run) m.player = p;
    } else {
      if (this.seats >= MAX_PLAYERS) { // a tab that was closed without a word keeps its place for a minute, and then until somebody else wants it
        const idle = run && this.members.filter((x) => x !== this.self && !x.link && !x.left && this.silent(x, LONG_GONE)).sort((a, b) => a.heard - b.heard)[0]; if (!idle) return run ? 'started' : 'full'; idle.left = true; run.session?.detach(idle.id, true);
      }
      m = this.member('p' + this.n++, key, link, p); this.members.push(m); this.recolor();
      if (run?.session && !this.seat(m, run)) { this.members = this.members.filter((x) => x !== m); this.recolor(); return 'started'; } // while we are still loading ourselves they get their place in openSession
    }
    this.recolor(); this.tell(m, { m: 'welcome', id: m.id, info: infoToWire(this.info) });
    if (run && run.slots.has(m.id)) { const same = int(h.resume, 1, 255, 0) === run.id && m.loaded; if (same) { run.session?.attach(m.id, link, run.slots.get(m.id)!, true); if (run.live) this.tell(m, { m: 'go', run: run.id }); } else { m.loaded = false; m.progress = 0; if (run.live) run.late.add(m.id); this.invite(m, run); } }
    const past = int(h.run, 1, 255, 0); if (past && !run && !this.waking) this.tell(m, { m: 'over', run: past });   // we lost that run, with the page or before
    this.gathered(); this.changed(); this.publish(); return m;
  }
  private setupFor(m: Member): PlayerSetup { return { playerId: m.id, name: m.player.name, hero: m.player.hero, color: m.color, perks: m.player.perks }; }
  /** A place on the stage for someone who comes in the middle of a run: a new one, or that of somebody who has left. Their towers can be built from now on. */
  private seat(m: Member, run: Run): boolean {
    const s = run.session!, p = this.setupFor(m); let slot = s.addPlayer(p);
    if (slot === null) { // everybody who ever played has a figure on the stage: carry on with that of somebody who has left
      const gone = this.members.find((x) => x.left && run.slots.has(x.id)), at = gone ? run.slots.get(gone.id)! : s.state.heroes.findIndex((h, i) => h.state === 'gone' && ![...run.slots.values()].includes(i)); if (gone) { run.slots.delete(gone.id); this.members = this.members.filter((x) => x !== gone); }
      slot = s.takeOver(gone?.id ?? '', at, p);
    }
    if (slot === null) return false; const players = [...run.setup.players]; players[slot] = { ...p, hero: s.state.heroes[slot].hero }; run.setup = { ...run.setup, players }; run.slots.set(m.id, slot); run.late.add(m.id); if (run.setup.unlockedTowers) { s.sim.unlock(m.player.towers); run.setup.unlockedTowers = [...s.state.unlocked]; } return true;
  }
  private lost(m: Member): void {
    m.link = null;
    if (this.run) { this.run.session?.detach(m.id); this.barrier(); this.changed(); this.publish(); }
    else { m.bye?.(); m.bye = patient(this.clock, 8000, () => { if (!m.link) this.remove(m); }); this.changed(); }
  }

  // ---------- messages ----------
  private receive(m: Member, lane: Lane, d: Uint8Array): void {
    const now = this.clock.now(); m.heard = now; m.quiet = 0;
    if (lane === 'fast') { if (m.fast.take(now) && this.run?.session && !(d.length <= 2048 && this.run.session.receive(m.id, d))) this.strike(m); return; }
    if (!m.rate.take(now)) return; const c = d.length <= 16384 ? readCtl(d) : null; if (!c) { this.strike(m); return; } const run = this.run;
    switch (c.m) {
      case 'pong': { const rtt = now - num(c.t, 0, now, now); m.ping = m.ping ? m.ping * 0.7 + rtt * 0.3 : rtt; break; }
      case 'profile': if (!run) { m.player = cleanProfile(c.player); this.recolor(); this.changed(); } break;
      case 'ready': if (!run) { m.ready = c.on === true; this.changed(); } break;
      case 'progress': if (run && c.run === run.id) { const p = num(c.p, 0, 1, 0); if (p - m.progress >= 0.02 || p === 1) { m.progress = p; this.changed(); } } break;
      case 'loaded': if (run && c.run === run.id) { m.progress = 1; m.loaded = true; if (!run.session) this.pendingHash.set(m.id, c.def); else if (!m.link || run.session.peers.get(m.id)?.link !== m.link) this.connect(m, run, c.def); this.changed(); } break;
      case 'refuse': this.expel(m, 'version'); break;
      case 'bye': { m.link?.close(); m.link = null; this.remove(m); break; }
      default: this.strike(m);
    }
  }
  private pendingHash = new Map<string, unknown>();
  private strike(m: Member): void { if (++m.strikes > 25) this.expel(m, 'unknown'); }
  private wave = 0;
  private sweep(): void {
    const now = this.clock.now(), run = this.run, gap = now - this.swept; this.swept = now; if (gap > 20000) this.listener.refresh?.(); // slept: the meeting point has most likely forgotten us
    for (const m of this.members) m.quiet++; if (gap > 3500) this.clock.after(500, () => this.cull()); else this.cull(); // we were frozen or busy loading: their messages are still queued behind us, read those first
    if (run) { this.save(); for (const m of this.members) { const p = run.session?.peers.get(m.id); if (p?.rtt) m.ping = p.rtt; } this.publish(); const w = run.session?.state.wave ?? 0; if (w !== this.wave) { this.wave = w; this.changed(); } }
  }
  /** Let go of lines that have been silent for too long. */
  private cull(): void {
    if (this.closed) return; const run = this.run; for (const m of [...this.members]) { if (m === this.self || !m.link) continue; if (this.silent(m, !run ? LOBBY_SILENCE : m.loaded ? RUN_SILENCE : LOADING_SILENCE)) { const l = m.link; this.lost(m); l.close(); } }
  }

  // ---------- runs ----------
  start(): void {
    if (this.run || this.waking) return;
    for (const m of this.members) if (m.link && this.silent(m, LOBBY_AWAY)) { const l = m.link; m.link = null; l.close(); } // asleep or gone: nobody waits for them, and they come in later if they wake up
    this.members = this.members.filter((x) => x === this.self || x.link); this.recolor();
    const x = this.extras(), slots = new Map<string, number>(), players: PlayerSetup[] = []; for (const m of this.members) { slots.set(m.id, players.length); players.push(this.setupFor(m)); }
    const setup: RunSetup = { seed: Math.floor(Math.random() * 0x7fffffff), mutators: [], ...x, ...(x.unlockedTowers ? { unlockedTowers: together(this.members.map((m) => m.player), x.unlockedTowers) } : {}), levelId: this.levelId, mode: this.mode, difficulty: this.difficulty, players };
    this.kickOff(setup, slots, null);
  }
  private newRun(setup: RunSetup, slots: Map<string, number>, from: Checkpoint | null): Run { this.runs = this.runs % 255 + 1; this.pendingHash.clear(); this.roster = []; this.wave = 0; this.check = from; return this.run = { id: this.runs, setup, slots, session: null, hash: 0, hostReady: false, live: false, go: [], fail: [], timer: null, late: new Set(), from }; }
  private kickOff(setup: RunSetup, slots: Map<string, number>, from: Checkpoint | null): void {
    const run = this.newRun(setup, slots, from); for (const m of this.members) { m.loaded = false; m.progress = 0; m.ready = false; }
    for (const m of this.members) if (m !== this.self) this.invite(m, run); this.changed(); this.hooks.launch(this.launch(run));
  }
  /** Open a run that is already going: the same world carries on, and friends come in as latecomers. Nothing is loaded anew here. */
  adopt(g: Going): NetHostSession {
    this.levelId = g.setup.levelId; this.difficulty = g.setup.difficulty; this.mode = g.setup.mode; const setup = structuredClone(g.setup); if (setup.unlockedTowers) setup.unlockedTowers = [...g.sim.state.unlocked];
    const h = g.sim.state.heroes[g.slot], me = this.self; me.player = { ...me.player, name: h.name || me.player.name, hero: h.hero }; me.color = h.color; me.loaded = true; me.progress = 1; h.playerId = this.selfId; h.name = me.player.name; setup.players[g.slot] = { ...this.setupFor(me), perks: setup.players[g.slot].perks };
    const run = this.newRun(setup, new Map([[this.selfId, g.slot]]), null); run.hostReady = run.live = true; const s = this.openSession(run, g.def, g.sim, g.alpha); s.paused = g.paused; s.begin(); this.changed(); return s;
  }
  /** A run that broke off when the host's page went away goes on from the beginning of its wave. Everybody who was there finds their place. */
  resume(l: Legacy): void {
    const c = l.check; this.runs = l.run; this.n = Math.max(this.n, ...l.members.map((m) => (+m.id.slice(1) || 0) + 1)); this.levelId = c.setup.levelId; this.difficulty = c.setup.difficulty; this.mode = c.setup.mode; const slots = new Map<string, number>();
    for (const x of l.members) { slots.set(x.id, x.slot); if (x.id === this.selfId) { this.self.player = x.player; this.self.color = x.color; continue; } const m = this.member(x.id, x.key, null, x.player); m.color = x.color; this.members.push(m); }
    // Building a diorama keeps a slow machine too busy to answer the door, so let the friends in first.
    const go = this.waking = (): void => { if (this.waking !== go || this.closed) return; this.waking = null; this.kickOff(structuredClone(c.setup), slots, c); }; this.clock.after(GATHER, go); this.gathered(); this.changed();
  }
  /** a run that broke off is about to go on */ private waking: (() => void) | null = null;
  private gathered(): void { const go = this.waking; if (go && this.members.every((m) => m === this.self || m.link)) this.clock.after(60, go); }
  private invite(m: Member, run: Run): void { this.tell(m, { m: 'start', run: run.id, setup: run.setup, slot: run.slots.get(m.id), late: run.late.has(m.id) }); }
  private openSession(run: Run, def: LevelDef, sim?: Sim, alpha?: number): NetHostSession {
    const s = run.session = new NetHostSession(structuredClone(run.setup), def, run.slots.get(this.selfId)!, { clock: this.clock, run: run.id, background: typeof document !== 'undefined', sim, alpha }); run.hash = defHash(def); if (run.from) s.state.heroes.forEach((_, i) => { if (![...run.slots.values()].includes(i)) s.away(i); }); s.onDispose = () => { if (this.run === run && !this.closed) this.endRun(); };
    for (const m of [...this.members]) if (m !== this.self && !m.left) { if (!run.slots.has(m.id)) { if (this.seat(m, run)) this.invite(m, run); else this.expel(m, 'started'); } else if (m.loaded && m.link) this.connect(m, run, this.pendingHash.get(m.id)); }
    this.publish(); return s;
  }
  private launch(run: Run): NetLaunch {
    const room = this, alive = (): boolean => this.run === run && !this.closed;
    return {
      setup: run.setup, slot: run.slots.get(this.selfId)!, isHost: true, late: false, get players() { return room.players; },
      createSession: (def: LevelDef) => run.session ?? this.openSession(run, def, run.from ? revive(run.from, def) : undefined),
      progress: (p) => { if (alive()) { this.self.progress = Math.max(0, Math.min(1, p)); this.changed(); } },
      ready: () => new Promise<void>((ok, no) => {
        if (!alive()) return no(new NetError('unknown', 'run is over')); run.hostReady = true; this.self.progress = 1; run.go.push(ok); run.fail.push(no);
        run.timer = this.clock.after(run.from ? 12000 : LOAD_LIMIT, () => this.lift(run)); this.changed(); this.barrier();
      }),
    };
  }
  private connect(m: Member, run: Run, hash: unknown): void {
    if (hash !== run.hash) { this.expel(m, 'version'); return; } if (!m.link || !run.session) return;
    run.session.attach(m.id, m.link, run.slots.get(m.id)!); if (run.live) this.tell(m, { m: 'go', run: run.id }); this.barrier(); this.publish();
  }
  /** Everyone who is here has loaded. In a run that broke off, friends who are still finding their way back are given a moment. */
  private barrier(): void { const r = this.run; if (r && !r.live && r.hostReady && r.session && this.members.every((m) => m === this.self || m.left || (m.link ? m.loaded : !r.from))) this.lift(r); }
  private lift(r: Run): void {
    if (r.live || this.run !== r || !r.session) return; r.live = true; r.timer?.(); r.timer = null;
    let far = 0; for (const m of this.members) { if (m.loaded) { this.tell(m, { m: 'go', run: r.id }); far = Math.max(far, m.ping); } else if (m !== this.self) { r.late.add(m.id); if (!m.link && !m.left) r.session.away(r.slots.get(m.id) ?? -1); } }
    this.clock.after(Math.min(150, far / 2), () => { if (this.run !== r) return; r.session!.begin(); for (const f of r.go) f(); r.go = []; r.fail = []; });
  }
  private publish(): void {
    const s = this.run?.session; if (!s) return; const now = this.clock.now(), a: NetPlayer[] = [];
    for (const m of this.members) { if (m.left) continue; const me = m === this.self; a.push({ id: m.id, name: m.player.name, slot: this.run!.slots.get(m.id) ?? -1, color: m.color, ping: Math.round(m.ping), link: me ? 'ok' : !m.link ? 'away' : !m.loaded ? 'loading' : now - m.heard > 1200 ? 'lagging' : 'ok', isHost: me, isSelf: me }); }
    const was = this.roster, ch = !sameRoster(was, a); if (!ch) return; this.roster = a; const w = ctl({ m: 'roster', players: rosterToWire(a) }); for (const m of this.members) m.link?.send('ctl', w);
    s.net.rtt = Math.max(0, ...a.map((p) => p.ping)); s.net.players = a; const list = notices(was, a); if (list.length) for (const n of list) s.net.fire(n); else s.net.fire();
  }
  /** Back to the lobby with everyone who is still here. */
  endRun(): void {
    const r = this.run; if (!r) return; this.run = null; r.timer?.(); for (const f of r.fail) f(new NetError('unknown', 'run is over')); r.session?.dispose();
    this.members = this.members.filter((m) => m === this.self || (m.link && !m.left)); for (const m of this.members) { m.ready = false; m.loaded = false; m.progress = 0; this.tell(m, { m: 'over', run: r.id }); } this.recolor(); this.changed(); this.hooks.over();
  }

  // ---------- going away ----------
  /** the world as it was in the last calm of this run */ private check: Checkpoint | null = null;
  private save(): void { const r = this.run, s = r?.session; if (!r?.live || !s) return; const p = s.state.phase; if (p === 'build') { this.check = capture(s.sim, r.setup); this.hooks.saved?.(this.legacy()); } else if (p !== 'wave' && this.check) { this.check = null; this.hooks.saved?.(null); } }
  /** Everything somebody needs to carry on, or null when there is nothing to carry on. */
  private legacy(): Legacy | null {
    const r = this.run, check = this.check; if (!r?.session || !check) return null; const n = check.state.heroes.length;
    return { code: this.code, run: r.id, check: { setup: { ...check.setup, players: r.setup.players.slice(0, n) }, state: check.state, more: check.more }, members: this.members.filter((m) => !m.left && (r.slots.get(m.id) ?? 9) < n).map((m) => ({ id: m.id, key: m === this.self ? this.o.key ?? '' : m.key, slot: r.slots.get(m.id)!, player: m.player, color: m.color })) };
  }
  /** The host has to go, the others want to play on: hand the room to whoever has been here longest. Returns their name, or null when nobody can take it. Close the room afterwards. */
  bequeath(): string | null {
    this.save(); const l = this.legacy(), heir = l && this.members.find((m) => m !== this.self && m.link?.open && m.loaded && !m.left && l.members.some((x) => x.id === m.id)); if (!l || !heir) return null;
    l.members = l.members.filter((m) => m.id !== this.selfId); this.tell(heir, { m: 'heir', legacy: l }); for (const m of this.members) if (m !== heir) this.tell(m, { m: 'moved', to: heir.player.name }); this.handed = true; return heir.player.name;
  }
  private handed = false;
  close(): void {
    if (this.closed) return; this.closed = true; for (const t of this.timers) t(); const w = this.handed ? null : ctl({ m: 'bye', why: 'host-left' });
    for (const m of this.members) { m.bye?.(); if (m.link) { if (w) m.link.send('ctl', w); const l = m.link; m.link = null; l.close(); } }
    const r = this.run; this.run = null; r?.timer?.(); if (r) for (const f of r.fail) f(new NetError('unknown', 'closed')); r?.session?.dispose(); this.listener?.close();
  }
}
