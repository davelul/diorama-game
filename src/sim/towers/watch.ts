/**
 * The Ballista (towers.md 6.1): one bolt after another at whoever has come furthest; then one long lance for the strongest, or a fan of seven. Awake, a lance of light straight across the island.
 * This is the one to copy. How a tower is written at all is at the top of core.ts.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { memory } from '../memory';
import type { Mob, Shot, TowerX, World } from '../world';
import { Q } from '../world';
import { along, toEdge, type Bench } from './core';
import { face, pick } from './pick';
import type { ActSim, Goal, TowerSim } from './index';

/** When the last bolt left, at whom, and whether the bow has been drawn since with nobody there: what Well Rested counts from. */
const mem = memory(() => ({ shotT: -99, at: 0, idle: true }));
/** And the Next: how many it goes through before the extra one, and what that one gets. */
const next = memory(() => ({ after: 0, dmg: 0 }));
const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.watch.ways[i].v;
/** How far apart the seven fly. */
const FAN = 0.13;

/** Well Rested: nothing shot for two seconds because nobody came, and now somebody else than the last time. A bow that only takes long to draw, in a sandstorm or after silk, has not rested. */
function rested(w: World, x: TowerX, b: Bench, m: Mob): number { const M = mem(x), V = way(0), k = b.way & 1 && M.idle && M.at !== m.e.id && w.time - M.shotT >= V.rest ? V.x : 1; M.shotT = w.time; M.at = m.e.id; M.idle = false; return k; }
/** One bolt, and if it may, on through one more for half. */
function bolt(b: Bench, s: Shot, more: boolean): void { if (!(b.way & 2) || !more) return; const V = way(1), N = next(s); N.after = s.pierce + 1; N.dmg = s.dmg * V.mul; s.pierce += V.more; s.ttl = Math.max(s.ttl, (b.range + 1.5) / Math.hypot(s.p.vx, s.p.vz)); }
/** What both kinds of bolts do to whom they meet. */
const through = { hit: (w: World, s: Shot, m: Mob, dmg: number): void => { const N = next(s); w.damage(m, N.after > 0 && s.hits.length > N.after ? N.dmg : dmg, s.src, s.p.owner, s.ap, s.p.crit); } };

/** Bosses first, then whoever has most health left. */
const strongest = (list: readonly Mob[]): Mob | null => { let b: Mob | null = null, bs = -1; for (const m of list) { const s = m.e.hp + m.e.shield + (m.boss ? 1e7 : 0); if (s > bs) { bs = s; b = m; } } return b; };
/** Everybody in the way, whoever they are and however high they are. */
function lance(w: World, b: Bench, g: Goal, share: number): void { const V = wakeOf('watch', '').v; for (const m of along(w, g.x, g.z, g.x2, g.z2, g.r)) w.damage(m, V.dmg * b.D * share, 'bolt', b.by, 99); }
const act: ActSim = {
  warn: 0.9,
  ready: (w, x, b) => {
    const t = x.t, V = wakeOf('watch', t.branch).v, m = strongest(w.spot(t.x, t.z, b.range * V.far, Q.towers)); if (!m) return null;
    const p = w.predict(m, act.warn), dir = Math.atan2(p.x - t.x, p.z - t.z), far = Math.max(toEdge(w, t.x, t.z, dir), Math.hypot(p.x - t.x, p.z - t.z)); return { x: t.x, z: t.z, x2: t.x + Math.sin(dir) * far, z2: t.z + Math.cos(dir) * far, r: V.r, m };
  },
  go: (w, x, b, g) => { x.t.shotT = w.time; lance(w, b, g, 1); },
  // it turns at the edge: told like the first time, and the same way back
  sig: (w, x, b, g) => { const V = wakeOf('watch', x.t.branch).v, home: Goal = { x: g.x2, z: g.z2, x2: g.x, z2: g.z, r: g.r }; w.emit({ e: 'wake', id: x.t.id, t: V.back, x: home.x, z: home.z, x2: home.x2, z2: home.z2, r: home.r }); w.after(V.back, () => w.mute(() => lance(w, b, home, V.half))); },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    if (x.cd > 0.12 && x.tick % 3) return; const t = x.t, st = x.st, m = pick(w, x, b.list()); t.targetId = m ? m.e.id : 0; if (!m) { if (x.cd <= 0) mem(x).idle = true; return; }   // it looks up often enough, and always just before it shoots
    face(t, m, b.y, 0.55); if (x.cd > 0) return; x.cd += st.period; if (x.cd < 0) x.cd = 0; t.shotT = w.time; const y = b.y, a0 = Math.atan2(m.e.x - t.x, m.e.z - t.z), sx = t.x + Math.sin(a0) * b.out, sz = t.z + Math.cos(a0) * b.out, D = st.dmg * b.on(m) * rested(w, x, b, m);
    w.blow(x, (k) => {
      if (t.branch === 'b') { const mid = (st.count - 1) / 2, near = way(1).middle / 2; for (let i = 0; i < st.count; i++) bolt(b, w.fire('pin', b.by, sx, y, sz, m, 30, D * k, 'arrow', { ap: b.ap, spread: (i - mid) * FAN, reach: b.range + 1.5, pierce: 1, quiet: i > 0 }), Math.abs(i - mid) < near); }
      else if (t.branch === 'a') bolt(b, w.fire('longshot', b.by, sx, y, sz, m, 58, D * k, 'bolt', { ap: b.ap, pierce: 1, reach: b.range + 3 }), true);
      else bolt(b, w.fire('pin', b.by, sx, y, sz, m, 34, D * k, 'arrow', { ap: b.ap }), true);
    });
  },
  fresh: (_w, x) => { const M = mem(x); M.shotT = -99; M.at = 0; M.idle = true; },
  act, shots: { pin: through, longshot: through },
};
