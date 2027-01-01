/** Shared between the two ends of a room. */
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { STAGE_IDS } from '@/swarm/types';
import { TOWER_IDS, type Difficulty, type GameMode, type LevelId, type RunSetup, type TowerId } from '@/sim/types';
import { FIRST_NIGHT, type GameId, type LobbyPlayer, type NightPick } from '@/ui/lobby-api';
import type { CleanProfile } from './names';
import type { Dict } from './protocol';
import type { StageDef } from '@/swarm/stages/types';
import type { SwarmSetup } from '@/swarm/types';
import type { NetNotice, NetPlayer, NetSession, PlayerLink, SwarmNetSession } from './view';
import { difficulty, int, level, mode, num, text } from './protocol';
import { cleanProfile, handFrom } from './names';
import type { Legacy } from './room-host';

/** Everybody at the table, one per machine. `id` is the connection's. */
export interface RoomPlayer extends LobbyPlayer { progress: number; away: boolean; stars: number; towers: TowerId[]; perks: number; cleared: LevelId[]; hand: TowerId[]; mastery: number; outfit: number }
/** what is on the table: the choices for both games, and which of them is played */
export interface Choice { game: GameId; levelId: LevelId; difficulty: Difficulty; mode: GameMode; night: NightPick }
export interface RoomInfo extends Choice { code: string; players: RoomPlayer[]; running: boolean; /** the host has pressed start, and everybody's card is being asked for */ starting?: boolean; /** while running */ wave: number; waves: number; time?: number; dawn?: number; level?: number }
export const FIRST_CHOICE: Choice = { game: 'guard', levelId: 'cove', difficulty: 'proper', mode: 'campaign', night: FIRST_NIGHT };
export function night(v: unknown): NightPick {
  const d = (typeof v === 'object' && v !== null ? v : {}) as Dict; return { stage: STAGE_IDS.includes(d.stage as NightPick['stage']) ? (d.stage as NightPick['stage']) : 'meadow', night: int(d.night, 1, 10, 1), mode: d.mode === 'endless' || d.mode === 'daily' ? d.mode : 'night', vows: words(d.vows, 12) };
}
/** short names of things, e.g. mutators and vows */
export const words = (v: unknown, most: number): string[] => (Array.isArray(v) ? [...new Set(v.filter((m): m is string => typeof m === 'string').map((m) => m.slice(0, 40)))].slice(0, most) : []);
export function choice(v: unknown): Choice { const d = (typeof v === 'object' && v !== null ? v : {}) as Dict; return { game: d.game === 'swarm' ? 'swarm' : 'guard', levelId: level(d.levelId), difficulty: difficulty(d.difficulty), mode: mode(d.mode), night: night(d.night) }; }
/** What one of us has unlocked, all of us can build. */
export const together = (ps: readonly { towers: readonly TowerId[] }[], base: readonly TowerId[] = []): TowerId[] => TOWER_IDS.filter((t) => base.includes(t) || ps.some((p) => p.towers.includes(t)));

/** Handed to the app on every machine when a run starts. */
export interface Launch<Setup, Def, S> {
  readonly setup: Setup; /** our hero */ readonly slot: number; readonly isHost: boolean;
  /** joined while the run was already going: skip the "everyone is loading" screen */
  readonly late: boolean;
  /** Call once, after the diorama's plan is loaded (`loadDef(setup.levelId)`, `loadStage(setup.stage)`). Rejecting versions happens here: throws NetError('version'). */
  createSession(def: Def): S;
  /** own loading progress 0..1, shown to the others */
  progress(p: number): void;
  /** Call when the diorama is ready to be shown. Resolves on all machines together when everyone is; rejects with NetError if the room closes first. */
  ready(): Promise<void>;
  /** everyone in the room with their loading progress; changes are announced through LobbyApi.onChange */
  readonly players: readonly RoomPlayer[];
}
export type NetLaunch = Launch<RunSetup, LevelDef, NetSession>;
/** The same for Night Swarm, see `NetLobby.onNight`. */
export type NightLaunch = Launch<SwarmSetup, StageDef, SwarmNetSession>;
export interface RoomHooks {
  changed(): void;
  launch(l: NetLaunch | NightLaunch, game: GameId): void;
  /** our own card as it is now: stars, hand and figure may have changed since we came in. null: what was said before still holds */
  card?(): CleanProfile | null;
  /** the host went back to the lobby; the session is finished but the room lives on */
  over(): void;
  /** something the player should read although nothing is wrong with the room itself */
  advice?(a: L): void;
  /** host: what is needed to raise the run again should this page go away; null when it is decided */
  saved?(l: Legacy | null): void;
}
export const infoToWire = (i: RoomInfo): Dict => ({ code: i.code, game: i.game, levelId: i.levelId, difficulty: i.difficulty, mode: i.mode, night: { ...i.night }, running: i.running, ...(i.starting ? { starting: true } : {}), wave: i.wave, waves: i.waves, time: i.time, dawn: i.dawn, level: i.level, players: i.players.map((p) => ({ id: p.id, name: p.name, hero: p.hero, color: p.color, ready: p.ready, isHost: p.isHost, ping: p.ping, progress: Math.round(p.progress * 100), away: p.away, stars: p.stars, towers: p.towers, perks: p.perks, cleared: p.cleared, hand: p.hand, mastery: p.mastery, outfit: p.outfit, slot: p.slot ?? -1 })) });
/** the seat in the run that is on, if any */
const seat = (v: unknown): number | undefined => { const n = int(v, 0, 3, -1); return n < 0 ? undefined : n; };
export function infoFromWire(v: unknown): RoomInfo {
  const d = (typeof v === 'object' && v !== null ? v : {}) as Dict, a = Array.isArray(d.players) ? d.players.slice(0, 8) : [];
  const some = (x: unknown): number | undefined => (typeof x === 'number' && x >= 0 && x < 1e6 ? x : undefined);
  return { code: text(d.code, 5), ...choice(d), time: some(d.time), dawn: some(d.dawn), level: some(d.level), running: d.running === true, ...(d.starting === true ? { starting: true } : {}), wave: int(d.wave, 0, 99999, 0), waves: int(d.waves, 0, 99999, 0), players: a.map((x) => { const p = (x ?? {}) as Dict, c = cleanProfile(p); return { id: text(p.id, 24), name: c.name, hero: c.hero, color: Math.max(0, c.color), ready: p.ready === true, isHost: p.isHost === true, ping: num(p.ping, 0, 60000, 0), progress: int(p.progress, 0, 100, 0) / 100, away: p.away === true, stars: c.stars, towers: c.towers, perks: int(p.perks, 0, 200, 0), cleared: c.cleared, hand: handFrom(p.hand), mastery: c.mastery, outfit: c.outfit, slot: seat(p.slot) }; }) };
}
export const rosterToWire = (r: NetPlayer[]): Dict[] => r.map((p) => ({ id: p.id, name: p.name, slot: p.slot, color: p.color, ping: p.ping, link: p.link, isHost: p.isHost }));
const LINKS: PlayerLink[] = ['ok', 'lagging', 'loading', 'away'];
export function rosterFromWire(v: unknown, self: string): NetPlayer[] {
  return (Array.isArray(v) ? v.slice(0, 8) : []).map((x) => { const p = (x ?? {}) as Dict, c = cleanProfile(p), id = text(p.id, 24); return { id, name: c.name, slot: int(p.slot, 0, 3, -1), color: Math.max(0, c.color), ping: num(p.ping, 0, 60000, 0), link: LINKS.includes(p.link as PlayerLink) ? (p.link as PlayerLink) : 'ok', isHost: p.isHost === true, isSelf: id === self }; });
}
/** Turns two rosters into "Ola left", "Kari is back". */
export function notices(a: readonly NetPlayer[], b: readonly NetPlayer[]): NetNotice[] {
  const out: NetNotice[] = [], A = new Map(a.map((p) => [p.id, p])), B = new Map(b.map((p) => [p.id, p])); if (!a.length) return out;
  for (const p of b) { const o = A.get(p.id); if (!o) out.push({ t: 'joined', name: p.name }); else if (o.link !== 'away' && p.link === 'away') out.push({ t: 'away', name: p.name }); else if (o.link === 'away' && p.link !== 'away') out.push({ t: 'back', name: p.name }); }
  for (const p of a) if (!B.has(p.id)) out.push({ t: 'left', name: p.name });
  return out;
}
export const sameRoster = (a: readonly NetPlayer[], b: readonly NetPlayer[]): boolean => a.length === b.length && a.every((p, i) => { const q = b[i]; return p.id === q.id && p.name === q.name && p.link === q.link && p.slot === q.slot && Math.abs(p.ping - q.ping) < 10; });
export type { CleanProfile };
