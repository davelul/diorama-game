/** What the app and the HUD can see of an online run. */
import type { Session } from '@/game/session';
import type { SwarmSession } from '@/swarm/types';
import type { LobbyError } from './errors';

export type PlayerLink = 'ok' | 'lagging' | 'loading' | 'away' /* connection lost, place kept */;
export interface NetPlayer { id: string; name: string; /** their hero */ slot: number; color: number; ping: number; link: PlayerLink; isHost: boolean; isSelf: boolean }
export type NetNotice = { t: 'joined' | 'left' | 'back' | 'away' | 'kicked'; name: string };
export type NetPhase = 'waiting' /* loading barrier */ | 'ok' | 'lagging' | 'reconnecting' | 'ended';
export interface NetView {
  readonly phase: NetPhase;
  /** set when phase is 'ended' and it was not the player's own doing */
  readonly error?: LobbyError;
  /** the host's pause menu is open: the world stands still for everyone */
  readonly hostPaused: boolean;
  /** round trip to the host in ms (guests), worst guest (host) */
  readonly rtt: number;
  readonly players: readonly NetPlayer[];
  /** fires on any change above and with a notice for joins and leaves */
  on(cb: (n?: NetNotice) => void): () => void;
}
export interface NetSession extends Session { readonly online: true; readonly net: NetView }
/** Night Swarm in company: the face of a lonely night, plus the connection. */
export interface SwarmNetSession extends SwarmSession { readonly net: NetView }

export class NetStatus implements NetView {
  phase: NetPhase = 'waiting'; error?: LobbyError; hostPaused = false; rtt = 0; players: NetPlayer[] = [];
  private subs = new Set<(n?: NetNotice) => void>();
  on(cb: (n?: NetNotice) => void): () => void { this.subs.add(cb); return () => this.subs.delete(cb); }
  fire(n?: NetNotice): void { for (const f of [...this.subs]) f(n); }
  set(p: Partial<Pick<NetStatus, 'phase' | 'error' | 'hostPaused' | 'rtt' | 'players'>>): void {
    let ch = false; for (const k in p) { const key = k as keyof typeof p; if (this[key] !== p[key]) { (this as Record<string, unknown>)[key] = p[key]; if (key !== 'rtt') ch = true; } }
    if (ch) this.fire();
  }
}
