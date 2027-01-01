/** A game that can be played in a room. The room (room-host, room-guest) knows about people, doors and lost lines; what they play, it asks here. */
import type { HeroId } from '@/sim/types';
import type { GameId } from '@/ui/lobby-api';
import type { Clock } from './clock';
import type { HostPeer, Seat } from './host-base';
import type { LobbyError } from './errors';
import type { CleanProfile } from './names';
import type { Choice } from './room';
import type { Link } from './transport';
import type { NetStatus } from './view';

export type { GameId };
export interface AnySetup { seed: number; players: Seat[] }
/** What the room asks of the host's session … */
export interface HostSide {
  readonly net: NetStatus; readonly slot: number; readonly peers: ReadonlyMap<string, HostPeer>; paused: boolean; readonly state: { heroes: { hero: HeroId; state: string }[] };
  begin(): void; attach(id: string, link: Link, slot: number, resume?: boolean): unknown; detach(id: string, atOnce?: boolean): void; away(slot: number): void;
  addPlayer(p: Seat): number | null; takeOver(id: string, slot: number, p: Seat): number | null; receive(id: string, d: Uint8Array): boolean; onDispose: () => void; dispose(): void;
}
/** … and of a guest's. */
export interface GuestSide { readonly net: NetStatus; setLink(l: Link | null): void; receive(d: Uint8Array): boolean; end(e?: LobbyError): void }
/** The world as it was in the last quiet moment: enough to go on from, here or on a friend's machine. */
export interface Check { setup: AnySetup }
/** How far a run is, for the lobby. `key` changes when it is worth telling. */
export interface Progress { wave: number; waves: number; time?: number; dawn?: number; level?: number; key: number }

/**
 * The types of setup, plan, world and session are the game's own; the room only passes them on (`any` keeps the two from having to know each other).
 * eslint-disable @typescript-eslint/no-explicit-any
 */
export interface RoomGame {
  readonly id: GameId; /** hash of everything that decides the bits on the wire */ readonly sig: number;
  /** what is not fetched with the page; called before a session is made */ load?(): Promise<void>;
  /** a figure at the table. `setup`: of the run that is going on, for somebody who comes late */ seat(id: string, p: CleanProfile, color: number, setup?: AnySetup): Seat;
  /** the same seat for somebody who carries on with the figure of another who has left: what of it holds for that Warden. Missing = this game gives them a figure of their own */ carry?(p: Seat, hero: HeroId): Seat;
  /** the run that `start` begins. `extras`: what the app adds */ setup(c: Choice, seats: Seat[], players: CleanProfile[], extras: any): AnySetup;
  /** what the host has chosen, read from a run */ choice(s: AnySetup): Partial<Choice>;
  /** A guest checks what the host sends just as strictly as the other way round. */ readSetup(v: unknown): AnySetup | null;
  /** the diorama, so that a guest notices when it is another one */ place(s: AnySetup): string; placeOf(def: any): string;
  /** two builds may only play together if the plan of the diorama is identical */ hash(def: any): number;
  host(setup: AnySetup, def: any, slot: number, o: { clock: Clock; run: number; background: boolean; sim?: any; alpha?: number }): HostSide;
  guest(setup: AnySetup, def: any, slot: number, o: { clock: Clock; run: number }): GuestSide;
  /** somebody has joined a run that is going on: what changes for all */ welcome?(s: HostSide, setup: AnySetup, p: CleanProfile): void;
  /** a run that is going on alone is opened to friends: what the setup does not say yet */ adopt?(setup: AnySetup, sim: any): void;
  progress(s: HostSide | null): Progress;
  /** the world to go on from. undefined: not a good moment, keep the last one; null: it is over */ capture(s: HostSide, setup: AnySetup): Check | null | undefined;
  readCheck(v: unknown): Check | null; /** a world made from it */ revive(c: Check, def: any): any;
}
export type Games = Partial<Record<GameId, RoomGame>>;
