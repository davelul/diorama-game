/**
 * The crowd on the wire. A guest is not told where 450 pests are 30 times a second: it knows how each of them walks (`stride`: toward a figure, or straight on), moves them itself,
 * and is told of those that have come away from where it must believe them to be. The host keeps the same belief per guest (teller.ts) and so knows which these are.
 */
import { wrapAngle } from '@/core/math';
import { FF, TICK, type EnemyId, type Foe, type FoeAct } from '../types';
import type { Io, Place } from './io';
import { ENEMIES, FOE_ACTS } from './names';

/** `who`: the figure it walks toward, `turn` off the straight way; -1: `turn` is the heading itself. `pace` in units a second. */
export interface Gait { who: number; turn: number; pace: number }
/** nearer than this to its goal nobody walks on */ const TOUCH = 0.85;
/** Moves `o` on by `n` ticks (parts of one, and backwards, as well). Returns the heading. */
export function stride(o: Place, g: Gait, n: number, goal: Place | undefined): number {
  let a = g.turn, len = g.pace * n * TICK; if (g.who >= 0) { if (!goal) return a; const dx = goal.x - o.x, dz = goal.z - o.z; a += Math.atan2(dx, dz); const d = Math.sqrt(dx * dx + dz * dz) - TOUCH; if (len > d) len = Math.max(0, d); }
  if (len) { o.x += Math.sin(a) * len; o.z += Math.cos(a) * len; } return a;
}
const RUSH = FF.CHARGING | FF.CURLED;
/** How it walks right now. `v`: how fast it has really come forward lately; in a throng less than it would like. */
export function gait(f: Foe, v: number, heroes: readonly (Place & { state: string })[], out: Gait): Gait {
  out.who = -1; out.turn = f.dir; out.pace = f.flags & RUSH || f.act ? f.speed : Math.max(0, Math.min(f.speed, v)); if (f.flags & RUSH || f.act === 'dive' || f.act === 'charge') return out;
  let best = 1.2; for (let i = 0; i < heroes.length; i++) { const h = heroes[i]; if (h.state !== 'alive') continue; const t = wrapAngle(f.dir - Math.atan2(h.x - f.x, h.z - f.z)); if (Math.abs(t) < best) { best = Math.abs(t); out.who = i; out.turn = t; } }
  return out;
}
const paceOut = (v: number): number => (v < 6 ? Math.round(v / 0.15) : Math.min(63, 40 + Math.round((v - 6) / 0.6))), paceIn = (q: number): number => (q < 40 ? q * 0.15 : 6 + (q - 40) * 0.6);

export interface FoeWord extends Gait, Place { id: number; type: EnemyId; /** ticks since it was born, at most 31 */ age: number; scale: number; flags: number; alt: number; act: FoeAct; /** ticks since the act began */ ago: number; actD: number; /** only those with a name of their own (elites, bosses) say how they are */ hp: number; maxHp: number }
export const blankWord = (): FoeWord => ({ id: 0, type: 'beetle', age: 31, x: 0, z: 0, who: -1, turn: 0, pace: 0, scale: 1, flags: 0, alt: 0, act: '', ago: 0, actD: 0, hp: 1, maxHp: 1 });
export const isNamed = (flags: number): boolean => (flags & (FF.ELITE | FF.BOSS | FF.THIEF)) !== 0;
/** place and gait: 37 bits */
export function foeFix(io: Io, w: FoeWord): void {
  io.at(w); if (io.bit(w.who >= 0)) { w.who = io.n(w.who, 2); w.turn = io.s(w.turn, 0.08, 5); } else { w.who = -1; w.turn = io.a(w.turn, 7); } w.pace = paceIn(io.n(paceOut(w.pace), 6));
}
/** … and what has happened to it */
export function foeNews(io: Io, w: FoeWord): void {
  foeFix(io, w); w.flags = io.bit(w.flags !== 0) ? io.n(w.flags, 16) : 0; w.alt = io.bit(w.alt > 0) ? io.q(w.alt, 1 / 16, 7) : 0; w.scale = io.bit(Math.abs(w.scale - 1) > 0.1) ? io.q(w.scale, 1 / 32, 8) : 1;
  if (io.bit(w.act !== '')) { w.act = io.of(FOE_ACTS, w.act, 4); w.ago = io.n(w.ago, 7); w.actD = io.q(w.actD, 1 / 20, 8); } else { w.act = ''; w.ago = w.actD = 0; }
  if (isNamed(w.flags)) w.hp = io.n(Math.max(w.hp > 0 ? 1 : 0, Math.round(w.hp / Math.max(1e-6, w.maxHp) * 1023)), 10) / 1023 * (w.maxHp || 1);
}
/** everything, for somebody who has never heard of it */
export function foeFull(io: Io, w: FoeWord): void {
  w.id = io.uv(w.id); w.type = io.of(ENEMIES, w.type, 6) as EnemyId; w.age = io.n(w.age, 5); w.maxHp = io.bit(isNamed(w.flags)) ? io.uv(Math.round(w.maxHp)) : 1; foeNews(io, w); if (!isNamed(w.flags)) w.hp = 1;
}
