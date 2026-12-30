/** LobbyApi for the UI, plus what the app needs to turn a lobby into a running session. */
import type { Difficulty, GameMode, LevelId, RunSetup } from '@/sim/types';
import type { LobbyApi, LobbyProfile, LobbyState } from '@/ui/lobby-api';
import { realClock, type Clock } from './clock';
import { NetError, type LobbyError } from './errors';
import { cleanProfile, type CleanProfile } from './names';
import type { NetLaunch, RoomHooks, RoomPlayer } from './room';
import { GuestRoom } from './room-guest';
import { HostRoom } from './room-host';
import { isCode, type Transport } from './transport';

export interface NetLobbyState extends LobbyState { players: RoomPlayer[]; /** guest: the connection broke and we are trying to get back in */ reconnecting?: boolean; /** host: false while the broker is unreachable, so nobody new can find the room */ reachable?: boolean }
const EMPTY: NetLobbyState = { code: '', isHost: false, selfId: '', status: 'idle', players: [], levelId: 'cove', difficulty: 'proper', mode: 'campaign' };

/** Identifies this tab to a host across reloads, so a player gets their hero back. Never shown to other guests. */
function tabKey(): string {
  const make = (): string => { const b = new Uint8Array(16); try { crypto.getRandomValues(b); } catch { for (let i = 0; i < 16; i++) b[i] = Math.random() * 256; } return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  try { let k = sessionStorage.getItem('vitrine.net.key'); if (!k || k.length !== 32) { k = make(); sessionStorage.setItem('vitrine.net.key', k); } return k; } catch { return make(); }
}
const remember = (code: string): void => { try { if (code) sessionStorage.setItem('vitrine.net.room', JSON.stringify([code, Date.now()])); else sessionStorage.removeItem('vitrine.net.room'); } catch { /* private mode */ } };
/** The room this tab was a guest in before a reload, if that was within ten minutes: offer "Back to ABCDE". */
export function lastRoom(): string | null { try { const [c, t] = JSON.parse(sessionStorage.getItem('vitrine.net.room') ?? '[]') as [string, number]; return isCode(c) && Date.now() - t < 600000 ? c : null; } catch { return null; } }

export class NetLobby implements LobbyApi {
  state: NetLobbyState = EMPTY;
  /** App side: called on every machine when a run starts (and when joining or rejoining one that is under way). */
  onLaunch: (l: NetLaunch) => void = () => {};
  /** App side, guests: the host has gone back to the lobby. The session's phase is 'ended' without an error. */
  onRunOver: () => void = () => {};
  /** App side, host: seed, mutators and unlocked towers for the next run. Level, mode and difficulty come from setLevel. */
  runExtras: () => Partial<Pick<RunSetup, 'seed' | 'mutators' | 'unlockedTowers'>> = () => ({});
  private subs = new Set<() => void>(); private host: HostRoom | null = null; private guest: GuestRoom | null = null; private me: CleanProfile[] = [cleanProfile(null)]; private readonly key: string; private turn = 0; private starting = false;
  constructor(private readonly transport: Transport, private readonly o: { clock?: Clock; key?: string } = {}) { this.key = o.key ?? tabKey(); }
  private get clock(): Clock { return this.o.clock ?? realClock; }
  onChange(cb: () => void): () => void { this.subs.add(cb); return () => this.subs.delete(cb); }
  private set(s: Partial<NetLobbyState>): void { this.state = { ...this.state, ...s }; for (const f of [...this.subs]) f(); }
  private hooks(turn: number): RoomHooks {
    const mine = (f: () => void) => (): void => { if (turn === this.turn) f(); };
    return { changed: mine(() => this.refresh()), over: mine(() => { this.starting = false; this.refresh(); if (!this.host) this.onRunOver(); }), launch: (l) => { if (turn !== this.turn) return; this.starting = true; this.refresh(); this.onLaunch(l); } };
  }
  private refresh(): void {
    const h = this.host, g = this.guest, r = h ?? g; if (!r) return; const i = r.info;
    if (g?.error) { this.starting = false; remember(''); this.set({ status: 'error', error: g.error, starting: false, reconnecting: false }); return; }
    if (this.state.status === 'connecting' && !i.players.length) return;
    this.set({ code: i.code, isHost: !!h, selfId: r.selfId, status: 'open', error: undefined, players: i.players, levelId: i.levelId, difficulty: i.difficulty, mode: i.mode, starting: this.starting, reconnecting: g?.reconnecting ?? false, reachable: h ? h.reachable : true });
  }
  private profile(p: LobbyProfile): void { this.me = [cleanProfile(p), ...this.me.slice(1)]; }

  async create(profile: LobbyProfile): Promise<string> {
    this.leave(); const turn = ++this.turn; this.profile(profile); const s = this.state; this.set({ ...EMPTY, levelId: s.levelId, difficulty: s.difficulty, mode: s.mode, isHost: true, status: 'connecting' });
    const h = new HostRoom(this.clock, this.hooks(turn), this.me); h.levelId = s.levelId; h.difficulty = s.difficulty; h.mode = s.mode; h.extras = () => this.runExtras();
    try { const code = await h.open(this.transport); if (turn !== this.turn) { h.close(); throw new NetError('unknown', 'cancelled'); } this.host = h; this.refresh(); return code; } catch (e) { h.close(); throw this.failed(turn, e); }
  }
  async join(code: string, profile: LobbyProfile): Promise<void> {
    const known = lastRoom() === code; this.leave(); const turn = ++this.turn; this.profile(profile); this.set({ ...EMPTY, code, status: 'connecting' }); if (!isCode(code)) throw this.failed(turn, new NetError('not-found'));
    const g = new GuestRoom(this.clock, this.hooks(turn), this.transport, code, this.key, this.me); this.guest = g;
    try { await g.open(known); if (turn !== this.turn) { g.close(); throw new NetError('unknown', 'cancelled'); } remember(code); this.refresh(); } catch (e) { if (this.guest === g) this.guest = null; g.close(); throw this.failed(turn, e); }
  }
  private failed(turn: number, e: unknown): NetError { const n = e instanceof NetError ? e : new NetError('unknown', String(e)); if (n.detail) console.warn('[net]', n.code, n.detail); if (turn === this.turn) this.set({ status: 'error', error: n.code as LobbyError, starting: false }); return n; }
  leave(): void { this.turn++; const h = this.host, g = this.guest; this.host = this.guest = null; this.starting = false; h?.close(); g?.close(); remember(''); if (this.state.status !== 'idle') this.set({ ...EMPTY, levelId: this.state.levelId, difficulty: this.state.difficulty, mode: this.state.mode, error: undefined, starting: false, reconnecting: false }); }
  private push(): void { this.host?.setPlayers(this.me); this.guest?.setPlayers(this.me); }
  setProfile(p: Partial<LobbyProfile>): void { this.me = [cleanProfile({ ...this.me[0], ...p }), ...this.me.slice(1)]; this.push(); }
  /** A second player on this machine's couch, or null to send them away. Also allowed before create/join. */
  setCouch(p: LobbyProfile | null): void { this.me = p ? [this.me[0], cleanProfile(p)] : [this.me[0]]; this.push(); }
  setReady(b: boolean): void { this.guest?.setReady(b); }
  kick(id: string): void { this.host?.kick(id); }
  setLevel(levelId: LevelId, difficulty: Difficulty, mode: GameMode): void { if (this.host) this.host.setLevel(levelId, difficulty, mode); else if (!this.guest) this.set({ levelId, difficulty, mode }); }
  start(): void { this.host?.start(); }
  /** App side, host: the run is finished or abandoned; bring everyone back to the lobby. */
  endRun(): void { this.host?.endRun(); }
}
