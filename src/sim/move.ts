/**
 * Hero locomotion as pure functions, shared by the Sim and by client-side prediction.
 * They touch only the motion fields of `h` (x, z, px, pz, dir, pdir, moving, stillT, dashT, dashCd, dashN, dashDir, dashV, over, petS, again, againT, flags DASHING/STEADY).
 */
import { DASH, HERO_COMMON, HEROES, type AbilityDef } from '@/content/heroes';
import { RULES } from '@/content/rules';
import { shapeOf } from '@/content/shapes';
import { clamp, lerpAngle } from '@/core/math';
import type { Collider, LevelDef } from '@/levels/types';
import { walkStep, type Aim, type Landing } from './landing';
import { HF, SLOTS, TICK, type Form, type Hero, type MoveInput, type TowerId } from './types';

const R = HERO_COMMON.radius;
export interface SoftTower { x: number; z: number; type: TowerId }

export function inBounds(def: LevelDef, x: number, z: number, r = R): boolean {
  const b = def.bounds; if (b.type === 'circle') return x * x + z * z <= (b.r - r) * (b.r - r);
  const ax = Math.abs(x), az = Math.abs(z); if (ax > b.hx - r || az > b.hz - r) return false;
  const cx = ax - (b.hx - b.r), cz = az - (b.hz - b.r), cr = Math.max(0, b.r - r); return !(cx > 0 && cz > 0 && cx * cx + cz * cz > cr * cr);
}
/** So far inside the edge somebody is set down who would have left the world: more than what is lost when a place is rounded. */
const RIM = 1e-3;
/** Back within the edge of the world, by the shortest way. */
function pullIn(def: LevelDef, o: { x: number; z: number }, r = R): void {
  const b = def.bounds, m = b.r - r - RIM; if (b.type === 'circle') { const d = Math.sqrt(o.x * o.x + o.z * o.z); if (d > m) { o.x *= m / d; o.z *= m / d; } return; }
  const hx = b.hx - r - RIM, hz = b.hz - r - RIM; o.x = clamp(o.x, -hx, hx); o.z = clamp(o.z, -hz, hz);
  const ox = b.hx - b.r, oz = b.hz - b.r, cx = Math.abs(o.x) - ox, cz = Math.abs(o.z) - oz; if (!(cx > 0 && cz > 0)) return; const d = Math.sqrt(cx * cx + cz * cz); if (d > m) { o.x = Math.sign(o.x) * (ox + cx * m / d); o.z = Math.sign(o.z) * (oz + cz * m / d); }
}
/** Push a point out of the colliders; returns how far it had to move. */
export function pushOut(cs: readonly Collider[], p: { x: number; z: number }, r: number): number {
  let moved = 0;
  for (const c of cs) {
    const dx = p.x - c.c[0], dz = p.z - c.c[1];
    if ('r' in c) { const m = c.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-4; p.x = c.c[0] + (dx / d) * m; p.z = c.c[1] + (dz / d) * m; moved += m - d; } continue; }
    const reach = c.h[0] + c.h[1] + r; if (dx > reach || dx < -reach || dz > reach || dz < -reach) continue;
    const co = Math.cos(c.rot), sn = Math.sin(c.rot); const lx = dx * co - dz * sn, lz = dx * sn + dz * co;   // into box space, same convention as rotation.y = rot
    const qx = clamp(lx, -c.h[0], c.h[0]), qz = clamp(lz, -c.h[1], c.h[1]); const ox = lx - qx, oz = lz - qz, d2 = ox * ox + oz * oz; if (d2 >= r * r) continue;
    let nx: number, nz: number;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + (ox / d) * r; nz = qz + (oz / d) * r; }
    else if (c.h[0] - Math.abs(lx) < c.h[1] - Math.abs(lz)) { nx = Math.sign(lx || 1) * (c.h[0] + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (c.h[1] + r); }
    moved += Math.hypot(nx - lx, nz - lz); p.x = c.c[0] + nx * co + nz * sn; p.z = c.c[1] - nx * sn + nz * co;
  }
  return moved;
}
export const canStand = (def: LevelDef, x: number, z: number, r = R): boolean => inBounds(def, x, z, r) && !def.blocked?.(x, z);
const tmp = { x: 0, z: 0 };
const ANG = [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3];
/** Move a body by (dx,dz), gliding along walls, shores and edges. Also used by pests that leave the road. Returns distance actually covered. Who stands where nobody can stand may take any step that finds the way out, but none that leads out of the world. */
export function slide(def: LevelDef, o: { x: number; z: number }, dx: number, dz: number, r = R): number {
  const len = Math.hypot(dx, dz); if (!(len > 1e-7)) return 0;
  const n = Math.max(1, Math.ceil(len / 0.35)); const sx = dx / n, sz = dz / n, x0 = o.x, z0 = o.z; const stuck = !canStand(def, o.x, o.z, r);
  for (let i = 0; i < n; i++) {
    let ok = false;
    for (const a of ANG) {   // straight on, else glance off to either side
      const c = Math.cos(a), s = Math.sin(a); tmp.x = o.x + (sx * c - sz * s) * c; tmp.z = o.z + (sx * s + sz * c) * c;
      if (pushOut(def.colliders, tmp, r) > 0 && pushOut(def.colliders, tmp, r) > 0.05) continue;
      if (stuck ? inBounds(def, tmp.x, tmp.z, r) || tmp.x * tmp.x + tmp.z * tmp.z < o.x * o.x + o.z * o.z : canStand(def, tmp.x, tmp.z, r)) { o.x = tmp.x; o.z = tmp.z; ok = true; break; }
    }
    if (!ok) break;
  }
  return Math.hypot(o.x - x0, o.z - z0);
}

/** The nearest place to stand, at most `r` away. null = none. Close by it looks closely, further out with wider steps. */
export function standNear(def: LevelDef, x: number, z: number, r: number): Aim | null {
  if (canStop(def, x, z)) return { x, z };
  for (let d = 0.25; d <= r + 1e-6; d += d < CLOSELY ? 0.25 : 0.5) { const n = d <= CLOSELY ? 16 : Math.ceil(d * 4); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d; if (canStop(def, nx, nz)) return { x: nx, z: nz }; } } return null;
}
const CLOSELY = 2.5;
/** The nearest ground, however far it is: nobody is ever put down in the sky. */
export const ashore = (def: LevelDef, x: number, z: number): Aim => standNear(def, x, z, WIDE) ?? def.spawn;
/** wider than any island */ export const WIDE = 120;
const at = { x: 0, z: 0 };
/** Dry, inside, and clear of walls. */
export const canStop = (def: LevelDef, x: number, z: number): boolean => { at.x = x; at.z = z; return canStand(def, x, z) && pushOut(def.colliders, at, 0.5) < 0.05; };

/**
 * What goes over the wire is rounded, and at the corner of a house a hair decides on which side one passes. So whoever has a hand (in every game with guests, that is everybody) walks on the grid of the wire: then a guest and the host stand in the same place to the last bit and take the same step from there.
 * Who has none walks as in round three (tests/golden). The numbers are those of the table `heroes` in net/schema.ts; tests/net-session.test.ts lays them side by side.
 */
const GRID = 1024, TURN = 4096, TAU = Math.PI * 2, on = (v: number, m: number): number => Math.round(v * m) / m;
const turnOn = (a: number): number => { let q = Math.round((a / TAU) * TURN) % TURN; if (q < 0) q += TURN; return ((q > TURN / 2 ? q - TURN : q) * TAU) / TURN; };
const handed = (i: MoveInput | undefined): boolean => i?.atk !== undefined;
/** What others have written and a step reads, as the guest has it: how fast, how far a dash goes, how long it rests. The fields themselves stay as they were written. */
const pace = (h: Hero, hand: boolean): number => (hand ? on(h.speed, 256) : h.speed), reach = (h: Hero, hand: boolean): number => (hand ? on(h.dashD, 64) : h.dashD);
export const rests = (h: Hero, hand: boolean): number => (hand ? on(h.dashCdMax, 240) : h.dashCdMax);
/** Where he stands now. While he is being carried somewhere nothing is rounded, or he would not come down where it was drawn: the guest keeps what it has reckoned itself (net/predict.ts). The next place on the grid may lie in the water; then one beside it. */
function rest(h: Hero, def: LevelDef): void {
  h.dir = turnOn(h.dir); h.moving = on(h.moving, 64); h.stillT = on(h.stillT, 60); const x = Math.round(h.x * GRID), z = Math.round(h.z * GRID); h.x = x / GRID; h.z = z / GRID; if (h.over || canStand(def, h.x, h.z)) return;
  for (let i = 0; i < 8; i++) { const nx = (x + BY[i]) / GRID, nz = (z + BY[(i + 2) % 8]) / GRID; if (canStand(def, nx, nz)) { h.x = nx; h.z = nz; return; } }
}
/** eight neighbours: with the same list two further on */ const BY = [0, 1, 1, 1, 0, -1, -1, -1];

/** Begin a dash. Direction = the walking keys, else the hand while it fights, else facing. Returns false when it is not possible right now, and nobody begins one in the air. Each takes one out of the store and adds its own rest to what is left of the last one's, so that with one in store it is ready when the rest is over, and with two the second may follow the first. */
export function startDash(h: Hero, input: MoveInput | undefined): boolean {
  if (h.state !== 'alive' || h.dashCd > 0 && h.dashN < 1 || h.dashT > 0 || h.petS === RIDDEN || h.over) return false; const hand = handed(input);
  const m = input ? Math.hypot(input.mx, input.mz) : 0; if (m > 0.1) h.dir = Math.atan2(input!.mx, input!.mz); else if (input?.atk) h.dir = input.aim ?? h.dir;
  pushHero(h, h.dir, reach(h, hand), DASH.time); h.over = !!HEROES[h.hero]?.dash?.over; h.dashCd = Math.max(0, h.dashCd) + rests(h, hand); h.dashN = Math.max(0, h.dashN - 1); h.flags |= HF.DASHING; return true;
}
/** The only way an ability moves a Warden: one that runs or leaps there is pushed, one that rides takes the saddle (and leaves it with the second press), everybody else stays. The host and the guest that runs ahead both call this, so nobody's own file ever sets a place. */
export function castMove(h: Hero, l: Landing, ab: AbilityDef, rank: number, form: Form, again = false): void {
  if (ab.id === 'ride') { h.petS = again ? 0 : RIDDEN; if (!again) return; } if (l.pl > 0) launch(h, carry(l, ab, rank, form));
}
/** So fast one glides down to the ground from where there is none, in u a second. */
const DOWN = 24;
/** What takes somebody along: which way, how far, how long, and whether over everything. */
export interface Carry { dir: number; len: number; time: number; over: boolean }
/** What castMove pushes by: in no time at all when he simply is there. */
export function carry(l: Landing, ab: AbilityDef, rank: number, form: Form): Carry { const S = shapeOf(ab.id, form, rank), down = ab.id === 'ride'; return { dir: l.pd, len: l.pl, time: S.moves ? TICK : down ? Math.max(TICK, l.pl / DOWN) : S.time ?? DASH.time, over: !!S.over || !!S.moves || down }; }
export function launch(h: Hero, c: Carry): void { h.over = c.over; pushHero(h, c.dir, c.len, c.time); h.dir = c.dir; }
/** To that spot with the next step, whatever is between: for who changes places, and for who is set down. Whether one can stand there is for the caller to ask (standNear). */
export function jumpTo(h: Hero, x: number, z: number): void { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d < 1e-4) return; h.over = true; pushHero(h, Math.atan2(dx, dz), d, TICK); }
/** Carry a hero `dist` units toward `dir` over `time` seconds (dash, strike, knockback). */
export function pushHero(h: Hero, dir: number, dist: number, time: number): void { h.dashDir = dir; h.dashT = time; h.dashV = dist / time; h.stillT = 0; }
/** Once a tick, after the step: the time in which an ability may be pressed once more. A ride lasts just as long, so the guest knows by itself when it is over, and comes down in the same tick. */
export function tickAgain(h: Hero): void { if (!(h.againT > 0)) return; h.againT = Math.max(0, h.againT - TICK); if (h.againT > 1e-6) return; if (SLOTS[h.again - 1] === 'r' && h.petS === RIDDEN) h.petS = 0; h.again = h.againT = 0; }

/** In the air, as a shadow or in the saddle nothing stops a body but the edge of the world, and along that it glides; on the ground it glides along whatever is in the way. */
interface Glide { slide(o: { x: number; z: number }, dx: number, dz: number): void }
const glides = new WeakMap<LevelDef, { walk: Glide; fly: Glide }>();
function glideIn(def: LevelDef, h: Hero): Glide {
  let g = glides.get(def); if (!g) glides.set(def, (g = { walk: { slide: (o, dx, dz) => { slide(def, o, dx, dz); } }, fly: { slide: (o, dx, dz) => { o.x += dx; o.z += dz; if (!inBounds(def, o.x, o.z)) pullIn(def, o); } } })); return h.over || h.petS === RIDDEN ? g.fly : g.walk;
}
/** Hero.petS while she is in the saddle, and how much faster that is. */
const RIDDEN = 5, RIDE = 1.35;
/** Out of the saddle, and whoever else is left where there is no ground: down to the nearest there is. However the ride has ended, this is how it ends on both sides. */
function alight(h: Hero, def: LevelDef): void { h.over = false; const q = ashore(def, h.x, h.z), dx = q.x - h.x, dz = q.z - h.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 1e-4) launch(h, { dir: Math.atan2(dx, dz), len: d, time: Math.max(TICK, d / DOWN), over: true }); }
/** One tick of walking, dashing and collisions. */
export function stepHeroMotion(h: Hero, input: MoveInput | undefined, def: LevelDef, dt: number, towers: readonly SoftTower[] = []): void {
  const hand = handed(input), speed = pace(h, hand); h.px = h.x; h.pz = h.z; h.pdir = h.dir;
  if (h.dashCd > 0) { const was = hand ? on(h.dashCd, 240) : h.dashCd, all = rests(h, hand), max = all > 0 ? all : 1; h.dashCd = Math.max(0, was - dt); if (Math.ceil(h.dashCd / max - 1e-6) < Math.ceil(was / max - 1e-6)) h.dashN++; }
  if (h.state !== 'alive') { h.moving = 0; h.dashT = 0; h.stillT = 0; h.over = false; if (h.petS === RIDDEN) h.petS = 0; h.flags &= ~HF.DASHING; return; }
  if (h.petS === RIDDEN) h.over = true; else if (h.over && h.dashT <= 0) alight(h, def);
  if (h.dashT > 0) {
    if (h.over && h.flags & HF.DASHING && h.dashT === DASH.time) through(h, def); h.dashT = walkStep(glideIn(def, h), h, h.dashDir, h.dashV, h.dashT, dt); h.moving = 1; h.stillT = 0;
    if (h.dashT <= 1e-6) { h.dashT = 0; h.over = h.over && (h.petS === RIDDEN || !canStand(def, h.x, h.z)); h.flags &= ~HF.DASHING; if (hand) rest(h, def); } return;
  }
  let mx = input ? input.mx : 0, mz = input ? input.mz : 0, m = Math.hypot(mx, mz); if (!(m < 1e6)) { mx = mz = m = 0; } if (m > 1) { mx /= m; mz /= m; m = 1; }
  if (m > 0.08) { const v = h.petS === RIDDEN ? speed * RIDE : speed; glideIn(def, h).slide(h, mx * v * dt, mz * v * dt); h.moving = m; h.stillT = 0; h.dir = lerpAngle(h.dir, Math.atan2(mx, mz), Math.min(1, dt * 16)); }
  else { h.moving = 0; h.stillT += dt; }
  if (h.petS !== RIDDEN) for (const t of towers) {   // towers are soft: they ease you out instead of stopping you dead
    if (t.type === 'pins') continue; const dx = h.x - (hand ? on(t.x, 256) : t.x), dz = h.z - (hand ? on(t.z, 256) : t.z), d2 = dx * dx + dz * dz; if (d2 > SOFT * SOFT) continue;
    const d = Math.sqrt(d2) || 1e-3, push = Math.min(SOFT - d, speed * 0.9 * dt); slide(def, h, (d2 < 1e-6 ? 0 : dx / d) * push, (d2 < 1e-6 ? 1 : dz / d) * push);
  }
  if (hand) rest(h, def);
}
const SOFT = 1.45;
/** A dash that goes through hedges and towers must end where one can stand: a little aside if it has to, and if there is nothing within reach it is a dash like everybody's. */
function through(h: Hero, def: LevelDef): void {
  const len = h.dashV * DASH.time, x = h.x + Math.sin(h.dashDir) * len, z = h.z + Math.cos(h.dashDir) * len, q = standNear(def, x, z, 2.5); if (!q) { h.over = false; return; } if (q.x === x && q.z === z) return; const dx = q.x - h.x, dz = q.z - h.z; h.dashDir = Math.atan2(dx, dz); h.dashV = Math.hypot(dx, dz) / DASH.time;
}
/** Index of the plot in reach (closest), or -1. */
export function nearPlotAt(def: LevelDef, x: number, z: number): number {
  let b = -1, bd = RULES.plotReach * RULES.plotReach; for (let i = 0; i < def.plots.length; i++) { const p = def.plots[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b;
}
/** Index of the interactable mechanism in reach, or -1. */
export function nearMechAt(def: LevelDef, x: number, z: number): number {
  let b = -1, bd = RULES.mechReach * RULES.mechReach; for (let i = 0; i < def.mechs.length; i++) { const p = def.mechs[i]; if (p.kind !== 'interact') continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b;
}
