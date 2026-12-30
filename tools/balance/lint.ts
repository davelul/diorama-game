/** Reads a layout the way the rules do: can heroes and towers actually reach what they must? node tools/balance.mjs --lint */
import type { LevelDef } from '@/levels/types';
import { navOf } from '@/sim/nav';
import { stepHeroMotion } from '@/sim/move';
import { Path } from '@/sim/path';
import type { Hero } from '@/sim/types';

/** a bow's reach, minus a step */
const MIN_REACH = 9;
export function lint(def: LevelDef): string[] {
  const nav = navOf(def), out: string[] = []; const P = def.paths.map((p, i) => new Path(p.pts, p.width, i)), A = def.airPaths.map((p, i) => new Path(p.pts, p.width, i, true)); const std = def.plots.filter((p) => p.kind === 'std');
  /** distance from a point to the closest spot a hero can stand on */
  const shore = (x: number, z: number): number => { let b = 99; for (let r = 0; r <= 14 && b > r; r += 0.5) { const n = Math.max(1, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; if (nav.walkable(x + Math.sin(a) * r, z + Math.cos(a) * r)) { b = r; break; } } } return b; };
  const seen = (p: Path, r: number): { hero: number; plots: number; two: number } => { let h = 0, t = 0, u = 0, n = 0; for (let s = 1; s < p.length; s += 1.5) { const c = p.at(s); n++; if (shore(c.x, c.z) < MIN_REACH) h++; const k = std.filter((q) => (q.x - c.x) ** 2 + (q.z - c.z) ** 2 < r * r).length; if (k > 0) t++; if (k > 2) u++; } return { hero: h / n, plots: t / n, two: u / n }; };
  const pc = (v: number): string => `${Math.round(v * 100)} %`;
  out.push(`${def.id}: roads ${P.map((p) => p.length.toFixed(0)).join(', ')} u · air ${A.map((p) => p.length.toFixed(0)).join(', ')} u · ${std.length} plots, ${def.plots.length - std.length} on the road, ${def.plots.filter((p) => p.bonus).length} high`);
  P.forEach((p, i) => { const q = seen(p, 9.5); out.push(`  road ${i}: hero reaches ${pc(q.hero)}, a tower reaches ${pc(q.plots)}, three or more ${pc(q.two)}`); if (p.length < 68) out.push(`  ! road ${i} is short`); if (p.length > 120) out.push(`  ! road ${i} is long`); if (q.hero < 0.9) out.push(`  ! heroes cannot shoot all of road ${i}`); });
  A.forEach((p, i) => { const q = seen(p, 9.5); out.push(`  air ${i}: hero reaches ${pc(q.hero)}, a tower reaches ${pc(q.plots)}, three or more ${pc(q.two)}`); if (q.hero < 0.55 || q.plots < 0.5) out.push(`  ! flyers on air ${i} are mostly out of reach`); });
  const l = shore(def.lamp.x, def.lamp.z); if (l > 7) out.push(`  ! the Lamp is ${l.toFixed(1)} u from the nearest place to stand`);
  def.plots.forEach((p, i) => { const d = shore(p.x, p.z); if (d > 2.4) out.push(`  ! plot ${i} cannot be reached (${d.toFixed(1)} u)`); }); def.mechs.forEach((m) => { if (m.kind === 'interact' && shore(m.x, m.z) > 2) out.push(`  ! mechanism ${m.id} cannot be reached`); });
  // walk it: spawn → every plot, mechanism and a few spots by the road, one after the other
  const h = { x: def.spawn.x, z: def.spawn.z, px: 0, pz: 0, dir: 0, pdir: 0, moving: 0, stillT: 0, dashT: 0, dashCd: 0, dashV: 0, flags: 0, state: 'alive', speed: 6 } as Hero; const goals = [...def.plots, ...def.mechs.filter((m) => m.kind === 'interact'), ...P.flatMap((p) => [0.2, 0.4, 0.6, 0.8].map((k) => p.at(p.length * k, 2.6)))]; let snags = 0;
  for (let a = 0; a < goals.length; a++) { const g = goals[(a * 7) % goals.length], q = nav.snap(g.x, g.z); let still = 0; for (let t = 0; t < 30 * 25; t++) { const d = nav.dir(h.x, h.z, q.x, q.z); if (d.d < 0.7) break; const x = h.x, z = h.z; stepHeroMotion(h, { mx: d.x, mz: d.z, pour: false, focus: 0 }, def, 1 / 30); still = Math.hypot(h.x - x, h.z - z) < 0.03 ? still + 1 : 0; if (still > 20) { snags++; if (snags < 5) out.push(`  ! a hero snags at ${h.x.toFixed(1)}, ${h.z.toFixed(1)} on the way to ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); h.x = q.x; h.z = q.z; break; } } }
  if (!def.plots.every((p) => nav.reachable(def.spawn.x, def.spawn.z, p.x, p.z))) out.push('  ! some plots are cut off from the start'); return out;
}
