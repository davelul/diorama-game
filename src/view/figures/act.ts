/** Puts a figure through its paces without a game: the menus, the pictures and the studio all use this one driver. Same time in, same picture out. */
import type { HeroFigure } from './figure';
import { idleInput, type FigInput, type PerfName } from './figure';

export type ActPose = 'idle' | 'aim' | 'run' | 'runaim' | 'steady' | 'dash' | 'pour' | 'free' | 'swing1' | 'swing2' | 'swing3' | 'leap' | 'chain' | `ready-${'a' | 'b' | 'c' | 'r'}` | PerfName;
const PERFS: readonly string[] = ['a', 'b', 'c', 'r', 'a2', 'b2', 'c2', 'r2', 'ride', 'land', 'catch', 'q', 'mend', 'cheer', 'build', 'startle', 'victory', 'defeat', 'hello', 'hurt', 'fall', 'rise'];
/** the same, held ready: 'ready-a' … the figure winds up and waits */
/** running speed in units a second, as in the game */ export const RUN = 6;
export class Act {
  readonly i: FigInput = idleInput(); private last = '' as ActPose | ''; private shot = 0; private again = 0;
  constructor(readonly fig: HeroFigure, yaw = 0) { this.i.dir = this.i.aim = yaw; }
  /** `turn`: where to aim, relative to the way it faces; `replay`: seconds between two performances of the same pose */
  step(dt: number, pose: ActPose, turn = 0.25, replay = 1.1): void {
    const i = this.i, f = this.fig, sword = f.spec.weapon.kind === 'blade', T = i.shotPeriod = f.spec.weapon.kind === 'crossbow' ? 1.4 : sword ? (i.step === 3 ? 0.8 : 0.5) : 1.0, fresh = pose !== this.last; this.last = pose;
    const run = pose === 'run' || pose === 'runaim' || pose === 'dash', single = pose.startsWith('swing') || pose === 'leap', aim = pose === 'aim' || pose === 'runaim' || pose === 'steady' || pose === 'chain' || single; i.moving = run ? 1 : 0; i.dist = run ? (pose === 'dash' ? 2.6 : 1) * RUN * dt : 0; i.dash = pose === 'dash' ? 1 : 0; i.pouring = pose === 'pour'; i.freeing = pose === 'free'; i.steady = pose === 'steady';
    i.hasTarget = aim; i.aim = aim ? i.dir + turn : i.dir; if (aim) { this.shot = fresh ? (sword ? 0 : T * 0.35) : this.shot + dt; if (fresh) i.step = pose === 'swing2' || pose === 'leap' ? 2 : pose === 'swing3' ? 3 : 1; if (this.shot > T && !single) { this.shot -= T; i.step = (i.step % 3) + 1; } i.up = pose === 'leap'; i.shotAge = this.shot; } else i.shotAge = 99;
    i.ready = pose.startsWith('ready-') ? (pose.slice(6) as 'a') : ''; if (i.ready) i.aim = i.dir + turn;
    if (fresh) { f.stop('victory'); f.stop('defeat'); f.stop('fall'); f.stop('ride'); } if (PERFS.includes(pose)) { this.again -= dt; if (fresh || this.again <= 0) { f.play(pose as PerfName, i.dir + turn); this.again = (f.perf?.dur ?? 0.8) + replay; } }
    f.update(Math.min(dt, 0.05), i);
  }
  /** straight to second t of a pose */
  to(t: number, pose: ActPose, turn?: number): void { const n = Math.max(1, Math.round(t * 60)), o = this.fig.object.position, run = pose === 'run' || pose === 'runaim' || pose === 'dash' ? RUN * (pose === 'dash' ? 2.6 : 1) / 60 : 0, x = o.x, z = o.z; for (let k = n; k > 0; k--) { o.x = x - Math.sin(this.i.dir) * run * (k - 1); o.z = z - Math.cos(this.i.dir) * run * (k - 1); this.step(1 / 60, pose, turn, 99); } }
}
