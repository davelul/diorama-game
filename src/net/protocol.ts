/** Wire messages and their validation. Nothing from a peer is used before it has passed through here. */
import { hashStr } from '@/core/rng';
import type { LevelDef } from '@/levels/types';
import { TOWER_IDS, type Command, type Difficulty, type GameMode, type LevelId, type MoveInput, type RunSetup, type TowerId } from '@/sim/types';
import { BitReader, BitWriter, WireError } from './bits';
import { cleanProfile, type CleanProfile } from './names';
import { schemaSignature } from './schema';
import { DICT, canon, readValue, writeValue, type Json } from './value';

/** Bump when behaviour changes without the layouts changing. */
export const PROTOCOL = 1;
export const SIGNATURE = hashStr(PROTOCOL + schemaSignature() + DICT.join());
export const MAX_PLAYERS = 4;
export const MSG = { CTL: 1, SNAP: 2, INPUT: 3 } as const;

/** Two builds may only play together if the diorama's rules-relevant geometry is identical. */
export function defHash(d: LevelDef): number {
  const h: number[] = []; for (const p of d.plots) h.push(d.height(p.x, p.z)); h.push(d.height(d.spawn.x, d.spawn.z));
  return hashStr(JSON.stringify([d.id, d.bounds, d.colliders, d.paths, d.airPaths, d.plots, d.lamp, d.spawn, d.mechs, d.waveCount, d.startGold, h.map((v) => Math.round(v * 100))]));
}

// ---------- control lane ----------
export type Dict = Record<string, Json>;
export function ctl(m: Record<string, unknown>): Uint8Array<ArrayBuffer> { const w = new BitWriter(256); w.bits(MSG.CTL, 8); writeValue(w, canon(m)); return w.finish(); }
export function readCtl(d: Uint8Array): Dict | null {
  try { const r = new BitReader(d); if (r.bits(8) !== MSG.CTL) return null; const v = readValue(r); return typeof v === 'object' && v !== null && !Array.isArray(v) && typeof v.m === 'string' ? v : null; }
  catch (e) { if (e instanceof WireError || e instanceof RangeError) return null; throw e; }
}
export const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
export const int = (v: unknown, lo: number, hi: number, d: number): number => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : d);
export const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
export function profiles(v: unknown): CleanProfile[] { const a = Array.isArray(v) ? v.slice(0, MAX_PLAYERS) : []; return a.length ? a.map(cleanProfile) : [cleanProfile(null)]; }

const LEVELS: LevelId[] = ['cove', 'mill', 'stave', 'aurora', 'garden', 'temple', 'oasis', 'raincity', 'forge', 'aquarium', 'clouds', 'workshop', 'testbed'];
export const level = (v: unknown): LevelId => (LEVELS.includes(v as LevelId) ? (v as LevelId) : 'cove');
export const difficulty = (v: unknown): Difficulty => (v === 'calm' || v === 'infestation' ? v : 'proper');
export const mode = (v: unknown): GameMode => (v === 'endless' || v === 'daily' ? v : 'campaign');
/** A guest checks what the host sends just as strictly as the other way round. */
export function runSetup(v: unknown): RunSetup | null {
  if (typeof v !== 'object' || v === null) return null; const s = v as Dict, ps = Array.isArray(s.players) ? s.players.slice(0, MAX_PLAYERS) : []; if (!ps.length || !LEVELS.includes(s.levelId as LevelId)) return null;
  const towers = Array.isArray(s.unlockedTowers) ? s.unlockedTowers.filter((t): t is TowerId => TOWER_IDS.includes(t as TowerId)) : undefined;
  return {
    levelId: level(s.levelId), mode: mode(s.mode), difficulty: difficulty(s.difficulty), seed: int(s.seed, -0x7fffffff, 0x7fffffff, 1),
    mutators: Array.isArray(s.mutators) ? s.mutators.filter((m): m is string => typeof m === 'string').map((m) => m.slice(0, 40)).slice(0, 8) : [],
    players: ps.map((p) => { const c = cleanProfile(p); return { playerId: text((p as Dict)?.playerId, 24) || 'p', name: c.name, hero: c.hero, color: Math.max(0, c.color), perks: c.perks }; }),
    ...(towers ? { unlockedTowers: towers } : {}),
  };
}

// ---------- commands ----------
/** Bound commands must run in the very tick their input belongs to, or the predicted position drifts. */
export const isBound = (c: Command): boolean => c.t === 'dash' || c.t === 'q' || c.t === 'r';
/** Returns a clean copy, or null for anything a guest has no business sending. */
export function cleanCommand(v: unknown, def: LevelDef): Command | null {
  if (typeof v !== 'object' || v === null) return null; const c = v as Dict;
  const plot = int(c.plot, 0, def.plots.length - 1, -1), B = def.bounds.type === 'rect' ? Math.max(def.bounds.hx, def.bounds.hz) : def.bounds.r;
  const at = (): { x?: number; z?: number } => (typeof c.x === 'number' && typeof c.z === 'number' && Math.abs(c.x) <= B + 5 && Math.abs(c.z) <= B + 5 ? { x: c.x, z: c.z } : {});
  const branch = c.branch === 'a' || c.branch === 'b' ? c.branch : undefined;
  switch (c.t) {
    case 'select': return plot >= 0 && TOWER_IDS.includes(c.tower as TowerId) ? { t: 'select', plot, tower: c.tower as TowerId, ...(branch && { branch }) } : null;
    case 'build': return plot >= 0 && TOWER_IDS.includes(c.tower as TowerId) ? { t: 'build', plot, tower: c.tower as TowerId } : null;
    case 'upgrade': return plot >= 0 ? (branch ? { t: 'upgrade', plot, branch } : { t: 'upgrade', plot }) : null;
    case 'sell': return plot >= 0 ? { t: 'sell', plot } : null;
    case 'dash': case 'reroll': return { t: c.t };
    case 'q': case 'r': return { t: c.t, ...at() };
    case 'mech': { const index = int(c.index, 0, def.mechs.length - 1, -1); return index >= 0 ? { t: 'mech', index } : null; }
    case 'ready': return typeof c.on === 'boolean' ? { t: 'ready', on: c.on } : null;
    case 'charm': return typeof c.id === 'string' && /^[\w:.-]{1,40}$/.test(c.id) ? { t: 'charm', id: c.id } : null;
    case 'ping': { const p = at(); return p.x !== undefined && p.z !== undefined ? { t: 'ping', x: p.x, z: p.z, kind: int(c.kind, 0, 15, 0) } : null; }
    default: return null; // 'speed' and 'cheat' belong to the host
  }
}

// ---------- guest → host, 30 Hz ----------
export interface InputEntry { seq: number; in: MoveInput[] }
export interface WireCmd { id: number; seq: number; slot: number /* index into the sender's own slots */; cmd: unknown }
export interface InputPacket { run: number; ack: number; ms: number; rtt: number; slots: number; entries: InputEntry[] /* newest first */; cmds: WireCmd[] }
export const REDUNDANCY = 15;
const stick = (v: number): number => { const q = Math.round((v < -1 ? -1 : v > 1 ? 1 : v === v ? v : 0) * 127); return q / 127 + 0; };
/** What the host will see; the predictor must use exactly this. */
export const quantInput = (i: MoveInput | undefined): MoveInput => (i ? { mx: stick(i.mx), mz: stick(i.mz), pour: !!i.pour, focus: Number.isInteger(i.focus) && i.focus > 0 ? i.focus : 0 } : { mx: 0, mz: 0, pour: false, focus: 0 });
const same = (a: MoveInput[], b: MoveInput[]): boolean => a.every((x, i) => x.mx === b[i].mx && x.mz === b[i].mz && x.pour === b[i].pour && x.focus === b[i].focus);
export function writeInput(w: BitWriter, p: InputPacket): Uint8Array<ArrayBuffer> {
  w.reset(); w.bits(MSG.INPUT, 8); w.bits(p.run, 8); w.uv(p.ack); w.bits(p.ms, 32); w.bits(Math.min(1023, Math.round(p.rtt / 2)), 10); w.bits(p.slots - 1, 2);
  const n = Math.min(REDUNDANCY, p.entries.length); w.bits(n, 4); if (n) w.uv(p.entries[0].seq);
  for (let k = 0; k < n; k++) {
    const e = p.entries[k]; if (k) { const s = same(e.in, p.entries[k - 1].in); w.bit(s); if (s) continue; }
    for (const i of e.in) { w.bits(Math.round(i.mx * 127) + 128, 8); w.bits(Math.round(i.mz * 127) + 128, 8); w.bit(i.pour); w.bit(i.focus > 0); if (i.focus > 0) w.uv(i.focus); }
  }
  const c = p.cmds.slice(0, 15); w.bits(c.length, 4); for (const x of c) { w.uv(x.id); w.uv(x.seq); w.bits(x.slot, 2); writeValue(w, canon(x.cmd)); }
  return w.finish();
}
export function readInput(d: Uint8Array): InputPacket {
  const r = new BitReader(d); if (r.bits(8) !== MSG.INPUT) throw new WireError('type');
  const run = r.bits(8), ack = r.uv(), ms = r.bits(32), rtt = r.bits(10) * 2, slots = r.bits(2) + 1, n = r.bits(4), top = n ? r.uv() : 0, entries: InputEntry[] = [];
  for (let k = 0; k < n; k++) {
    if (top - k < 0) throw new WireError('seq');
    if (k && r.bit()) { entries.push({ seq: top - k, in: entries[k - 1].in }); continue; }
    const a: MoveInput[] = []; for (let s = 0; s < slots; s++) { const mx = Math.max(-1, (r.bits(8) - 128) / 127) + 0, mz = Math.max(-1, (r.bits(8) - 128) / 127) + 0, pour = r.bit(); a.push({ mx, mz, pour, focus: r.bit() ? r.uv(0x3fffffff) : 0 }); }
    entries.push({ seq: top - k, in: a });
  }
  const cn = r.bits(4), cmds: WireCmd[] = []; for (let i = 0; i < cn; i++) cmds.push({ id: r.uv(), seq: r.uv(), slot: r.bits(2), cmd: readValue(r) });
  return { run, ack, ms, rtt, slots, entries, cmds };
}

// ---------- host → guest ----------
export interface SnapHead { run: number; seq: number; base: number; tick: number; ms: number; ev: number; paused: boolean; live: boolean; used: number /* newest input consumed, 0 = none */; low: number /* fewest inputs left waiting lately */; cmdAck: number; echo: number; hold: number }
export function writeHead(w: BitWriter, h: SnapHead): void {
  w.bits(MSG.SNAP, 8); w.bits(h.run, 8); w.uv(h.seq); w.uv(h.base ? h.seq - h.base : 0); w.uv(h.tick); w.uv(Math.round(h.ms * 4)); w.uv(h.ev); w.bit(h.paused); w.bit(h.live); w.uv(h.used); w.bits(Math.min(15, h.low), 4); w.uv(h.cmdAck); w.bits(h.echo, 32); w.uv(Math.min(65535, Math.round(h.hold))); w.align();
}
export function readHead(r: BitReader): SnapHead {
  if (r.bits(8) !== MSG.SNAP) throw new WireError('type');
  const run = r.bits(8), seq = r.uv(), d = r.uv(), tick = r.uv(0x3fffffff), ms = r.uv() / 4, ev = r.uv(), paused = r.bit(), live = r.bit(), used = r.uv(), low = r.bits(4), cmdAck = r.uv(), echo = r.bits(32), hold = r.uv(); r.align();
  if (d > seq) throw new WireError('base'); return { run, seq, base: d ? seq - d : 0, tick, ms, ev, paused, live, used, low, cmdAck, echo, hold };
}
