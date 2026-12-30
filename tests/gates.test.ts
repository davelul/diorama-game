/** Every diorama's gates: where they stand, what they block, and that nobody on the cove is touched before the audience has seen them. docs/LEVELS.md, "Gates". */
import { describe, expect, it } from 'vitest';
import { LEVEL_ORDER, loadDef } from '@/levels';
import { Path } from '@/sim/path';
import { AIR_STYLES, GROUND_STYLES, edgeDistance, gateColliders, planGates } from '@/kit/gates/plan';
import { ENEMIES } from '@/content/enemies';
import type { Collider, LevelDef } from '@/levels/types';
import { Rig } from './sim-util';

const hits = (c: Collider, x: number, z: number, pad = 0): boolean => { const dx = x - c.c[0], dz = z - c.c[1]; if (c.r !== undefined) return Math.hypot(dx, dz) < c.r + pad; const s = Math.sin(c.rot), k = Math.cos(c.rot); return Math.abs(dx * k - dz * s) < c.h[0] + pad && Math.abs(dx * s + dz * k) < c.h[1] + pad; };

describe('gates', { timeout: 120000 }, () => {
  it.each(LEVEL_ORDER.map((id) => [id]))('%s: every road and air route begins in a gate on the slab, clear of roads, plots and heroes', async (id) => {
    const def: LevelDef = await loadDef(id), plans = planGates(def), walls = gateColliders(plans); expect(plans.length).toBe(def.paths.length + def.airPaths.length); expect(plans.length).toBeLessThanOrEqual(10);
    for (const p of [...def.paths, ...def.airPaths]) expect(p.gate, id).toBeTruthy();
    for (const g of plans) {
      expect([...GROUND_STYLES, ...AIR_STYLES] as string[]).toContain(g.style); expect(edgeDistance(def.bounds, g.x, g.z), `${g.style} ${g.i}`).toBeLessThan(0); expect(g.s).toBeGreaterThanOrEqual(2.5); expect(Number.isFinite(g.y + g.heading)).toBe(true);
    }
    // the road is free from the doorway on, and no gate stands on another road
    def.paths.forEach((p, i) => { const q = new Path(p.pts, p.width, i); for (let s = plans[i].s; s < q.length; s += 0.5) { const a = q.at(s); for (const w of walls) expect(hits(w, a.x, a.z), `road ${i} at ${s.toFixed(1)}`).toBe(false); } });
    for (const w of walls) { expect(hits(w, def.spawn.x, def.spawn.z, 0.5)).toBe(false); def.plots.forEach((p, i) => expect(hits(w, p.x, p.z, 1), `plot ${i}`).toBe(false)); }
  });
  it('on the cove nobody is hurt before all of it stands in the light, wherever heroes and towers wait', async () => {
    const def = await loadDef('cove'), plans = planGates(def), seen = new Map<string, number>();
    for (const wave of [2, 5, 8]) {
      const r = new Rig(def, { seed: 3 + wave }, false); r.cmd({ t: 'cheat', what: 'wave', v: wave }); def.plots.forEach((p, i) => { if (p.kind !== 'path') r.tower(i, i % 2 ? 'lens' : 'watch', 3); }); const h = r.s.heroes[0], g0 = plans[0]; h.x = h.px = g0.x + 2; h.z = h.pz = g0.z + 3; r.cmd({ t: 'cheat', what: 'start' });
      r.run(45, () => { for (const m of r.sim.w.mobs) { const k = `${wave}:${m.e.id}`; if (seen.has(k) || m.e.hp >= m.e.maxHp) continue; const g = plans[m.air ? def.paths.length + m.path.id : m.path.id]; seen.set(k, m.e.s - g.s - ENEMIES[m.e.type].radius); } });
    }
    expect(seen.size).toBeGreaterThan(15); for (const [k, d] of seen) expect(d, k).toBeGreaterThan(1.1);
  });
});
