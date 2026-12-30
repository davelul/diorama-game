/** Shared between the two ends of a room. */
import type { LevelDef } from '@/levels/types';
import type { Difficulty, GameMode, LevelId, RunSetup } from '@/sim/types';
import type { LobbyPlayer } from '@/ui/lobby-api';
import type { CleanProfile } from './names';
import type { Dict } from './protocol';
import type { NetNotice, NetPlayer, NetSession, PlayerLink } from './view';
import { difficulty, int, level, mode, num, text } from './protocol';
import { cleanProfile } from './names';

export interface RoomPlayer extends LobbyPlayer { /** the connection this player sits at; two on a couch share it */ member: string; /** loading progress 0..1 while starting */ progress: number; /** connection lost, place kept */ away: boolean }
export interface RoomInfo { code: string; players: RoomPlayer[]; levelId: LevelId; difficulty: Difficulty; mode: GameMode; running: boolean }

/** Handed to the app on every machine when a run starts. */
export interface NetLaunch {
  readonly setup: RunSetup; readonly localSlots: number[]; readonly isHost: boolean;
  /** joined while the run was already going: skip the "everyone is loading" screen */
  readonly late: boolean;
  /** Call once, after `loadDef(setup.levelId)`. Rejecting versions happens here: throws NetError('version'). */
  createSession(def: LevelDef): NetSession;
  /** own loading progress 0..1, shown to the others */
  progress(p: number): void;
  /** Call when the diorama is ready to be shown. Resolves on all machines together when everyone is; rejects with NetError if the room closes first. */
  ready(): Promise<void>;
  /** everyone in the room with their loading progress; changes are announced through LobbyApi.onChange */
  readonly players: readonly RoomPlayer[];
}
export interface RoomHooks {
  changed(): void;
  launch(l: NetLaunch): void;
  /** the host went back to the lobby; the session is finished but the room lives on */
  over(): void;
}
export const infoToWire = (i: RoomInfo): Dict => ({ code: i.code, levelId: i.levelId, difficulty: i.difficulty, mode: i.mode, running: i.running, players: i.players.map((p) => ({ id: p.id, member: p.member, name: p.name, hero: p.hero, color: p.color, ready: p.ready, isHost: p.isHost, ping: p.ping, progress: Math.round(p.progress * 100), away: p.away })) });
export function infoFromWire(v: unknown): RoomInfo {
  const d = (typeof v === 'object' && v !== null ? v : {}) as Dict, a = Array.isArray(d.players) ? d.players.slice(0, 8) : [];
  return { code: text(d.code, 5), levelId: level(d.levelId), difficulty: difficulty(d.difficulty), mode: mode(d.mode), running: d.running === true, players: a.map((x) => { const p = (x ?? {}) as Dict, c = cleanProfile(p); return { id: text(p.id, 24), member: text(p.member, 24), name: c.name, hero: c.hero, color: Math.max(0, c.color), ready: p.ready === true, isHost: p.isHost === true, ping: num(p.ping, 0, 60000, 0), progress: int(p.progress, 0, 100, 0) / 100, away: p.away === true }; }) };
}
export const rosterToWire = (r: NetPlayer[]): Dict[] => r.map((p) => ({ id: p.id, name: p.name, slots: p.slots, color: p.color, ping: p.ping, link: p.link, isHost: p.isHost }));
const LINKS: PlayerLink[] = ['ok', 'lagging', 'loading', 'away'];
export function rosterFromWire(v: unknown, self: string): NetPlayer[] {
  return (Array.isArray(v) ? v.slice(0, 8) : []).map((x) => { const p = (x ?? {}) as Dict, c = cleanProfile(p), id = text(p.id, 24); return { id, name: c.name, slots: Array.isArray(p.slots) ? p.slots.filter((s): s is number => Number.isInteger(s)).slice(0, 4) : [], color: Math.max(0, c.color), ping: num(p.ping, 0, 60000, 0), link: LINKS.includes(p.link as PlayerLink) ? (p.link as PlayerLink) : 'ok', isHost: p.isHost === true, isSelf: id === self }; });
}
/** Turns two rosters into "Ola left", "Kari is back". */
export function notices(a: readonly NetPlayer[], b: readonly NetPlayer[]): NetNotice[] {
  const out: NetNotice[] = [], A = new Map(a.map((p) => [p.id, p])), B = new Map(b.map((p) => [p.id, p])); if (!a.length) return out;
  for (const p of b) { const o = A.get(p.id); if (!o) out.push({ t: 'joined', name: p.name }); else if (o.link !== 'away' && p.link === 'away') out.push({ t: 'away', name: p.name }); else if (o.link === 'away' && p.link !== 'away') out.push({ t: 'back', name: p.name }); }
  for (const p of a) if (!B.has(p.id)) out.push({ t: 'left', name: p.name });
  return out;
}
export const sameRoster = (a: readonly NetPlayer[], b: readonly NetPlayer[]): boolean => a.length === b.length && a.every((p, i) => { const q = b[i]; return p.id === q.id && p.name === q.name && p.link === q.link && p.slots.join() === q.slots.join() && Math.abs(p.ping - q.ping) < 10; });
export type { CleanProfile };
