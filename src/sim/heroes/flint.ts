/** Flint's rules: he runs along the ground like a match along its box, and now and then everything catches fire. */
import { CHARMS } from '@/content/charms';
import { abilityOf, HEROES } from '@/content/heroes';
import { restOf, setRest, type Cast } from '../cast';
import { memory } from '../memory';
import { Q, TICK, type HeroX, type Mob, type World } from '../world';
import { bowDamage } from './core';
import type { HeroSim } from './index';

/** on his way: seconds left, whom he has been through, where he last left fire. second: the other of Two Strokes is still to come */
const mem = memory(() => ({ run: null as { t: number; hits: Set<number>; mul: number; lastX: number; lastZ: number } | null, second: false }));
const n = (x: HeroX, k: string): number => abilityOf('flint', 'b').n[k][Math.max(0, x.h.bR - 1)];

function strike(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x); if (x.m.qe === 'twostrokes' && !c.echo) { const T = CHARMS.twostrokes.v; M.second = !M.second; setRest(x, 'b', M.second ? T.gap : restOf(w, x, 'b').rest * T.longer); }
  M.run = { t: 0.3, hits: new Set(), mul: c.mul, lastX: h.x, lastZ: h.z }; trail(w, x, c.B);
}
function trail(w: World, x: HeroX, dmg: number): void { const S = CHARMS.slowburn.v, slow = x.m.qe === 'slowburn'; w.addZone('fire', x.h.x, x.h.z, n(x, 'fireR'), n(x, 'fireDur') * (slow ? 1 + S.dur : 1), x.h.id, { dps: dmg * n(x, 'fireMul'), src: 'fire', slow: slow ? 1 - S.slow : 1 }); }
function run(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), st = M.run!; st.t -= TICK; const dmg = bowDamage(w, x) * st.mul;
  for (const m of [...w.query(h.x, h.z, 1.1, Q.heroes)]) if (!st.hits.has(m.e.id) && !(w.isAir(m) && m.e.alt > 2.6)) { st.hits.add(m.e.id); w.burn(m, x.m.burn * (dmg / HEROES.flint.dmg), 4, h.id); w.damage(m, dmg * n(x, 'mul'), 'fire', h.id, 4); w.knock(m, 0.8); }
  if ((h.x - st.lastX) ** 2 + (h.z - st.lastZ) ** 2 > 1.5 * 1.5) { st.lastX = h.x; st.lastZ = h.z; trail(w, x, dmg); } if (st.t <= 0 || h.dashT <= 0) M.run = null;
}
function bonfire(w: World, x: HeroX, c: Cast): void {
  const h = x.h, B = CHARMS.beacon.v, M = CHARMS.midsummer.v, far = x.m.re === 'beacon', R = c.n('r'); let fx = h.x, fz = h.z; if (far) { const dx = c.at.x - h.x, dz = c.at.z - h.z, k = Math.min(1, 11 / (Math.hypot(dx, dz) || 1)); fx += dx * k; fz += dz * k; }
  w.emit({ e: 'impact', kind: 'firearrow', x: fx, y: w.ground(fx, fz), z: fz, r: R }); for (const m of w.query(fx, fz, R, Q.heroes)) { if (x.m.re === 'midsummer') { m.tinderT = w.time + M.t; m.tinderBy = h.id; m.tinder = c.B * M.mul; } for (let i = 0; i < 3; i++) w.burn(m, x.m.burn * c.n('burnMul') * (c.B / HEROES.flint.dmg), 5, h.id); }
  w.blast(fx, fz, R, c.B * c.n('mul'), 'fire', h.id, { ap: 8, knock: 1.6 }); w.addZone('fire', fx, fz, c.n('fireR'), far ? B.dur : c.n('fireDur'), h.id, { dps: c.B * 1.2, src: 'fire', boostR: far ? B.r : 0, boost: far ? B.rate : 0 });
}
/** Midsummer: whoever caught fire in the bonfire goes up in flames when it falls. */
function goUp(w: World, x: HeroX, m: Mob): void { if (m.tinderT <= w.time || m.tinderBy !== x.h.id) return; const { x: tx, z: tz } = m.e, d = m.tinder, hb = m.tinderBy, r = CHARMS.midsummer.v.r; w.after(0.12, () => { w.emit({ e: 'charmfx', by: hb, id: 'midsummer', x: tx, z: tz, r }); w.blast(tx, tz, r, d, 'fire', hb, { ap: 4 }); }); }
export const sim: HeroSim = { cast: { b: strike, r: bonfire }, tick: (w, x) => { if (mem(x).run) run(w, x); }, kill: goUp };
