/** A guest's end of a room. Holds on through broken connections and page-long silences until the host is clearly gone. */
import type { LevelDef } from '@/levels/types';
import { NetClientSession } from './client';
import { every, patient, type Clock } from './clock';
import { NetError, netErrorText, type LobbyError } from './errors';
import type { CleanProfile } from './names';
import { SIGNATURE, ctl, defHash, int, readCtl, runSetup, text, type Dict } from './protocol';
import { infoFromWire, notices, rosterFromWire, sameRoster, type NetLaunch, type RoomHooks, type RoomInfo } from './room';
import type { Lane, Link, Transport } from './transport';

const HELLO_LIMIT = 10000, RUN_SILENCE = 6000, LOBBY_SILENCE = 20000, LOADING_SILENCE = 60000, GIVE_UP_RUN = 45000, GIVE_UP_LOADING = 90000, GIVE_UP_LOBBY = 25000;
const GREETING_CUT = 'closed during hello';
interface Run { id: number; level: string; slots: string; session: NetClientSession | null; hash: number; live: boolean; loaded: boolean; go: (() => void)[]; fail: ((e: NetError) => void)[] }

export class GuestRoom {
  selfId = ''; info: RoomInfo; /** set once the room is lost for good */ error: LobbyError | null = null;
  private link: Link | null = null; private run: Run | null = null; private heard = 0; private closed = false; private stop: (() => void)[] = []; private retrying = false; private welcome: ((e?: NetError) => void) | null = null;
  constructor(private readonly clock: Clock, private readonly hooks: RoomHooks, private readonly transport: Transport, readonly code: string, private readonly key: string, private players: CleanProfile[]) {
    this.info = { code, players: [], levelId: 'cove', difficulty: 'proper', mode: 'campaign', running: false };
  }
  /** `known`: this tab was in the room moments ago, so it exists; the host may just be between two broker connections. */
  async open(known = false): Promise<void> {
    const t0 = this.clock.now(); let froze = false, beat = t0; const pulse = every(this.clock, 500, () => { const n = this.clock.now(); if (n - beat > 5000) froze = true; beat = n; });
    try { for (let i = 0; ; i++) { froze = false; try { await this.dial(); break; } catch (e) {
      const c = e instanceof NetError ? e.code : 'unknown', cut = e instanceof NetError && e.detail === GREETING_CUT;
      froze ||= this.clock.now() - beat > 5000; // a page that froze in the middle of the handshake has let the other end's patience run out: not the network's fault
      const hiccup = i < 2 && (c === 'network' ? froze || cut || this.clock.now() - t0 < 5000 : c === 'timeout' && froze); // a broker that says no at once deserves a second try, and so does a greeting that broke off
      if (!hiccup && (!known || i >= 3 || (c !== 'not-found' && c !== 'network' && c !== 'timeout'))) throw e; if (this.closed || this.error) throw e; await new Promise<void>((ok) => { this.clock.after(1000 + i * 1000, ok); }); if (this.closed) throw new NetError('unknown', 'cancelled');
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
      link.send('ctl', ctl({ m: 'hello', sig: SIGNATURE, key: this.key, players: this.players, resume: this.run?.session && this.run.loaded ? this.run.id : 0 }));
    });
  }
  private tell(d: Record<string, unknown>): void { this.link?.send('ctl', ctl(d)); }
  setPlayers(p: CleanProfile[]): void { this.players = p; this.tell({ m: 'profile', players: p }); }
  setReady(on: boolean): void { this.tell({ m: 'ready', on }); }

  private receive(lane: Lane, d: Uint8Array): void {
    this.heard = this.clock.now(); const c = d.length <= 65536 && d[0] === 1 ? readCtl(d) : null; if (!c) { this.run?.session?.receive(d); return; } if (lane !== 'ctl') return;
    switch (c.m) {
      case 'ping': this.tell({ m: 'pong', t: c.t }); break;
      case 'welcome': this.selfId = text(c.id, 24); this.info = infoFromWire(c.info); if (this.run?.session && this.link) this.run.session.setLink(this.link); this.welcome?.(); this.hooks.changed(); break;
      case 'lobby': this.info = infoFromWire(c.info); this.hooks.changed(); break;
      case 'start': this.begin(c); break;
      case 'go': if (this.run && c.run === this.run.id) { this.run.live = true; for (const f of this.run.go) f(); this.run.go = []; this.run.fail = []; } break;
      case 'over': if (this.run && c.run === this.run.id) { this.finish(new NetError('unknown', 'run is over')); this.hooks.over(); } break;
      case 'roster': { const s = this.run?.session; if (!s) { this.roster = c.players; break; } this.applyRoster(c.players); break; }
      case 'bye': { const w = text(c.why, 20) as LobbyError; this.fail(w in netErrorText ? w : 'unknown'); break; }
    }
  }
  private roster: unknown = null;
  private applyRoster(v: unknown): void { const s = this.run?.session; if (!s) return; const a = rosterFromWire(v, this.selfId), was = s.net.players; if (sameRoster(was, a)) return; s.net.players = a; const l = notices(was, a); if (l.length) for (const n of l) s.net.fire(n); else s.net.fire(); }
  private begin(c: Dict): void {
    const setup = runSetup(c.setup), id = int(c.run, 1, 255, 0), slots = Array.isArray(c.slots) ? c.slots.filter((s): s is number => Number.isInteger(s) && (s as number) >= 0 && (s as number) < 4) : []; if (!setup || !id || !slots.length || slots.some((s) => s >= setup.players.length)) { this.fail('version'); return; }
    // the line broke while we were loading, and the host invites us again: carry on, or a slow machine would start over forever
    const was = this.run; if (was && was.id === id && !was.live && was.level === setup.levelId && was.slots === slots.join()) { if (was.loaded) this.tell({ m: 'loaded', run: id, def: was.hash }); return; }
    this.finish(new NetError('unknown', 'superseded')); const run: Run = this.run = { id, level: setup.levelId, slots: slots.join(), session: null, hash: 0, live: false, loaded: false, go: [], fail: [] }, room = this; let sent = 0;
    const l: NetLaunch = {
      setup, localSlots: slots, isHost: false, late: c.late === true, get players() { return room.info.players; },
      createSession: (def: LevelDef) => { if (run.session) return run.session; if (def.id !== setup.levelId) throw new NetError('version', 'wrong level'); run.hash = defHash(def); const s = run.session = new NetClientSession(setup, def, slots, { clock: this.clock, run: id }); if (this.link) s.setLink(this.link); if (this.roster) this.applyRoster(this.roster); return s; },
      progress: (p) => { if (this.run === run && (p - sent >= 0.03 || p >= 1)) { sent = p; this.tell({ m: 'progress', run: id, p: Math.max(0, Math.min(1, p)) }); } },
      ready: () => new Promise<void>((ok, no) => { if (this.run !== run || this.closed) return no(new NetError(this.error ?? 'unknown')); run.loaded = true; run.go.push(ok); run.fail.push(no); this.tell({ m: 'loaded', run: id, def: run.hash }); if (run.live) { ok(); run.go = []; run.fail = []; } }),
    };
    this.hooks.launch(l);
  }
  private finish(e: NetError): void { const r = this.run; if (!r) return; this.run = null; this.roster = null; const f = r.fail; r.fail = []; r.go = []; for (const x of f) x(e); r.session?.end(e.detail ? undefined : e.code); }

  // ---------- holding on ----------
  private lost(): void { this.link = null; this.run?.session?.setLink(null); if (this.welcome) { this.welcome(new NetError('network', GREETING_CUT)); return; } if (!this.closed && !this.error) void this.retry(); }
  private watched = 0;
  private watch(): void {
    const now = this.clock.now(), stalled = now - this.watched > 3500; this.watched = now; if (stalled) { this.heard = now; return; } // we were frozen or busy loading ourselves
    if (this.link && !this.welcome && this.clock.now() - this.heard > (!this.run ? LOBBY_SILENCE : this.run.live ? RUN_SILENCE : LOADING_SILENCE)) { const l = this.link; this.lost(); l.close(); }
  }
  private async retry(): Promise<void> {
    if (this.retrying) return; this.retrying = true; const t0 = this.clock.now(); let wait = 300, missing = 0; this.hooks.changed();
    while (!this.closed && !this.error && !this.link) {
      await new Promise<void>((ok) => { this.clock.after(wait, ok); }); wait = Math.min(5000, wait * 2); if (this.closed || this.error) break;
      try { await this.dial(); break; }
      catch (e) {
        const c = e instanceof NetError ? e.code : 'unknown'; if (this.error || this.closed) break; missing = c === 'not-found' ? missing + 1 : 0; const spent = this.clock.now() - t0;
        if (c === 'version' || c === 'kicked' || c === 'full' || c === 'started') { this.fail(c); break; }
        if ((missing >= 3 && spent > 8000) || spent > (!this.run ? GIVE_UP_LOBBY : this.run.live ? GIVE_UP_RUN : GIVE_UP_LOADING)) { this.fail('host-left'); break; }
      }
    }
    this.retrying = false; if (!this.closed && !this.error) { if (this.run?.loaded && !this.run.live) this.tell({ m: 'loaded', run: this.run.id, def: this.run.hash }); this.hooks.changed(); }
  }
  get reconnecting(): boolean { return this.retrying; }
  private fail(why: LobbyError): void {
    if (this.error || this.closed) return; this.error = why; const l = this.link; this.link = null; if (this.welcome) this.welcome(new NetError(why)); l?.close(); this.finish(new NetError(why)); for (const s of this.stop) s(); this.hooks.changed();
  }
  close(): void { if (this.closed) return; this.closed = true; for (const s of this.stop) s(); this.tell({ m: 'bye' }); const l = this.link; this.link = null; l?.close(); this.finish(new NetError('unknown', 'left')); }
}
