/** Runs the local hero ahead of the host with the Sim's own motion code, and folds corrections in so gently that nobody notices. */
import type { LevelDef } from '@/levels/types';
import { ABILITY } from '@/content/heroes';
import { nearMechAt, nearPlotAt, pushHero, startDash, stepHeroMotion } from '@/sim/move';
import { HF, TICK, type GameState, type Hero, type MoveInput } from '@/sim/types';
import { lerpAngle } from '@/core/math';
import { entity, type Frame } from './codec';
import { HEROES, TABLES } from './schema';

/** `lunge`: Flint's strike carries him toward a point, so it moves the hero like a dash does. */
export interface Pending { seq: number; in: MoveInput[]; dash: boolean[]; lunge: ({ x: number; z: number } | null)[] }
/** Same rule as `doQ` in the sim; tests/net-session checks that they agree. */
function lunge(h: Hero, to: { x: number; z: number }): void { if (h.state !== 'alive') return; const dx = to.x - h.x, dz = to.z - h.z, dir = Math.atan2(dx, dz); pushHero(h, dir, Math.min(ABILITY.strike.reach, Math.max(4, Math.hypot(dx, dz) + 1.5)), 0.28); h.dir = dir; }
/** Corrections larger than this are teleports (revival, level mechanisms): show them as such. */
const SNAP = 9;
/** Motion fields owned by the prediction; everything else on the hero stays the host's word. */
const OWN = ['x', 'z', 'dir', 'moving', 'stillT', 'dashT', 'dashCd', 'dashDir', 'dashV'] as const;

export class Predictor {
  private h: Hero | null = null; private p = { x: 0, z: 0, dir: 0 }; private ox = 0; private oz = 0; private od = 0;
  /** last correction in units, before smoothing (net graph, tests) */
  error = 0;
  /** where the hero is drawn, minus where the host's (delayed) picture has it */
  gapX = 0; gapZ = 0;
  constructor(readonly slot: number, readonly index: number, private readonly def: LevelDef) {}
  get ready(): boolean { return this.h !== null; }
  /** where the hero really stands by our reckoning, without smoothing */
  get at(): { x: number; z: number; dir: number } | null { return this.h; }
  /** Start over from the host's truth and replay what it has not seen yet. */
  reconcile(f: Frame, pending: Pending[], towers: GameState['towers']): void {
    const rec = f.tabs[HEROES]?.recs.get(this.slot); if (!rec) return;
    const n = entity(TABLES[HEROES], this.slot, rec) as unknown as Hero, was = this.h; let prev = { x: n.x, z: n.z, dir: n.dir };
    for (const e of pending) { prev = { x: n.x, z: n.z, dir: n.dir }; this.apply(n, e, towers); }
    if (was) {
      const ex = was.x - n.x, ez = was.z - n.z, d = Math.hypot(ex, ez); this.error = d;
      if (d > SNAP) this.ox = this.oz = this.od = 0; else { this.ox += ex; this.oz += ez; this.od += lerpAngle(n.dir, was.dir, 1) - n.dir; }
    }
    this.p = pending.length ? prev : { x: n.x, z: n.z, dir: n.dir }; this.h = n;
  }
  private apply(h: Hero, e: Pending, towers: GameState['towers']): boolean { const i = e.in[this.index], to = e.lunge[this.index], d = e.dash[this.index] && startDash(h, i); if (to) lunge(h, to); stepHeroMotion(h, i, this.def, TICK, towers); return d; }
  /** One local tick. Returns the dash start when one began. */
  step(e: Pending, towers: GameState['towers']): { x: number; z: number; dir: number } | null {
    const h = this.h; if (!h) return null; this.p = { x: h.x, z: h.z, dir: h.dir }; const x = h.x, z = h.z; return this.apply(h, e, towers) ? { x, z, dir: h.dashDir } : null;
  }
  /** Write the predicted motion into the displayed hero. `a` = fraction of the current local tick, `alpha` = the view's interpolation factor. */
  show(o: Hero, a: number, alpha: number, dt: number, s: GameState): void {
    const h = this.h; if (!h) return; const k = Math.exp(-dt / 0.11); this.ox *= k; this.oz *= k; this.od *= k;
    const hostX = o.x, hostZ = o.z; for (const f of OWN) o[f] = h[f];
    const vx = h.x - this.p.x, vz = h.z - this.p.z, x = this.p.x + vx * a + this.ox, z = this.p.z + vz * a + this.oz;
    this.gapX = x - hostX; this.gapZ = z - hostZ;
    // the view shows lerp(px, x, alpha): keep a true velocity in the pair while landing exactly on x
    o.px = x - vx * alpha; o.x = x + vx * (1 - alpha); o.pz = z - vz * alpha; o.z = z + vz * (1 - alpha); o.dir = o.pdir = lerpAngle(this.p.dir, h.dir, a) + this.od;
    o.flags = (o.flags & ~HF.DASHING) | (h.flags & HF.DASHING);
    if (o.state === 'alive') { o.nearPlot = nearPlotAt(this.def, x, z); o.nearMech = nearMechAt(this.def, x, z); }
    if (o.targetId) { const e = s.enemies.find((q) => q.id === o.targetId); if (e) o.aim = Math.atan2(e.px + (e.x - e.px) * alpha - x, e.pz + (e.z - e.pz) * alpha - z); }
  }
}
