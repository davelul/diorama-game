/** A guest's end of a room. Holds on through broken connections and page-long silences until the host is clearly gone. */
import { RELEASE, type Release } from '@/game/release';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import type { StageDef } from '@/swarm/stages/types';
import { every, patient, type Clock } from './clock';
import { NetError, netAdvice, netErrorText, type LobbyError } from './errors';
import type { AnySetup, Games, GuestSide, RoomGame } from './game';
import { cleanProfile, type CleanProfile } from './names';
import { ctl, int, readCtl, text, type Dict } from './protocol';
import { signature, type Legacy } from './room-host';
import { FIRST_CHOICE, infoFromWire, notices, rosterFromWire, sameRoster, type Launch, type NetLaunch, type NightLaunch, type RoomHooks, type RoomInfo } from './room';
import type { Lane, Link, Transport } from './transport';

const HELLO_LIMIT = 10000, RUN_SILENCE = 6000, LOBBY_SILENCE = 20000, LOADING_SILENCE = 60000, GIVE_UP_RUN = 45000, GIVE_UP_LOADING = 90000, GIVE_UP_LOBBY = 25000, GIVE_UP_BUSY = 150000;
const GREETING_CUT = 'closed during hello';
interface Run { id: number; place: string; slot: number; session: GuestSide | null; hash: number; live: boolean; loaded: boolean; go: (() => void)[]; fail: ((e: NetError) => void)[] }

export class GuestRoom {
  selfId = ''; info: RoomInfo; /** set once the room is lost for good */ error: LobbyError | null = null; /** what helps */ advice: L | undefined;
  /** the host has to go and leaves the room to us */ onHeir: (l: Legacy, from: string) => void = () => {};
  /** the room has moved to another player's machine; we follow by ourselves */ onMoved: (from: string, to: string) => void = () => {};
  private link: Link | null = null; private run: Run | null = null; private heard = 0; private closed = false; private stop: (() => void)[] = []; private retrying = false; private welcome: ((e?: NetError) => void) | null = null;
  constructor(private readonly clock: Clock, private readonly hooks: RoomHooks, private readonly games: Games, private readonly transport: Transport, readonly code: string, private readonly key: string, private player: CleanProfile, private readonly o: { release?: Release } = {}) {
    this.info = { code, ...FIRST_CHOICE, players: [], running: false, wave: 0, waves: 0 };
  }
  /**
   * `known`: this tab was in the room moments ago, so it exists; the host may just be between two broker connections.
   * `linked`: we came through a friend's link, so there is no typing error either; the friend's phone may still be showing the chat, with the game asleep behind it.
   */
  async open(known = false, linked = false): Promise<void> {
    const t0 = this.clock.now(); let froze = false, beat = t0; const pulse = every(this.clock, 500, () => { const n = this.clock.now(); if (n - beat > 5000) froze = true; beat = n; });
    try { for (let i = 0; ; i++) { froze = false; try { await this.dial(); break; } catch (e) {
      const c = e instanceof NetError ? e.code : 'unknown', cut = e instanceof NetError && e.detail === GREETING_CUT;
      froze ||= this.clock.now() - beat > 5000; // a page that froze in the middle of the handshake has let the other end's patience run out: not the network's fault
      const hiccup = i < 2 && (c === 'network' ? froze || cut || this.clock.now() - t0 < 5000 : c === 'timeout' && froze); // a broker that says no at once deserves a second try, and so does a greeting that broke off
      const again = known ? i < 3 && (c === 'not-found' || c === 'network' || c === 'timeout') : linked && c === 'not-found' && this.clock.now() - t0 < 25000;
      if (!hiccup && !again) throw e; if (this.closed || this.error) throw e; await new Promise<void>((ok) => { this.clock.after(Math.min(3000, 1000 + i * 1000), ok); }); if (this.closed) throw new NetError('unknown', 'cancelled');
    } } } finally { pulse(); }
    this.stop.push(every(this.clock, 1000, () => this.watch()));
  }
  /** Connect and introduce ourselves. */
  private async dial(): Promise<void> {
    const link = await this.transport.connect(this.code); if (this.closed) { link.close(); throw new NetError('unknown', 'cancelled'); }
    this.link = link; this.heard = this.clock.now(); link.onMessage = (lane, d) => { if (this.link === link) this.receive(lane, d); }; link.onClose = () => { if (this.link === link) this.lost(); };
    await new Promise<void>((ok, no) => {
      const t = patient(this.clock, HELLO_LIMIT, () => { this.welcome = null; if (this.link === link) this.link = null; link.close(); no(new NetError('timeout', 'no welcome')); });
      this.welcome = (e) => { t(); this.welcome = null; if (e) no(e); else ok(); };
      link.send('ctl', ctl({ m: 'hello', sig: signature(this.games), rules: this.release.rules, build: this.release.build, key: this.key, player: this.player, resume: this.run?.session && this.run.loaded ? this.run.id : 0, run: this.run?.id ?? 0 }));
    });
  }
  private get release(): Release { return this.o.release ?? RELEASE; }
  private tell(d: Record<string, unknown>): void { this.link?.send('ctl', ctl(d)); }
  setPlayer(p: CleanProfile): void { this.player = p; this.tell({ m: 'profile', player: p }); }
  setReady(on: boolean): void { this.tell({ m: 'ready', on }); }

  private receive(lane: Lane, d: Uint8Array): void {
    this.heard = this.clock.now(); const c = d.length <= 65536 && d[0] === 1 ? readCtl(d) : null; if (!c) { this.run?.session?.receive(d); return; } if (lane !== 'ctl') return;
    switch (c.m) {
      case 'ping': this.tell({ m: 'pong', t: c.t }); break;
      case 'welcome': this.selfId = text(c.id, 24); this.info = infoFromWire(c.info); if (this.run?.session && this.link) this.run.session.setLink(this.link); this.welcome?.(); this.hooks.changed(); break;
      case 'lobby': this.info = infoFromWire(c.info); this.hooks.changed(); break;
      case 'card?': { const p = this.hooks.card?.(); if (p) this.player = p; this.tell({ m: 'profile', player: this.player }); break; }
      case 'start': this.begin(c); break;
      case 'go': if (this.run && c.run === this.run.id) { this.run.live = true; for (const f of this.run.go) f(); this.run.go = []; this.run.fail = []; } break;
      case 'over': if (this.run && c.run === this.run.id) { this.finish(new NetError('unknown', 'run is over')); this.hooks.over(); } break;
      case 'roster': { const s = this.run?.session; if (!s) { this.roster = c.players; break; } this.applyRoster(c.players); break; }
      case 'bye': { const w = text(c.why, 20) as LobbyError, theirs = text(c.build, 40); this.fail(w in netErrorText ? w : 'unknown', w === 'version' ? (theirs && theirs < this.release.build ? netAdvice.theyOld : netAdvice.guestOld) : undefined); break; }
      case 'heir': { const l = legacy(c.legacy, this.code, this.games); if (l) this.onHeir(l, this.hostName); break; }
      case 'moved': this.moving = this.clock.now(); this.onMoved(this.hostName, text(c.to, 40)); break;
    }
  }
  private get hostName(): string { return this.info.players.find((p) => p.isHost)?.name ?? ''; }
  /** when we were told that the room is moving to another machine */ private moving = -1e9;
  private roster: unknown = null;
  private applyRoster(v: unknown): void { const s = this.run?.session; if (!s) return; const a = rosterFromWire(v, this.selfId), was = s.net.players; if (sameRoster(was, a)) return; s.net.players = a; const l = notices(was, a); if (l.length) for (const n of l) s.net.fire(n); else s.net.fire(); }
  private begin(c: Dict): void {
    const game: RoomGame | undefined = this.games[c.game === 'swarm' ? 'swarm' : 'guard'], setup = game?.readSetup(c.setup), id = int(c.run, 1, 255, 0), slot = int(c.slot, 0, 3, -1); if (!game || !setup || !id || slot < 0 || slot >= setup.players.length) { this.fail('version'); return; }
    // the line broke while we were loading, and the host invites us again: carry on, or a slow machine would start over forever
    const place = game.place(setup), was = this.run; if (was && was.id === id && !was.live && was.place === place && was.slot === slot) { if (was.loaded) this.tell({ m: 'loaded', run: id, def: was.hash }); return; }
    this.finish(new NetError('unknown', 'superseded')); const run: Run = this.run = { id, place, slot, session: null, hash: 0, live: false, loaded: false, go: [], fail: [] }, room = this; let sent = 0;
    const l: Launch<AnySetup, LevelDef | StageDef, GuestSide> = {
      setup, slot, isHost: false, late: c.late === true, get players() { return room.info.players; },
      createSession: (def) => { if (run.session) return run.session; if (game.placeOf(def) !== place) throw new NetError('version', 'wrong level'); run.hash = game.hash(def); const s = run.session = game.guest(setup, def, slot, { clock: this.clock, run: id }); if (this.link) s.setLink(this.link); if (this.roster) this.applyRoster(this.roster); return s; },
      progress: (p) => { if (this.run === run && (p - sent >= 0.03 || p >= 1)) { sent = p; this.tell({ m: 'progress', run: id, p: Math.max(0, Math.min(1, p)) }); } },
      ready: () => new Promise<void>((ok, no) => { if (this.run !== run || this.closed) return no(new NetError(this.error ?? 'unknown')); run.loaded = true; run.go.push(ok); run.fail.push(no); this.tell({ m: 'loaded', run: id, def: run.hash }); if (run.live) { ok(); run.go = []; run.fail = []; } }),
    };
    this.hooks.launch(l as unknown as NetLaunch | NightLaunch, game.id);
  }
  private finish(e: NetError): void { const r = this.run; if (!r) return; this.run = null; this.roster = null; const f = r.fail; r.fail = []; r.go = []; for (const x of f) x(e); r.session?.end(e.detail ? undefined : e.code); }

  // ---------- holding on ----------
  private lost(): void { this.link = null; this.run?.session?.setLink(null); if (this.welcome) { this.welcome(new NetError('network', GREETING_CUT)); return; } if (!this.closed && !this.error) void this.retry(); }
  private watched = 0; private wake: (() => void) | null = null;
  /** The network is back, or the page is in view again after a while: do not wait for our turn. */
  nudge(): void { this.wake?.(); if (this.link && this.clock.now() - this.heard > 3000 && this.run?.live) { const l = this.link; this.lost(); l.close(); } }
  private watch(): void {
    const now = this.clock.now(), stalled = now - this.watched > 3500; this.watched = now; if (stalled) { this.heard = now; return; } // we were frozen or busy loading ourselves
    if (this.link && !this.welcome && this.clock.now() - this.heard > (!this.run ? LOBBY_SILENCE : this.run.live ? RUN_SILENCE : LOADING_SILENCE)) { const l = this.link; this.lost(); l.close(); }
  }
  private async retry(): Promise<void> {
    if (this.retrying) return; this.retrying = true; let t0 = this.clock.now(), mark = t0, wait = 300, missing = 0; this.hooks.changed();
    // time slept through does not count: a phone that wakes up after an hour, without Wi-Fi for the first seconds, has not tried for an hour
    const awake = (most: number): void => { const n = this.clock.now(); if (n - mark > most) t0 += n - mark - most; mark = n; };
    while (!this.closed && !this.error && !this.link) {
      await new Promise<void>((ok) => { const stop = this.clock.after(wait, ok); this.wake = () => { stop(); wait = 300; ok(); }; }); this.wake = null; awake(6000); wait = Math.min(5000, wait * 2); if (this.closed || this.error) break;
      try { await this.dial(); break; }
      catch (e) {
        awake(30000); const c = e instanceof NetError ? e.code : 'unknown'; if (this.error || this.closed) break; missing = c === 'not-found' ? missing + 1 : 0; if (missing) wait = Math.min(wait, 2000); const spent = this.clock.now() - t0, still = this.clock.now() - this.moving < 60000;
        if (c === 'version' || c === 'kicked' || c === 'full' || c === 'started') { this.fail(c, e instanceof NetError ? e.advice : undefined); break; }
        // the host may have reloaded the page by mistake and will be back with the room in a moment; then the door is open for a few seconds only, so knock often
        // 'timeout': the meeting point still knows the host, who does not come to the door: busy building the diorama, most likely
        if (!still && ((missing >= 3 && spent > (this.run?.live ? 40000 : 20000)) || spent > (c === 'timeout' && this.run ? GIVE_UP_BUSY : !this.run ? GIVE_UP_LOBBY : this.run.live ? GIVE_UP_RUN : GIVE_UP_LOADING))) { this.fail('host-left', this.run && c === 'timeout' && e instanceof NetError ? e.advice : undefined); break; }
      }
    }
    this.retrying = false; if (!this.closed && !this.error) { if (this.run?.loaded && !this.run.live) this.tell({ m: 'loaded', run: this.run.id, def: this.run.hash }); this.hooks.changed(); }
  }
  get reconnecting(): boolean { return this.retrying; }
  /** the room is lost */ give(): void { this.fail('host-left'); }
  private fail(why: LobbyError, advice?: L): void {
    if (this.error || this.closed) return; this.error = why; this.advice = advice; const l = this.link; this.link = null; if (this.welcome) this.welcome(new NetError(why, '', advice)); l?.close(); this.finish(new NetError(why)); for (const s of this.stop) s(); this.hooks.changed();
  }
  close(): void { if (this.closed) return; this.closed = true; for (const s of this.stop) s(); this.tell({ m: 'bye' }); const l = this.link; this.link = null; l?.close(); this.finish(new NetError('unknown', 'left')); }
}
/** What the departing host hands over, checked. */
export function legacy(v: unknown, code: string, games: Games): Legacy | null {
  const d = (typeof v === 'object' && v !== null ? v : {}) as Dict, game = d.game === 'swarm' ? 'swarm' as const : 'guard' as const, check = games[game]?.readCheck(d.check) ?? null, run = int(d.run, 1, 255, 0); if (!check || !run || !Array.isArray(d.members)) return null; const n = check.setup.players.length;
  const members = d.members.slice(0, 8).map((x) => { const m = (x ?? {}) as Dict, player = cleanProfile(m.player); return { id: text(m.id, 24), key: text(m.key, 64), slot: int(m.slot, 0, n - 1, -1), player, color: int(m.color, 0, 3, 0) }; }).filter((m) => /^p\d{1,4}$/.test(m.id) && m.slot >= 0);
  return members.length ? { code, run, game, check, members } : null;
}
