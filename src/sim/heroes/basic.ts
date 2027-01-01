/** The ordinary attack: whom it goes at, when it is time, and what hangs on it when it touches. */
import { HEROES } from '@/content/heroes';
import * as bless from '../bless';
import { HF, type ProjectileKind } from '../types';
import { Q, TICK, type HeroX, type HitSrc, type Mob, type Shot, type World } from '../world';
import { bowDamage, rateOf } from './core';
import { HERO_SIM } from './index';

/** One attack, made ready here: whom, where, how hard. Goes off as a shot, or is handed to the Warden's own `basic`. */
export interface Attack {
  target: Mob | null; aim: number; /** the hand's point */ px: number; pz: number; aimed: boolean; dmg: number; steady: boolean; /** Full Draw */ big: boolean; /** HeroX.attacks */ n: number;
  /** × the time until the next one. A Warden whose strokes are not alike sets it */ rest: number;
}
const SRC: Partial<Record<ProjectileKind, HitSrc>> = { arrow: 'arrow', bolt: 'bolt', firearrow: 'arrow', needle: 'needle', ink: 'ink' };
/** Not while in pieces. */
const BUSY = HF.SHARDS;

export function shoot(w: World, x: HeroX, focus: number): void {
  const h = x.h, m = x.m, t = w.time, d = HEROES[h.hero], own = HERO_SIM[h.hero].basic; const rate = rateOf(w, x); x.mechRate = 1; h.shotPeriod = d.period / rate; if (x.cd > 0) x.cd -= TICK * rate;
  if (h.state !== 'alive') { h.targetId = 0; x.seen.focus = null; return; }
  // keep the current target unless something is clearly closer; a focused target wins outright
  const list = w.spot(h.x, h.z, h.range, Q.heroes); let best: Mob | null = null, bd = 1e9; const keep = h.targetId; const foc = focus ? w.byId.get(focus) : undefined, ok = foc && !foc.dead && !w.safe(foc) && foc.burrow <= 0 && w.dist2(foc, h.x, h.z) < (h.range + foc.r) ** 2;
  if (ok) best = foc;
  else for (const q of list) { let v = Math.sqrt(w.dist2(q, h.x, h.z)) - q.r; if (q.e.id === keep) v = v * 0.72 - 0.4; if (q.mode === 'lamp') v -= 2; if (q.mode === 'raid' || q.mode === 'flee') v -= 2.5; if (v < bd) { bd = v; best = q; } }
  h.targetId = best ? best.e.id : 0; if (best) h.aim = Math.atan2(best.e.x - h.x, best.e.z - h.z); else h.aim = h.dir; const reach = x.input?.dist ?? 0; x.seen.focus = ok ? foc : null; x.seen.x = h.x + Math.sin(x.input?.aim ?? h.aim) * reach; x.seen.z = h.z + Math.cos(x.input?.aim ?? h.aim) * reach; x.seen.aimed = false;
  bless.crane(w, x, best, list.length, rate);
  if (!best || x.cd > 0 || h.dashT > 0 || h.flags & BUSY) { if (x.cd < 0) x.cd = 0; return; }
  x.attacks++; const steady = !!(h.flags & HF.STEADY); let dmg = bowDamage(w, x) * (steady ? 1 + m.steadyDmg : 1); const big = m.fullDraw > 0 && x.bigReady; if (big) { dmg *= m.fullDrawMul; x.bigReady = false; h.stillT = Math.min(h.stillT, m.steadyT + 0.01); w.emit({ e: 'charmfx', by: h.id, id: 'fulldraw', x: h.x, z: h.z, r: 1 }); }
  const a: Attack = { target: best, aim: h.aim, px: best.e.x, pz: best.e.z, aimed: false, dmg, steady, big, n: x.attacks, rest: 1 }; if (own) own(w, x, a); else { h.shotT = t; loose(w, x, a, 1, 0, false); }
  x.cd = Math.max(0, x.cd + d.period * a.rest); bless.attack(w, x, a);
}
/** One shot of this attack: `mul` of its damage, so far off its line. */
export function loose(w: World, x: HeroX, a: Attack, mul: number, spread: number, quiet: boolean, target: Mob | null = a.target): void {
  const h = x.h, m = x.m, d = HEROES[h.hero], { steady, big } = a, crit = w.rng.chance(m.crit), y = w.ground(h.x, h.z) + 1.1, sx = h.x + Math.sin(h.aim) * 0.5, sz = h.z + Math.cos(h.aim) * 0.5;
  w.fire(d.arrow, h.id, sx, y, sz, target, d.arrowSpeed, a.dmg * mul * (crit ? m.critMul : 1), SRC[d.arrow]!, { hero: x, crit, ap: m.ap, pierce: m.pierce + (steady ? m.steadyPierce : 0) + (big ? 20 : 0), bounce: m.bounce, bounceMul: m.bounceMul, splash: m.splash, splashR: m.splashR, knock: d.knock, burn: m.burn, spread: spread || undefined, reach: m.pierce || steady && m.steadyPierce || big ? h.range * 1.35 : spread ? h.range * 1.2 : undefined, quiet });
}
/** Every hit of the weapon, before it hurts: what the Warden has to say about it, then the cards. Returns the damage. */
export function onHit(w: World, x: HeroX, s: bless.Touch, m: Mob, dmg: number): number { const own = HERO_SIM[x.h.hero].hit; if (own) dmg = own(w, x, m, dmg, 'src' in s ? (s as Shot) : null); return bless.hit(w, x, m, dmg, s); }
