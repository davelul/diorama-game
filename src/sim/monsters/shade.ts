/** The Shade: nobody aims at what nobody sees. A Warden close by, the Hearth, a hit or a light brings it out; whoever strikes an area or a line strikes it anyway. */
import { TOWERS } from '@/content/towers';
import type { Mob, World } from '../world';
import type { MonsterSim } from './index';

/** hero: a living Warden this near sees it; after: seconds since the last hit; fade: seconds it takes to vanish; hearth: at least so far from the Hearth; gate: units it walks in the open first; pace: how much faster unseen; every: steps between two looks around */
export const VEIL = { hero: 4.5, after: 2.5, fade: 0.35, hearth: 7, gate: 3, pace: 1.15, every: 3 } as const;

/** Can nobody see it? veilT: -1 = in plain sight, else when it has faded */
export function hidden(w: World, m: Mob): boolean { return m.d.id === 'shade' && m.veilT >= 0 && w.time >= m.veilT; }

/** What one can tell without looking around. */
function marked(w: World, m: Mob): boolean {
  const t = w.time, e = m.e; return m.inside || m.mode === 'lamp' || e.s < m.path.gate + VEIL.gate || t - e.hitT < VEIL.after || m.burnT > t || (e.mark > 0 && m.markT > t) || m.held !== null || e.held > 0 || m.downT > t || m.huntT > t || m.blindT > t || m.toadT > t;
}
/** Is there anybody or anything near that uncovers it? */
function lit(w: World, m: Mob): boolean {
  const e = m.e, L = Math.max(VEIL.hearth, w.state.lamp.r); if ((e.x - w.lampX) ** 2 + (e.z - w.lampZ) ** 2 < L * L) return true;
  for (const x of w.heroes) if (x.h.state === 'alive' && (x.h.x - e.x) ** 2 + (x.h.z - e.z) ** 2 < VEIL.hero ** 2) return true;
  for (const { t } of w.towers) if (TOWERS[t.type].light && t.disabledT <= 0 && (t.x - e.x) ** 2 + (t.z - e.z) ** 2 < t.range ** 2) return true;
  for (const { z } of w.zones) if (z.kind === 'blackout' && (z.x - e.x) ** 2 + (z.z - e.z) ** 2 < z.r ** 2) return true;
  return false;
}
export const sim: MonsterSim = {
  think: (w, m, speed) => (hidden(w, m) ? speed * VEIL.pace : speed),
  /** phase: what it found when it last looked around, 1 = it is seen */
  step(w, m) { if (m.first || (w.state.tick + m.e.id) % VEIL.every === 0) { m.first = false; m.phase = lit(w, m) ? 1 : 0; } if (m.phase === 1 || marked(w, m)) m.veilT = -1; else if (m.veilT < 0) m.veilT = w.time + VEIL.fade; },
};
