/**
 * Where an ability lands and who is in it: the one place that turns a row of content/shapes.ts into a spot on the ground. The preview, the guest that runs ahead and the host all ask here, so what is drawn is what is hit.
 * Knows neither the world nor a level nor towers; the ground comes in from outside, so the night uses it too. No state, no chance, no list of monsters.
 */
import { abilityOf } from '@/content/heroes';
import { shapeOf, type Shape, type ShapeSpec } from '@/content/shapes';
import { TICK, type AbilitySlot, type Form, type HeroId } from './types';

/** core/math's own, to the bit. This file and aim.ts go to the night as well and ask nobody but types and content (tests/imports.test.ts) */
export const turned = (a: number): number => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

export interface Aim { x: number; z: number }
export interface Ground {
  inside(x: number, z: number): boolean; stand(x: number, z: number): boolean;
  /** one tick of gliding along walls and shores */ slide(o: Aim, dx: number, dz: number): void;
  /** walkable and inside, moved at most `r`; null if there is nothing */ near(x: number, z: number, r: number): Aim | null;
  /** nearest point of any road, direction toward the Hearth */ road(x: number, z: number): { x: number; z: number; tx: number; tz: number; path: number; s: number; d: number } | null;
  /** the same road so far from its gate, never in the dark behind it nor beyond the Hearth. Missing: a row goes straight */ along?(path: number, s: number): { x: number; z: number; tx: number; tz: number };
}
export interface Landing {
  shape: Shape; /** where it begins */ x0: number; z0: number; /** its middle, or where it ends */ x: number; z: number;
  dir: number; len: number; r: number; ang: number; end: number;
  /** how far beyond reach the hand pointed */ over: number;
  /** path: what pushHero is given */ pd: number; pl: number;
  /** road, cross: which road */ path: number; /** the one that was meant */ id: number;
  /** places of a row, lanes of a fan */ n: number; /** x, z and direction of each place of a row: copyAt reads them */ row: number[];
}
/** id > 0 a monster or a tower, -1 - slot a friend, 0 only the spot itself */
export interface Mark { id: number; x: number; z: number }
export interface Stand { hero: HeroId; x: number; z: number; aim: number; petX: number; petZ: number }
/** What hits() asks a row about: a whole one, or the one that belongs to it. */
export type Spread = Omit<ShapeSpec, 'auto' | 'also'>;

/** A thing thrown from the hand leaves it so far in front. */
const HAND = 0.6;
/** Nearer than this a road counts as meant. */
const ROAD = 4;
/** A step or a leap that ends in a hedge may be moved so far. */
const EASE = 2.5;
/** Out of the saddle one comes down on the nearest ground, and there is always some: wider than any island. */
const WIDE = 120;
const blank = (): Landing => ({ shape: 'self', x0: 0, z0: 0, x: 0, z: 0, dir: 0, len: 0, r: 0, ang: 0, end: 0, over: 0, pd: 0, pl: 0, path: -1, id: 0, n: 1, row: [] });
const air: Pick<Ground, 'slide'> = { slide: (o, dx, dz) => { o.x += dx; o.z += dz; } };
const p: Aim = { x: 0, z: 0 };

/** From where reach and direction are counted: the Warden, or the companion that does it. */
export const standOf = (S: Pick<ShapeSpec, 'pet'>, h: Pick<Stand, 'x' | 'z' | 'aim' | 'petX' | 'petZ'>): { x: number; z: number; aim: number } => (S.pet ? { x: h.petX, z: h.petZ, aim: h.aim } : h);
/** Where it goes off. `at`: the hand, null = straight ahead. `mark`: whom it takes, or for a path exactly this spot. Never says no: what is too far away is pulled to the edge of reach. */
export function landing(g: Ground, h: Stand, slot: AbilitySlot, form: Form, rank: number, at: Aim | null, mark: Mark | null, out: Landing = blank()): Landing {
  const S = shapeOf(abilityOf(h.hero, slot).id, form, rank), hx = S.pet ? h.petX : h.x, hz = S.pet ? h.petZ : h.z, to = mark ?? at; let dx: number, dz: number; if (to) { dx = to.x - hx; dz = to.z - hz; } else { dx = Math.sin(h.aim) * S.reach * 0.6; dz = Math.cos(h.aim) * S.reach * 0.6; }
  const d = Math.sqrt(dx * dx + dz * dz), dir = d > (S.pet && S.shape === 'cone' ? 1 : 0.25) ? Math.atan2(dx, dz) : h.aim, sn = Math.sin(dir), cs = Math.cos(dir);
  out.shape = S.shape; out.x0 = out.x = hx; out.z0 = out.z = hz; out.dir = out.pd = dir; out.len = out.pl = out.over = 0; out.r = S.r; out.ang = S.ang ?? 0; out.end = S.end ?? 0; out.path = -1; out.id = mark?.id ?? 0; out.n = S.fan?.[0] ?? 1; out.row.length = 0;
  switch (S.shape) {
    case 'self': case 'global': return out;
    case 'line': out.x0 = hx + sn * HAND; out.z0 = hz + cs * HAND; out.x = out.x0 + sn * S.reach; out.z = out.z0 + cs * S.reach; out.len = S.reach; return out;
    case 'cone': out.x = hx + sn * S.reach; out.z = hz + cs * S.reach; out.len = S.reach; return out;
    case 'road': { const q = g.road(hx + dx, hz + dz); if (!q) return out; const e = g.along?.(q.path, 1e9) ?? q; out.path = q.path; out.x0 = q.x; out.z0 = q.z; out.x = e.x; out.z = e.z; out.dir = Math.atan2(-q.tx, -q.tz); return out; }
    case 'unit': case 'tower': if (mark) { out.x = mark.x; out.z = mark.z; out.len = d; return out; } break;
    case 'path': run(g, S, h, out, d, dir, !!mark); if (!mark) out.over = Math.max(0, d - S.reach); return out;
    default:
  }
  // over the edge it comes back in half steps of its own, so that it does not matter how far out the hand was
  let k = Math.max(S.min ?? 0, Math.min(S.reach, d)); out.over = Math.max(0, d - S.reach); if (!g.inside(hx + sn * k, hz + cs * k)) { k = Math.floor(k * 2) / 2; while (k > 0 && !g.inside(hx + sn * k, hz + cs * k)) k = Math.max(0, k - 0.5); } out.x = to && k === d ? to.x : hx + sn * k; out.z = to && k === d ? to.z : hz + cs * k; out.len = k;
  if (S.moves) { const q = footing(g, hx, hz, sn, cs, k); out.x = q.x; out.z = q.z; toward(out, hx, hz); return out; }
  if (S.shape === 'cross') { const r = g.road(out.x, out.z), on = r && r.d <= ROAD ? r : null; if (on) { out.x = on.x; out.z = on.z; out.path = on.path; out.dir = Math.atan2(-on.tx, -on.tz); } out.len = S.span ?? 0; if (S.row) line(g, S.row, out, on); band(out, out.x, out.z, out.dir); } else if (S.row) line(g, S.row, out, near(g, out));
  else if (S.also?.shape === 'cross') { const r = near(g, out), a = (r ? Math.atan2(-r.tx, -r.tz) : dir) + Math.PI / 2, w = (S.also.span ?? 0) / 2; out.n = 2; for (const e of [-w, w]) out.row.push(out.x + Math.sin(a) * e, out.z + Math.cos(a) * e, a); }   // two of them, across the road
  return out;
}
/** The second press of an ability: back to the copy, home with the hammer, out of the saddle. What only sets something down goes where the hand points. */
export function again(g: Ground, h: Stand & { againX: number; againZ: number }, slot: AbilitySlot, form: Form, rank: number, at: Aim | null, out: Landing = blank()): Landing {
  const id = abilityOf(h.hero, slot).id, S = shapeOf(id, form, rank); if (S.shape === 'path') return landing(g, h, slot, form, rank, null, { id: 0, x: h.againX, z: h.againZ }, out); landing(g, h, slot, form, rank, at, null, out);
  if (S.moves) { out.x = h.againX; out.z = h.againZ; out.over = 0; toward(out, h.x, h.z); }
  else if (id === 'ride') { const q = g.near(h.x, h.z, WIDE) ?? g.road(h.x, h.z); if (q) { out.x = q.x; out.z = q.z; toward(out, h.x, h.z); } }
  else if (id === 'calledhome') { out.shape = 'line'; out.r = HOME; out.x0 = h.againX; out.z0 = h.againZ; out.x = h.x; out.z = h.z; const dx = h.x - h.againX, dz = h.z - h.againZ; out.len = Math.sqrt(dx * dx + dz * dz); out.dir = Math.atan2(dx, dz); out.over = 0; }
  return out;
}
/** half as wide as the hammer's way home */
const HOME = 1.2;
const near = (g: Ground, l: Landing): ReturnType<Ground['road']> => { const r = g.road(l.x, l.z); return r && r.d <= ROAD ? r : null; };
/** Direction and length from there to where it ends, for the eye and for pushHero. */
function toward(l: Landing, x: number, z: number): void { const dx = l.x - x, dz = l.z - z; l.len = l.pl = Math.sqrt(dx * dx + dz * dz); if (l.pl > 1e-4) l.dir = l.pd = Math.atan2(dx, dz); }
/** The nearest place to stand, else a step nearer and look again. In the worst case where one came from. */
function footing(g: Ground, x: number, z: number, sn: number, cs: number, k: number): Aim { for (; k > 0.25; k -= 0.5) { const q = g.near(x + sn * k, z + cs * k, EASE); if (q) return q; } return { x, z }; }
/** The two ends of a band at right angles to `dir`. */
function band(l: Landing, x: number, z: number, dir: number): void { const w = l.len / 2, c = Math.cos(dir) * w, s = Math.sin(dir) * w; l.dir = dir; l.x0 = x - c; l.z0 = z + s; l.x = x + c; l.z = z - s; }
/** Places one behind the other toward where they come from. */
function line(g: Ground, row: readonly [number, number], l: Landing, on: ReturnType<Ground['road']>): void {
  l.n = row[0]; for (let i = 0; i < row[0]; i++) { const q = on && g.along ? g.along(on.path, on.s - i * row[1]) : null; if (q) l.row.push(q.x, q.z, Math.atan2(-q.tx, -q.tz)); else { const a = on ? Math.atan2(-on.tx, -on.tz) : l.dir; l.row.push(l.x + Math.sin(a) * i * row[1], l.z + Math.cos(a) * i * row[1], a); } }
}
const TRY = [0, 0.2, -0.2, 0.45, -0.45, 0.7, -0.7, 0.95, -0.95, 1.2, -1.2], FAR = [1, 1.25, 1.6];
/** square of how near to the drawn end is good enough */
const CLOSE = 0.01;
/** A run or a leap. Without a spot of its own it goes toward the hand and a little beyond, and glides along what is in the way; with one it has to end there, and if the straight way does not, it looks for the one that comes nearest. */
function run(g: Ground, S: ShapeSpec, h: Aim, l: Landing, d: number, dir: number, exact: boolean): void {
  const time = S.time ?? 0.18; let pl = exact ? Math.min(d, S.reach) : Math.min(S.reach, Math.max(S.min ?? 0, d + (S.past ?? 0))), pd = dir;
  if (S.over) { const q = footing(g, h.x, h.z, Math.sin(dir), Math.cos(dir), pl), dx = q.x - h.x, dz = q.z - h.z; pl = Math.sqrt(dx * dx + dz * dz); if (pl > 1e-4) pd = Math.atan2(dx, dz); p.x = h.x; p.z = h.z; walkPath(air, p, pd, pl, time); }
  else {
    p.x = h.x; p.z = h.z; walkPath(g, p, pd, pl, time); if (exact) {
      const ex = h.x + Math.sin(dir) * pl, ez = h.z + Math.cos(dir) * pl, len = pl; let b = (p.x - ex) ** 2 + (p.z - ez) ** 2, bx = p.x, bz = p.z;
      const near = (a: number, k: number): boolean => { const L = Math.min(S.reach, k); p.x = h.x; p.z = h.z; walkPath(g, p, a, L, time); const e = (p.x - ex) ** 2 + (p.z - ez) ** 2; if (e >= b - 1e-4) return false; b = e; pd = a; pl = L; bx = p.x; bz = p.z; return true; };
      if (b > CLOSE) { for (const k of FAR) for (const a of TRY) if (b > CLOSE) near(dir + a, len * k); let da = 0.12, dl = len * 0.12; for (let i = 0; i < 6 && b > CLOSE; i++) if (!near(pd + da, pl) && !near(pd - da, pl) && !near(pd, pl + dl) && !near(pd, pl - dl)) { da /= 2; dl /= 2; } }   // the rough way first, then finer
      p.x = bx; p.z = bz;
    }
  }
  l.x = p.x; l.z = p.z; l.pd = pd; l.pl = pl; const dx = l.x - h.x, dz = l.z - h.z; l.len = Math.sqrt(dx * dx + dz * dz); l.dir = l.len > 0.25 ? Math.atan2(dx, dz) : pd;
}
/** The second shape that belongs to it, from the same numbers. null = there is none. */
export function landing2(l: Landing, S: ShapeSpec, out: Landing = blank()): Landing | null {
  const A = S.also; if (!A) return null; const row = out.row; Object.assign(out, l); out.row = row; row.length = 0; out.shape = A.shape; out.r = A.r; out.ang = A.ang ?? 0; out.end = A.end ?? 0; out.n = 1;
  if (A.shape === 'self') { out.x = l.x0; out.z = l.z0; out.len = 0; } else if (A.shape === 'cross') { const x = l.row; out.x0 = x[0]; out.z0 = x[1]; out.x = x[3]; out.z = x[4]; out.len = A.span ?? 0; out.dir = x[2] - Math.PI / 2; }
  else if ((A.shape === 'line' || A.shape === 'cone') && l.shape !== 'tower' && l.shape !== 'unit') { const s = Math.sin(l.dir), c = Math.cos(l.dir), k = A.shape === 'line' ? HAND : 0; out.x0 = l.x0 + s * k; out.z0 = l.z0 + c * k; out.len = A.reach; out.x = out.x0 + s * A.reach; out.z = out.z0 + c * A.reach; } return out;
}
/** The i-th of a row or a fan, 0..l.n - 1. */
export function copyAt(l: Landing, S: Spread, i: number, out: Landing): Landing {
  const row = out.row; Object.assign(out, l); out.row = row; out.n = 1; if (l.n < 2) return out; const r = l.row; if (r.length) { const x = r[i * 3], z = r[i * 3 + 1], a = r[i * 3 + 2]; if (l.shape === 'cross') band(out, x, z, a); else { out.x = x; out.z = z; } return out; }
  const a = l.dir + (i - (l.n - 1) / 2) * (S.fan?.[1] ?? 0), s = Math.sin(a), c = Math.cos(a), k = l.shape === 'line' ? HAND : 0, hx = l.x0 - Math.sin(l.dir) * k, hz = l.z0 - Math.cos(l.dir) * k; out.dir = a; out.x0 = hx + s * k; out.z0 = hz + c * k; out.x = out.x0 + s * l.len; out.z = out.z0 + c * l.len; return out;
}
/** The middle of a band, and of everything else the place it is at. */
export const middle = (l: Landing): Aim => (l.shape === 'cross' ? { x: (l.x0 + l.x) / 2, z: (l.z0 + l.z) / 2 } : l);
const one = blank();
/** Is this body in it? up: it flies now, low: it is within reach from the ground all the same. */
export function hits(l: Landing, S: Spread, x: number, z: number, body: number, up: boolean, low: boolean, id: number, path: number): boolean {
  if (!(low || (up ? S.air : S.ground))) return false; if (l.n > 1) { for (let i = 0; i < l.n; i++) if (touch(copyAt(l, S, i, one), x, z, body, id, path)) return true; return false; } return touch(l, x, z, body, id, path);
}
function touch(l: Landing, x: number, z: number, body: number, id: number, path: number): boolean {
  const dx = x - l.x, dz = z - l.z; switch (l.shape) {
    case 'global': return true;
    case 'road': return path === l.path;
    case 'tower': return false;
    case 'unit': return id === l.id && id > 0 || l.r > 0 && dx * dx + dz * dz <= (l.r + body) ** 2;
    case 'self': case 'place': return l.r > 0 && dx * dx + dz * dz <= (l.r + body) ** 2;
    case 'cone': { const ax = x - l.x0, az = z - l.z0, d = Math.sqrt(ax * ax + az * az); return d <= body + 0.6 || d <= l.len + body && Math.abs(turned(Math.atan2(ax, az) - l.dir)) <= l.ang + Math.asin(Math.min(1, body / d)); }
    default: return l.end > 0 && dx * dx + dz * dz <= (l.end + body) ** 2 || aside(l, x, z) <= (l.r + body) ** 2;
  }
}
/** Square of the distance to the stretch from where it begins to where it ends. */
function aside(l: Landing, x: number, z: number): number { const ex = l.x - l.x0, ez = l.z - l.z0, n = ex * ex + ez * ez, t = n > 0 ? Math.max(0, Math.min(1, ((x - l.x0) * ex + (z - l.z0) * ez) / n)) : 0; return (l.x0 + ex * t - x) ** 2 + (l.z0 + ez * t - z) ** 2; }
/** `first` and `most`: a choice among those who are in it. The one that was named, then bosses (worth 5 and more), then the nearest to the middle; a line counts from the hand. In a fan every lane has its own first. */
export function chosen<T>(l: Landing, S: Spread, list: readonly T[], of: (t: T) => { id: number; x: number; z: number; worth: number }): T[] {
  const n = S.first !== undefined ? 1 : S.most ?? 0; if (!n || list.length <= (S.first !== undefined ? 1 : n)) return [...list]; const lane = l.shape === 'line', from = lane ? { x: l.x0, z: l.z0 } : l, far = (o: Aim): number => (o.x - from.x) ** 2 + (o.z - from.z) ** 2;
  const L = list.map((t) => ({ t, o: of(t) })), rank = (o: { id: number; worth: number }): number => (l.id > 0 && o.id === l.id ? 2 : S.first === undefined && o.worth >= 5 ? 1 : 0); L.sort((a, b) => rank(b.o) - rank(a.o) || far(a.o) - far(b.o) || a.o.id - b.o.id); if (S.first === undefined || l.n < 2) return L.slice(0, n).map((q) => q.t);
  const got: T[] = [], taken = new Set<number>(); for (const q of L) { let b = 0, bd = 1e9; for (let i = 0; i < l.n; i++) { const e = aside(copyAt(l, S, i, one), q.o.x, q.o.z); if (e < bd) { bd = e; b = i; } } if (!taken.has(b)) { taken.add(b); got.push(q.t); } } return got;
}
/** One tick of a path; returns the time that is left. stepHeroMotion and walkPath both go through here, with the same last, shorter step, and so end in the same place to the bit. */
export function walkStep(g: Pick<Ground, 'slide'>, p: Aim, dir: number, v: number, left: number, dt = TICK): number { const t = Math.min(dt, left); g.slide(p, Math.sin(dir) * v * t, Math.cos(dir) * v * t); return left - dt; }
/** walkStep until nothing is left: where a dash or a leap of this length will end. */
export function walkPath(g: Pick<Ground, 'slide'>, p: Aim, dir: number, len: number, time: number): void { const v = len / time; for (let left = time; left > 1e-6;) left = walkStep(g, p, dir, v, left); }
