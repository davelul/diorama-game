/** Saga: a sword, a golden seam and a good deal of porcelain. Nothing here flies, except the splinters that charms give her. */
import { CHARMS } from '@/content/charms';
import { ABILITY, HEROES, shardsReach, SWING_HIT } from '@/content/heroes';
import { wrapAngle } from '@/core/math';
import { bowDamage, onArrowHit, rateOf } from './heroes';
import { lunge } from './move';
import { TICK, type HeroX, type Mob, type World, type ZoneX } from './world';

const S = ABILITY.swing;
const inArc = (w: World, m: Mob, x: number, z: number, aim: number, arc: number): boolean => { if (arc >= Math.PI) return true; const dx = m.e.x - x, dz = m.e.z - z, d = Math.sqrt(dx * dx + dz * dz); if (d < m.r + 0.7) return true; return Math.abs(wrapAngle(Math.atan2(dx, dz) - aim)) < arc + Math.asin(Math.min(1, m.r / d)); };
/** One stroke of the chain, when it is time: left, right, and the third comes down hard. */
export function swing(w: World, x: HeroX, best: Mob | null): void {
  const h = x.h, m = x.m, t = w.time; if (t - h.shotT > S.lapse && h.step) h.step = 0;
  if (!best || x.cd > 0 || h.dashT > 0 || x.shards) { if (x.cd < 0) x.cd = 0; return; }
  const step = (h.step % 3) + 1, chop = step === 3, rate = rateOf(w, x), base = HEROES.saga.period * (chop ? S.rest : 1); h.step = step; x.cd = Math.max(0, x.cd + base); h.shotPeriod = base / rate; h.shotT = t; x.shots++;
  const arc = chop ? (m.turn ? Math.PI : S.chopArc) : S.arc, reach = h.range * (chop ? S.chopReach : 1), aim = h.aim; w.emit({ e: 'swing', by: h.id, step, x: h.x, z: h.z, dir: aim, reach, arc, dur: h.shotPeriod, up: w.isAir(best) });
  const dmg = bowDamage(w, x) * (chop ? S.chop * (1 + m.chop + m.turn) : 1);
  w.after(SWING_HIT[step], () => { if (h.state !== 'alive') return; for (const q of [...w.query(h.x, h.z, reach, 1)]) if (!q.dead && inArc(w, q, h.x, h.z, aim, arc)) { cut(w, x, q, dmg); if (chop && !q.dead) { w.stun(q, S.stun * (1 + m.chop), 'stun'); w.knock(q, S.knock); } } });
  // charms that would give a bow more arrows give her splinters
  const sx = h.x + Math.sin(aim) * 0.6, sz = h.z + Math.cos(aim) * 0.6, y = w.ground(h.x, h.z) + 1.1; const shard = (mul: number, tgt: Mob | null, dir: number): void => { const crit = w.rng.chance(m.crit); w.fire('shard', h.id, sx, y, sz, tgt, 26, bowDamage(w, x) * mul * S.shard * (crit ? m.critMul : 1), 'blade', { hero: x, crit, ap: m.ap, burn: m.burn, dir, reach: 9, pierce: tgt ? 0 : 1 }); };
  if (m.split > 0) { const others = w.query(h.x, h.z, 9, 1).filter((q) => q !== best && !q.dead).sort((a, b) => (w.isAir(b) ? 1 : 0) - (w.isAir(a) ? 1 : 0) || (a.e.x - h.x) ** 2 + (a.e.z - h.z) ** 2 - (b.e.x - h.x) ** 2 - (b.e.z - h.z) ** 2 || a.e.id - b.e.id); for (let i = 0; i < m.split; i++) if (others[i]) shard(m.splitMul, others[i], 0); }
  if (m.volleyEvery > 0 && x.shots % m.volleyEvery === 0) for (let i = 0; i < m.volleyN - 1; i++) shard(m.volleyMul, null, aim + (i - (m.volleyN - 2) / 2) * 0.3);
}
/** The blade meets a pest: everything that hangs on her weapon comes along. */
function cut(w: World, x: HeroX, q: Mob, dmg: number, sure = false): void { const crit = !sure && w.rng.chance(x.m.crit); if (crit) dmg *= x.m.critMul; dmg = onArrowHit(w, x, { burn: x.m.burn, p: { crit } }, q, dmg); w.damage(q, dmg, 'blade', x.h.id, x.m.ap, crit); }

// ---------- Gold Seam ----------
const G = ABILITY.seam;
export function dart(w: World, x: HeroX, dir: number, d: number, mul: number): void { const h = x.h; x.dart = { t: 0.35, hits: new Set(), mul, x0: h.x, z0: h.z, dir }; lunge(h, dir, d); }
export function dartTick(w: World, x: HeroX): void {
  const h = x.h, D = x.dart!; D.t -= TICK; const dmg = bowDamage(w, x) * D.mul; for (const q of [...w.query(h.x, h.z, 1.2, 1)]) if (!D.hits.has(q.e.id)) { D.hits.add(q.e.id); cut(w, x, q, dmg * G.cut); quick(x, D.hits.size); }
  if (D.t > 0 && h.dashT > 0) return; x.dart = null; const dx = h.x - D.x0, dz = h.z - D.z0, len = Math.hypot(dx, dz); if (len < 0.5) return; const wire = x.m.qe === 'goldwire', W = CHARMS.goldwire.v;
  const zx: ZoneX = w.addZone('seam', D.x0 + dx / 2, D.z0 + dz / 2, len / 2, wire ? W.dur : G.dur, h.id, { dps: wire ? dmg * W.mul : 0, src: 'blade', tick: 0.25, onEnd: () => { w.emit({ e: 'burst', kind: 'seam', x: zx.z.x, z: zx.z.z, r: zx.z.r, dir: zx.z.dir!, by: h.id }); for (const q of onLine(w, zx, G.w)) { w.damage(q, dmg * G.mul, 'blade', h.id, 12); } } }); zx.z.dir = Math.atan2(dx, dz);
}
/** Good as New: whoever she darts through makes the next one come sooner. */
function quick(x: HeroX, nth: number): void { if (x.m.qe === 'goodasnew' && nth <= CHARMS.goodasnew.v.n) x.h.qCd = Math.max(0, x.h.qCd - CHARMS.goodasnew.v.s); }
function onLine(w: World, x: ZoneX, wide: number): Mob[] { const z = x.z, s = Math.sin(z.dir ?? 0), c = Math.cos(z.dir ?? 0); return w.query(z.x, z.z, z.r + wide, 3).filter((q) => { const dx = q.e.x - z.x, dz = q.e.z - z.z, a = dx * s + dz * c, k = Math.max(-z.r, Math.min(z.r, a)); return (dx - s * k) ** 2 + (dz - c * k) ** 2 < (wide + q.r) ** 2; }); }
/** Gold Wire: whoever crosses the seam while it hangs there. */
export function cutLine(w: World, x: ZoneX, wide: number): void { for (const q of onLine(w, x, wide)) { w.slow(q, CHARMS.goldwire.v.slow, 0.7); w.damage(q, x.dps, 'blade', x.by, 12); } }

// ---------- Shards ----------
const P = ABILITY.shards;
export function castShards(w: World, x: HeroX, dmg: number): void { const big = x.m.re === 'dinnerservice'; x.shards = { t: P.dur * (big ? 1 + CHARMS.dinnerservice.v.dur : 1), beat: 0, dmg, cut: P.mul * (big ? 1 + CHARMS.dinnerservice.v.dmg : 1), r: shardsReach(x.h.charms) }; x.h.step = 0; }
export function shardsTick(w: World, x: HeroX): void {
  const h = x.h, s = x.shards!; s.t -= TICK; s.beat -= TICK;
  if (s.beat <= 0) { s.beat += P.tick; for (const q of [...w.query(h.x, h.z, s.r, 1)]) { w.damage(q, s.dmg * s.cut, 'blade', h.id, 8); w.slow(q, P.slow, 0.4); } }
  if (s.t > 0) return; x.shards = null; w.emit({ e: 'burst', kind: 'shards', x: h.x, z: h.z, r: P.endR, dir: h.dir, by: h.id }); w.blast(h.x, h.z, P.endR, s.dmg * P.end * (s.cut / P.mul), 'blade', h.id, { ap: 12, stun: P.stun, knock: P.knock });
  if (x.m.re === 'strongermended') { const M = CHARMS.strongermended.v; x.hasteT = w.time + M.dur; x.haste = M.rate; }
}
