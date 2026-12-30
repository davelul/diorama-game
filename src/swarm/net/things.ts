/**
 * What flies, burns, helps and lies about. Each thing is told once, together with the line it follows, and again only when it leaves that line; both sides work out from the line where it is.
 * All times on the wire are ticks in which the world moved (it stands still while cards are on the table); `shift` = those minus the ticks of `state.time`, which differ after dawn.
 */
import { lerpAngle, wrapAngle } from '@/core/math';
import { TICK, type Area, type AreaKind, type Drop, type DropKind, type Helper, type HelperKind, type Shot, type ShotKind, type SwarmHero, type SwarmState } from '../types';
import { FLY } from '../sim/drops';
import type { Io } from './io';
import { AREA_KINDS, DROP_KINDS, HELPER_KINDS, SHOT_KINDS } from './names';

export interface World { s: SwarmState; shift: number }
export interface Line { /** the tick these numbers are from */ t: number; id: number }
/** One table of the state. `E` as the game knows it, `L` as it is told. */
export interface Kind<E extends { id: number }, L extends Line> {
  readonly key: 'shots' | 'areas' | 'helpers' | 'drops'; /** bits of a number in this table */ readonly bits: number;
  list(s: SwarmState): E[];
  /** the line it follows from now on */ take(e: E, t: number, w: World, was: L | null, r0: number): L;
  /** is it somewhere else than the line says? */ left(e: E, l: L, t: number, w: World): boolean;
  /** `full`: to somebody who has never heard of it. `now`: tick of the packet */ code(io: Io, l: L, full: boolean, now: number): void; blank(): L;
  /** ends by itself at this tick, Infinity = never */ end(l: L): number;
  make(l: L, w: World): E;
  /** the thing one tick later, following the line; `ease`: what is left of the distance to where it was drawn before the line changed */ step(e: E, l: L, t: number, w: World, ease: Ease): void;
}
export interface Ease { x: number; z: number; h: number; d: number }
const sec = (t: number): number => t * TICK, tick = (w: World, s: number): number => Math.round(s / TICK) + w.shift, last = (w: World, s: number): number => Math.ceil(s / TICK - 1e-6) + w.shift, date = (w: World, t: number): number => (t - w.shift) * TICK, ENDLESS = 1e7;
const ago = (io: Io, now: number, t: number, n: number): number => now - io.n(now - t, n);
const calm = (e: Ease, k: number): void => { e.x *= k; e.z *= k; e.h *= k; e.d *= k; };

export interface ShotLine extends Line { kind: ShotKind; owner: number; x: number; z: number; h: number; dir: number; speed: number; vx: number; vz: number; vh: number; r: number; born: number; end: number; evolved: boolean; crit: boolean }
export const shots: Kind<Shot, ShotLine> = {
  key: 'shots', bits: 10, list: (s) => s.shots, end: (l) => l.end,
  take(e, t, w, was) {
    let vx = Math.sin(e.dir) * e.speed, vz = Math.cos(e.dir) * e.speed, vh = 0; if (was) { const mx = (e.x - e.px) / TICK, mz = (e.z - e.pz) / TICK; if (Math.abs(mx - vx) + Math.abs(mz - vz) > 0.8) { vx = mx; vz = mz; } vh = (e.h - e.ph) / TICK; if (Math.abs(vh) < 0.3) vh = 0; }
    const end = last(w, e.bornT + e.life); return { t, id: e.id, kind: e.kind, owner: e.owner, x: e.x, z: e.z, h: e.h, dir: e.dir, speed: e.speed, vx, vz, vh, r: e.r, born: tick(w, e.bornT), end: was && end > was.end ? end + 12 : end, evolved: e.evolved, crit: e.crit };
  },
  left(e, l, t, w) { const n = sec(t - l.t), end = last(w, e.bornT + e.life); return Math.abs(l.x + l.vx * n - e.x) + Math.abs(l.z + l.vz * n - e.z) > 0.4 || Math.abs(l.h + l.vh * n - e.h) > 0.6 || Math.abs(wrapAngle(l.dir - e.dir)) > 0.35 || end > l.end || end < l.end - 14; },
  code(io, l, full, now) {
    l.t = ago(io, now, l.t, 5); io.at(l); l.h = io.q(l.h, 1 / 8, 7); l.dir = io.a(l.dir, 9); l.speed = io.q(l.speed, 1 / 4, 8); const vx = Math.sin(l.dir) * l.speed, vz = Math.cos(l.dir) * l.speed;
    if (io.bit(Math.abs(vx - l.vx) + Math.abs(vz - l.vz) > 0.5)) { l.vx = io.s(l.vx, 1 / 4, 9); l.vz = io.s(l.vz, 1 / 4, 9); } else { l.vx = vx; l.vz = vz; } l.vh = io.bit(l.vh !== 0) ? io.s(l.vh, 1 / 4, 8) : 0; l.end = l.t + io.uv(l.end - l.t);
    if (full) { l.kind = io.of(SHOT_KINDS, l.kind, 5); l.owner = io.n(l.owner + 1, 3) - 1; l.r = io.q(l.r, 1 / 16, 6); l.born = ago(io, now, l.born, 6); l.evolved = io.bit(l.evolved); l.crit = io.bit(l.crit); }
  },
  blank: () => ({ t: 0, id: 0, kind: 'arrow', owner: 0, x: 0, z: 0, h: 0, dir: 0, speed: 0, vx: 0, vz: 0, vh: 0, r: 0, born: 0, end: 0, evolved: false, crit: false }),
  make: (l, w) => ({ id: l.id, kind: l.kind, owner: l.owner, x: l.x, z: l.z, px: l.x, pz: l.z, h: l.h, ph: l.h, dir: l.dir, speed: l.speed, r: l.r, bornT: date(w, l.born), life: sec(l.end - l.born), evolved: l.evolved, crit: l.crit }),
  step(e, l, t, w, q) { const n = sec(t - l.t); e.px = e.x; e.pz = e.z; e.ph = e.h; calm(q, 0.8); e.x = l.x + l.vx * n + q.x; e.z = l.z + l.vz * n + q.z; e.h = Math.max(0, l.h + l.vh * n + q.h); e.dir = lerpAngle(e.dir, l.dir, 0.5); e.speed = l.speed; e.life = date(w, l.end) - e.bornT; },
};

export interface AreaLine extends Line { kind: AreaKind; owner: number; to: number; /** attached ones: distance from their figure */ x: number; z: number; vx: number; vz: number; r: number; vr: number; dir: number; w: number; len: number; v: number; born: number; end: number; evolved: boolean }
const base = (s: SwarmState, to: number): { x: number; z: number } => (to >= 0 ? s.heroes[to] : undefined) ?? NOWHERE, NOWHERE = { x: 0, z: 0 };
const until = (w: World, e: Area, was: AreaLine | null): number => { if (e.dur > 1e4) return ENDLESS; const end = last(w, e.bornT + e.dur); return was && end > was.end ? end + 12 : end; };
export const areas: Kind<Area, AreaLine> = {
  key: 'areas', bits: 8, list: (s) => s.areas, end: (l) => l.end,
  take(e, t, w, was, r0) {
    const b = base(w.s, e.to), known = was !== null, k = (v: number, least: number): number => (known && Math.abs(v) > least ? v : 0);
    return { t, id: e.id, kind: e.kind, owner: e.owner, to: e.to, x: e.x - b.x, z: e.z - b.z, vx: e.to < 0 ? k((e.x - e.px) / TICK, 0.1) : 0, vz: e.to < 0 ? k((e.z - e.pz) / TICK, 0.1) : 0, r: e.r, vr: k((e.r - r0) / TICK, 0.1), dir: e.dir, w: k(wrapAngle(e.dir - e.pdir) / TICK, 0.05), len: e.len, v: e.v, born: tick(w, e.bornT), end: until(w, e, was), evolved: e.evolved };
  },
  left(e, l, t, w) { const n = sec(t - l.t), b = base(w.s, e.to), end = until(w, e, null); return e.to !== l.to || e.v !== l.v || e.evolved !== l.evolved || end > l.end || end < l.end - 14 || Math.abs(l.x + l.vx * n + b.x - e.x) + Math.abs(l.z + l.vz * n + b.z - e.z) > 0.25 || Math.abs(l.r + l.vr * n - e.r) > 0.12 || Math.abs(l.len - e.len) > 0.25 || Math.abs(wrapAngle(l.dir + l.w * n - e.dir)) > 0.12; },
  code(io, l, full, now) {
    l.t = ago(io, now, l.t, 5); l.to = io.n(l.to + 1, 3) - 1; if (l.to >= 0) { l.x = io.s(l.x, 1 / 16, 8); l.z = io.s(l.z, 1 / 16, 8); } else { io.at(l); if (io.bit(l.vx !== 0 || l.vz !== 0)) { l.vx = io.s(l.vx, 1 / 8, 9); l.vz = io.s(l.vz, 1 / 8, 9); } else l.vx = l.vz = 0; }
    l.r = io.q(l.r, 1 / 32, 10); l.vr = io.bit(l.vr !== 0) ? io.s(l.vr, 1 / 16, 10) : 0; l.dir = io.a(l.dir, 9); l.w = io.bit(l.w !== 0) ? io.s(l.w, 1 / 64, 11) : 0; l.len = io.bit(l.len > 0) ? io.q(l.len, 1 / 16, 10) : 0; l.v = io.bit(l.v !== 0) ? (io.json(l.v) as number) : 0; if (typeof l.v !== 'number') l.v = 0;
    l.end = io.bit(l.end >= ENDLESS) ? ENDLESS : now + io.sv(l.end - now); l.evolved = io.bit(l.evolved); if (full) { l.kind = io.of(AREA_KINDS, l.kind, 5); l.owner = io.n(l.owner + 1, 3) - 1; l.born = now - io.uv(now - l.born); }
  },
  blank: () => ({ t: 0, id: 0, kind: 'fire', owner: 0, to: -1, x: 0, z: 0, vx: 0, vz: 0, r: 0, vr: 0, dir: 0, w: 0, len: 0, v: 0, born: 0, end: 0, evolved: false }),
  make: (l, w) => ({ id: l.id, kind: l.kind, owner: l.owner, to: l.to, x: l.x, z: l.z, px: l.x, pz: l.z, r: l.r, dir: l.dir, pdir: l.dir, len: l.len, v: l.v, bornT: date(w, l.born), dur: l.end >= ENDLESS ? 1e9 : sec(l.end - l.born), evolved: l.evolved }),
  step(e, l, t, w, q) {
    const n = sec(t - l.t), b = base(w.s, l.to); e.px = e.x; e.pz = e.z; e.pdir = e.dir; calm(q, 0.75); e.to = l.to; e.x = b.x + l.x + l.vx * n + q.x; e.z = b.z + l.z + l.vz * n + q.z; e.r = Math.max(0, l.r + l.vr * n + q.h); e.dir = l.dir + l.w * n + q.d;
    if (Math.abs(e.dir - e.pdir) > 3.2) e.pdir += Math.round((e.dir - e.pdir) / (Math.PI * 2)) * Math.PI * 2; e.len = l.len; e.v = l.v; e.evolved = l.evolved; e.dur = l.end >= ENDLESS ? 1e9 : date(w, l.end) - e.bornT;
  },
};

export interface HelperLine extends Line { kind: HelperKind; owner: number; x: number; z: number; vx: number; vz: number; dir: number; moving: number; shot: number; born: number; end: number }
export const helpers: Kind<Helper, HelperLine> = {
  key: 'helpers', bits: 7, list: (s) => s.helpers, end: () => Infinity,
  take: (e, t, w, was) => ({ t, id: e.id, kind: e.kind, owner: e.owner, x: e.x, z: e.z, vx: was ? (e.x - e.px) / TICK : 0, vz: was ? (e.z - e.pz) / TICK : 0, dir: e.dir, moving: e.moving, shot: tick(w, e.shotT), born: tick(w, e.bornT), end: tick(w, e.bornT + Math.min(9999, e.ttl)) }),
  left(e, l, t, w) { const n = sec(t - l.t); return Math.abs(l.x + l.vx * n - e.x) + Math.abs(l.z + l.vz * n - e.z) > 0.3 || Math.abs(wrapAngle(l.dir - e.dir)) > 0.35 || Math.abs(l.moving - e.moving) > 0.4 || tick(w, e.shotT) > l.shot; },
  code(io, l, full, now) { l.t = ago(io, now, l.t, 5); io.at(l); if (io.bit(Math.abs(l.vx) + Math.abs(l.vz) > 0.1)) { l.vx = io.s(l.vx, 1 / 8, 9); l.vz = io.s(l.vz, 1 / 8, 9); } else l.vx = l.vz = 0; l.dir = io.a(l.dir, 7); l.moving = io.q(l.moving, 1 / 3, 2); l.shot = ago(io, now, l.shot, 6); if (full) { l.kind = io.of(HELPER_KINDS, l.kind, 3); l.owner = io.n(l.owner + 1, 3) - 1; l.born = ago(io, now, l.born, 6); l.end = now + io.uv(Math.max(0, l.end - now)); } },
  blank: () => ({ t: 0, id: 0, kind: 'tin', owner: 0, x: 0, z: 0, vx: 0, vz: 0, dir: 0, moving: 0, shot: 0, born: 0, end: 0 }),
  make: (l, w) => ({ id: l.id, kind: l.kind, owner: l.owner, x: l.x, z: l.z, px: l.x, pz: l.z, dir: l.dir, pdir: l.dir, moving: l.moving, shotT: date(w, l.shot), bornT: date(w, l.born), ttl: sec(l.end - l.born) }),
  step(e, l, t, w, q) { const n = sec(t - l.t); e.px = e.x; e.pz = e.z; e.pdir = e.dir; calm(q, 0.8); e.x = l.x + l.vx * n + q.x; e.z = l.z + l.vz * n + q.z; e.dir = lerpAngle(e.dir, l.dir, 0.35); e.moving = l.moving; e.shotT = date(w, l.shot); },
};

/** `v`: how fast it flies already */
export interface DropLine extends Line { kind: DropKind; x: number; z: number; to: number; value: number; born: number; v: number }
export const drops: Kind<Drop, DropLine> = {
  key: 'drops', bits: 10, list: (s) => s.drops, end: () => Infinity,
  take: (e, t, w) => ({ t, id: e.id, kind: e.kind, x: e.x, z: e.z, to: e.to, value: e.value, born: tick(w, e.bornT), v: FLY.v0 }),
  left: (e, l) => e.to !== l.to || e.kind !== l.kind,
  code(io, l, full, now) { l.t = ago(io, now, l.t, 5); l.to = io.n(l.to + 1, 3) - 1; l.kind = io.of(DROP_KINDS, l.kind, 5); if (full) { io.at(l); l.value = io.uv(Math.round(l.value)); l.born = ago(io, now, l.born, 5); } },
  blank: () => ({ t: 0, id: 0, kind: 'glim1', x: 0, z: 0, to: -1, value: 1, born: 0, v: FLY.v0 }),
  make: (l, w) => ({ id: l.id, kind: l.kind, x: l.x, z: l.z, px: l.x, pz: l.z, value: l.value, bornT: date(w, l.born), to: l.to }),
  step(e, l, _t, w) {
    e.px = e.x; e.pz = e.z; e.to = l.to; e.kind = l.kind; const h: SwarmHero | undefined = l.to >= 0 ? w.s.heroes[l.to] : undefined; if (!h) { l.v = FLY.v0; return; }
    l.v = Math.min(FLY.max, l.v + FLY.acc * TICK); const dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, l.v * TICK) / d; e.x += dx * k; e.z += dz * k;
  },
};
export const KINDS = [shots, areas, helpers, drops] as unknown as readonly Kind<{ id: number }, Line>[];
