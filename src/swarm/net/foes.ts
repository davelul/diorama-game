/**
 * The crowd on the wire. A guest is not told where 450 pests are 30 times a second: it knows how each of them walks (`stride`: toward a figure, or straight on), moves them itself,
 * and is told of those that have come away from where it must believe them to be. The host keeps the same belief per guest (teller.ts) and so knows which these are.
 */
import { wrapAngle } from '@/core/math';
import { RUSHES } from '../content/pests';
import { FF, TICK, type EnemyId, type Foe, type FoeAct } from '../types';
import type { Io, Place } from './io';
import { ENEMIES, FOE_ACTS } from './names';

/** `who`: the figure it walks toward, `turn` off the straight way; -1: `turn` is the heading itself. `pace` in units a second. */
export interface Gait { who: number; turn: number; pace: number; /** a rush with a timetable: from world tick `from` to `to` at `fast`, straight on; before and after it stands still. `to` 0 or none: no rush */ from?: number; to?: number; fast?: number }
/** nearer than this to its goal nobody walks on */ const TOUCH = 0.85;
/** Whoever winds up for one of these has made up their mind: a straight line, so fast (u/s), for so long (s). The rules' own numbers. */
const LEAPS: Partial<Record<EnemyId, readonly [fast: number, secs: number]>> = RUSHES;
const HELD = FF.FROZEN | FF.STUNNED | FF.ASLEEP; /** ticks a deed of that many seconds takes in the rules */ export const ticksOf = (secs: number): number => Math.ceil(secs * 30 - 0.01);
/** Does this pest rush by a timetable, or is it about to? */
export const isRush = (type: EnemyId, act: FoeAct, flags: number): boolean => !(flags & (HELD | FF.BOSS)) && ((act === 'charge' && !!(flags & FF.CHARGING)) || (act === 'windup' && !!LEAPS[type]));
/** the timetable, from a word written at world tick `p`: so everybody dives when the rules say so, and not when the news comes */
export function timetable(g: Gait, w: FoeWord, p: number): void {
  g.to = 0; if (!isRush(w.type, w.act, w.flags)) return; const end = p - w.ago + ticksOf(w.actD); if (w.act === 'charge') { g.from = p - w.ago; g.to = end; g.fast = w.pace; } else { const [fast, secs] = LEAPS[w.type]!; g.from = end; g.to = end + ticksOf(secs); g.fast = fast; }
}
/** Moves `o` on by `n` ticks (parts of one, and backwards, as well) from world tick `at`. Returns the heading. */
export function stride(o: Place, g: Gait, n: number, goal: Place | undefined, at = 0): number {
  if (g.to) { const a = g.from!, b = g.to, way = (Math.max(a, Math.min(b, at + n)) - Math.max(a, Math.min(b, at))) * g.fast! * TICK; o.x += Math.sin(g.turn) * way; o.z += Math.cos(g.turn) * way; return g.turn; }
  let a = g.turn, len = g.pace * n * TICK; if (g.who >= 0) { if (!goal) return a; const dx = goal.x - o.x, dz = goal.z - o.z; a += Math.atan2(dx, dz); const d = Math.sqrt(dx * dx + dz * dz) - TOUCH; if (len > d) len = Math.max(0, d); }
  if (len) { o.x += Math.sin(a) * len; o.z += Math.cos(a) * len; } return a;
}
const RUSH = FF.CHARGING | FF.CURLED;
/** How it walks right now. `v`: how fast it has really come forward lately; in a throng less than it would like. */
export function gait(f: Foe, v: number, heroes: readonly (Place & { state: string })[], out: Gait): Gait {
  out.who = -1; out.turn = f.dir; if (f.flags & HELD) { out.pace = 0; return out; } /* struck in the middle of a step: the speed is still that of before */ out.pace = f.flags & RUSH || f.act ? f.speed : Math.max(0, Math.min(f.speed, v)); if (f.flags & RUSH || f.act === 'dive' || f.act === 'charge') return out;
  let best = 1.2; for (let i = 0; i < heroes.length; i++) { const h = heroes[i]; if (h.state !== 'alive') continue; const t = wrapAngle(f.dir - Math.atan2(h.x - f.x, h.z - f.z)); if (Math.abs(t) < best) { best = Math.abs(t); out.who = i; out.turn = t; } }
  return out;
}
const paceOut = (v: number): number => (v < 6 ? Math.round(v / 0.15) : Math.min(63, 40 + Math.round((v - 6) / 0.6))), paceIn = (q: number): number => (q < 40 ? q * 0.15 : 6 + (q - 40) * 0.6);

export interface FoeWord extends Gait, Place { id: number; type: EnemyId; /** ticks since it was born, at most 31 */ age: number; scale: number; flags: number; alt: number; act: FoeAct; /** ticks since the act began */ ago: number; actD: number; /** only those with a name of their own (elites, bosses) say how they are */ hp: number; maxHp: number; /** … and which element sits on them, 5 = none for a while */ mark: number }
export const blankWord = (): FoeWord => ({ id: 0, type: 'beetle', age: 31, x: 0, z: 0, who: -1, turn: 0, pace: 0, scale: 1, flags: 0, alt: 0, act: '', ago: 0, actD: 0, hp: 1, maxHp: 1, mark: 0 });
export const isNamed = (flags: number): boolean => (flags & (FF.ELITE | FF.BOSS | FF.THIEF)) !== 0;
/** place and gait: 37 bits */
export function foeFix(io: Io, w: FoeWord): void {
  io.at(w); if (io.bit(w.who >= 0)) { w.who = io.n(w.who, 2); w.turn = io.s(w.turn, 0.08, 5); } else { w.who = -1; w.turn = io.a(w.turn, 7); } w.pace = paceIn(io.n(paceOut(w.pace), 6));
}
/** … and what has happened to it */
export function foeNews(io: Io, w: FoeWord): void {
  foeFix(io, w); w.flags = io.bit(w.flags !== 0) ? io.n(w.flags, 16) : 0; w.alt = io.bit(w.alt > 0) ? io.q(w.alt, 1 / 16, 7) : 0; w.scale = io.bit(Math.abs(w.scale - 1) > 0.1) ? io.q(w.scale, 1 / 32, 8) : 1;
  if (io.bit(w.act !== '')) { w.act = io.of(FOE_ACTS, w.act, 4); w.ago = io.n(w.ago, 7); w.actD = io.q(w.actD, 1 / 20, 8); } else { w.act = ''; w.ago = w.actD = 0; }
  if (isNamed(w.flags)) { w.hp = io.n(Math.max(w.hp > 0 ? 1 : 0, Math.round(w.hp / Math.max(1e-6, w.maxHp) * 1023)), 10) / 1023 * (w.maxHp || 1); w.mark = io.n(w.mark, 3); } else w.mark = 0;
}
/** everything, for somebody who has never heard of it */
export function foeFull(io: Io, w: FoeWord): void {
  w.id = io.uv(w.id); w.type = io.of(ENEMIES, w.type, 6) as EnemyId; w.age = io.n(w.age, 5); w.maxHp = io.bit(isNamed(w.flags)) ? io.uv(Math.round(w.maxHp)) : 1; foeNews(io, w); if (!isNamed(w.flags)) w.hp = 1;
}
