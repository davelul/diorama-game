/** Pays after every wave (content/towers boxIncome); makes what falls near it worth more, or fetches the coins itself. */
import { TICK, type Mob, type World } from '../world';
import type { TowerSim } from './index';

const COINS: readonly string[] = ['coin', 'bigcoin', 'silver'];
export const sim: TowerSim = { step: (w, { t }, { range }) => {
  if (t.branch !== 'b') return; for (const p of w.state.pickups) if (p.to < 0 && COINS.includes(p.kind) && w.time - p.bornT > 0.7) { const dx = t.x - p.x, dz = t.z - p.z, d2 = dx * dx + dz * dz; if (d2 < range * range) { const d = Math.sqrt(d2) || 1; const v = Math.min(d, 9 * TICK); p.x += (dx / d) * v; p.z += (dz / d) * v; if (d < 0.8) { w.bank(p.value, t.x, t.z, p.kind, -1); p.value = 0; } } }
} };
/** What a box in reach adds to what this one pays; of several the best. */
export function boxShare(w: World, m: Mob): number { let mag = 0; for (const t of w.towers) if (t.t.type === 'moneybox' && t.st.range > 0 && (t.t.x - m.e.x) ** 2 + (t.t.z - m.e.z) ** 2 < t.range * t.range) mag = Math.max(mag, t.st.bonus); return mag; }
