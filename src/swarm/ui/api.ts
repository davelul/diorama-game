/** What the game (src/swarm/run.ts, by the lead) asks of the interface of a night, and what the interface may ask of the game. `hud` implements the functions in pages.ts and grows this file. */
import type { UI } from '@/ui';
import type { LobbyApi } from '@/ui';
import type { NightReport, SwarmProfile } from '../content/profile';
import type { StageDef } from '../stages/types';
import type { StageId, SwarmSetup, SwarmState } from '../types';

/** The page over a night that waits: what one owns, numbers, settings, leaving. Closes itself before it calls back. */
export interface NightPauseOptions {
  state: SwarmState; stage: StageDef; slot: number; online: boolean; isHost: boolean;
  onResume(): void; /** begin the same night again; missing for guests */ onRestart?(): void; onQuit(): void;
  /** open the night to friends: resolves with the code of the room */ onInvite?(): Promise<string>; /** host: everybody back to the room */ onLobby?(): void; lobby: LobbyApi | null;
}
/** The report after a night. `profile` is already saved; `before` is what it was, for the things that grow. */
export interface NightReportOptions {
  state: SwarmState; stage: StageDef; slot: number; setup: SwarmSetup; online: boolean; isHost: boolean; report: NightReport; before: SwarmProfile; profile: SwarmProfile;
  onAgain(): void; /** after a won night: this one now, same Wardens, same vows; a host takes everybody to the room with it chosen */ onNext(stage: StageId, night: number): void; /** to the Camp of the Night Horde (Warden, island, Knapsack) */ onDesk(): void; /** to the front page */ onHome(): void; onLobby?(): void;
}
export interface NightPages { pause(ui: UI, o: NightPauseOptions): { close(): void }; report(ui: UI, o: NightReportOptions): { close(): void } }
/** What the Camp starts. The seed of a daily is that of its date. */
export interface NightRequest { setup: SwarmSetup; online: boolean; date?: string }
