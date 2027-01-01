/** Saga's rules: a sword, a golden seam and a good deal of porcelain. Nothing here flies, except the splinters that cards give her. */
import { CHARMS } from '@/content/charms';
import { abilityOf, HEROES, shardsReach, SWING as S, SWING_HIT } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { wrapAngle } from '@/core/math';
import { refund, type Cast } from '../cast';
import { memory } from '../memory';
import { HF } from '../types';
import { Q, TICK, type HeroX, type Mob, type World, type ZoneX } from '../world';
import { inZone } from '../zones';
import { onHit, type Attack } from './basic';
import { bowDamage, rateOf } from './core';
import type { HeroSim } from './index';

/** on her way through the queue; in pieces: seconds left, next cut, reach */
const mem = memory(() => ({ dart: null as { t: number; hits: Set<number>; mul: number; x0: number; z0: number; dir: number } | null, shards: null as { t: number; beat: number; dmg: number; cut: number; r: number } | null }));
const num = (x: HeroX, slot: 'a' | 'r') => (k: string): number => abilityOf('saga', slot).n[k][Math.max(0, x.h[`${slot}R`] - 1)];

// ---------- the chain ----------
const inArc = (m: Mob, x: number, z: number, aim: number, arc: number): boolean => { if (arc >= Math.PI) return true; const dx = m.e.x - x, dz = m.e.z - z, d = Math.sqrt(dx * dx + dz * dz); if (d < m.r + 0.7) return true; return Math.abs(wrapAngle(Math.atan2(dx, dz) - aim)) < arc + Math.asin(Math.min(1, m.r / d)); };
/** One stroke: left, right, and the third comes down hard. */
function swing(w: World, x: HeroX, a: Attack): void {
  const h = x.h, m = x.m, step = (h.step % 3) + 1, chop = step === 3, base = HEROES.saga.period * (chop ? S.rest : 1); h.step = step; a.rest = chop ? S.rest : 1; h.shotPeriod = base / rateOf(w, x); h.shotT = w.time;
  const arc = chop ? (m.turn ? Math.PI : S.chopArc) : S.arc, reach = h.range * (chop ? S.chopReach : 1), aim = h.aim; w.emit({ e: 'swing', by: h.id, step, x: h.x, z: h.z, dir: aim, reach, arc, dur: h.shotPeriod, up: !!a.target && w.isAir(a.target) });
  const dmg = bowDamage(w, x) * (chop ? S.chop * (1 + m.chop + m.turn) : 1);
  w.after(SWING_HIT[step], () => { if (h.state !== 'alive') return; for (const q of [...w.query(h.x, h.z, reach, Q.heroes)]) if (!q.dead && inArc(q, h.x, h.z, aim, arc)) { cut(w, x, q, dmg); if (chop && !q.dead) { w.stun(q, S.stun * (1 + m.chop), 'stun'); w.knock(q, S.knock); } } });
}
/** Cards that would give a bow more arrows give her splinters. */
export function splinters(w: World, x: HeroX, a: Attack): void {
  const h = x.h, m = x.m, aim = h.aim, sx = h.x + Math.sin(aim) * 0.6, sz = h.z + Math.cos(aim) * 0.6, y = w.ground(h.x, h.z) + 1.1; const shard = (mul: number, tgt: Mob | null, dir: number): void => { const crit = w.rng.chance(m.crit); w.fire('shard', h.id, sx, y, sz, tgt, 26, bowDamage(w, x) * mul * S.shard * (crit ? m.critMul : 1), 'blade', { hero: x, crit, ap: m.ap, burn: m.burn, dir, reach: 9, pierce: tgt ? 0 : 1 }); };
  if (m.split > 0) { const others = w.spot(h.x, h.z, 9, Q.heroes).filter((q) => q !== a.target && !q.dead).sort((p, q) => (w.isAir(q) ? 1 : 0) - (w.isAir(p) ? 1 : 0) || (p.e.x - h.x) ** 2 + (p.e.z - h.z) ** 2 - (q.e.x - h.x) ** 2 - (q.e.z - h.z) ** 2 || p.e.id - q.e.id); for (let i = 0; i < m.split; i++) if (others[i]) shard(m.splitMul, others[i], 0); }
  if (m.volleyEvery > 0 && a.n % m.volleyEvery === 0) for (let i = 0; i < m.volleyN - 1; i++) shard(m.volleyMul, null, aim + (i - (m.volleyN - 2) / 2) * 0.3);
}
/** The blade meets a pest: everything that hangs on her weapon comes along. */
function cut(w: World, x: HeroX, q: Mob, dmg: number): void { const crit = w.rng.chance(x.m.crit); if (crit) dmg *= x.m.critMul; dmg = onHit(w, x, { burn: x.m.burn, p: { crit } }, q, dmg); w.damage(q, dmg, 'blade', x.h.id, x.m.ap, crit); }

// ---------- Gold Seam ----------
function seam(_w: World, x: HeroX, c: Cast): void { const h = x.h; mem(x).dart = { t: 0.35, hits: new Set(), mul: c.mul, x0: h.x, z0: h.z, dir: c.l.dir }; }
function dartTick(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), D = M.dart!, n = num(x, 'a'), wide = shapeOf('goldseam', 0, h.aR).r; D.t -= TICK; const dmg = bowDamage(w, x) * D.mul; for (const q of [...w.query(h.x, h.z, 1.2, Q.heroes)]) if (!D.hits.has(q.e.id)) { D.hits.add(q.e.id); cut(w, x, q, dmg * n('cut')); quick(x, D.hits.size); }
  if (D.t > 0 && h.dashT > 0) return; M.dart = null; const dx = h.x - D.x0, dz = h.z - D.z0, len = Math.hypot(dx, dz); if (len < 0.5) return; const wire = x.m.qe === 'goldwire', W = CHARMS.goldwire.v;
  const zx: ZoneX = w.addZone('seam', D.x0 + dx / 2, D.z0 + dz / 2, len / 2, wire ? W.dur : n('dur'), h.id, { dps: wire ? dmg * W.mul : 0, src: 'blade', tick: 0.25, onEnd: () => { w.emit({ e: 'burst', kind: 'seam', x: zx.z.x, z: zx.z.z, r: zx.z.r, dir: zx.z.dir, by: h.id }); for (const q of inZone(w, zx, wide, zx.z.r)) w.damage(q, dmg * n('mul'), 'blade', h.id, 12); } }); zx.z.dir = Math.atan2(dx, dz); zx.z.len = len;
}
/** Good as New: whoever she darts through makes the next one come sooner. */
function quick(x: HeroX, nth: number): void { if (x.m.qe === 'goodasnew' && nth <= CHARMS.goodasnew.v.n) refund(x, 'a', CHARMS.goodasnew.v.s); }

// ---------- Shards ----------
function shatter(_w: World, x: HeroX, c: Cast): void { const big = x.m.re === 'dinnerservice'; mem(x).shards = { t: c.n('dur') * (big ? 1 + CHARMS.dinnerservice.v.dur : 1), beat: 0, dmg: c.B, cut: c.n('mul') * (big ? 1 + CHARMS.dinnerservice.v.dmg : 1), r: shardsReach(x.h.charms) }; x.h.step = 0; }
function shardsTick(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), s = M.shards!, n = num(x, 'r'); h.flags |= HF.SHARDS; h.speed *= 1 + n('speed'); s.t -= TICK; s.beat -= TICK;
  if (s.beat <= 0) { s.beat += n('tick'); for (const q of [...w.query(h.x, h.z, s.r, Q.heroes)]) { w.damage(q, s.dmg * s.cut, 'blade', h.id, 8); w.slow(q, n('slow'), 0.4); } }
  if (s.t > 0) return; M.shards = null; h.flags &= ~HF.SHARDS; w.emit({ e: 'burst', kind: 'shards', x: h.x, z: h.z, r: n('endR'), dir: h.dir, by: h.id }); w.blast(h.x, h.z, n('endR'), s.dmg * n('end') * (s.cut / n('mul')), 'blade', h.id, { ap: 12, stun: n('stun'), knock: n('knock') });
  if (x.m.re === 'strongermended') { const M2 = CHARMS.strongermended.v; x.hasteT = w.time + M2.dur; x.haste = M2.rate; }
}
export const sim: HeroSim = {
  basic: swing, cast: { a: seam, r: shatter },
  tick: (w, x) => { const h = x.h, M = mem(x); if (w.time - h.shotT > S.lapse && h.step) h.step = 0; if (M.dart) dartTick(w, x); if (M.shards) shardsTick(w, x); },
  off: (_w, x) => { const M = mem(x); M.dart = M.shards = null; },
  zones: { /** Gold Wire: whoever crosses the seam while it hangs there */ seam: { step: (w, x) => { if (x.tick > 0 || x.dps <= 0) return; x.tick = 0.5; for (const q of inZone(w, x, 0.5, x.z.r)) { w.slow(q, CHARMS.goldwire.v.slow, 0.7); w.damage(q, x.dps, 'blade', x.by, 12); } } } },
};
