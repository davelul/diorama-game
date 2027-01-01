/** What happened, on its way to the guests: one row per kind of event, both directions at once (io.ts). Kinds without a row travel whole, so a new one can never vanish, only cost a little more. */
import { WireError } from '@/net/bits';
import type { Json } from '@/net/value';
import { SRC_BITS } from './limits';
import { DROP_KINDS, ENEMIES, FOE_ACTS, SRCS } from './names';
import { HERO_IDS } from '@/sim/types';
import { WEAPON_IDS, type SwarmEvent } from '../types';
import type { Io, Place } from './io';

/** a foe by the number the two sides have agreed on, or -1 */ export interface FoeRefs { refOf(id: number): number; idOf(ref: number): number }
type Ev = SwarmEvent & Record<string, unknown>; type Field = (io: Io, e: Ev, k: string, f: FoeRefs) => void;
export const SLOT_BITS = 10; const SLOTS = ['', 'a', 'r', 'dash'] as const;
const at: Field = (io, e) => { io.at(e as unknown as Place); };
const foe: Field = (io, e, k, f) => { const r = io.bit((f.refOf(e[k] as number) ?? -1) >= 0) ? io.n(f.refOf(e[k] as number), SLOT_BITS) : -1; if (r >= 0) { const id = f.idOf(r); (e as Record<string, unknown>)[k] = id; } else (e as Record<string, unknown>)[k] = io.sv(e[k] as number); };
const set = (g: (io: Io, v: never) => unknown): Field => (io, e, k) => { (e as Record<string, unknown>)[k] = g(io, e[k] as never); };
const by = set((io, v: number) => io.n(v + 1, 3) - 1), dir = set((io, v: number) => io.a(v, 9)), num = set((io, v: number) => io.uv(Math.round(v))), len = set((io, v: number) => io.q(v, 1 / 16, 11)), sec = set((io, v: number) => io.uv(Math.round(v * 30)) / 30), yes = set((io, v: boolean) => io.bit(v)), half = set((io, v: number) => io.uv(Math.round(v * 2)) / 2);
const src = set((io, v: never) => io.of(SRCS, v, SRC_BITS)), arm = set((io, v: never) => io.of(WEAPON_IDS, v, 5)), kind = set((io, v: never) => io.of(DROP_KINDS, v, 5)), who = set((io, v: never) => io.of(HERO_IDS, v, 4)), pest = set((io, v: never) => io.of(ENEMIES, v, 6)), deed = set((io, v: never) => io.of(FOE_ACTS, v, 4)), /** none, a, r, dash */ slot = set((io, v: never) => io.of(SLOTS, v ?? '', 2) || undefined), spot: Field = (io, e) => { const p = { x: (e.tx as number) ?? 0, z: (e.tz as number) ?? 0 }; io.at(p); e.tx = p.x as never; e.tz = p.z as never; }, any = set((io, v: unknown) => io.json(v));
const line: Field = (io, e) => { const l = (e.pts as [number, number][] | undefined) ?? [], n = Math.min(24, io.uv(Math.min(24, l.length))), out: [number, number][] = []; for (let i = 0; i < n; i++) { const p = { x: l[i]?.[0] ?? 0, z: l[i]?.[1] ?? 0 }; io.at(p); out.push([p.x, p.z]); } (e as Record<string, unknown>).pts = out; };

type Kind = SwarmEvent['e'];
/** Order is part of the protocol (hashed into the handshake). `x` stands for the whole place. */
const ROWS: [Kind, Record<string, Field>][] = [
  ['fire', { by, weapon: arm, evolved: yes, x: at, dir, r: len, arc: dir, step: num }], ['boom', { by, src, evolved: yes, x: at, r: len }], ['chain', { by, pts: line, evolved: yes, src: any }],
  ['level', { level: num }], ['draft', { seq: num }], ['pick', { by, choice: any }], ['evolve', { by, weapon: arm }], ['chest', { by, n: num, x: at }],
  ['hurt', { by, dmg: half, x: at, from: foe }], ['heal', { by, v: half }], ['shieldhit', { by }], ['down', { by, x: at }], ['up', { by, who: by, x: at }], ['out', { by }],
  ['dash', { by, x: at, dir }], ['ult', { by, hero: who, x: at, dir }], ['relicfx', { by, id: any, x: at, r: len }], ['buff', { by, id: any, dur: sec }], ['crate', { id: num, kind: any, x: at }],
  ['boss', { id: foe, type: pest, x: at }], ['bossdown', { id: foe, type: pest, x: at }], ['act', { id: foe, act: deed, x: at, dur: sec }], ['tell', { id: foe, x: at, r: len, dir, len, dur: sec }], ['burst', { what: any, x: at, r: len }],
  ['arena', { what: any, x: at, r: len, dur: sec, dir: any, len: any }], ['phase', { phase: any }], ['ping', { by, x: at, kind: num }], ['denied', { by, why: any, slot }],
  ['cast', { by, hero: who, slot, x: at, tx: spot, dir }], ['react', { k: set((io, v: number) => io.n(v, 3)), x: at, by }], ['slip', { by }],
];
const INDEX = new Map(ROWS.map((r, i) => [r[0], i])), KEYS = ROWS.map((r) => Object.entries(r[1])), REST = 63;
export const eventSignature = (): string => ROWS.map((r) => r[0] + ':' + Object.keys(r[1]).join()).join(';');
/** Looks and sounds only: told once, not again when it gets lost. */
export const isLight = (e: SwarmEvent): boolean => e.e === 'fire' || e.e === 'chain' || e.e === 'ping' || (e.e === 'boom' && e.r < 6) || (e.e === 'heal' && e.v < 5);
/** Told by the entities themselves, not as events: blows are gathered per packet, deaths, drops and pickups come with whom they concern. */
export const isCarried = (e: SwarmEvent): boolean => e.e === 'hit' || e.e === 'die' || e.e === 'drop' || e.e === 'pickup';
/** Writes `e`, or reads one when it is null. */
export function event(io: Io, e: SwarmEvent | null, f: FoeRefs): SwarmEvent {
  const i = io.n(e ? INDEX.get(e.e) ?? REST : 0, 6); if (i === REST) { const o = io.json(e) as unknown as SwarmEvent; if (typeof o !== 'object' || o === null || typeof o.e !== 'string') throw new WireError('event'); return o; }
  const row = KEYS[i]; if (!row) throw new WireError('event kind'); const o = { ...(e ?? {}), e: ROWS[i][0] } as Ev; for (const [k, g] of row) g(io, o, k, f); return o;
}
export type { Json };
