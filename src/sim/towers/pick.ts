/** Whom a tower goes for. */
import { reachesAir, TOWERS } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { followed } from '../bless';
import type { Tower } from '../types';
import type { Mob, TowerX, World } from '../world';

/** Can it touch this one: height, and what the tower is made for. */
export const reaches = (w: World, x: TowerX, m: Mob): boolean => (w.isAir(m) ? reachesAir(x.t) : x.t.branch ? (TOWERS[x.t.type][x.t.branch].ground ?? TOWERS[x.t.type].ground) : TOWERS[x.t.type].ground);
/** The one that has come furthest; those at the Hearth and thieves before everybody. */
const foremost = (w: World, m: Mob): number => -w.remaining(m) + (m.mode === 'lamp' ? 50 : 0) + (m.mode === 'flee' || m.mode === 'raid' ? 20 : 0);
/** What the player has told this tower to look for (Tower.mode), and in that what the tower itself likes best. 0 = nothing in particular. */
const wish = (w: World, x: TowerX, m: Mob): number => (x.t.mode === 1 ? m.e.hp + m.e.shield + (m.boss ? 1e6 : 0) : x.t.mode === 2 && w.isAir(m) ? 1e6 : 0);
export function best(w: World, x: TowerX, list: readonly Mob[], score?: (m: Mob) => number): Mob | null { const mode = x.t.type !== 'pylon' && x.t.mode > 0; let b: Mob | null = null, bs = -1e9; for (const m of list) { if (!reaches(w, x, m)) continue; const s = (score ? score(m) : foremost(w, m)) + (mode ? wish(w, x, m) : 0); if (s > bs) { bs = s; b = m; } } return b; }
/** First what Tinn points at, then what somebody with the Pointer aims at, then the tower's own choice. */
export function pick(w: World, x: TowerX, list: readonly Mob[], score?: (m: Mob) => number): Mob | null {
  const S = x.signal; if (S && S.t > w.time) { let b: Mob | null = null, bd = 9; for (const m of list) { if (!reaches(w, x, m)) continue; const d = (m.e.x - S.x) ** 2 + (m.e.z - S.z) ** 2; if (d < bd) { bd = d; b = m; } } if (b) return b; }
  const f = x.t.type === 'watch' ? followed(w, list) : null; return f ? f.m : best(w, x, list, score);
}
/** The middle of the thickest crowd in the list: whoever has most others within r. air: those who fly count too. */
export function thickest(w: World, x: TowerX, list: readonly Mob[], r: number, air: boolean): Mob | null { let b: Mob | null = null, bs = 0; const n = Math.min(list.length, 40); for (let i = 0; i < n; i++) { const a = list[i]; if (!reaches(w, x, a) || (!air && w.isAir(a))) continue; let v = (a.boss ? 2 : 0) + a.e.s / a.path.length; for (let j = 0; j < n; j++) { const o = list[j]; if ((o.e.x - a.e.x) ** 2 + (o.e.z - a.e.z) ** 2 < r * r && (air || !w.isAir(o))) v++; } if (v > bs) { bs = v; b = a; } } return b; }
/** The point of the nearest road straight in front of it. */
export function front(w: World, x: TowerX): { x: number; z: number; path: number; s: number; d: number } | null { let out: { x: number; z: number; path: number; s: number; d: number } | null = null; w.paths.forEach((p, i) => { const n = p.nearest(x.t.x, x.t.z); if (!out || n.d < out.d) { const q = p.at(n.s); out = { x: q.x, z: q.z, path: i, s: n.s, d: n.d }; } }); return out; }
/** Turn towards it, a share k of the way. */
export function face(t: Tower, m: Mob, y0: number, k = 0.3): void { const dx = m.e.x - t.x, dz = m.e.z - t.z; t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(dx, dz), k)); t.pitch += (Math.atan2(m.y - y0, Math.hypot(dx, dz)) - t.pitch) * k; }
