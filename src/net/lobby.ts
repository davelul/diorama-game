/** LobbyApi for the UI, plus what the app needs to turn a lobby into a running session. */
import type { Release } from '@/game/release';
import type { Difficulty, GameMode, LevelId, RunSetup } from '@/sim/types';
import { type GameId, type LobbyApi, type LobbyProfile, type LobbyState, type NightPick } from '@/ui/lobby-api';
import { realClock, type Clock } from './clock';
import { NetError, netAdvice, type LobbyError } from './errors';
import type { Games } from './game';
import { guard } from './guard';
import { cleanProfile, type CleanProfile } from './names';
import { FIRST_CHOICE, choice, together, type Choice, type NetLaunch, type NightLaunch, type RoomHooks, type RoomPlayer } from './room';
import { GuestRoom, legacy } from './room-guest';
import { HostRoom, type Going, type GoingNight, type Legacy } from './room-host';
import { isCode, type Transport } from './transport';
import type { NetSession, SwarmNetSession } from './view';

export interface NetLobbyState extends LobbyState { players: RoomPlayer[]; /** guest: the connection broke and we are trying to get back in */ reconnecting?: boolean; /** host: false while the broker is unreachable, so nobody new can find the room */ reachable?: boolean }
const EMPTY: NetLobbyState = { code: '', isHost: false, selfId: '', status: 'idle', players: [], ...FIRST_CHOICE };
const chosen = (s: Choice): Choice => ({ game: s.game, levelId: s.levelId, difficulty: s.difficulty, mode: s.mode, night: s.night });

// ---------- what this tab remembers across a reload ----------
const KEEP = 600000;
const read = (k: string): unknown => { try { return JSON.parse(sessionStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown): void => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode, or full */ } };
/** Identifies this tab to a host across reloads, so a player gets their hero back. Never shown to other guests. */
function tabKey(): string {
  const make = (): string => { const b = new Uint8Array(16); try { crypto.getRandomValues(b); } catch { for (let i = 0; i < 16; i++) b[i] = Math.random() * 256; } return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  let k = read('vitrine.net.key'); if (typeof k !== 'string' || k.length !== 32) write('vitrine.net.key', k = make()); return k as string;
}
const remember = (code: string): void => write('vitrine.net.room', code ? [code, Date.now()] : null);
/** A room this tab was the host of, and the run that was going in it. */
interface Hosted { at: number; self: string; code: string; choice: Choice; legacy: Legacy | null }
function hosted(): Hosted | null { const h = read('vitrine.net.host') as Hosted | null; return h && Date.now() - h.at < KEEP && typeof h.self === 'string' && isCode(h.code) ? h : null; }
/** The room this tab was in before a reload, as a guest or as the host, if that was within ten minutes: offer "Back to ABCDE". */
export function lastRoom(): string | null { const [c, t] = (read('vitrine.net.room') ?? []) as [string, number]; return hosted()?.code ?? (isCode(c ?? '') && Date.now() - t < KEEP ? c : null); }
/** The address of the page carries the room, so that a reload leads back into it and the address can be passed on as it stands. */
function place(code: string | null): void {
  if (typeof history === 'undefined' || typeof location === 'undefined') return; try { const u = new URL(location.href), was = u.searchParams.get('join'); if ((was ?? '') === (code ?? '')) return; if (code) u.searchParams.set('join', code); else u.searchParams.delete('join'); history.replaceState(history.state, '', u); } catch { /* embedded pages may not */ }
}
/** Browsers may put a page to sleep that nobody looks at; one that holds a lock is spared. */
function stayAwake(): () => void { let free = (): void => {}; try { void navigator.locks?.request('vitrine-room', { mode: 'shared' }, () => new Promise<void>((ok) => { free = ok; })).catch(() => {}); } catch { /* not everywhere */ } return () => free(); }

export class NetLobby implements LobbyApi {
  state: NetLobbyState = EMPTY;
  /** App side: called on every machine when a run starts (and when joining or rejoining one that is under way). */
  onLaunch: (l: NetLaunch) => void = () => {};
  /** App side: the same when the game in the room is Night Swarm. */
  onNight: (l: NightLaunch) => void = () => {};
  /** App side, guests: the host has gone back to the lobby. The session's phase is 'ended' without an error. */
  onRunOver: () => void = () => {};
  /** App side: the host had to go and `to` keeps the room now (null: we do). A launch follows. */
  onHanded: (from: string, to: string | null) => void = () => {};
  /** App side: the host has a newer release than we have. The address keeps the code, so fetch it and reload. */
  onOutdated: () => void = () => {};
  /** App side, host: seed, mutators and unlocked towers for the next run. Level, mode and difficulty come from setLevel. */
  runExtras: () => Partial<Pick<RunSetup, 'seed' | 'mutators' | 'unlockedTowers'>> = () => ({});
  /** App side, host: what the choice in the room does not cover. The figure and the kit come from the profile. */
  nightExtras: () => { seed?: number } = () => ({});
  /** App side: our own card, made from what is stored at this moment. Asked for whenever a run begins. */
  card: () => LobbyProfile | null = () => null;
  private subs = new Set<() => void>(); private host: HostRoom | null = null; private guest: GuestRoom | null = null; private me: CleanProfile = cleanProfile(null); private readonly key: string; private turn = 0; private starting = false; private advice: LobbyState['advice']; private awake: (() => void) | null = null; private legacy: Legacy | null = null; private kept = { at: 0, key: '' }; private readonly games: Games;
  /** `games`: what can be played here; the tower game alone unless told otherwise */
  constructor(private readonly transport: Transport, private readonly o: { clock?: Clock; key?: string; release?: Release; games?: Games } = {}) {
    this.games = o.games ?? { guard };
    this.key = o.key ?? tabKey(); if (typeof window === 'undefined' || typeof document === 'undefined') return;
    addEventListener('online', () => this.guest?.nudge()); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.guest?.nudge(); });
  }
  private get clock(): Clock { return this.o.clock ?? realClock; }
  /** Tests share one page; only a real one has an address and a memory of its own. */
  private get real(): boolean { return !this.o.clock; }
  onChange(cb: () => void): () => void { this.subs.add(cb); return () => this.subs.delete(cb); }
  private set(s: Partial<NetLobbyState>): void {
    this.state = { ...this.state, ...s }; const open = this.state.status === 'open'; if (this.real && open !== !!this.awake) { if (open) this.awake = stayAwake(); else { this.awake!(); this.awake = null; } } for (const f of [...this.subs]) f();
  }
  private hooks(turn: number): RoomHooks {
    const mine = (f: () => void) => (): void => { if (turn === this.turn) f(); };
    return {
      changed: mine(() => this.refresh()), over: mine(() => { this.starting = false; this.legacy = null; this.kept.at = 0; this.refresh(); if (!this.host) this.onRunOver(); }), advice: (a) => { if (turn === this.turn) { this.advice = a; this.refresh(); } },
      launch: (l, game) => { if (turn !== this.turn) return; this.starting = true; this.advice = undefined; this.refresh(); if (this.real) place(this.state.code); if (game !== 'swarm') { this.onLaunch(l as NetLaunch); return; }
        const go = mine(() => this.onNight(l as NightLaunch)); this.games.swarm!.load!().then(go, go); }, // what could not be fetched is reported by createSession
      card: () => { const p = turn === this.turn ? this.card() : null; return p ? (this.me = cleanProfile(p)) : null; },
      saved: (l) => { if (turn === this.turn) { this.legacy = l; this.kept.at = 0; this.keep(); } },
    };
  }
  private forget(): void { this.legacy = null; this.kept = { at: 0, key: '' }; if (this.real) write('vitrine.net.host', null); }
  /** Host: write down what a reload would need, when something has changed and every few seconds. */
  private keep(): void {
    const h = this.host; if (!h || !this.real) return; const c = h.choice, at = Date.now(), key = JSON.stringify([h.code, h.selfId, c]); if (key === this.kept.key && at - this.kept.at < 5000) return;
    this.kept = { at, key }; write('vitrine.net.host', { at, self: h.selfId, code: h.code, choice: c, legacy: this.legacy } satisfies Hosted);
  }
  private refresh(): void {
    const h = this.host, g = this.guest, r = h ?? g; if (!r) return; const i = r.info;
    if (g?.error) { if (this.state.status === 'connecting') return; this.starting = false; remember(''); this.set({ status: 'error', error: g.error, advice: g.advice, starting: false, reconnecting: false }); this.settle(g.error, g.advice, i.code); return; }
    if (this.state.status === 'connecting' && !i.players.length) return;
    if (this.real) place(i.code); this.keep(); this.set({ code: i.code, isHost: !!h, selfId: r.selfId, status: 'open', error: undefined, advice: this.advice, players: i.players, towers: together(i.players), run: i.running && (i.wave || i.time !== undefined) ? { wave: i.wave, waves: i.waves, ...(i.time !== undefined ? { time: i.time, dawn: i.dawn, level: i.level } : {}) } : undefined, ...chosen(i), starting: this.starting || i.starting === true, reconnecting: g?.reconnecting ?? false, reachable: h ? h.reachable : true });
  }
  /** After a failure the address no longer leads into the room, unless a newer version of the page can get there. */
  private settle(e: LobbyError, advice: LobbyState['advice'], code: string): void { const old = e === 'version' && advice === netAdvice.guestOld; if (this.real) place(old ? code : null); if (old) this.onOutdated(); }

  async create(profile: LobbyProfile): Promise<string> {
    const c = chosen(this.state); return this.openRoom(profile, (h) => { h.choice = c; }, c);
  }
  private async openRoom(profile: LobbyProfile | CleanProfile, prepare: (h: HostRoom) => void, show: Partial<NetLobbyState>, again?: { code: string; self: string }): Promise<string> {
    this.leave(); const turn = ++this.turn; this.me = cleanProfile(profile); this.set({ ...EMPTY, ...show, isHost: true, status: 'connecting' });
    const h = new HostRoom(this.clock, this.hooks(turn), this.games, this.me, { release: this.o.release, selfId: again?.self, key: this.key }); h.extras = this.extras; prepare(h);
    try { const code = await h.open(this.transport, again?.code); if (turn !== this.turn) { h.close(); throw new NetError('unknown', 'cancelled'); } this.host = h; this.refresh(); return code; } catch (e) { h.close(); throw this.failed(turn, e); }
  }
  /** Open a run that is already going on this machine to friends. The world stays as it is; swap the session for the one returned. The room's code is in `state.code`. */
  async openRun(profile: LobbyProfile, going: () => Going): Promise<NetSession> {
    return (await this.adopt('guard', profile, () => { const g = going(); return { ...g }; })) as unknown as NetSession;
  }
  /** The same for a night that is going on: swap the session for the one returned. */
  async openNight(profile: LobbyProfile, going: () => GoingNight): Promise<SwarmNetSession> {
    return (await this.adopt('swarm', profile, () => { const { stage, ...g } = going(); return { ...g, def: stage }; })) as unknown as SwarmNetSession;
  }
  private async adopt(id: GameId, profile: LobbyProfile, going: () => Parameters<HostRoom['adopt']>[1]): Promise<unknown> {
    const game = this.games[id]; if (!game) throw new NetError('unsupported', 'no such game'); const c = choice({ ...chosen(this.state), game: id, ...game.choice(going().setup) });
    await game.load?.(); await this.openRoom(profile, (h) => { h.choice = c; }, c); return this.host!.adopt(id, going());
  }
  private readonly extras = (g: GameId): object => (g === 'swarm' ? this.nightExtras() : this.runExtras());
  async join(code: string, profile: LobbyProfile): Promise<void> {
    const mine = this.real ? hosted() : null; if (mine && mine.code === code) return this.reopen(mine, profile);
    const known = this.real && lastRoom() === code, linked = this.real && new URLSearchParams(location.search).get('join')?.toUpperCase() === code; this.leave(); const turn = ++this.turn; this.me = cleanProfile(profile); this.set({ ...EMPTY, code, status: 'connecting' }); if (!isCode(code)) throw this.failed(turn, new NetError('not-found'));
    const g = new GuestRoom(this.clock, this.hooks(turn), this.games, this.transport, code, this.key, this.me, { release: this.o.release }); this.guest = g; g.onHeir = (l, from) => { if (turn === this.turn) void this.inherit(g, l, from); }; g.onMoved = (from, to) => { if (turn === this.turn) this.onHanded(from, to); };
    try { await g.open(known, linked); if (turn !== this.turn) { g.close(); throw new NetError('unknown', 'cancelled'); } if (this.real) remember(code); this.refresh(); } catch (e) { if (this.guest === g) this.guest = null; g.close(); throw this.failed(turn, e, code); }
  }
  /** Our page went away while we were the host. The friends are still knocking; a run carries on from the last calm. */
  private async reopen(m: Hosted, profile: LobbyProfile): Promise<void> {
    const again = legacy(m.legacy, m.code, this.games), c = choice({ ...m.choice, ...(again ? { game: again.game, ...this.games[again.game]!.choice(again.check.setup) } : {}) }); this.forget();
    await this.openRoom(profile, (h) => { h.choice = c; }, { ...c, code: m.code }, { code: m.code, self: m.self }); if (again) { this.starting = true; this.host!.resume(again); }
  }
  /** The host has left the room to us. */
  private async inherit(g: GuestRoom, l: Legacy, from: string): Promise<void> {
    const turn = ++this.turn, h = new HostRoom(this.clock, this.hooks(turn), this.games, this.me, { release: this.o.release, selfId: g.selfId, key: this.key }); h.extras = this.extras; h.choice = chosen(this.state); this.onHanded(from, null);
    try { await h.open(this.transport, l.code); if (turn !== this.turn) { h.close(); return; } this.guest = null; g.close(); this.host = h; if (this.real) remember(''); this.starting = true; h.resume(l); }
    catch (e) { h.close(); if (turn !== this.turn) return; console.warn('[net] could not take over', e); g.give(); this.refresh(); }
  }
  private failed(turn: number, e: unknown, code = ''): NetError { const n = e instanceof NetError ? e : new NetError('unknown', String(e)); if (n.detail) console.warn('[net]', n.code, n.detail); if (turn === this.turn) { this.set({ status: 'error', error: n.code as LobbyError, advice: n.advice, starting: false }); this.settle(n.code, n.advice, code); } return n; }
  leave(): void {
    this.turn++; const h = this.host, g = this.guest; this.host = this.guest = null; this.starting = false; this.advice = undefined; if (h) this.forget(); h?.close(); g?.close(); if (this.real) { remember(''); if (h || g) place(null); }
    if (this.state.status !== 'idle') this.set({ ...EMPTY, ...chosen(this.state), error: undefined, advice: undefined, run: undefined, towers: undefined, starting: false, reconnecting: false });
  }
  /** App side, host: leave in the middle of a run without ending it for the others. Returns who carries on, or null when the room was simply closed. */
  handOver(): string | null { const to = this.host?.bequeath() ?? null; this.leave(); return to; }
  setProfile(p: Partial<LobbyProfile>): void { this.me = cleanProfile({ ...this.me, ...p }); this.host?.setPlayer(this.me); this.guest?.setPlayer(this.me); }
  setReady(b: boolean): void { this.guest?.setReady(b); }
  kick(id: string): void { this.host?.kick(id); }
  setLevel(levelId: LevelId, difficulty: Difficulty, mode: GameMode): void { this.choose({ levelId, difficulty, mode }); }
  setGame(game: GameId): void { this.choose({ game }); }
  setNight(night: NightPick): void { this.choose({ night }); }
  private choose(c: Partial<Choice>): void { if (this.host) this.host.choose(c); else if (!this.guest) this.set(choice({ ...chosen(this.state), ...c })); }
  start(): void { this.host?.start(); }
  /** App side, host: the run is finished or abandoned; bring everyone back to the lobby. */
  endRun(): void { this.host?.endRun(); }
}
