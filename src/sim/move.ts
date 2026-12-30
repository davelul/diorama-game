/**
 * Hero locomotion as pure functions, shared by the Sim and by client-side prediction.
 * They touch only the motion fields of `h` (x, z, px, pz, dir, pdir, moving, stillT, dashT, dashCd, dashV, flags DASHING/STEADY).
 */
import { ABILITY, DASH, HERO_COMMON } from '@/content/heroes';
import { RULES } from '@/content/rules';
import { clamp, lerpAngle } from '@/core/math';
import type { Collider, LevelDef } from '@/levels/types';
import { HF, type Hero, type MoveInput, type TowerId } from './types';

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
  pushHero(h, h.dir, DASH.dist, DASH.time); h.dashCd = h.dashCdMax; h.flags |= HF.DASHING; return true;
}
/** Flint's strike and Saga's dart: a first ability that carries the figure toward a point `d` units away. The guest's prediction uses the same rule. */
export function lunge(h: Hero, dir: number, d: number): void { const A = ABILITY; if (h.hero === 'saga') pushHero(h, dir, Math.min(A.seam.reach, Math.max(A.seam.least, d + A.seam.past)), A.seam.time); else pushHero(h, dir, Math.min(A.strike.reach, Math.max(4, d + 1.5)), 0.28); h.dir = dir; }
export const lunges = (h: Hero): boolean => h.hero === 'saga' || h.hero === 'flint';
/** Carry a hero `dist` units toward `dir` over `time` seconds (dash, strike, knockback). */
export function pushHero(h: Hero, dir: number, dist: number, time: number): void { h.dashDir = dir; h.dashT = time; h.dashV = dist / time; h.stillT = 0; }

/** One tick of walking, dashing and collisions. */
export function stepHeroMotion(h: Hero, input: MoveInput | undefined, def: LevelDef, dt: number, towers: readonly SoftTower[] = []): void {
  h.px = h.x; h.pz = h.z; h.pdir = h.dir;
  if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
  if (h.state !== 'alive') { h.moving = 0; h.dashT = 0; h.stillT = 0; h.flags &= ~HF.DASHING; return; }
  if (h.dashT > 0) {
    const t = Math.min(dt, h.dashT); slide(def, h, Math.sin(h.dashDir) * h.dashV * t, Math.cos(h.dashDir) * h.dashV * t); h.dashT -= dt; h.moving = 1; h.stillT = 0;
    if (h.dashT <= 1e-6) { h.dashT = 0; h.flags &= ~HF.DASHING; } return;
  }
  let mx = input ? input.mx : 0, mz = input ? input.mz : 0, m = Math.hypot(mx, mz); if (!(m < 1e6)) { mx = mz = m = 0; } if (m > 1) { mx /= m; mz /= m; m = 1; }
  if (m > 0.08) { slide(def, h, mx * h.speed * dt, mz * h.speed * dt); h.moving = m; h.stillT = 0; h.dir = lerpAngle(h.dir, Math.atan2(mx, mz), Math.min(1, dt * 16)); }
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
