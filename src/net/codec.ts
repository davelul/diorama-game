/**
 * GameState ⇄ frames ⇄ bytes.
 * A `Frame` is one quantised, immutable picture of the state. Snapshots are deltas between two frames the client is known to have, so packet loss never
 * needs a resend: the next snapshot is simply encoded against the last frame the client acknowledged.
 */
import type { GameState, SimEvent } from '@/sim/types';
import { WireError, type BitReader, type BitWriter } from './bits';
import { canon, equal, readDelta, readValue, writeDelta, writeValue, type Json } from './value';
import { ANG, EVENTS, EVENT_CODE, TABLES, defaults, pack, readRec, unpack, value, writeRec, type Layout, type Rec } from './schema';

export interface Tab { ids: number[]; recs: Map<number, Rec> }
export interface Frame {
  seq: number; tick: number;
  /** host clock (ms) at which this tick logically happened */
  ms: number;
  root: Record<string, Json>;
  /** parallel to TABLES; null when the array was missing or unusable and travels inside `root` instead */
  tabs: (Tab | null)[];
  /** number of events emitted up to and including this frame */
  ev: number;
}
/** Exact tick at which each entity appeared / vanished, so clients show nothing a tick early or late. */
export interface Lives { born: Map<number, number>[]; died: Map<number, number>[] }
export const newLives = (): Lives => ({ born: TABLES.map(() => new Map()), died: TABLES.map(() => new Map()) });

const EMPTY: Record<string, Json> = {};
const MAX_ENT = 4096;
const TAB_KEYS = new Set(TABLES.map((t) => t.key));
export const nowOf = (root: Record<string, Json>): number => { const t = root.time; return typeof t === 'number' && Math.abs(t) < 1e7 ? Math.round(t * 60) : 0; };

export function buildFrame(s: GameState, seq: number, ms: number, ev: number, prev: Frame | null): Frame {
  const st = s as unknown as Record<string, unknown>, fresh = !prev || (seq & 7) === 0;
  const root: Record<string, Json> = {}, tabs: (Tab | null)[] = [];
  for (let t = 0; t < TABLES.length; t++) {
    const l = TABLES[t], arr = st[l.key]; let tab: Tab | null = null;
    if (Array.isArray(arr) && arr.length <= MAX_ENT) {
      tab = { ids: [], recs: new Map() }; const pt = prev?.tabs[t];
      for (const o of arr as Record<string, unknown>[]) {
        const id = o?.id as number;
        if (!Number.isInteger(id) || id < 0 || id > 0x3fffffff || tab.recs.has(id)) { tab = null; break; }
        tab.ids.push(id); tab.recs.set(id, pack(l, o, pt?.recs.get(id), fresh));
      }
    }
    tabs.push(tab);
  }
  for (const k in st) {
    if (TAB_KEYS.has(k) && tabs[TABLES.findIndex((t) => t.key === k)]) continue;
    const c = canon(st[k]), p = prev?.root[k]; root[k] = p !== undefined && equal(p, c) ? p : c;
  }
  return { seq, tick: s.tick, ms, root, tabs, ev };
}

const tmp: number[] = [];
export function writeFrame(w: BitWriter, base: Frame | null, cur: Frame, lives: Lives): void {
  writeDelta(w, base?.root ?? EMPTY, cur.root);
  const now = nowOf(cur.root), dt = base ? cur.tick - base.tick : 0;
  for (let t = 0; t < TABLES.length; t++) {
    const l = TABLES[t], c = cur.tabs[t]; w.bit(c !== null); if (!c) continue;
    const b = base?.tabs[t] ?? null, order: number[] = [];
    let kept = 0; if (b) for (const id of b.ids) if (c.recs.has(id)) kept++;
    if (b) { const all = kept === b.ids.length; w.bit(all); for (const id of b.ids) { const live = c.recs.has(id); if (!all) { w.bit(live); if (!live) w.bits(age(cur.tick, lives.died[t].get(id)), 5); } if (live) order.push(id); } }
    const fresh = kept === c.ids.length ? [] : c.ids.filter((id) => !b?.recs.has(id));
    w.uv(fresh.length); let last = b && b.ids.length ? b.ids[b.ids.length - 1] : 0;
    for (const id of fresh) { w.sv(id - last); last = id; w.bits(age(cur.tick, lives.born[t].get(id)), 5); order.push(id); }
    for (const id of order) writeRec(w, l, b?.recs.get(id) ?? null, c.recs.get(id)!, dt, now, tmp);
    let same = true; for (let i = 0; i < order.length; i++) if (order[i] !== c.ids[i]) { same = false; break; }
    w.bit(same); if (!same) { const at = new Map(order.map((id, i) => [id, i])); for (const id of c.ids) w.uv(at.get(id)!); }
  }
}
const age = (tick: number, at: number | undefined): number => (at === undefined ? 0 : Math.min(31, Math.max(0, tick - at)));

export function readFrame(r: BitReader, base: Frame | null, seq: number, tick: number, ms: number, ev: number, lives: Lives): Frame {
  const root = readDelta(r, base?.root ?? EMPTY);
  if (typeof root !== 'object' || root === null || Array.isArray(root)) throw new WireError('root');
  const now = nowOf(root), dt = base ? tick - base.tick : 0, tabs: (Tab | null)[] = [];
  for (let t = 0; t < TABLES.length; t++) {
    const l = TABLES[t]; if (!r.bit()) { tabs.push(null); continue; }
    const b = base?.tabs[t] ?? null, order: number[] = [];
    if (b) { const all = r.bit(); for (const id of b.ids) { if (all || r.bit()) order.push(id); else { const a = r.bits(5); if (!lives.died[t].has(id)) lives.died[t].set(id, tick - a); } } }
    const n = r.uv(MAX_ENT); let last = b && b.ids.length ? b.ids[b.ids.length - 1] : 0;
    for (let i = 0; i < n; i++) { const id = last + r.sv(); if (id < 0 || id > 0x3fffffff) throw new WireError('id'); last = id; const a = r.bits(5); if (!lives.born[t].has(id)) lives.born[t].set(id, tick - a); order.push(id); }
    const recs = new Map<number, Rec>();
    for (const id of order) { if (recs.has(id)) throw new WireError('dup'); recs.set(id, readRec(r, l, b?.recs.get(id) ?? null, dt, now)); }
    let ids = order;
    if (!r.bit()) { ids = []; const seen = new Set<number>(); for (let i = 0; i < order.length; i++) { const j = r.uv(order.length - 1); if (seen.has(j)) throw new WireError('perm'); seen.add(j); ids.push(order[j]); } }
    tabs.push({ ids, recs });
  }
  return { seq, tick, ms, root, tabs, ev };
}

// ---------- events ----------
export interface LoggedEvent { i: number; tick: number; ev: SimEvent }
const COSMETIC = new Set(['hit', 'shot', 'impact', 'chain', 'pulse', 'pour', 'coin', 'pickup', 'spawn', 'split', 'shieldbreak', 'heal', 'charmfx']);
/** Losing one of these is invisible; they are sent three times and then forgotten. Everything else is repeated until acknowledged. */
export const isCosmetic = (e: SimEvent): boolean => COSMETIC.has(e.e);

/** `list` must be in index order. */
export function writeEvents(w: BitWriter, list: LoggedEvent[], tick: number): void {
  const last: (Rec | null)[] = EVENTS.map(() => null); let pi = -1, pt = tick;
  w.uv(list.length); if (list.length) w.uv(list[0].i);
  for (const { i, tick: t, ev } of list) {
    if (pi >= 0) w.sv(i - pi - 1);
    pi = i; w.sv(pt - t); pt = t;
    const c = EVENT_CODE.get(ev.e);
    if (c === undefined) { w.bits(31, 5); writeValue(w, canon(ev)); continue; }
    w.bits(c, 5); const l = EVENTS[c], rec = pack(l, ev as unknown as Record<string, unknown>, undefined, true); writeRec(w, l, last[c], rec, 0, 0, tmp); last[c] = rec;
  }
}
export function readEvents(r: BitReader, tick: number): LoggedEvent[] {
  const last: (Rec | null)[] = EVENTS.map(() => null), out: LoggedEvent[] = [], n = r.uv(8192); let i = n ? r.uv() : 0, t = tick;
  for (let k = 0; k < n; k++) {
    if (k) i += r.sv() + 1;
    t -= r.sv(); const c = r.bits(5);
    if (c === 31) { const v = readValue(r); if (typeof v !== 'object' || v === null || Array.isArray(v) || typeof v.e !== 'string') throw new WireError('event'); out.push({ i, tick: t, ev: v as unknown as SimEvent }); continue; }
    const l = EVENTS[c]; if (!l) throw new WireError('event code');
    const rec = readRec(r, l, last[c], 0, 0); last[c] = rec;
    const o: Record<string, unknown> = { e: l.key }; unpack(l, rec, o); out.push({ i, tick: t, ev: o as unknown as SimEvent });
  }
  return out;
}

// ---------- plain state from a single frame (initial state, tests, self-check) ----------
export function frameToState(f: Frame): GameState {
  const s = canon(f.root) as Record<string, unknown>;
  TABLES.forEach((l, t) => { const tab = f.tabs[t]; if (tab) s[l.key] = tab.ids.map((id) => entity(l, id, tab.recs.get(id)!)); });
  return s as unknown as GameState;
}
export function entity(l: Layout, id: number, r: Rec): Record<string, unknown> {
  const o: Record<string, unknown> = { id }; unpack(l, r, o);
  if ('x' in l.ix) { o.px = o.x; o.pz = o.z; } if ('y' in l.ix) o.py = o.y; if ('dir' in l.ix) o.pdir = o.dir;
  return o;
}

const SKIP = new Set(['px', 'py', 'pz', 'pdir']);
/** Paths at which `b` differs (a field left out counts as its default) from `a` by more than the wire precision. Used by tests and by the dev-time self-check of the host. */
export function diffState(a: GameState, b: GameState, slowToo = true): string[] {
  const out: string[] = [], A = a as unknown as Record<string, unknown>, B = b as unknown as Record<string, unknown>;
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const l = TABLES.find((t) => t.key === k), x = A[k], y = B[k];
    if (!l || !Array.isArray(x) || !Array.isArray(y)) { diffAny(x, y, k, out); continue; }
    if (x.length !== y.length) { out.push(`${k}.length ${x.length} vs ${y.length}`); continue; }
    x.forEach((o: Record<string, unknown>, i) => {
      const p = y[i] as Record<string, unknown>;
      for (const f of new Set([...Object.keys(o), ...Object.keys(p)])) {
        if (SKIP.has(f)) continue;
        const F = l.fields[l.ix[f]], u = o[f] ?? (F && value(F, F.def)), v = p[f] ?? (F && value(F, F.def)), at = `${k}[${i}].${f}`;
        if (F && typeof u === 'number' && typeof v === 'number' && Number.isFinite(u)) {
          if (F.slow && !slowToo) continue;
          let d = Math.abs(u - v), tol = F.t === 'a' ? Math.PI / ANG + 1e-6 : 0.5 / (F.t === 't' ? 60 : F.m) + 1e-6 + Math.abs(u) * 1e-7;
          if (F.t === 'a') { d %= Math.PI * 2; d = Math.min(d, Math.PI * 2 - d); }
          if (F.t === 'i') tol = 0;
          if (!(d <= tol)) out.push(`${at} ${u} vs ${v}`);
        } else diffAny(u, v, at, out);
      }
    });
  }
  return out;
}
function diffAny(a: unknown, b: unknown, at: string, out: string[]): void {
  if (Object.is(a, b) || a === b) return;
  if (typeof a === 'number' && typeof b === 'number') { if (!(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a)))) out.push(`${at} ${a} vs ${b}`); return; }
  if (typeof a === 'object' && typeof b === 'object' && a && b) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffAny((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`, out); return; }
  out.push(`${at} ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
}
export { value };
