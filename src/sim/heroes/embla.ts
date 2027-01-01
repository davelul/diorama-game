/** Embla's rules: she points, and Glo does it. The little dragon bites near itself and not near her, carries them off, breathes over the ground, eats whatever is burning there and breathes that instead, and for a few seconds it is not little at all. */
import { ENEMIES } from '@/content/enemies';
import { ABILITIES, HEROES } from '@/content/heroes';
import { GLO } from '@/content/heroes/embla';
import { shapeOf } from '@/content/shapes';
import { elementOf } from '@/content/towers';
import { clamp, wrapAngle } from '@/core/math';
import { formOf, window as open, type Cast } from '../cast';
import { spend, type Deal } from '../elements';
import { within } from '../foes';
import type { Landing } from '../landing';
import { memory } from '../memory';
import type { HeroMods } from '../mods';
import { ashore } from '../move';
import { flyTo, PET } from '../pets';
import { lift, putBack, root, shakeLoose } from '../states';
import { elCode, HF, type GameState, type HitSrc, type ZoneKind } from '../types';
import { Q, TICK, type HeroX, type Mob, type World, type ZoneX } from '../world';
import { onHit, type Attack } from './basic';
import { bowDamage, T, talent } from './core';
import { faster, formed } from './dash';
import type { HeroSim } from './index';

type Ab = 'fetch' | 'breath' | 'swallow' | 'ride';
const F = (ab: Ab, i: 0 | 1): Readonly<Record<string, number>> => ABILITIES[ab].forms[i].v;
const FIRE = 1, FROST = 2, STORM = 3, WILD = 4;
/** what a blow in each taste is, for sounds and sparks */
const SRC: readonly HitSrc[] = ['bite', 'fire', 'frost', 'spark', 'thorn'];
/** armour her abilities ignore, where the ability says nothing else */
const AP = 4;
/** What it has swallowed: for so long still, so much more on everything it does, what Good Appetite has added, and whether it keeps its own fire beside it. */
interface Taste { el: number; t: number; more: number; fed: number; both: boolean }
/** One of those in its claws: where on its road it was taken, how far it has been moved, how far it still has to go and how fast. */
interface Load { m: Mob; s0: number; gone: number; left: number; v: number }
/** Fetch, from the word to the drop. `dive`: seconds until it strikes. `to`: where the hand wants it dropped. */
interface Claws { c: Cast; deal: Deal; dive: number; prey: Mob | null; load: Load[]; to: { x: number; z: number } | null }
/** Long Breath on its way from one side to the other. */
interface Breath { c: Cast; deal: Deal; t: number; back: boolean; met: Set<number>; laid: number }
interface Ride { c: Cast; deal: Deal; t: number; beat: number; paid: number; /** coins that have been counted twice */ seen: Set<number>; with: HeroX[] }
/** Ground that has kept frost or lightning: these two have no rule of their own (sim/zones.ts). */
interface Patch { z: ZoneX; el: number; dmg: number; beat: number }
const mem = memory(() => ({
  /** how many bites; seconds it still waits where it is (Stay); seconds it has its mouth full; whose turn it is when there is nothing to swallow */ bites: 0, stay: 0, gulp: 0, turn: 0,
  taste: null as Taste | null, claws: null as Claws | null, breath: null as Breath | null, ride: null as Ride | null, patches: [] as Patch[], /** nothing heals these: until when, and the most health they may have */ sore: [] as { m: Mob; till: number; hp: number }[],
}));
type Mem = ReturnType<typeof mem>;
const tasteOf = (M: Mem): number => M.taste?.el ?? FIRE;
const harder = (M: Mem): number => 1 + (M.taste?.more ?? 0);

// ---------- what Glo's mouth does to somebody ----------
/** Whatever Glo deals, in this element and from this place. Good Appetite: what reacts to it makes the taste last longer. */
function mouth(w: World, x: HeroX, el: number, px: number, pz: number, f: () => void): void {
  const q = mem(x).taste, was = w.state.stats.reactions; w.with({ el }, () => w.from(px, pz, f)); const n = w.state.stats.reactions - was; if (!q || n <= 0 || !talent(x, 'embla16b')) return;
  const V = T('embla16b'), more = Math.min(n * V.s, V.most - q.fed); if (more > 0) { q.fed += more; q.t += more; }
}
/** What a taste leaves behind. `layers`: of burning; 0 = only so that it burns at all. */
function leave(w: World, x: HeroX, m: Mob, el: number, dmg: number, layers: number): void {
  const by = x.h.id; if (el === STORM) { spring(w, x, m, dmg * GLO.storm); return; } if (m.dead) return;
  if (el === FIRE) { const dps = x.m.burn * (bowDamage(w, x) / HEROES.embla.dmg), dur = Math.max(x.m.burnT, GLO.burnT); if (!layers && m.burnT > w.time) { m.burn = Math.max(m.burn, dps); m.burnT = Math.max(m.burnT, w.time + dur); } else for (let i = Math.max(1, layers); i > 0; i--) w.burn(m, dps, dur, by); }
  else if (el === FROST) w.slow(m, GLO.frost, GLO.frostT); else if (el === WILD) { const L = mem(x).sore, till = w.time + GLO.wild, q = L.find((o) => o.m === m); if (q) q.till = till; else L.push({ m, till, hp: m.e.hp }); }
}
/** Lightning goes on to the nearest other. */
function spring(w: World, x: HeroX, m: Mob, dmg: number): void {
  let b: Mob | null = null, bd = 1e9; for (const o of w.query(m.e.x, m.e.z, GLO.stormR, Q.yours)) { if (o === m) continue; const d = (o.e.x - m.e.x) ** 2 + (o.e.z - m.e.z) ** 2; if (d < bd) { bd = d; b = o; } } if (!b) return;
  w.emit({ e: 'chain', pts: [[m.e.x, m.y, m.e.z], [b.e.x, b.y, b.e.z]], tower: 0 }); w.damage(b, dmg, 'spark', x.h.id, AP);
}
function keepSore(w: World, M: Mem): void { if (!M.sore.length) return; let gone = false; for (const q of M.sore) { if (q.m.dead || q.till <= w.time) { gone = true; continue; } if (q.m.e.hp > q.hp) q.m.e.hp = q.hp; else q.hp = q.m.e.hp; } if (gone) M.sore = M.sore.filter((q) => !q.m.dead && q.till > w.time); }

// ---------- Glo ----------
/** Nobody within its reach: it looks again after this share of the time between two bites. */
const LOOK = 0.2;
/** Whom it bites: the one that was meant, if it is within its reach, else the nearest to itself. */
function near(w: World, x: HeroX, named: Mob | null): Mob | null {
  const { petX, petZ } = x.h; if (named && !named.dead && named.burrow <= 0 && w.dist2(named, petX, petZ) <= (GLO.bite + named.r) ** 2) return named; let b: Mob | null = null, bd = 1e9;
  for (const m of w.spot(petX, petZ, GLO.bite, Q.yours)) { const d = Math.sqrt(w.dist2(m, petX, petZ)) - m.r; if (d < bd) { bd = d; b = m; } } return b;
}
function snap(w: World, x: HeroX, a: Attack): void {
  const h = x.h, M = mem(x), k = x.m, m = near(w, x, a.target); if (!m) { a.rest = LOOK; x.attacks--; if (a.big) x.bigReady = true; return; }   // it has not got there yet, and that is no attack
  h.shotT = w.time; M.bites++; h.petDir = Math.atan2(m.e.x - h.petX, m.e.z - h.petZ);
  const q = M.taste, el = q?.both && M.bites % 2 === 0 ? (q.el === FIRE ? FROST : FIRE) : tasteOf(M), twice = k.appetiteEvery > 0 && M.bites % k.appetiteEvery === 0, dmg = a.dmg * harder(M) * (talent(x, 'embla4a') ? T('embla4a').mul : 1);
  w.with({ great: null }, () => {
    teeth(w, x, m, dmg * (twice ? 2 : 1), el, twice); const more = k.volleyEvery > 0 && M.bites % k.volleyEvery === 0 ? k.volleyN - 1 : 0; if (k.split + more <= 0) return;
    // cards that would give a bow more arrows: it snaps at the others as well
    const d = (o: Mob): number => w.dist2(o, h.petX, h.petZ), L = w.spot(h.petX, h.petZ, GLO.bite, Q.yours).filter((o) => o !== m).sort((o, p) => d(o) - d(p) || o.e.id - p.e.id); for (let i = 0; i < k.split + more && i < L.length; i++) if (!L[i].dead) teeth(w, x, L[i], dmg * (i < k.split ? k.splitMul : k.volleyMul), el, false);
  });
}
/** One bite, and what it takes along beside it. Only a double one marks those too. */
function teeth(w: World, x: HeroX, m: Mob, dmg: number, el: number, wide: boolean): void {
  const h = x.h, k = x.m, crit = w.rng.chance(k.crit), r = k.splashR * (1 + k.appetite), px = m.e.x, pz = m.e.z; if (crit) dmg *= k.critMul; w.emit({ e: 'impact', kind: 'spark', x: px, y: m.y, z: pz, r });
  mouth(w, x, el, h.petX, h.petZ, () => {
    const beside = k.splash > 0 ? w.query(px, pz, r, Q.yours).filter((o) => o !== m) : []; dmg = onHit(w, x, { burn: el === FIRE ? k.burn : Math.max(0, k.burn - GLO.burn), p: { crit } }, m, dmg); w.damage(m, dmg, 'bite', h.id, k.ap, crit); if (el !== FIRE) leave(w, x, m, el, dmg, 1);
    const on = (): void => { for (const o of beside) { w.damage(o, dmg * k.splash, 'bite', h.id, k.ap); if (wide) leave(w, x, o, el, 0, 1); } }; if (wide && el !== STORM) on(); else w.with({ el: wide ? el : 0 }, on);
  });
}
/** Where it is when neither the hand nor an ability has a word for it: after the one she has chosen by herself, waiting, or at home. */
function wings(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), atk = x.input?.atk ?? 0; if (h.hold === 2) { if (h.petS === PET.home && !home(x)) h.petS = PET.holds; return; }   // it is the tip of the cone that is being aimed
  const m = atk === 1 || atk === 2 || !h.targetId ? undefined : w.byId.get(h.targetId), after = m && !m.dead && !w.safe(m) ? m : null;
  if (atk === 2) h.petS = PET.attacks; else if (after) { h.petS = PET.attacks; const dx = after.e.x - h.x, dz = after.e.z - h.z, d = Math.hypot(dx, dz), k = d > h.range ? h.range / d : 1; flyTo(h, h.x + dx * k, h.z + dz * k, GLO.speed * TICK); }
  else {
    if (h.petS === PET.attacks) { M.stay = talent(x, 'embla4b') ? T('embla4b').dur : 0; h.petS = M.stay > 0 ? PET.holds : PET.home; } else if (h.petS !== PET.holds || (M.stay -= TICK) <= 0) { h.petS = PET.home; M.stay = 0; }
    if (M.stay > 0 && x.cd <= 0) { const n = ++x.attacks, a: Attack = { target: null, aim: h.petDir, px: h.petX, pz: h.petZ, aimed: false, dmg: bowDamage(w, x), steady: false, big: false, n, rest: 1 }; snap(w, x, a); x.cd = HEROES.embla.period * a.rest; }   // and bites whoever comes by
    return;
  }
  M.stay = 0;
}
const home = (x: HeroX): boolean => (x.h.petX - x.h.x) ** 2 + (x.h.petZ - x.h.z) ** 2 < 0.25;
/** What it is busy with. In the saddle it stays under her, whatever else it does. */
function busy(x: HeroX, s: number): void { if (x.h.petS !== PET.ridden) x.h.petS = s; mem(x).stay = 0; }

// ---------- Fetch ----------
/** the one it was sent for is gone: it takes whoever is as near to that spot */
const OTHER = 1.8;
/** units it is put back for the longest way through the air */
const LONGEST = 12;
/** It is where it shall be when this share of its time in the air is over. */
const ARRIVES = 0.8;
/** Nobody is kept on the road for ever, by four dragons or by one: whoever was carried within so many seconds, by any of them, goes only so much of the way, each time anew, and who hangs in the claws of one is only bitten by the next. It is remembered for longer than the longest rest of Fetch, or a single one would never feel it. The first time is always the whole way. `t`: since when; `till`: until when it is in the air. */
const ONCE = { t: 20, falls: 0.5 } as const, carried = memory(() => ({ n: 0, t: -99, till: -99 }));
function fetch(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x); if (M.claws) letFall(w, x, M.claws); if (M.breath) blowOut(w, x, M.breath); M.claws = { c, deal: w.deal, dive: shapeOf('fetch', formOf(x, 'a'), c.rank).delay, prey: c.mark?.mob ?? null, load: [], to: null }; busy(x, PET.carries); if (talent(x, 'embla8a') && !M.ride) open(x, 'a', M.claws.dive + c.n('most'), h.x, h.z);   // in the saddle the second press is for getting down, and that window is the length of the ride
}
const gone = (w: World, m: Mob): boolean => m.dead || w.safe(m) || m.burrow > 0;
function nearest(w: World, x: number, z: number, r: number, not: Mob | null): Mob | null { let b: Mob | null = null, bd = 1e9; for (const m of w.spot(x, z, r, Q.yours)) { if (m === not) continue; const d = (m.e.x - x) ** 2 + (m.e.z - z) ** 2; if (d < bd) { bd = d; b = m; } } return b; }
function clawsTick(w: World, x: HeroX, C: Claws): void {
  const h = x.h, M = mem(x), flies = h.petS !== PET.ridden; if (C.dive > 0) {
    if (!C.prey || gone(w, C.prey)) C.prey = nearest(w, C.c.l.x, C.c.l.z, OTHER, null); const m = C.prey; if (!m) { done(x); return; }
    if (flies) { const d = Math.hypot(m.e.x - h.petX, m.e.z - h.petZ); flyTo(h, m.e.x, m.e.z, d * Math.min(1, TICK / C.dive)); } C.dive -= TICK; if (C.dive > 1e-6) return; C.dive = 0; w.with(C.deal, () => grab(w, x, C, m));
  } else w.with(C.deal, () => { for (const L of C.load) carry(w, L); });
  C.load = C.load.filter((L) => !L.m.dead && L.m.e.held === 2 && L.m.liftT > w.time); const L = C.load[0]; if (!L) { done(x); return; } M.stay = 0;
  if (flies) { h.petS = PET.carries; h.petX = L.m.e.x; h.petZ = L.m.e.z; const q = L.m.path.at(L.m.e.s); h.petDir = Math.atan2(-q.tx, -q.tz); }
}
/** One tick of the way. All of it is one cast, however many steps it takes (states.ts, putBack). */
function carry(w: World, L: Load): void { if (L.left <= 0 || L.m.dead) return; const d = L.m.liftT - TICK <= w.time ? L.left : Math.min(L.left, L.v * TICK); L.left -= d; L.gone += putBack(w, L.m, d); }
function grab(w: World, x: HeroX, C: Claws, prey: Mob): void {
  const h = x.h, M = mem(x), { c } = C, by = h.id, high = formed(x, c, 'fromhighup'), H = F('fetch', 1), two = formed(x, c, 'bothclaws') ? nearest(w, prey.e.x, prey.e.z, F('fetch', 0).near, prey) : null; if (talent(x, 'embla8b') && prey.e.mark > 0) { const el = prey.e.mark; spend(prey); snack(x, el, T('embla8b').dur); }
  for (const m of two ? [prey, two] : [prey]) mouth(w, x, tasteOf(M), h.petX, h.petZ, () => {
    const el = tasteOf(M), B = c.B * harder(M), bite = B * c.n('bite') * (m.boss ? c.n('boss') : 1), x0 = m.e.x, z0 = m.e.z; w.damage(m, bite, 'bite', by, AP); leave(w, x, m, el, bite, 1); if (m.dead) return; if (m.boss) { root(w, m, c.n('bossT'), { mul: c.n('bossK'), dur: c.n('bossT') }); return; }
    const S = carried(m), taken = S.till > w.time && m.e.held === 2; if (w.time - S.t > ONCE.t) S.n = 0; const share = (m.d.cost > 8 ? c.n('heavy') : 1) * (m.elite ? c.n('elite') : 1) * ONCE.falls ** S.n, dist = c.n('back') * share * (high ? H.back : 1), drop = B * (high ? Math.max(H.mul, c.n('drop')) : c.n('drop')), r = high ? H.r : c.n('dropR'), air = Math.min(c.n('most'), c.n('air') + (c.n('most') - c.n('air')) * (dist / LONGEST)), s0 = m.e.s;
    if (!lift(w, m, air, drop, r, { by, src: 'bite', ap: AP, stun: high ? H.stun : 0 })) { w.blast(x0, z0, r, drop, 'bite', by, { ap: AP, flat: true }); if (!m.dead && !taken) { S.n++; S.t = w.time; putBack(w, m, dist); } return; }   // it has been through too much of this lately: bitten and shoved, not carried
    if (taken) return; S.n++; S.t = w.time; S.till = m.liftT; const L: Load = { m, s0, gone: 0, left: dist, v: 0 }; C.load.push(L); pace(w, L); if (C.to) aimAt(w, C, L);
  });
}
function pace(w: World, L: Load): void { L.v = L.left / Math.max(TICK, (L.m.liftT - w.time) * ARRIVES); }
/** Not There, There: to the place on its road that the hand means, if there is one. Never further on than where it was taken, and as far as it can be carried at most. */
function aimAt(w: World, C: Claws, L: Load): void {
  const V = T('embla8a'), m = L.m, q = m.path.nearest(C.to!.x, C.to!.z); if (q.d > V.road) return; const share = (m.d.cost > 8 ? C.c.n('heavy') : 1) * (m.elite ? C.c.n('elite') : 1);
  L.left = Math.max(0, L.s0 - L.gone - Math.max(q.s, L.s0 - V.far * share)); pace(w, L);
}
/** The same key once more while it carries. */
function there(w: World, x: HeroX, c: Cast): void { const C = mem(x).claws; if (!C) return; C.to = { x: c.at.x, z: c.at.z }; for (const L of C.load) aimAt(w, C, L); }
function done(x: HeroX): void { const h = x.h, M = mem(x); M.claws = null; if (h.petS === PET.carries) h.petS = PET.home; if (h.again === 1) { h.again = 0; h.againT = 0; } }
/** It has to go somewhere else at once: the rest of the way in one shove. */
function letFall(w: World, x: HeroX, C: Claws): void { w.with(C.deal, () => { for (const L of C.load) if (L.left > 0 && !L.m.dead) putBack(w, L.m, L.left); }); done(x); }

// ---------- Long Breath ----------
/** Where the ground keeps it: share of the way out, rad to the side. They lie beside each other, not on top. */
const BEDS: readonly (readonly [number, number])[] = [[0.76, -0.33], [0.36, 0], [0.76, 0.33]];
function breathe(w: World, x: HeroX, c: Cast): void { const M = mem(x); if (M.breath) blowOut(w, x, M.breath); M.breath = { c, deal: w.deal, t: 0, back: false, met: new Set(), laid: 0 }; if (!M.claws) { busy(x, PET.holds); if (x.h.petS !== PET.ridden) x.h.petDir = c.l.dir; } }
function breathTick(w: World, x: HeroX, B: Breath): void {
  const h = x.h, M = mem(x), { c } = B, l = c.l, sweep = c.n('sweep'); B.t += TICK; const k = Math.min(1, B.t / sweep + 1e-6), side = B.back ? -1 : 1, at = (2 * k - 1) * l.ang; if (h.petS === PET.home || h.petS === PET.attacks) h.petS = PET.holds;
  w.with(B.deal, () => {
    for (const m of within(w, l, shapeOf('breath', formOf(x, 'b'), c.rank))) { if (B.met.has(m.e.id) || k < 1 && side * clamp(wrapAngle(Math.atan2(m.e.x - l.x0, m.e.z - l.z0) - l.dir), -l.ang, l.ang) > at) continue; B.met.add(m.e.id); scorch(w, x, c, m, B.back); }
    if (formed(x, c, 'scorched') && !B.back) while (B.laid < BEDS.length && BEDS[B.laid][1] <= at) { const [d, a] = BEDS[B.laid++], q = l.dir + a; bed(w, x, l.x0 + Math.sin(q) * l.len * d, l.z0 + Math.cos(q) * l.len * d, c.B * harder(M)); }
  });
  if (k < 1) return; if (talent(x, 'embla16a') && !B.back) { B.back = true; B.t = 0; B.met.clear(); return; } M.breath = null; if (h.petS === PET.holds) h.petS = PET.home;
}
/** Headwind: four who blow one after the other would keep a golem where it is. For so many seconds after it has gone the whole way, whoever blows at it, it goes only so much of it, each time anew. One alone never gets to feel it: nobody's breath is ready again sooner. `t`: when it last went the whole way. */
const GUST = { t: 5, falls: 0.35 } as const, blown = memory(() => ({ n: 0, t: -99 }));
function scorch(w: World, x: HeroX, c: Cast, m: Mob, back: boolean): void {
  const M = mem(x), el = tasteOf(M), dmg = c.B * c.n('mul') * harder(M) * (back ? T('embla16a').mul : 1); if (!back && formed(x, c, 'headwind')) { const V = F('breath', 1), S = blown(m); if (w.time - S.t > GUST.t) { S.n = 0; S.t = w.time; } const k = GUST.falls ** S.n++; if (m.boss) putBack(w, m, V.boss * k, { boss: 1 }); else putBack(w, m, (m.air ? V.air : V.d) * k); }
  mouth(w, x, el, c.l.x0, c.l.z0, () => { w.damage(m, dmg, SRC[el], x.h.id, AP); leave(w, x, m, el, dmg, back ? 1 : c.n('layers')); });
}
/** Scorched Ground: one spot of it. */
function bed(w: World, x: HeroX, px: number, pz: number, B: number): void {
  const M = mem(x), V = F('breath', 0), by = x.h.id, el = tasteOf(M); w.with({ el }, () => {
    if (el === FIRE) { w.addZone('fire', px, pz, V.r, V.dur, by, { dps: B * V.fire, src: 'fire' }); return; } if (el === WILD) { w.addZone('thicket', px, pz, V.r, V.dur, by, { slow: V.wild, src: 'thorn' }); return; }
    M.patches.push({ z: w.addZone(el === FROST ? 'frost' : 'static', px, pz, V.r, V.dur, by, { src: SRC[el] }), el, dmg: B * V.storm, beat: 0 });
  });
}
/** Frost holds everybody up who walks over it; lightning strikes one of them, the nearest to its middle. */
function patchTick(w: World, M: Mem): void {
  let over = false; for (const P of M.patches) {
    const z = P.z.z; if (z.t >= z.dur) { over = true; continue; } P.beat -= TICK; if (P.beat > 0) continue; P.beat += 0.5; const L = w.query(z.x, z.z, z.r, Q.yours).filter((m) => !w.isAir(m)); if (P.el === FROST) { for (const m of L) w.slow(m, F('breath', 0).frost, 0.7); continue; }
    let b: Mob | null = null, bd = 1e9; for (const m of L) { const d = (m.e.x - z.x) ** 2 + (m.e.z - z.z) ** 2; if (d < bd) { bd = d; b = m; } } if (b) { const m = b; w.emit({ e: 'chain', pts: [[z.x, w.ground(z.x, z.z) + 0.2, z.z], [m.e.x, m.y, m.e.z]], tower: 0 }); w.with(P.z.deal, () => w.mute(() => w.damage(m, P.dmg, 'spark', P.z.by, AP))); }
  } if (over) M.patches = M.patches.filter((P) => P.z.z.t < P.z.z.dur);
}
/** It is called away in the middle of it: what is left comes at once. */
function blowOut(w: World, x: HeroX, B: Breath): void { B.t = B.c.n('sweep'); breathTick(w, x, B); mem(x).breath = null; if (x.h.petS === PET.holds) x.h.petS = PET.home; }

// ---------- Swallow ----------
/** half the width of a tower */
const BODY = 1;
/** What lies on the ground and can be eaten. */
const DISH: Partial<Record<ZoneKind, number>> = { fire: FIRE, flamewall: FIRE, frost: FROST, winter: FROST, ice: FROST, static: STORM, thunder: STORM, thicket: WILD };
function feed(x: HeroX, el: number, dur: number): void { const h = x.h, M = mem(x), n = ABILITIES.swallow.n.more; M.taste = { el, t: dur, more: h.cR > 0 ? n[h.cR - 1] : 0, fed: 0, both: h.cF === 1 || h.charms.includes('twoflavours') }; h.petEl = el; }
/** Snack: on the way, and never for less long than what is in its belly already. Then only the taste is another one. */
function snack(x: HeroX, el: number, dur: number): void { const q = mem(x).taste; if (!q || q.t <= dur) { feed(x, el, dur); return; } q.el = x.h.petEl = el; }
function swallow(w: World, x: HeroX, c: Cast): void { const M = mem(x); M.gulp = GLO.gulp; if (!M.claws && !M.breath) busy(x, PET.swallows); w.after(shapeOf('swallow', formOf(x, 'c'), c.rank).delay, () => gulp(w, x, c)); }
/** The nearest of them: what somebody wears, what lies there, what a tower has. If there is nothing, it coughs, and what comes up is the next of the four. */
function gulp(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x), l = c.l; if (h.state !== 'alive') return; let el = 0, bd = l.r, from: Mob | null = null;
  for (const m of within(w, l, shapeOf('swallow', formOf(x, 'c'), c.rank))) { const d = Math.hypot(m.e.x - l.x, m.e.z - l.z) - m.r; if (m.e.mark > 0 && m.markT > w.time && (d < bd || !el)) { bd = Math.max(0, d); el = m.e.mark; from = m; } }
  for (const { z } of w.zones) { const e = DISH[z.kind], d = Math.max(0, Math.hypot(z.x - l.x, z.z - l.z) - Math.max(z.r, z.len / 2)); if (e && z.t < z.dur && d < bd) { bd = d; el = e; from = null; } }
  let stuck: (typeof w.towers)[number] | null = null, sd = 1e9; for (const t of w.towers) { const d = Math.max(0, Math.hypot(t.t.x - l.x, t.t.z - l.z) - BODY); if (d > l.r) continue; const e = elCode(elementOf(t.t)); if (e > 0 && d < bd) { bd = d; el = e; from = null; } if (t.t.jam && d < sd) { sd = d; stuck = t; } }
  if (stuck) { const all = (): number => w.heroes.reduce((n, o) => n + o.h.freed, 0), was = all(); shakeLoose(w, stuck); if (all() === was) { h.freed++; w.state.stats.freed++; } }   // silk and tar go down as well
  const m = from; if (m && spend(m)) w.with({ el: 0 }, () => w.from(h.petX, h.petZ, () => w.damage(m, c.B * c.n('bite'), 'bite', h.id, AP))); if (!el) el = 1 + (M.turn++ & 3); feed(x, el, c.n('dur'));
  if (!formed(x, c, 'pardon')) return; const V = F('swallow', 1), dmg = c.B * V.mul * harder(M); w.emit({ e: 'burst', kind: 'burp', x: l.x, z: l.z, r: V.r, dir: 0, by: h.id }); mouth(w, x, el, l.x, l.z, () => { for (const o of [...w.query(l.x, l.z, V.r, Q.yours)]) { w.damage(o, dmg, SRC[el], h.id, AP); leave(w, x, o, el, dmg, 1); } });
}

// ---------- Off the Ground ----------
/** units a second on the way down (move.ts, DOWN); how long after the landing the shadow has come */
const DOWN = 24, SHADE = 0.45;
/** What a coin is, and who pays it: what the ride itself has brought up is not counted twice. */
const PAYS: readonly string[] = ['coin', 'bigcoin'];
function takeOff(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x); if (M.claws) letFall(w, x, M.claws); if (M.breath) blowOut(w, x, M.breath); M.stay = M.gulp = 0; h.petS = PET.ridden; h.petX = h.x; h.petZ = h.z; open(x, 'r', c.n('dur'), h.x, h.z);
  const V = T('embla20a'), near = talent(x, 'embla20a') ? w.heroes.filter((o) => o !== x && o.h.state === 'alive' && (o.h.x - h.x) ** 2 + (o.h.z - h.z) ** 2 <= V.r ** 2) : []; M.ride = { c, deal: w.deal, t: c.n('dur'), beat: 0, paid: 0, seen: new Set(), with: near };
  w.emit({ e: 'burst', kind: 'liftoff', x: h.x, z: h.z, r: 2, dir: h.dir, by: h.id }); if (formed(x, c, 'wingbeats')) beat(w, x, c, h.x, h.z);
}
/** Everything that is not tied down goes the other way. */
function beat(w: World, x: HeroX, c: Cast, px: number, pz: number): void {
  const M = mem(x), V = F('ride', 0), el = tasteOf(M), dmg = c.B * V.mul * harder(M); mouth(w, x, el, px, pz, () => { for (const m of [...w.query(px, pz, V.r, Q.yours)]) { putBack(w, m, m.air ? V.air : V.d); w.damage(m, dmg, SRC[el], x.h.id, c.n('ap')); } });
}
function rideTick(w: World, x: HeroX, R: Ride): void {
  const h = x.h, M = mem(x), { c } = R; if (R.t <= 1e-6) h.petS = PET.home; /* should anything ever have taken that clock from her */ if (h.petS !== PET.ridden) { const q = ashore(w.def, h.x, h.z); land(w, x, R, q.x, q.z); return; }   // its time is over (move.ts, tickAgain), and she is on her way down
  h.flags |= HF.RIDING; x.cd = Math.max(x.cd, 0.15); x.latch = true; R.t -= TICK; R.beat -= TICK; for (const o of R.with) quicken(w, o, T('embla20a').speed, T('embla20a').rate);
  const r2 = c.n('coins') ** 2; for (const p of w.state.pickups) {
    if (p.value <= 0 || p.kind === 'oil' || (p.to >= 0 ? p.to !== h.id : (p.x - h.x) ** 2 + (p.z - h.z) ** 2 > r2)) continue; p.to = h.id; if (!talent(x, 'embla20b') || !PAYS.includes(p.kind) || R.seen.has(p.id)) continue; R.seen.add(p.id); const V = T('embla20b'), n = Math.min(Math.round(p.value * V.more), V.most - R.paid); if (n > 0) { R.paid += n; w.extra(n, h.x, h.z); }
  }
  if (R.beat > 1e-6) return; R.beat += c.n('tick'); const atk = x.input?.atk, dir = (atk === 1 || atk === 2) && x.input!.aim !== undefined ? x.input!.aim : h.aim, len = c.n('len'), ang = c.n('ang'), el = tasteOf(M), dmg = c.B * c.n('mul') * harder(M);
  const l: Landing = { shape: 'cone', x0: h.x, z0: h.z, x: h.x + Math.sin(dir) * len, z: h.z + Math.cos(dir) * len, dir, len, r: 0, ang, end: 0, over: 0, pd: dir, pl: 0, path: -1, id: 0, n: 1, row: [] }; h.aim = dir;
  w.with(R.deal, () => { for (const m of within(w, l, { shape: 'cone', reach: len, r: 0, ang, delay: 0, air: true, ground: true })) mouth(w, x, el, h.x, h.z, () => { w.damage(m, dmg, SRC[el], h.id, c.n('ap')); leave(w, x, m, el, dmg, 0); }); });
}
/** The ground again, there. */
function land(w: World, x: HeroX, R: Ride, px: number, pz: number): void {
  const h = x.h, M = mem(x), { c } = R, V = F('ride', 1); M.ride = null; h.flags &= ~HF.RIDING; calm(w, true); w.with(R.deal, () => w.after(Math.hypot(px - h.x, pz - h.z) / DOWN, () => {
    w.emit({ e: 'burst', kind: 'landing', x: px, z: pz, r: 2, dir: h.dir, by: h.id }); if (formed(x, c, 'wingbeats')) beat(w, x, c, px, pz);
    if (formed(x, c, 'motheriswatching')) w.after(SHADE, () => {
      let dir = h.dir, bd = 1e9; for (const p of w.paths) { const q = p.nearest(px, pz); if (q.d < bd) { bd = q.d; const e = p.at(q.s); dir = Math.atan2(-e.tx, -e.tz); } } const s = Math.sin(dir) * V.len / 2, k = Math.cos(dir) * V.len / 2, el = tasteOf(M), dmg = c.B * V.mul * harder(M);
      const l: Landing = { shape: 'line', x0: px - s, z0: pz - k, x: px + s, z: pz + k, dir, len: V.len, r: V.width, ang: 0, end: 0, over: 0, pd: dir, pl: V.len, path: -1, id: 0, n: 1, row: [] }; w.emit({ e: 'charmfx', by: h.id, id: 'motheriswatching', x: px, z: pz, r: V.len / 2 });
      for (const m of within(w, l, { shape: 'line', reach: V.len, r: V.width, delay: 0, air: true, ground: true })) mouth(w, x, el, m.e.x - Math.sin(dir), m.e.z - Math.cos(dir), () => { w.damage(m, dmg, SRC[el], h.id, 12); leave(w, x, m, el, dmg, 1); });
    });
  }));
}
/** Down before the time is up: something comes back for it. */
function getDown(w: World, x: HeroX, c: Cast): void { const R = mem(x).ride; if (!R) return; x.h.rCharge = Math.min(x.m.rMax, x.h.rCharge + Math.min(c.n('most'), Math.floor(R.t / 2 + 1e-6) * c.n('back'))); land(w, x, R, c.l.x, c.l.z); }

// ---------- what a companion's Warden does for the others ----------
/** Somebody who is quicker for a while: the rules he had, how fast he was in them, how fast he is now, until when, and the last tick in which his hands were told. */
const quick = memory(() => ({ of: null as HeroMods | null, was: 0, set: 0, t: -1, tick: -1 }));
/**
 * This Warden walks and attacks so much faster in this tick, called again every tick for as long as it holds. His pace is put into his own rules and taken out again by calm(): Hero.speed is written anew in every tick and read by the guest who walks ahead, so it must be right at the end of it. For Passengers and Ylva's Home Ground; both at once are not more than one.
 */
export function quicken(w: World, o: HeroX, speed: number, rate: number): void {
  if (o.h.state !== 'alive') return; const P = quick(o), m = o.m; if (P.of !== m || m.speed !== P.set) { P.of = m; P.was = m.speed; m.speed = P.set = m.speed * (1 + speed); } P.t = w.time + 2 * TICK; if (P.tick !== w.state.tick) { P.tick = w.state.tick; faster(w, o, rate); }
}
/** Every tick, by everybody who can quicken: whoever has not been told again is as he was. */
export function calm(w: World, all = false): void { for (const o of w.heroes) { const P = quick(o); if (!P.of || !all && P.t > w.time) continue; if (P.of === o.m && o.m.speed === P.set) o.m.speed = P.was; P.of = null; } }

/** How many towers within eight steps of her have this element. */
function have(s: GameState, h: { x: number; z: number }, el: number): number { let n = 0; for (const t of s.towers) if ((t.x - h.x) ** 2 + (t.z - h.z) ** 2 < 64 && elCode(elementOf(t)) === el) n++; return n; }

export const sim: HeroSim = {
  basic: snap, cast: { a: fetch, b: breathe, c: swallow, r: takeOff }, again: (w, x, c) => (c.slot === 'r' ? getDown(w, x, c) : there(w, x, c)),
  dash: (_w, x, at) => { const h = x.h, M = mem(x); if (at === 'go' && M.stay > 0) { M.stay = 0; if (h.petS === PET.holds && !M.breath) h.petS = PET.home; } },
  tick: (w, x) => {
    const h = x.h, M = mem(x), q = M.taste; calm(w); if (q && (q.t -= TICK) <= 0) M.taste = null; h.petEl = M.taste?.el ?? 0; if (talent(x, 'embla4a')) h.range *= T('embla4a').range / HEROES.embla.range; keepSore(w, M); if (M.patches.length) patchTick(w, M);
    if (M.breath) breathTick(w, x, M.breath); if (M.claws) clawsTick(w, x, M.claws); if (M.ride) { rideTick(w, x, M.ride); return; } if (M.gulp > 0 && (M.gulp -= TICK) <= 1e-6 && h.petS === PET.swallows) h.petS = PET.home;
    if (M.breath || M.claws || M.gulp > 1e-6) { x.cd = Math.max(x.cd, 0.15); return; } wings(w, x);   // it has only one mouth
  },
  off: (w, x) => { const M = mem(x), h = x.h; M.claws = null; M.breath = null; M.ride = null; M.taste = null; M.patches.length = M.sore.length = 0; M.stay = M.gulp = 0; h.petS = h.petEl = 0; calm(w, true); },
  bot: {
    /** nothing in its belly, and what is to be had here is what the towers round her have least of */ c: (s, h, at) => { if (h.petEl) return false; let b: { type: (typeof s.towers)[number]['type']; branch: (typeof s.towers)[number]['branch'] } | null = null, bd = 9; for (const t of s.towers) { const d = (t.x - at.x) ** 2 + (t.z - at.z) ** 2; if (d < bd) { bd = d; b = t; } } const el = b ? elCode(elementOf(b as (typeof s.towers)[number])) : 0; if (!el) return s.enemies.length > 2; const n = have(s, h, el); for (let e = FIRE; e <= WILD; e++) { const k = have(s, h, e); if (k > 0 && k < n) return false; } return true; },
    /** seven of them near, or a boss */ r: (s, h) => { let n = 0; for (const e of s.enemies) if (e.hp > 0 && (e.x - h.x) ** 2 + (e.z - h.z) ** 2 < 100) n += ENEMIES[e.type].boss ? 7 : 1; return n >= 7; },
  },
};
