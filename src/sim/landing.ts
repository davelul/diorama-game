/**
 * Where an ability lands and who is in it: the one place that turns a row of content/shapes.ts into a spot on the ground. The preview, the guest that runs ahead and the host all ask here, so what is drawn is what is hit.
 * Knows neither the world nor a level nor towers; the ground comes in from outside, so the night uses it too. No state, no chance, no list of monsters.
 */
import { abilityOf } from '@/content/heroes';
import { shapeOf, type Shape, type ShapeSpec } from '@/content/shapes';
import { TICK, type AbilitySlot, type Form, type HeroId } from './types';

export interface Aim { x: number; z: number }
export interface Ground {
  inside(x: number, z: number): boolean; stand(x: number, z: number): boolean;
  /** one tick of gliding along walls and shores */ slide(o: Aim, dx: number, dz: number): void;
  /** walkable and inside, moved at most `r`; null if there is nothing */ near(x: number, z: number, r: number): Aim | null;
  /** nearest point of any road, direction toward the Hearth */ road(x: number, z: number): { x: number; z: number; tx: number; tz: number; path: number; s: number; d: number } | null;
}
export interface Landing {
  shape: Shape; /** where it begins */ x0: number; z0: number; /** its middle, or where it ends */ x: number; z: number;
  dir: number; len: number; r: number; ang: number; end: number;
  /** how far beyond reach the hand pointed */ over: number;
  /** path: what pushHero is given */ pd: number; pl: number;
  /** road, cross: which road */ path: number; /** the one that was meant */ id: number;
  /** places of a row, lanes of a fan */ n: number;
}
/** id > 0 a monster or a tower, -1 - slot a friend */
export interface Mark { id: number; x: number; z: number }
export interface Stand { hero: HeroId; x: number; z: number; aim: number; petX: number; petZ: number }

const blank = (): Landing => ({ shape: 'self', x0: 0, z0: 0, x: 0, z: 0, dir: 0, len: 0, r: 0, ang: 0, end: 0, over: 0, pd: 0, pl: 0, path: -1, id: 0, n: 1 });
/** For now: a point within reach of the hero, without walls, rows and roads (controls.md 7.3 has the rest). `at` null: straight ahead. */
export function landing(_g: Ground, h: Stand, slot: AbilitySlot, form: Form, rank: number, at: Aim | null, mark: Mark | null, out: Landing = blank()): Landing {
  const S = shapeOf(abilityOf(h.hero, slot).id, form, rank), to = mark ?? at; let dx: number, dz: number; if (to) { dx = to.x - h.x; dz = to.z - h.z; } else { dx = Math.sin(h.aim) * S.reach * 0.6; dz = Math.cos(h.aim) * S.reach * 0.6; }
  const d = Math.hypot(dx, dz) || 1e-3, dir = Math.atan2(dx, dz), stays = S.shape === 'self' || S.shape === 'global', k = stays ? 0 : S.reach > 0 ? Math.min(1, S.reach / d) : 1;
  out.shape = S.shape; out.x0 = h.x; out.z0 = h.z; out.x = h.x + dx * k; out.z = h.z + dz * k; out.dir = dir; out.r = S.r; out.ang = S.ang ?? 0; out.end = S.end ?? 0; out.over = stays ? 0 : Math.max(0, d - S.reach); out.id = mark?.id ?? 0; out.path = -1; out.n = S.fan?.[0] ?? S.row?.[0] ?? 1;
  out.pd = dir; out.pl = S.shape === 'path' ? Math.min(S.reach, Math.max(S.min ?? 0, d + (S.past ?? 0))) : S.moves ? d * k : 0; if (S.shape === 'path') { out.x = h.x + Math.sin(dir) * out.pl; out.z = h.z + Math.cos(dir) * out.pl; }
  out.len = S.shape === 'line' || S.shape === 'cone' ? S.reach : S.shape === 'path' ? out.pl : stays ? 0 : d * k; return out;
}
/** The second shape that belongs to it, from the same numbers. null = there is none. */
export function landing2(l: Landing, S: ShapeSpec, out: Landing = blank()): Landing | null { const A = S.also; if (!A) return null; Object.assign(out, l); out.shape = A.shape; out.r = A.r; out.ang = A.ang ?? 0; out.end = A.end ?? 0; out.len = A.shape === 'line' || A.shape === 'cone' ? A.reach : l.len; out.n = 1; return out; }
/** The i-th of a row or a fan, 0..l.n - 1. */
export function copyAt(l: Landing, _S: ShapeSpec, _i: number, out: Landing): Landing { return Object.assign(out, l); }
/** Is this body in it? up: it flies now, low: it is within reach from the ground all the same. */
export function hits(l: Landing, S: ShapeSpec, x: number, z: number, body: number, up: boolean, low: boolean, _id: number, _path: number): boolean {
  if (!(low || (up ? S.air : S.ground))) return false; return (x - l.x) ** 2 + (z - l.z) ** 2 <= (l.r + body) ** 2;
}
/** `first` and `most`: a choice among those who are in it. Bosses (worth 5 and more) first, then the nearest to the middle. */
export function chosen<T>(l: Landing, S: ShapeSpec, list: readonly T[], of: (t: T) => { id: number; x: number; z: number; worth: number }): T[] {
  const n = S.first !== undefined ? 1 : S.most ?? 0; if (!n || list.length <= n) return [...list]; const from = S.shape === 'line' ? { x: l.x0, z: l.z0 } : l;
  return list.map((t) => ({ t, o: of(t) })).sort((a, b) => (b.o.worth >= 5 ? 1 : 0) - (a.o.worth >= 5 ? 1 : 0) || (a.o.x - from.x) ** 2 + (a.o.z - from.z) ** 2 - (b.o.x - from.x) ** 2 - (b.o.z - from.z) ** 2 || a.o.id - b.o.id).slice(0, n).map((q) => q.t);
}
/** One tick of a path; returns the time that is left. stepHeroMotion and walkPath both go through here, with the same last, shorter step, and so end in the same place to the bit. */
export function walkStep(g: Pick<Ground, 'slide'>, p: Aim, dir: number, v: number, left: number, dt = TICK): number { const t = Math.min(dt, left); g.slide(p, Math.sin(dir) * v * t, Math.cos(dir) * v * t); return left - dt; }
/** walkStep until nothing is left: where a dash or a leap of this length will end. */
export function walkPath(g: Pick<Ground, 'slide'>, p: Aim, dir: number, len: number, time: number): void { const v = len / time; for (let left = time; left > 1e-6;) left = walkStep(g, p, dir, v, left); }
