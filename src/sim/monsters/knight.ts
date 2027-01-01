/** The Shield-Bearer: a door stops three quarters of whatever comes from the front. Hit it from the side, from behind, or from nowhere in particular. */
import { EF, type Mob, type World } from '../world';
import type { MonsterSim } from './index';

/** cos: how far to the side still counts as the front (70°, a crowned one 90°); mul: what gets through; drop: seconds until the door is up again; kb: thrown this far, it is down */
export const DOOR = { cos: 0.34, mul: 0.25, drop: 0.8, kb: 0.6 } as const;

/** What a raised door lets through: 1 = all of it. The blow comes from World.origin if that is on, else from where `by` stands. Judged by the flag of this tick: a blow from the front that stuns does not open the door for its own damage. */
export function doorMul(w: World, m: Mob, by: number): number {
  if (!(m.e.flags & EF.GUARD)) return 1; const e = m.e; let x: number, z: number;
  if (w.origin.on) { x = w.origin.x; z = w.origin.z; } else if (by < 0) return 1; else if (by < 100) { const h = w.heroes[by]; if (!h) return 1; x = h.h.x; z = h.h.z; } else { const t = w.towerOf(by); if (!t) return 1; x = t.t.x; z = t.t.z; }
  const dx = x - e.x, dz = z - e.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 1e-3) return 1;
  return (dx * Math.sin(e.dir) + dz * Math.cos(e.dir)) / d > (m.elite ? 0 : DOOR.cos) ? DOOR.mul : 1;
}
/** Does it hold its door up? */
export function guarding(w: World, m: Mob): boolean { return m.d.id === 'knight' && w.time >= m.guardT; }

export const sim: MonsterSim = {
  think: (_w, _m, speed) => speed,
  /** everything that takes its mind off the door, before the knock of this tick has worn off */
  step(w, m) { const t = w.time; if (m.stunT > t || m.freezeT > t || m.sleepT > t || m.confT > t || m.turn > 0 || m.e.held === 2 || m.blindT > t || m.toadT > t || m.kb >= DOOR.kb) m.guardT = t + DOOR.drop; },
};
