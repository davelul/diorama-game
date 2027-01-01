/** The Gnome Mine (towers.md 6.10): pays after every wave (content/towers boxIncome, and what its way changes about that here); makes what falls near it worth more, and fetches the coins itself. Awake, they find something large and throw it. */
import { boxIncome, MONEY_FALLOFF, TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { memory } from '../memory';
import { EF } from '../types';
import { TICK, type Mob, type TowerX, type World } from '../world';
import type { ActSim, TowerSim } from './index';

const COINS: readonly string[] = ['coin', 'bigcoin', 'silver'];
const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.moneybox.ways[i].v;
/** How many waves had been called early when this one began; whether they have found their chest in this wave. */
const mem = memory(() => ({ early: -1, found: false }));

/** The largest on the whole island: a boss, then whoever weighs most, then whoever has most health left. */
function largest(w: World): Mob | null { let b: Mob | null = null, bs = -1; for (const m of w.mobs) { if (m.dead || w.safe(m) || m.burrow > 0 || m.e.flags & EF.HIDDEN) continue; const s = (m.boss ? 1e9 : 0) + m.d.cost * 1e5 + Math.min(99999, m.e.hp + m.e.shield); if (s > bs) { bs = s; b = m; } } return b; }
const act: ActSim = {
  warn: 0.9,
  ready: (w, x) => { const m = largest(w); return m ? { x: x.t.x, z: x.t.z, x2: m.e.x, z2: m.e.z, r: wakeOf('moneybox', x.t.branch).v.r, m } : null; },
  go: (w, x, b) => {
    const t = x.t, m = largest(w), V = wakeOf('moneybox', t.branch).v; if (!m) return; const p = w.predict(m, V.fly); t.aim = Math.atan2(p.x - t.x, p.z - t.z); t.shotT = w.time;
    w.lob('nugget', b.by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, p.x, p.z, V.fly, 0, V.r, 'blast', { ty: w.ground(p.x, p.z) + (w.isAir(m) ? m.e.alt : 0), tower: x, onLand: (s) => { w.mute(() => w.blast(s.tx, s.tz, V.r, V.dmg * b.D, 'blast', b.by, { ap: V.through, airMul: 1, flat: true })); w.dropCoins(s.tx, s.tz, V.coins, 0.8); } });
  },
  /** it lies in front of the door, as far as anybody can get there */
  sig: (w, x) => { const M = mem(x), t = x.t; if (M.found) return; M.found = true; const d = x.rally ? Math.atan2(x.rally.x - t.x, x.rally.z - t.z) : t.aim, q = w.nav.snap(t.x + Math.sin(d) * 1.8, t.z + Math.cos(d) * 1.8); w.pickup('bigcoin', q.x, q.z, wakeOf('moneybox', t.branch).v.chest, 0.4); },
};
/** The waves it has stood (TowerX.store) travel as Tower.ramp in parts of this many: whoever draws the mine reads that as its glow, and it must not shine brighter the older it gets. A new host gets the same small number back. */
const TALLY = 256;
/** What its way makes of a wave's pay, without the interest. i: how many better mines there are before it. */
function due(x: TowerX, i: number, early: boolean): number {
  const ways = wayOf(x.t.craft), V = way(0), W = way(1), v = x.st.income + (ways & 2 ? Math.min(W.most, W.n * x.store) : 0);
  return Math.round(v * MONEY_FALLOFF ** i * (ways & 1 ? (early ? 1 + V.p / 100 : ways === 3 ? 1 : TOWERS.moneybox.ways[0].less?.otherwise ?? 1) : 1));
}
export const sim: TowerSim = {
  step: (w, x, { range }) => {
    const t = x.t, M = mem(x); if (M.early < 0) M.early = w.state.stats.early; if (x.store > 0 && x.store < 1) x.store = Math.round(x.store * TALLY); t.ramp = x.store / TALLY; if (t.branch !== 'b') return; for (const p of w.state.pickups) if (p.to < 0 && COINS.includes(p.kind) && w.time - p.bornT > 0.7) { const dx = t.x - p.x, dz = t.z - p.z, d2 = dx * dx + dz * dz; if (d2 < range * range) { const d = Math.sqrt(d2) || 1; const v = Math.min(d, 9 * TICK); p.x += (dx / d) * v; p.z += (dz / d) * v; if (d < 0.8) { w.bank(p.value, t.x, t.z, p.kind, -1); p.value = 0; } } }
  },
  stuck: (_w, x) => { x.t.ramp = x.store / TALLY / 0.96; },
  /** It has been paid as the list says already; here comes what its way puts on top of that, or takes back. */
  calm: (w, x) => {
    const M = mem(x), s = w.state, early = M.early >= 0 && s.stats.early > M.early; M.early = s.stats.early; M.found = false; x.store++; if (!wayOf(x.t.craft)) return;
    const paid = boxIncome({ ...s, gold: 0 }), i = paid.findIndex((q) => q.tower === x.t); if (i < 0) return; const more = due(x, i, early) - paid[i].value; if (!more) return; s.gold += more; s.goldEarned += more; if (more > 0) w.emit({ e: 'income', tower: x.t.id, value: more });
  },
  act,
};
/** What a box in reach adds to what this one pays; of several the best. */
export function boxShare(w: World, m: Mob): number { let mag = 0; for (const t of w.towers) if (t.t.type === 'moneybox' && t.st.range > 0 && (t.t.x - m.e.x) ** 2 + (t.t.z - m.e.z) ** 2 < t.range * t.range) mag = Math.max(mag, t.st.bonus); return mag; }
