/**
 * Contract between the lobby screens (src/ui) and online co-op (src/net implements it).
 * The UI only reads `state` and calls methods; it re-renders whenever `onChange` fires.
 */
import type { Difficulty, GameMode, HeroId, LevelId } from '@/sim/types';

export interface LobbyProfile { name: string; hero: HeroId; /** preferred player colour 0..3; host resolves clashes */ color?: number; /** workbench unlocks */ perks?: string[] }
export interface LobbyPlayer {
  id: string; name: string; hero: HeroId; color: number; ready: boolean; isHost: boolean;
  /** round trip in ms, 0 for the host / unknown */
  ping: number;
}
export type LobbyStatus = 'idle' | 'connecting' | 'open' | 'error';
/** Machine-readable failure; the UI has a sentence for each in both languages. Anything else is shown as "unknown". */
export type LobbyError = 'not-found' | 'full' | 'started' | 'timeout' | 'kicked' | 'host-left' | 'version' | 'network' | 'unsupported' | 'unknown';
export interface LobbyState {
  code: string;            // 5 letters, '' until known
  isHost: boolean;
  /** own player id, so the UI can mark "you" */
  selfId: string;
  status: LobbyStatus;
  error?: LobbyError | (string & {});
  players: LobbyPlayer[];
  levelId: LevelId; difficulty: Difficulty; mode: GameMode;
  /** set by the net layer once start() has been broadcast; the app then builds a Session */
  starting?: boolean;
  /** guest: the connection broke and the net layer is trying to get back in */ reconnecting?: boolean;
  /** host: false while nobody new can find the room */ reachable?: boolean;
}
export interface LobbyApi {
  readonly state: LobbyState;
  /** Opens a room and resolves with its code. Rejects with an Error whose message is a LobbyError. */
  create(profile: LobbyProfile): Promise<string>;
  join(code: string, profile: LobbyProfile): Promise<void>;
  leave(): void;
  setProfile(p: Partial<LobbyProfile>): void;
  setReady(b: boolean): void;
  kick(id: string): void;                                                   // host only
  setLevel(levelId: LevelId, difficulty: Difficulty, mode: GameMode): void; // host only
  start(): void;                                                            // host only, when everyone is ready
  onChange(cb: () => void): () => void;
}
/** Share link: `?join=ABCDE`. */
export const LOBBY_CODE_LENGTH = 5;
export const normaliseCode = (s: string): string => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, LOBBY_CODE_LENGTH);
export const joinLink = (code: string): string => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('join', code); return u.toString(); };
