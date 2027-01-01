/**
 * Hero locomotion as pure functions, shared by the Sim and by client-side prediction.
 * They touch only the motion fields of `h` (x, z, px, pz, dir, pdir, moving, stillT, dashT, dashCd, dashV, over, flags DASHING/STEADY).
 */
import { DASH, HERO_COMMON, type AbilityDef } from '@/content/heroes';
import { RULES } from '@/content/rules';
import { shapeOf } from '@/content/shapes';
import { clamp, lerpAngle } from '@/core/math';
import type { Collider, LevelDef } from '@/levels/types';
import { walkStep, type Landing } from './landing';
import { HF, type Form, type Hero, type MoveInput, type TowerId } from './types';

const R = HERO_COMMON.radius;
export interface SoftTower { x: number; z: number; type: TowerId }

export function inBounds(def: LevelDef, x: number, z: number, r = R): boolean {
  const b = def.bounds; if (b.type === 'circle') return x * x + z * z <= (b.r - r) * (b.r - r);
  const ax = Math.abs(x), az = Math.abs(z); if (ax > b.hx - r || az > b.hz - r) return false;
  const cx = ax - (b.hx - b.r), cz = az - (b.hz - b.r), cr = Math.max(0, b.r - r); return !(cx > 0 && cz > 0 && cx * cx + cz * cz > cr * cr);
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
/** Move a body by (dx,dz), gliding along walls, shores and edges. Also used by pests that leave the road. Returns distance actually covered. */
export function slide(def: LevelDef, o: { x: number; z: number }, dx: number, dz: number, r = R): number {
  const len = Math.hypot(dx, dz); if (!(len > 1e-7)) return 0;
  const n = Math.max(1, Math.ceil(len / 0.35)); const sx = dx / n, sz = dz / n, x0 = o.x, z0 = o.z; const stuck = !canStand(def, o.x, o.z, r);
  for (let i = 0; i < n; i++) {
    let ok = false;
    for (const a of ANG) {   // straight on, else glance off to either side
      const c = Math.cos(a), s = Math.sin(a); tmp.x = o.x + (sx * c - sz * s) * c; tmp.z = o.z + (sx * s + sz * c) * c;
      if (pushOut(def.colliders, tmp, r) > 0 && pushOut(def.colliders, tmp, r) > 0.05) continue;
      if (stuck || canStand(def, tmp.x, tmp.z, r)) { o.x = tmp.x; o.z = tmp.z; ok = true; break; }
    }
    if (!ok) break;
  }
  return Math.hypot(o.x - x0, o.z - z0);
}

/** Begin a dash. Direction = stick, else facing. Returns false when it is not possible right now. */
export function startDash(h: Hero, input: MoveInput | undefined): boolean {
  if (h.state !== 'alive' || h.dashCd > 0 || h.dashT > 0) return false;
  const m = input ? Math.hypot(input.mx, input.mz) : 0; if (m > 0.1) h.dir = Math.atan2(input!.mx, input!.mz);
  pushHero(h, h.dir, h.dashD, DASH.time); h.dashCd = h.dashCdMax; h.flags |= HF.DASHING; return true;
}
/** The only way an ability moves a Warden: one that runs or leaps there is pushed, one that rides takes the saddle, everybody else stays. The host and the guest that runs ahead both call this, so nobody's own file ever sets a place. */
export function castMove(h: Hero, l: Landing, ab: AbilityDef, rank: number, form: Form): void {
  if (ab.id === 'ride') { h.petS = RIDDEN; return; } const S = shapeOf(ab.id, form, rank); if (!(l.pl > 0)) return; h.over = !!S.over; pushHero(h, l.pd, l.pl, S.time ?? DASH.time); h.dir = l.pd;
}
/** Carry a hero `dist` units toward `dir` over `time` seconds (dash, strike, knockback). */
export function pushHero(h: Hero, dir: number, dist: number, time: number): void { h.dashDir = dir; h.dashT = time; h.dashV = dist / time; h.stillT = 0; }

/** In the air, as a shadow or in the saddle nothing stops a body but the edge of the world; on the ground it glides along whatever is in the way. */
interface Glide { slide(o: { x: number; z: number }, dx: number, dz: number): void }
const glides = new WeakMap<LevelDef, { walk: Glide; fly: Glide }>();
function glideIn(def: LevelDef, h: Hero): Glide {
  let g = glides.get(def); if (!g) glides.set(def, (g = { walk: { slide: (o, dx, dz) => { slide(def, o, dx, dz); } }, fly: { slide: (o, dx, dz) => { if (inBounds(def, o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; } else slide(def, o, dx, dz); } } })); return h.over || h.petS === RIDDEN ? g.fly : g.walk;
}
/** Hero.petS while she is in the saddle, and how much faster that is. */
const RIDDEN = 5, RIDE = 1.35;
/** One tick of walking, dashing and collisions. */
export function stepHeroMotion(h: Hero, input: MoveInput | undefined, def: LevelDef, dt: number, towers: readonly SoftTower[] = []): void {
  h.px = h.x; h.pz = h.z; h.pdir = h.dir;
  if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
  if (h.state !== 'alive') { h.moving = 0; h.dashT = 0; h.stillT = 0; h.flags &= ~HF.DASHING; return; }
  if (h.dashT > 0) {
    h.dashT = walkStep(glideIn(def, h), h, h.dashDir, h.dashV, h.dashT, dt); h.moving = 1; h.stillT = 0;
    if (h.dashT <= 1e-6) { h.dashT = 0; h.over = false; h.flags &= ~HF.DASHING; } return;
  }
  let mx = input ? input.mx : 0, mz = input ? input.mz : 0, m = Math.hypot(mx, mz); if (!(m < 1e6)) { mx = mz = m = 0; } if (m > 1) { mx /= m; mz /= m; m = 1; }
  if (m > 0.08) { const v = h.petS === RIDDEN ? h.speed * RIDE : h.speed; glideIn(def, h).slide(h, mx * v * dt, mz * v * dt); h.moving = m; h.stillT = 0; h.dir = lerpAngle(h.dir, Math.atan2(mx, mz), Math.min(1, dt * 16)); }
  else { h.moving = 0; h.stillT += dt; }
  for (const t of towers) {   // towers are soft: they ease you out instead of stopping you dead
    if (t.type === 'pins') continue; const dx = h.x - t.x, dz = h.z - t.z, d2 = dx * dx + dz * dz; if (d2 > SOFT * SOFT) continue;
    const d = Math.sqrt(d2) || 1e-3, push = Math.min(SOFT - d, h.speed * 0.9 * dt); slide(def, h, (d2 < 1e-6 ? 0 : dx / d) * push, (d2 < 1e-6 ? 1 : dz / d) * push);
  }
}
const SOFT = 1.45;
/** Index of the plot in reach (closest), or -1. */
export function nearPlotAt(def: LevelDef, x: number, z: number): number {
  let b = -1, bd = RULES.plotReach * RULES.plotReach; for (let i = 0; i < def.plots.length; i++) { const p = def.plots[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b;
}
/** Index of the interactable mechanism in reach, or -1. */
export function nearMechAt(def: LevelDef, x: number, z: number): number {
  let b = -1, bd = RULES.mechReach * RULES.mechReach; for (let i = 0; i < def.mechs.length; i++) { const p = def.mechs[i]; if (p.kind !== 'interact') continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b;
}
