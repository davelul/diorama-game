/** Bats: one flock that swings as one and crosses fast. They do not queue (enemies.ts), and at the Hearth they bite like any flyer. */
import { clamp } from '@/core/math';
import type { MonsterSim } from './index';

/** how fast the flock swings, how wide, and how far each one keeps from the others */
export const FLOCK = { swing: 1.1, wide: 1.3, own: 1.4 } as const;

export const sim: MonsterSim = {
  think(w, m, speed) { const lim = Math.max(0.1, m.path.width * 0.5 - m.r * 0.7); m.laneT = clamp(Math.sin(w.time * FLOCK.swing + m.e.path * 2) * FLOCK.wide + (m.tie - 0.5) * FLOCK.own, -lim, lim); return speed; },
};
