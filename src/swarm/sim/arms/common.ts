/** What several weapons need: aiming, blasts, spots worth a shell, auras that stay alive as long as their weapon does, and thrift when the air is full. */
import { TAU } from '@/core/math';
import { WEAPON_OF } from '../../content/figures';
import { toughness } from '../../content/nights';
import type { Area, HurtSrc, OwnedWeapon, Shot } from '../../types';
import type { ArmStats, AreaSpec, FoeX, HeroX, HurtOpts, SwarmWorld } from '../api';

export { TAU };
/** Private memory of a weapon. Not part of the state: after a change of host it begins again from nothing. */
export function memory<T extends object>(make: () => T): (o: OwnedWeapon) => T { const m = new WeakMap<OwnedWeapon, T>(); return (o) => { let x = m.get(o); if (!x) m.set(o, x = make()); return x; }; }
/** counts down; true when it may be used */
export const ready = (o: OwnedWeapon, dt: number): boolean => { if (o.cd > 0) o.cd -= dt; return o.cd <= 0; };
export const used = (o: OwnedWeapon, cd: number): void => { o.cd = o.cdMax = cd; };
export const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
/** The figure's own weapon moves its arms: when, where to, how long until the next. */
export function pose(w: SwarmWorld, me: HeroX, o: OwnedWeapon, dir: number, period: number): void { const h = me.h; if (WEAPON_OF(h.hero) !== o.id) return; h.shotT = w.state.time; h.aim = dir; h.shotPeriod = period; h.combo++; }
export const fire = (w: SwarmWorld, me: HeroX, o: OwnedWeapon, dir: number, r = 0, arc = 0, step = 0, x = me.h.x, z = me.h.z): void => w.emit({ e: 'fire', by: me.slot, weapon: o.id, evolved: o.evolved, x, z, dir, r, arc, step });
export const blow = (me: HeroX, src: HurtSrc, s: { crit: number; critMul: number; knock: number }, from?: { x: number; z: number }, pure = false): HurtOpts => ({ by: me.slot, src, crit: s.crit, critMul: s.critMul, knock: s.knock, from, pure });

/** The air is full: fewer shots, each worth more, so that four grown figures together stay within what a step may cost. `times` is what each shot counts for. */
export const thin = { times: 1 };
export function few(w: SwarmWorld, n: number, least = 1): number { const l = w.state.shots.length; if (l < 150 || n <= least) { thin.times = 1; return n; } const k = Math.max(least, Math.round(n * Math.max(0.3, 1 - (l - 150) / 200))); thin.times = n / k; return k; }

/** Large things hide the pests, the glimmers and the danger: of each kind only so many are about at once, and none wider than `wide`. What is left out goes into the blows of the others (`worth`), so that one more, longer, wider and faster still count. */
export const room = { n: 0, r: 0, worth: 1 };
export function spare(w: SwarmWorld, live: Shot[], amount: number, most: number, s: { area: number; cd: number }, lasts: number, wide: number): typeof room {
  const now = w.state.time; let k = 0; for (const q of live) if (q.life > 0 && now - q.bornT < q.life) live[k++] = q; live.length = k;
  room.r = Math.min(wide, s.area); room.worth = Math.max(1, amount * lasts / Math.max(0.1, s.cd) / most) * (s.area / room.r); room.n = Math.max(0, Math.min(few(w, amount), most - k)); if (room.n > 0) room.worth *= thin.times; return room;
}
/** the same for places: the oldest goes out when a new one has no room */
export function makeRoom(w: SwarmWorld, live: Area[], most: number): void { const now = w.state.time; let k = 0; for (const a of live) if (a.dur > 0 && now - a.bornT < a.dur) live[k++] = a; live.length = k; while (live.length >= most) { const a = live.shift()!; a.dur = Math.min(a.dur, now - a.bornT + 0.25); } }
/** alone or in twos one may have more about than in a company of three or four */
export const solo = (w: SwarmWorld, alone: number, company: number): number => (w.heroes.length > 2 ? company : alone);

const near: FoeX[] = [], dist: number[] = [];
/** the n nearest, nearest first; the list is used again by the next call */
export function closest(w: SwarmWorld, x: number, z: number, reach: number, n: number): readonly FoeX[] {
  near.length = dist.length = 0; if (n <= 1) { const m = w.nearest(x, z, reach); if (m) near.push(m); return near; }
  for (const m of w.query(x, z, reach)) { const d = (m.f.x - x) ** 2 + (m.f.z - z) ** 2; let i = near.length; if (i >= n && d >= dist[i - 1]) continue; if (i < n) { near.push(m); dist.push(d); } else i--; while (i > 0 && dist[i - 1] > d) { near[i] = near[i - 1]; dist[i] = dist[i - 1]; i--; } near[i] = m; dist[i] = d; }
  return near;
}
export interface Spot { x: number; z: number; n: number }
const spots: Spot[] = [], taken: Spot[] = [], tx: number[] = [], tz: number[] = [];
/** the n best places for something round of radius r, apart from each other; fewer if there are not that many */
export function thick(w: SwarmWorld, x: number, z: number, reach: number, r: number, n: number): readonly Spot[] {
  taken.length = 0; const l = w.query(x, z, reach), c = l.length; if (!c) return taken; tx.length = tz.length = 0; for (const m of l) { tx.push(m.f.x); tz.push(m.f.z); }
  const tries = Math.min(c, 10 + n * 4), step = c / tries, r2 = r * r; spots.length = 0;
  for (let i = 0; i < tries; i++) { const q = Math.floor((i + w.rng.next()) * step), m = l[Math.min(c - 1, q)], X = m.f.x, Z = m.f.z; let k = m.boss ? 5 : m.elite ? 2 : 0; for (let j = 0; j < c; j++) { const dx = tx[j] - X, dz = tz[j] - Z; if (dx * dx + dz * dz < r2) k++; } spots.push({ x: X, z: Z, n: k }); }
  spots.sort((a, b) => b.n - a.n); const gap = (r * 1.3) ** 2;
  for (const s of spots) { if (taken.length >= n) break; if (taken.every((t) => (t.x - s.x) ** 2 + (t.z - s.z) ** 2 > gap)) taken.push(s); } return taken;
}

let boomTick = -1, booms = 0;
/** at most a dozen bangs a step are worth a picture */
export function boom(w: SwarmWorld, by: number, src: HurtSrc, x: number, z: number, r: number, evolved = false): void { if (w.state.tick !== boomTick) { boomTick = w.state.tick; booms = 0; } if (booms++ < 12) w.emit({ e: 'boom', by, src, evolved, x, z, r }); }
/** Everything in a circle is hit once. Returns how many fell. */
export function blast(w: SwarmWorld, x: number, z: number, r: number, dmg: number, o: HurtOpts, evolved = false, also?: (m: FoeX) => void, show = true): number {
  let n = 0; o.from = { x, z }; if (show) boom(w, o.by, o.src, x, z, r, evolved); w.smash(x, z, r, o.by); for (const m of w.query(x, z, r)) { if (w.hurt(m, dmg, o)) n++; else also?.(m); } return n;
}
/** Keeps something alive that belongs to a weapon: makes it anew when it is gone (the figure lay down, or the host changed). */
export function aura(w: SwarmWorld, had: Area | null, spec: () => AreaSpec): Area { return had && had.dur > 0 && w.state.time - had.bornT < had.dur ? had : w.area(spec()); }
/** what an ordinary beetle has of health at this hour: what relics and great abilities are measured by */
export const beetle = (w: SwarmWorld): number => 10 * toughness(w.state.time / 60);
export const standing = (me: HeroX): boolean => me.h.state === 'alive';
export type { ArmStats };
