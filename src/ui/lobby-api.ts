/**
 * Contract between the lobby screens (src/ui) and online co-op (src/net implements it).
 * The UI only reads `state` and calls methods; it re-renders whenever `onChange` fires.
 */
import type { L } from '@/core/i18n';
import type { Difficulty, GameMode, HeroId, LevelId, TowerId } from '@/sim/types';
import type { StageId, SwarmKit, SwarmMode } from '@/swarm/types';

/** The two games that can be played in a room: Guard the Lamp and Night Swarm. */
export type GameId = 'guard' | 'swarm';
/** What the host has chosen for Night Swarm. */
export interface NightPick { stage: StageId; night: number /* 1..10 */; mode: SwarmMode; vows: string[] }

export interface LobbyProfile { name: string; hero: HeroId; /** preferred player colour 0..3; host resolves clashes */ color?: number; /** workbench unlocks */ perks?: string[];
  /** what this player has achieved, shown on the seat: stars in all, towers that may be built, dioramas cleared */ stars?: number; towers?: TowerId[]; cleared?: LevelId[];
  /** what they bring into a run of the tower game, see PlayerSetup; the host checks it */ hand?: TowerId[]; craft?: string; talents?: string[]; outfit?: 0 | 1 | 2; mastery?: number;
  /** what they bring to Night Swarm (sewing box, mastery and trait of `hero`, unlocked cards); the host checks it */ kit?: SwarmKit }
export interface LobbyPlayer {
  id: string; name: string; hero: HeroId; color: number; ready: boolean; isHost: boolean;
  /** seat in the run that is on (`Hero.id`); before a run it is the place in the list. Decides the shape beside the name */ slot?: number;
  /** round trip in ms, 0 for the host / unknown */
  ping: number;
  /** 0..1: how far this player has loaded the run that is starting */ progress?: number;
  /** connection lost, the place is kept */ away?: boolean;
  /** from their profile; `perks` is how many workbench improvements they own */ stars?: number; towers?: TowerId[]; perks?: number; cleared?: LevelId[]; /** the towers they take along, in the order of the ring */ hand?: TowerId[]; mastery?: number; outfit?: number;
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
  /** which game is on the table. The choices for both are kept, so the host can switch back and forth */ game: GameId;
  levelId: LevelId; difficulty: Difficulty; mode: GameMode; /** Night Swarm */ night: NightPick;
  /** the run is on its way: from the moment the host has asked everybody for their card. Once start() has been broadcast the app builds a Session */
  starting?: boolean;
  /** guest: the connection broke and the net layer is trying to get back in */ reconnecting?: boolean;
  /** host: false while nobody new can find the room */ reachable?: boolean;
  /** goes with `error`: what was found out about the connection, and what helps. Print it as it is. */ advice?: L;
  /** a run is going on in this room. Night Swarm: `time` of `dawn` seconds and the `level` of the party, the waves are 0 */ run?: { wave: number; waves: number; time?: number; dawn?: number; level?: number };
  /** what can be built in this room: everything any of its players has unlocked */ towers?: TowerId[];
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
  /** host only; before a room is open it decides what create() opens. Everybody has to say "ready" anew after a change. */ setGame(g: GameId): void;
  /** host only: what is played when `game` is 'swarm'. Does not switch the game. */ setNight(n: NightPick): void;
  start(): void;                                                            // host only, when everyone is ready
  onChange(cb: () => void): () => void;
}
export const FIRST_NIGHT: NightPick = { stage: 'meadow', night: 1, mode: 'night', vows: [] };
/** Share link: `?join=ABCDE`. */
export const LOBBY_CODE_LENGTH = 5;
export const normaliseCode = (s: string): string => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, LOBBY_CODE_LENGTH);
/** A code typed, or found in a pasted link or message. */
export const codeIn = (s: string): string => { const m = /[?&]join=([a-z]{5})\b/i.exec(s); return m ? m[1].toUpperCase() : normaliseCode(s); };
export const joinLink = (code: string): string => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('join', code); return u.toString(); };
