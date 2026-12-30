/** The host's end of a room: who is here, who may come in, and what happens to them. */
import type { LevelDef } from '@/levels/types';
import type { Difficulty, GameMode, LevelId, PlayerSetup, RunSetup } from '@/sim/types';
import { every, patient, type Clock } from './clock';
import { NetError, type LobbyError } from './errors';
import { NetHostSession } from './host';
import { uniqueName, type CleanProfile } from './names';
import { MAX_PLAYERS, SIGNATURE, ctl, defHash, difficulty, int, level, mode, num, profiles, readCtl, text, type Dict } from './protocol';
import { infoToWire, notices, rosterToWire, sameRoster, type NetLaunch, type RoomHooks, type RoomInfo, type RoomPlayer } from './room';
import { Bucket, type Lane, type Link, type Listener, type Transport } from './transport';
import type { NetPlayer } from './view';

interface Member {
  id: string; key: string; link: Link | null; players: CleanProfile[]; colors: number[]; ready: boolean; ping: number; heard: number; loaded: boolean; progress: number; left: boolean;
  rate: Bucket; fast: Bucket; strikes: number; bye: (() => void) | null;
}
interface Run { id: number; setup: RunSetup; slots: Map<string, number[]>; session: NetHostSession | null; hash: number; hostReady: boolean; live: boolean; go: (() => void)[]; fail: ((e: NetError) => void)[]; timer: (() => void) | null; late: Set<string> }
const LOBBY_SILENCE = 45000, RUN_SILENCE = 10000, LOADING_SILENCE = 150000, LOAD_LIMIT = 45000;

export class HostRoom {
  readonly selfId = 'p0'; levelId: LevelId = 'cove'; difficulty: Difficulty = 'proper'; mode: GameMode = 'campaign';
  /** extra RunSetup fields from the app at start time: seed, mutators, unlocked towers */
  extras: () => Partial<RunSetup> = () => ({});
  private members: Member[]; private listener!: Listener; private n = 1; private run: Run | null = null; private runs = 0; private banned = new Set<string>(); private visitors = 0; private timers: (() => void)[] = []; private roster: NetPlayer[] = []; private closed = false; private swept = 0;
  constructor(private readonly clock: Clock, private readonly hooks: RoomHooks, players: CleanProfile[]) {
    this.members = [this.member(this.selfId, '', null, players)]; this.recolor();
  }
  private member(id: string, key: string, link: Link | null, players: CleanProfile[]): Member { const now = this.clock.now(); return { id, key, link, players, colors: players.map(() => -1), ready: false, ping: 0, heard: now, loaded: false, progress: 0, left: false, rate: new Bucket(20, 60, now), fast: new Bucket(120, 240, now), strikes: 0, bye: null }; }
  async open(t: Transport): Promise<string> {
    this.listener = await t.listen(); if (this.closed) { this.listener.close(); throw new NetError('unknown', 'cancelled'); }
    this.listener.onLink = (l) => this.greet(l); this.listener.onReachable = () => { if (!this.closed) this.hooks.changed(); }; let k = 0; this.swept = this.clock.now();
    this.timers.push(every(this.clock, 1000, () => { this.sweep(); if (++k % 2 === 0) { for (const m of this.members) this.tell(m, { m: 'ping', t: Math.floor(this.clock.now()) }); if (!this.run) this.changed(); } }));
    return this.listener.code;
  }
  get code(): string { return this.listener?.code ?? ''; }
  get reachable(): boolean { return this.listener?.reachable ?? false; }
  get info(): RoomInfo { return { code: this.code, levelId: this.levelId, difficulty: this.difficulty, mode: this.mode, running: this.run !== null, players: this.players }; }
  get players(): RoomPlayer[] {
    return this.members.filter((m) => !m.left).flatMap((m) => m.players.map((p, i): RoomPlayer => ({ id: i ? `${m.id}.${i}` : m.id, member: m.id, name: p.name, hero: p.hero, color: m.colors[i], ready: m.id === this.selfId || (m.ready && !!m.link), isHost: m.id === this.selfId, ping: Math.round(m.ping), progress: m.progress, away: m.id !== this.selfId && !m.link })));
  }
  private get self(): Member { return this.members[0]; }
  private tell(m: Member, d: Record<string, unknown>): void { m.link?.send('ctl', ctl(d)); }
  private changed(): void { const w = ctl({ m: 'lobby', info: infoToWire(this.info) }); for (const m of this.members) m.link?.send('ctl', w); this.hooks.changed(); }

  // ---------- host's own controls ----------
  setPlayers(ps: CleanProfile[]): void { const others = this.members.slice(1).filter((m) => !m.left).reduce((n, m) => n + m.players.length, 0); this.self.players = ps.slice(0, Math.max(1, MAX_PLAYERS - others)); this.recolor(); this.changed(); }
  setLevel(l: LevelId, d: Difficulty, m: GameMode): void { this.levelId = level(l); this.difficulty = difficulty(d); this.mode = mode(m); if (!this.run) for (const x of this.members) x.ready = false; this.changed(); }
  kick(id: string): void { const m = this.members.find((x) => x.id === id.split('.')[0]); if (!m || m === this.self) return; if (m.key) this.banned.add(m.key); this.expel(m, 'kicked'); }
  private expel(m: Member, why: LobbyError): void { this.tell(m, { m: 'bye', why }); m.link?.close(); m.link = null; this.remove(m); }
  private remove(m: Member): void {
    m.bye?.(); m.bye = null; const s = this.run?.session;
    if (this.run) { m.left = true; m.link = null; s?.detach(m.id, true); this.barrier(); } else { this.members = this.members.filter((x) => x !== m); this.recolor(); }
    this.changed(); this.publish();
  }
  /** Names and colours must be unique; earlier arrivals keep theirs. */
  private recolor(): void {
    const names: string[] = [], used = new Set<number>();
    for (const m of this.members) { if (m.left) continue; m.colors.length = m.players.length; m.players = m.players.map((p) => { const name = uniqueName(p.name, names); names.push(name); return { ...p, name }; }); m.colors = m.players.map((p, i) => { const was = m.colors[i] ?? -1; let c = [p.color, was, 0, 1, 2, 3].find((x) => x >= 0 && !used.has(x)) ?? 0; used.add(c); return c; }); }
  }

  // ---------- arrivals ----------
  private greet(link: Link): void {
    if (this.visitors >= 8) { link.close(); return; } this.visitors++; let m: Member | null = null; let first = true;
    const done = (): void => { if (first) { first = false; this.visitors--; stop(); } }; const stop = patient(this.clock, 30000, () => { if (first) { done(); link.close(); } });
    link.onClose = () => { done(); if (m && m.link === link) this.lost(m); };
    link.onMessage = (lane, d) => {
      if (m) { if (m.link === link) this.receive(m, lane, d); return; }
      if (lane !== 'ctl' || !first || d.length > 16384) return; const h = readCtl(d); if (!h) return; if (h.m !== 'hello') return; done();
      const why = this.admit(link, h); if (typeof why === 'string') { link.send('ctl', ctl({ m: 'bye', why })); link.close(); } else m = why;
    };
  }
  private admit(link: Link, h: Dict): Member | LobbyError {
    if (h.sig !== SIGNATURE) return 'version';
    const key = text(h.key, 64), ps = profiles(h.players); if (key.length < 8) return 'unknown'; if (this.banned.has(key)) return 'kicked';
    const now = this.clock.now(), run = this.run; let m = this.members.find((x) => x !== this.self && x.key === key);
    const taken = this.members.filter((x) => x !== m && !x.left).reduce((n, x) => n + x.players.length, 0);
    if (m) { // the same page or the same player again: replace the old connection
      m.bye?.(); m.bye = null; const old = m.link; m.link = null; old?.close(); m.link = link; m.heard = now; m.left = false; m.rate = new Bucket(20, 60, now); m.fast = new Bucket(120, 240, now); m.strikes = 0;
      if (!run) { m.players = ps.slice(0, MAX_PLAYERS - taken); if (!m.players.length) return 'full'; }
    } else {
      if (taken + ps.length > MAX_PLAYERS) return run ? 'started' : 'full';
      m = this.member('p' + this.n++, key, link, ps);
      if (run) { // a newcomer in the middle of a run
        if (!run.session) return 'started'; const probe = this.members; this.members = [...probe, m]; this.recolor(); const s = run.session.addPlayers(this.setupFor(m)); if (!s) { this.members = probe; this.recolor(); return 'started'; }
        run.slots.set(m.id, s); run.setup = { ...run.setup, players: [...run.setup.players, ...this.setupFor(m)] }; run.late.add(m.id);
      } else this.members.push(m);
    }
    this.recolor(); this.tell(m, { m: 'welcome', id: m.id, info: infoToWire(this.info) });
    if (run && run.slots.has(m.id)) { const same = int(h.resume, 1, 255, 0) === run.id && m.loaded; if (same) { run.session?.attach(m.id, link, run.slots.get(m.id)!, true); if (run.live) this.tell(m, { m: 'go', run: run.id }); } else { m.loaded = false; m.progress = 0; run.late.add(m.id); this.invite(m, run); } }
    this.changed(); this.publish(); return m;
  }
  private setupFor(m: Member): PlayerSetup[] { return m.players.map((p, i) => ({ playerId: i ? `${m.id}.${i}` : m.id, name: p.name, hero: p.hero, color: m.colors[i], perks: p.perks })); }
  private lost(m: Member): void {
    m.link = null;
    if (this.run) { this.run.session?.detach(m.id); this.barrier(); this.changed(); this.publish(); }
    else { m.bye?.(); m.bye = patient(this.clock, 8000, () => { if (!m.link) this.remove(m); }); this.changed(); }
  }

  // ---------- messages ----------
  private receive(m: Member, lane: Lane, d: Uint8Array): void {
    const now = this.clock.now(); m.heard = now;
    if (lane === 'fast') { if (m.fast.take(now) && this.run?.session && !(d.length <= 2048 && this.run.session.receive(m.id, d))) this.strike(m); return; }
    if (!m.rate.take(now)) return; const c = d.length <= 16384 ? readCtl(d) : null; if (!c) { this.strike(m); return; } const run = this.run;
    switch (c.m) {
      case 'pong': { const rtt = now - num(c.t, 0, now, now); m.ping = m.ping ? m.ping * 0.7 + rtt * 0.3 : rtt; break; }
      case 'profile': if (!run) { const taken = this.members.filter((x) => x !== m && !x.left).reduce((n, x) => n + x.players.length, 0); m.players = profiles(c.players).slice(0, Math.max(1, MAX_PLAYERS - taken)); this.recolor(); this.changed(); } break;
      case 'ready': if (!run) { m.ready = c.on === true; this.changed(); } break;
      case 'progress': if (run && c.run === run.id) { const p = num(c.p, 0, 1, 0); if (p - m.progress >= 0.02 || p === 1) { m.progress = p; this.changed(); } } break;
      case 'loaded': if (run && c.run === run.id) { m.progress = 1; m.loaded = true; if (!run.session) this.pendingHash.set(m.id, c.def); else if (!m.link || run.session.peers.get(m.id)?.link !== m.link) this.seat(m, run, c.def); this.changed(); } break;
      case 'refuse': this.expel(m, 'version'); break;
      case 'bye': { m.link?.close(); m.link = null; this.remove(m); break; }
      default: this.strike(m);
    }
  }
  private pendingHash = new Map<string, unknown>();
  private strike(m: Member): void { if (++m.strikes > 25) this.expel(m, 'unknown'); }
  private sweep(): void {
    const now = this.clock.now(), run = this.run, stalled = now - this.swept > 3500; this.swept = now;
    if (stalled) { for (const m of this.members) m.heard = now; return; } // we were frozen or busy loading: their messages are still queued behind us
    for (const m of [...this.members]) { if (m === this.self || !m.link) continue; if (now - m.heard > (!run ? LOBBY_SILENCE : m.loaded ? RUN_SILENCE : LOADING_SILENCE)) { const l = m.link; this.lost(m); l.close(); } }
    if (run) { for (const m of this.members) { const p = run.session?.peers.get(m.id); if (p?.rtt) m.ping = p.rtt; } this.publish(); }
  }

  // ---------- runs ----------
  start(): void {
    if (this.run) return; for (const m of this.members.filter((x) => x !== this.self && !x.link)) this.members = this.members.filter((x) => x !== m); this.recolor(); this.pendingHash.clear();
    const x = this.extras(), slots = new Map<string, number[]>(), players: PlayerSetup[] = [];
    for (const m of this.members) { slots.set(m.id, m.players.map((_, i) => players.length + i)); players.push(...this.setupFor(m)); m.loaded = false; m.progress = 0; m.ready = false; }
    const setup: RunSetup = { seed: Math.floor(Math.random() * 0x7fffffff), mutators: [], ...x, levelId: this.levelId, mode: this.mode, difficulty: this.difficulty, players };
    this.runs = this.runs % 255 + 1; const run: Run = this.run = { id: this.runs, setup, slots, session: null, hash: 0, hostReady: false, live: false, go: [], fail: [], timer: null, late: new Set() };
    this.roster = []; for (const m of this.members) if (m !== this.self) this.invite(m, run); this.changed(); this.hooks.launch(this.launch(run));
  }
  private invite(m: Member, run: Run): void { this.tell(m, { m: 'start', run: run.id, setup: run.setup, slots: run.slots.get(m.id), late: run.late.has(m.id) }); }
  private launch(run: Run): NetLaunch {
    const room = this, alive = (): boolean => this.run === run && !this.closed;
    return {
      setup: run.setup, localSlots: run.slots.get(this.selfId)!, isHost: true, late: false, get players() { return room.players; },
      createSession: (def: LevelDef) => {
        if (run.session) return run.session; const s = run.session = new NetHostSession(structuredClone(run.setup), def, run.slots.get(this.selfId)!, { clock: this.clock, run: run.id, background: typeof document !== 'undefined' }); run.hash = defHash(def); s.onDispose = () => { if (this.run === run && !this.closed) this.endRun(); };
        for (const m of this.members) if (m.loaded && m.link && m !== this.self) this.seat(m, run, this.pendingHash.get(m.id)); this.publish(); return s;
      },
      progress: (p) => { if (alive()) { this.self.progress = Math.max(0, Math.min(1, p)); this.changed(); } },
      ready: () => new Promise<void>((ok, no) => {
        if (!alive()) return no(new NetError('unknown', 'run is over')); run.hostReady = true; this.self.progress = 1; run.go.push(ok); run.fail.push(no);
        run.timer = this.clock.after(LOAD_LIMIT, () => this.lift(run)); this.changed(); this.barrier();
      }),
    };
  }
  private seat(m: Member, run: Run, hash: unknown): void {
    if (hash !== run.hash) { this.expel(m, 'version'); return; } if (!m.link || !run.session) return;
    run.session.attach(m.id, m.link, run.slots.get(m.id)!); if (run.live) this.tell(m, { m: 'go', run: run.id }); this.barrier(); this.publish();
  }
  private barrier(): void { const r = this.run; if (r && !r.live && r.hostReady && r.session && this.members.every((m) => m === this.self || !m.link || m.loaded)) this.lift(r); }
  private lift(r: Run): void {
    if (r.live || this.run !== r || !r.session) return; r.live = true; r.timer?.(); r.timer = null;
    let far = 0; for (const m of this.members) { if (m.loaded) { this.tell(m, { m: 'go', run: r.id }); far = Math.max(far, m.ping); } }
    this.clock.after(Math.min(150, far / 2), () => { if (this.run !== r) return; r.session!.begin(); for (const f of r.go) f(); r.go = []; r.fail = []; });
  }
  private publish(): void {
    const s = this.run?.session; if (!s) return; const now = this.clock.now(), a: NetPlayer[] = [];
    for (const m of this.members) { if (m.left) continue; const slots = this.run!.slots.get(m.id) ?? [], me = m === this.self; a.push({ id: m.id, name: m.players.map((p) => p.name).join(' & '), slots, color: m.colors[0], ping: Math.round(m.ping), link: me ? 'ok' : !m.link ? 'away' : !m.loaded ? 'loading' : now - m.heard > 1200 ? 'lagging' : 'ok', isHost: me, isSelf: me }); }
    const was = this.roster, ch = !sameRoster(was, a); if (!ch) return; this.roster = a; const w = ctl({ m: 'roster', players: rosterToWire(a) }); for (const m of this.members) m.link?.send('ctl', w);
    s.net.rtt = Math.max(0, ...a.map((p) => p.ping)); s.net.players = a; const list = notices(was, a); if (list.length) for (const n of list) s.net.fire(n); else s.net.fire();
  }
  /** Back to the lobby with everyone who is still here. */
  endRun(): void {
    const r = this.run; if (!r) return; this.run = null; r.timer?.(); for (const f of r.fail) f(new NetError('unknown', 'run is over')); r.session?.dispose();
    this.members = this.members.filter((m) => m === this.self || (m.link && !m.left)); for (const m of this.members) { m.ready = false; m.loaded = false; m.progress = 0; this.tell(m, { m: 'over', run: r.id }); } this.recolor(); this.changed(); this.hooks.over();
  }
  close(): void {
    if (this.closed) return; this.closed = true; for (const t of this.timers) t(); const w = ctl({ m: 'bye', why: 'host-left' });
    for (const m of this.members) { m.bye?.(); if (m.link) { m.link.send('ctl', w); const l = m.link; m.link = null; l.close(); } }
    const r = this.run; this.run = null; r?.timer?.(); if (r) for (const f of r.fail) f(new NetError('unknown', 'closed')); r?.session?.dispose(); this.listener?.close();
  }
}
