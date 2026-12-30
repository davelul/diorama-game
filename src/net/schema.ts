/**
 * Hand-packed layouts for the hot arrays of GameState and for the frequent SimEvents.
 * A record is a list of integers (one per field, quantised) plus `x`: a canonical object with every key the layout does not know, or could not represent.
 * Predictors guess a field from the baseline record so that "moved as expected" costs one bit. They use exact integer/IEEE arithmetic only (no Math.sin),
 * so host and client always agree; a wrong guess only costs bits, never correctness.
 */
import { ENEMY_IDS, HERO_IDS, TOWER_IDS, type BurstKind, type EnemyAct, type Hero, type JamKind, type PickupKind, type ProjectileKind, type SoldierKind, type ZoneKind } from '@/sim/types';
import { WireError, type BitReader, type BitWriter } from './bits';
import { canon, equal, readDelta, writeDelta, type Json } from './value';

/** Fine enough that a rounded position never shows: 1/256 unit is a fifth of a pixel, and a pest's line of travel does not flicker between two directions. */
export const ANG = 4096;
const TAU = Math.PI * 2;
/** sin(i / ANG turns) * 16384, from a Taylor polynomial so it is identical in every engine. */
const SIN = new Int32Array(ANG);
for (let i = 0; i < ANG; i++) {
  let t = i > ANG / 2 ? i - ANG : i; const neg = t < 0; if (neg) t = -t; if (t > ANG / 4) t = ANG / 2 - t;
  const x = t * 0.0015339807878856412, x2 = x * x;
  const s = x * (1 - x2 / 6 * (1 - x2 / 20 * (1 - x2 / 42 * (1 - x2 / 72))));
  SIN[i] = Math.round((neg ? -s : s) * 16384);
}

type Kind = 'q' /* fixed point */ | 'i' /* exact int */ | 'a' /* angle */ | 'e' /* enum */ | 'b' /* bool */ | 't' /* sim time */;
type Pred = (b: ArrayLike<number>, dt: number) => number;
export interface Field { k: string; t: Kind; m: number; list?: readonly string[]; pred?: Pred; /** refreshed every 8th frame only */ slow?: boolean; /** interpolate on the client */ lerp?: boolean; g: number; def: number }
export interface Layout { key: string; fields: Field[]; ix: Record<string, number>; known: Set<string>; index: Map<string, number>[]; groups: number[][] }
export interface Rec { q: number[]; x: Json }

type Opt = { pred?: (ix: Record<string, number>) => Pred; slow?: boolean; lerp?: boolean; def?: number };
type FieldSpec = [k: string, t: Kind, m: number | readonly string[], g: number, o?: Opt];
function layout(key: string, spec: FieldSpec[], skip: string[] = []): Layout {
  const ix: Record<string, number> = {}; spec.forEach((s, i) => { ix[s[0]] = i; });
  const fields = spec.map(([k, t, m, g, o]): Field => ({ k, t, m: typeof m === 'number' ? m : 1, list: typeof m === 'number' ? undefined : m, g, pred: o?.pred?.(ix), slow: o?.slow, lerp: o?.lerp, def: o?.def ?? 0 }));
  const groups: number[][] = []; fields.forEach((f, i) => { (groups[f.g] ??= []).push(i); });
  return { key, fields, ix, known: new Set([...Object.keys(ix), ...skip]), groups, index: fields.map((f) => new Map((f.list ?? []).map((s, i) => [s, i]))) };
}
const MOTION = ['id', 'px', 'py', 'pz', 'pdir'];
const PROJ: ProjectileKind[] = ['arrow', 'bolt', 'firearrow', 'needle', 'pin', 'longshot', 'button', 'bead', 'iron', 'mothball', 'web', 'spit', 'rainarrow', 'spark', 'ink', 'shard'];
const PICK: PickupKind[] = ['coin', 'bigcoin', 'oil', 'spark'];
const SOLD: SoldierKind[] = ['tin', 'nutcracker', 'drummer', 'guard', 'stag'];
const ZONE: ZoneKind[] = ['fire', 'smoke', 'drowsy', 'frost', 'spore', 'web', 'rainarrows', 'static', 'sticky', 'dust', 'mech', 'blot', 'ink', 'seam'];
const ACT: EnemyAct[] = ['', 'windup', 'charge', 'spit', 'summon', 'eat', 'sweep', 'gust', 'dim', 'dive', 'curl', 'roar', 'steal', 'jam', 'chew'];
const JAM: JamKind[] = ['', 'glue', 'web', 'sting', 'dust', 'knock'];
const STATE: Hero['state'][] = ['alive', 'gone'];
const BURST: BurstKind[] = ['seam', 'shards', 'splash', 'blot', 'sign'];
const SRC = ['arrow', 'bolt', 'fire', 'needle', 'blast', 'frost', 'beam', 'spark', 'smoke', 'melee', 'mech', 'thorn', 'blade', 'ink'];

/** walking at `speed` (1/128 u/s) along `dir`, positions in 1/256 u, dt in ticks */
const walkX: Opt = { lerp: true, pred: (ix) => (b, dt) => Math.round(b[ix.x] + b[ix.speed] * dt * SIN[b[ix.dir]] / 245760) };
const walkZ: Opt = { lerp: true, pred: (ix) => (b, dt) => Math.round(b[ix.z] + b[ix.speed] * dt * SIN[(b[ix.dir] + ANG / 4) % ANG] / 245760) };
const run = (k: string): Opt => ({ lerp: true, pred: (ix) => (b, dt) => Math.round(b[ix[k]] + b[ix.speed] * dt / 15) });
const fly = (k: string, v: string): Opt => ({ lerp: true, pred: (ix) => (b, dt) => Math.round(b[ix[k]] + b[ix[v]] * dt / 15) });
/** seconds counting down to 0, in 1/60 */
const down = (k: string): Opt => ({ pred: (ix) => (b, dt) => (b[ix[k]] > 0 ? Math.max(0, b[ix[k]] - 2 * dt) : b[ix[k]]) });
const L: Opt = { lerp: true }, S: Opt = { slow: true };

export const TABLES: Layout[] = [
  layout('heroes', [
    ['x', 'q', 1024, 0, L], ['z', 'q', 1024, 0, L], ['dir', 'a', 0, 0, L], ['aim', 'a', 0, 0, L], ['moving', 'q', 64, 0, L], ['stillT', 'q', 60, 0, L],
    ['dashT', 'q', 240, 1], ['dashCd', 'q', 240, 1, { pred: (ix) => (b, dt) => (b[ix.dashCd] > 0 ? Math.max(0, b[ix.dashCd] - 8 * dt) : b[ix.dashCd]) }], ['dashDir', 'a', 0, 1], ['dashV', 'q', 64, 1], ['speed', 'q', 256, 1], ['qCd', 'q', 60, 1, down('qCd')], ['shotT', 't', 60, 1], ['targetId', 'i', 1, 1], ['flags', 'i', 1, 1], ['nearPlot', 'i', 1, 1], ['nearMech', 'i', 1, 1], ['pourP', 'q', 128, 1], ['nearLamp', 'b', 1, 1],
    ['rCharge', 'q', 1024, 2], ['damage', 'q', 1, 2, S], ['kills', 'i', 1, 2, S], ['coins', 'i', 1, 2, S], ['shotPeriod', 'q', 512, 2],
    ['hero', 'e', HERO_IDS, 3], ['color', 'i', 1, 3], ['state', 'e', STATE, 3], ['range', 'q', 64, 3], ['dashCdMax', 'q', 240, 3], ['qCdMax', 'q', 60, 3], ['freed', 'i', 1, 3], ['oil', 'q', 8, 3], ['built', 'i', 1, 3], ['rerolls', 'i', 1, 3], ['step', 'i', 1, 1],
  ], MOTION),
  layout('enemies', [
    ['x', 'q', 256, 0, walkX], ['z', 'q', 256, 0, walkZ], ['dir', 'a', 0, 0, L], ['s', 'q', 256, 0, run('s')], ['walk', 'q', 256, 0, run('walk')],
    ['hp', 'q', 8, 1], ['hitT', 't', 60, 1], ['flags', 'i', 1, 1], ['speed', 'q', 128, 1], ['alt', 'q', 256, 1, L], ['shield', 'q', 8, 1],
    ['type', 'e', ENEMY_IDS, 2], ['maxHp', 'q', 8, 2], ['maxShield', 'q', 8, 2], ['path', 'i', 1, 2], ['lane', 'q', 64, 2, L], ['scale', 'q', 128, 2, { lerp: true, def: 128 }], ['bornT', 't', 60, 2], ['act', 'e', ACT, 2], ['actT', 't', 60, 2], ['actD', 'q', 60, 2],
  ], MOTION),
  layout('projectiles', [
    ['x', 'q', 128, 0, fly('x', 'vx')], ['z', 'q', 128, 0, fly('z', 'vz')], ['y', 'q', 128, 0, fly('y', 'vy')], ['vy', 'q', 64, 0],
    ['vx', 'q', 64, 1], ['vz', 'q', 64, 1], ['kind', 'e', PROJ, 1], ['owner', 'i', 1, 1], ['crit', 'b', 1, 1],
  ], MOTION),
  layout('pickups', [['x', 'q', 128, 0, L], ['z', 'q', 128, 0, L], ['to', 'i', 1, 1, { def: -1 }], ['kind', 'e', PICK, 1], ['value', 'i', 1, 1, { def: 1 }], ['bornT', 't', 60, 1]], MOTION),
  layout('soldiers', [
    ['x', 'q', 256, 0, L], ['z', 'q', 256, 0, L], ['dir', 'a', 0, 0, L], ['moving', 'q', 64, 0, L],
    ['hp', 'q', 8, 1], ['shotT', 't', 60, 1], ['ttl', 'q', 60, 1, down('ttl')], ['kind', 'e', SOLD, 1], ['owner', 'i', 1, 1], ['maxHp', 'q', 8, 1],
  ], MOTION),
  layout('zones', [['x', 'q', 32, 0, L], ['z', 'q', 32, 0, L], ['r', 'q', 64, 0, L], ['t', 'q', 60, 0, { lerp: true, pred: (ix) => (b, dt) => b[ix.t] + 2 * dt }], ['kind', 'e', ZONE, 1], ['dur', 'q', 60, 1], ['owner', 'i', 1, 1]], MOTION),
  layout('towers', [
    ['aim', 'a', 0, 0, L], ['pitch', 'q', 256, 0, L], ['ramp', 'q', 256, 0, L], ['shotT', 't', 60, 0], ['targetId', 'i', 1, 0],
    ['kills', 'i', 1, 1, S], ['damage', 'q', 1, 1, S], ['hp', 'q', 8, 1], ['disabledT', 'q', 60, 1, down('disabledT')], ['jam', 'e', JAM, 1], ['boost', 'q', 256, 1, { def: 256 }], ['period', 'q', 512, 1],
    ['plot', 'i', 1, 2], ['type', 'e', TOWER_IDS, 2], ['level', 'i', 1, 2, { def: 1 }], ['branch', 'e', ['', 'a', 'b'], 2], ['x', 'q', 256, 2], ['z', 'q', 256, 2], ['maxHp', 'q', 8, 2], ['range', 'q', 64, 2], ['builtT', 't', 60, 2], ['invested', 'q', 1, 2],
  ], MOTION),
];
export const HEROES = 0;

const xz: FieldSpec[] = [['x', 'q', 8, 0], ['z', 'q', 8, 0]], xyz: FieldSpec[] = [...xz, ['y', 'q', 8, 0]];
/** Index in this list is the wire code; 31 = generic. */
export const EVENTS: Layout[] = [
  layout('hit', [...xyz, ['id', 'i', 1, 0], ['dmg', 'q', 4, 0], ['crit', 'b', 1, 0], ['src', 'e', SRC, 0]], ['e']),
  layout('shot', [...xyz, ['owner', 'i', 1, 0], ['kind', 'e', PROJ, 0], ['dir', 'a', 0, 0]], ['e']),
  layout('impact', [...xyz, ['kind', 'e', PROJ, 0], ['r', 'q', 16, 0]], ['e']),
  layout('die', [...xyz, ['id', 'i', 1, 0], ['type', 'e', ENEMY_IDS, 0], ['dir', 'a', 0, 0], ['scale', 'q', 128, 0, { def: 128 }], ['by', 'i', 1, 0]], ['e']),
  layout('spawn', [...xz, ['id', 'i', 1, 0], ['type', 'e', ENEMY_IDS, 0]], ['e']),
  layout('coin', [...xz, ['value', 'i', 1, 0, { def: 1 }]], ['e']),
  layout('pickup', [...xz, ['kind', 'e', PICK, 0], ['value', 'i', 1, 0, { def: 1 }], ['by', 'i', 1, 0]], ['e']),
  layout('pour', [['plot', 'i', 1, 0], ['by', 'i', 1, 0]], ['e']),
  layout('pulse', [...xz, ['tower', 'i', 1, 0], ['type', 'e', TOWER_IDS, 0], ['r', 'q', 16, 0]], ['e']),
  layout('swing', [...xz, ['by', 'i', 1, 0], ['step', 'i', 1, 0], ['dir', 'a', 0, 0], ['reach', 'q', 16, 0], ['arc', 'q', 64, 0], ['dur', 'q', 60, 0], ['up', 'b', 1, 0]], ['e']),
  layout('burst', [...xz, ['kind', 'e', BURST, 0], ['r', 'q', 16, 0], ['dir', 'a', 0, 0], ['by', 'i', 1, 0]], ['e']),
];
export const EVENT_CODE = new Map(EVENTS.map((l, i) => [l.key, i]));

/** Everything that defines the bits on the wire, for the handshake hash. */
export const schemaSignature = (): string => [...TABLES, ...EVENTS].map((l) => l.key + ':' + l.fields.map((f) => [f.k, f.t, f.m, f.g, f.def, f.pred ? 1 : 0, f.list?.join('|') ?? ''].join(',')).join(';')).join('/');

const LIM = 0x3fffffff;
/** Quantise `o` into a record. `prev` lets unchanged extras share a reference and slow fields keep their old value. */
export function pack(l: Layout, o: Record<string, unknown>, prev: Rec | undefined, refreshSlow: boolean): Rec {
  const F = l.fields, n = F.length, q: number[] = new Array(n); let x: Record<string, Json> | null = null;
  for (let i = 0; i < n; i++) {
    const f = F[i], v = o[f.k]; let r = NaN;
    if (f.t === 'e') { const j = l.index[i].get(v as string); if (j !== undefined) r = j; }
    else if (f.t === 'b') { if (typeof v === 'boolean') r = v ? 1 : 0; }
    else if (typeof v === 'number') {
      if (f.t === 'a') { r = Math.round(v / TAU * ANG) % ANG; if (r < 0) r += ANG; }
      else if (f.t === 'i') r = Number.isInteger(v) ? v : NaN;
      else r = Math.round(v * f.m);
    }
    if (!(r >= -LIM && r <= LIM)) { (x ??= {})[f.k] = canon(v); r = f.def; }
    else if (f.slow && prev && !refreshSlow && !(prev.x && f.k in (prev.x as object))) r = prev.q[i];
    q[i] = r + 0;
  }
  for (const k in o) if (!l.known.has(k)) (x ??= {})[k] = canon(o[k]);
  return { q, x: prev && equal(prev.x, x) ? prev.x : x };
}
/** Write a record back into a plain object (motion fields px/pz/pdir are the timeline's business). */
export function unpack(l: Layout, r: Rec, o: Record<string, unknown>, withExtras = true): void {
  const F = l.fields; for (let i = 0; i < F.length; i++) o[F[i].k] = value(F[i], r.q[i]);
  if (withExtras && r.x) for (const k in r.x as Record<string, Json>) o[k] = clone((r.x as Record<string, Json>)[k]);
}
export function clone(v: Json): Json { return typeof v !== 'object' || v === null ? v : canon(v); }
export function value(f: Field, q: number): unknown {
  switch (f.t) { case 'e': return f.list![q]; case 'b': return q !== 0; case 'a': return (q > ANG / 2 ? q - ANG : q) * TAU / ANG; case 'i': return q; default: return q / f.m; }
}
export const defaults = (l: Layout): number[] => l.fields.map((f) => f.def);

const wrap = (d: number): number => ((d + ANG / 2) % ANG + ANG) % ANG - ANG / 2;
/** `now` = current sim time in 1/60 s: a time field that changed most likely became "now". */
export function writeRec(w: BitWriter, l: Layout, base: Rec | null, cur: Rec, dt: number, now: number, res: number[]): void {
  const F = l.fields, bq = base?.q; let any = false;
  for (let i = 0; i < F.length; i++) {
    const f = F[i], v = cur.q[i], b = bq ? bq[i] : f.def; let d: number;
    if (f.t === 't') d = v === b ? 0 : now - v >= 0 ? now - v + 1 : now - v; // 0 = unchanged, else distance from now
    else { const p = bq && f.pred ? f.pred(bq, dt) : b; d = f.t === 'a' ? wrap(v - p) : v - p; }
    res[i] = d; if (d) any = true;
  }
  const bx = base ? base.x : null, xch = !(bx === cur.x || equal(bx, cur.x));
  if (!any && !xch) { w.bit(0); return; }
  w.bit(1);
  for (const g of l.groups) { let ch = false; for (const i of g) if (res[i]) { ch = true; break; } w.bit(ch); if (ch) for (const i of g) w.sv(res[i]); }
  if (xch) writeDelta(w, bx, cur.x); else w.bit(0);
}
export function readRec(r: BitReader, l: Layout, base: Rec | null, dt: number, now: number): Rec {
  const F = l.fields, n = F.length, bq = base?.q, q: number[] = new Array(n), any = r.bit();
  for (let i = 0; i < n; i++) q[i] = 0;
  if (any) for (const g of l.groups) if (r.bit()) for (const i of g) q[i] = r.sv();
  const x = any ? readDelta(r, base ? base.x : null) : base ? base.x : null;
  if (x !== null && (typeof x !== 'object' || Array.isArray(x))) throw new WireError('extras');
  for (let i = 0; i < n; i++) {
    const f = F[i], d = q[i], b = bq ? bq[i] : f.def; let v: number;
    if (f.t === 't') v = d === 0 ? b : d > 0 ? now - d + 1 : now - d;
    else { v = (bq && f.pred ? f.pred(bq, dt) : b) + d; if (f.t === 'a') v = ((v % ANG) + ANG) % ANG; }
    if (f.list && !(v >= 0 && v < f.list.length)) throw new WireError('enum');
    if (!(v >= -2 * LIM && v <= 2 * LIM)) throw new WireError('range');
    q[i] = v;
  }
  return { q, x };
}
