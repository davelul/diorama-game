/** Puts a figure through its paces without a game: the shelf, the pictures and the studio all use this one driver. Same time in, same picture out. */
import type { HeroFigure } from './figure';
import { idleInput, type FigInput, type PerfName } from './figure';

export type ActPose = 'idle' | 'aim' | 'run' | 'runaim' | 'steady' | 'dash' | 'pour' | 'free' | PerfName;
const PERFS: readonly string[] = ['q', 'r', 'cheer', 'build', 'startle', 'victory', 'defeat', 'hello'];
/** running speed in units a second, as in the game */ export const RUN = 6;
export class Act {
  readonly i: FigInput = idleInput(); private last = '' as ActPose | ''; private shot = 0; private again = 0;
  constructor(readonly fig: HeroFigure, yaw = 0) { this.i.dir = this.i.aim = yaw; }
  /** `turn`: where to aim, relative to the way it faces; `replay`: seconds between two performances of the same pose */
  step(dt: number, pose: ActPose, turn = 0.25, replay = 1.1): void {
    const i = this.i, f = this.fig, T = i.shotPeriod = f.spec.weapon.kind === 'crossbow' ? 1.4 : 1.0, fresh = pose !== this.last; this.last = pose;
    const run = pose === 'run' || pose === 'runaim' || pose === 'dash', aim = pose === 'aim' || pose === 'runaim' || pose === 'steady'; i.moving = run ? 1 : 0; i.dist = run ? (pose === 'dash' ? 2.6 : 1) * RUN * dt : 0; i.dash = pose === 'dash' ? 1 : 0; i.pouring = pose === 'pour'; i.freeing = pose === 'free'; i.steady = pose === 'steady';
    i.hasTarget = aim; i.aim = aim ? i.dir + turn : i.dir; if (aim) { this.shot = fresh ? T * 0.35 : this.shot + dt; if (this.shot > T) this.shot -= T; i.shotAge = this.shot; } else i.shotAge = 99;
    if (fresh) { f.stop('victory'); f.stop('defeat'); } if (PERFS.includes(pose)) { this.again -= dt; if (fresh || this.again <= 0) { f.play(pose as PerfName, i.dir + turn); this.again = (f.perf?.dur ?? 0.8) + replay; } }
    f.update(Math.min(dt, 0.05), i);
  }
  /** straight to second t of a pose */
  to(t: number, pose: ActPose, turn?: number): void { const n = Math.max(1, Math.round(t * 60)), o = this.fig.object.position, run = pose === 'run' || pose === 'runaim' || pose === 'dash' ? RUN * (pose === 'dash' ? 2.6 : 1) / 60 : 0, x = o.x, z = o.z; for (let k = n; k > 0; k--) { o.x = x - Math.sin(this.i.dir) * run * (k - 1); o.z = z - Math.cos(this.i.dir) * run * (k - 1); this.step(1 / 60, pose, turn, 99); } }
}
