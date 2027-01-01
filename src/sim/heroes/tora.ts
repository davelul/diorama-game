/** Tora's rules: a hammer that goes out and comes home through everybody in between, blows that make a tower strike twice as hard, a rod for the lightning, and a hammer as large as a house. */
import { ENEMIES } from '@/content/enemies';
import { ABILITIES, HEROES } from '@/content/heroes';
import { shapeOf } from '@/content/shapes';
import { EARLY, formOf, maxCharges, startCd, window as open, type Cast } from '../cast';
import { REACT, type Deal } from '../elements';
import { SABOTEUR } from '../enemies';
import { groundOf, within } from '../foes';
import { again, landing2, type Landing, type Spread } from '../landing';
import { memory } from '../memory';
import { bringDown, lure, shakeLoose } from '../states';
import { along, near } from '../towers/core';
import { EF, elCode, HF, type TowerId } from '../types';
import { Q, TICK, type HeroX, type Mob, type Shot, type TowerX, type World, type ZoneX } from '../world';
import { onHit, type Attack } from './basic';
import { bowDamage, T, talent } from './core';
import { formed } from './dash';
import type { HeroSim } from './index';

type Ab = 'calledhome' | 'temper' | 'rod' | 'greathammer';
const F = (ab: Ab, i: 0 | 1): Readonly<Record<string, number>> => ABILITIES[ab].forms[i].v;
const STORM = elCode('storm'), own = HEROES.tora;
type Point = [number, number, number];
/** The hammer of Called Home: on its way to the place, in the ground, or on its way back. */
interface Out { at: 'goes' | 'stands' | 'comes'; x: number; z: number; t0: number; B: number; least: number; zone: ZoneX | null; /** she has been away from it, and can walk back to it */ left: boolean; long: boolean; wire: boolean; beat: number; /** with Double Edge: what she has in store while the hammer is out. There is only one hammer, so none of it can be used, or even pressed, before she has it again */ kept: number }
interface Smithed { t: TowerX; of: NonNullable<TowerX['temper']>; B: number; over: boolean }
const mem = memory(() => ({ /** the hammer she has thrown */ shot: null as Shot | null, /** what is left of the time between two throws, and how fast it runs */ rest: 0, rate: 1, /** Halfway: the next one is harder */ hard: false, out: null as Out | null, smithed: [] as Smithed[] }));
const hand = (w: World, x: HeroX): number => w.ground(x.h.x, x.h.z) + 1.1;
/** A deal of its own, for what begins long after the key was pressed. */
const fresh = (): Deal => ({ el: STORM, great: { left: REACT.great }, jump: null });

// ---------- the Sledge ----------
/** never thrown shorter than this; so far past the one it is meant for; each one it goes through takes so much off it; seconds from the catch to the next throw at least */
const THROW = { least: 2.5, past: 1, lost: 0.88, rest: 0.15 } as const;
/** extra hammers of a card go this far to the side when there is nobody else */
const SIDE = 0.3, FAN = 0.17;
/** One flight. Whom it has hit on this way is written down here and not in Shot.hits: shots.ts writes there too, after every step, and would spoil the way home at the very moment it turns. */
const fly = memory(() => ({ x: null as HeroX | null, hits: [] as number[], sin: 0, cos: 1, dist: 0, left: 0, home: false, v: 0, back: 0, dmg: 0, n: 0, most: 0, met: 0, main: false, called: false, top: 0 }));
function hurl(w: World, x: HeroX, dir: number, dist: number, dmg: number, crit: boolean, most: number, rate: number, top: number, main: boolean, quiet: boolean): Shot {
  const h = x.h, v = own.arrowSpeed * rate, s = w.fire('hammer', h.id, h.x + Math.sin(dir) * 0.5, hand(w, x), h.z + Math.cos(dir) * 0.5, null, v, 0, 'hammer', { dir, reach: dist, pierce: 999, crit, ap: x.m.ap, quiet }), L = fly(s);
  L.x = x; L.sin = Math.sin(dir); L.cos = Math.cos(dir); L.dist = L.left = dist - 0.5; L.v = v; L.back = (talent(x, 'tora4b') ? T('tora4b').home : own.home!) * rate; L.dmg = dmg; L.most = most; L.main = main; L.top = top; return s;
}
function throwIt(w: World, x: HeroX, a: Attack): void {
  const h = x.h, M = mem(x); if (M.out) { spark(w, x, a); return; } const rate = own.period / h.shotPeriod, k = x.m, crit = w.rng.chance(k.crit), reach = x.input?.dist ?? 0, m = a.aimed ? x.seen.focus ?? (reach > 0 ? null : a.target) : a.target; h.shotT = w.time;
  // to the hand's point, or a step past the one it is meant for
  let dir = a.aim, d = reach > 0 ? reach : h.range, top = 0; if (m) { const q = w.predict(m, Math.sqrt(w.dist2(m, h.x, h.z)) / (own.arrowSpeed * rate)); dir = Math.atan2(q.x - h.x, q.z - h.z); d = Math.hypot(q.x - h.x, q.z - h.z) + THROW.past; top = Math.max(0, m.y - w.ground(m.e.x, m.e.z) - 1.1); } d = Math.max(THROW.least, Math.min(h.range, d));
  const dmg = a.dmg * (crit ? k.critMul : 1) * (M.hard ? 1 + T('tora4a').dmg : 1), most = a.big ? 99 : k.pierce, one = (at: number, len: number, mul: number, main: boolean): Shot => hurl(w, x, at, len, dmg * mul, crit, most, rate, main ? top : 0, main, !main); M.hard = false;
  const fan = k.volleyEvery > 0 && a.n % k.volleyEvery === 0 ? k.volleyN : 1, mid = fan >> 1; for (let i = 0; i < fan; i++) { const s = one(dir + (i - (fan - 1) / 2) * FAN, d, fan > 1 ? k.volleyMul : 1, i === mid); if (i === mid) M.shot = s; }
  if (k.split > 0) { const l = w.spot(h.x, h.z, h.range, Q.heroes).filter((q) => q !== m).sort((p, q) => w.dist2(p, h.x, h.z) - w.dist2(q, h.x, h.z) || p.e.id - q.e.id); for (let i = 0; i < k.split; i++) { const q = l[i]; if (q) one(Math.atan2(q.e.x - h.x, q.e.z - h.z), Math.max(THROW.least, Math.min(h.range, Math.sqrt(w.dist2(q, h.x, h.z)) + THROW.past)), k.splitMul, false); else one(dir + (i % 2 ? -SIDE : SIDE), d, k.splitMul, false); } }
  M.rest = own.period; M.rate = rate;
}
/** Squared distance from a body to the stretch from here to there. */
function to(x: number, z: number, ax: number, az: number, bx: number, bz: number): number { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; }
/** Everybody the hammer passes in this tick, however high they are. True if a door has stopped it. */
function pass(w: World, s: Shot, ax: number, az: number): boolean {
  const L = fly(s), x = L.x!, p = s.p, k = x.m, by = x.h.id, half = Math.hypot(p.x - ax, p.z - az) / 2, near = w.query((ax + p.x) / 2, (az + p.z) / 2, half + s.w, Q.shots); if (!near.length) return false; const l = [...near].sort((a, b) => w.dist2(a, ax, az) - w.dist2(b, ax, az) || a.e.id - b.e.id); let stopped = false;
  for (const m of l) {
    if (m.dead || L.hits.includes(m.e.id)) continue; const r2 = (m.r + s.w) ** 2; let d = to(m.e.x, m.e.z, ax, az, p.x, p.z); if (d > r2 && m.segs) for (let i = 0; i < m.segN * 2; i += 2) d = Math.min(d, to(m.segs[i], m.segs[i + 1], ax, az, p.x, p.z)); if (d > r2) continue;
    L.hits.push(m.e.id); if (L.n >= L.most) continue; const dmg = L.dmg * (L.most > 90 ? 1 : THROW.lost ** L.n) * (L.home ? 1 + k.longway + k.longwayEach * L.met : 1); L.n++;
    w.from(ax, az, () => { const door = w.caught(m, by), hurt = onHit(w, x, { burn: 0, p: s.p }, m, dmg); if (!L.home) { L.met++; w.knock(m, own.knock, by); if (door) stopped = true; } w.damage(m, hurt, 'hammer', by, s.ap, p.crit); }); if (stopped) break;
  } return stopped;
}
/** Out to where it turns, and then to where she is at that moment. */
function wing(w: World, s: Shot, dt: number): boolean {
  const L = fly(s), x = L.x, p = s.p; if (!x || x.h.state !== 'alive') { s.ttl = -99; return true; } const h = x.h, ax = p.x, az = p.z, ay = p.y; s.ttl = 9; let k: number, caught = false;
  if (!L.home) { const d = Math.min(L.left, L.v * dt); p.x += L.sin * d; p.z += L.cos * d; L.left -= d; k = 1 - L.left / Math.max(0.1, L.dist); }
  else { const dx = h.x - p.x, dz = h.z - p.z, l = Math.hypot(dx, dz), d = Math.min(l, L.back * dt); if (l > 1e-4) { p.x += (dx / l) * d; p.z += (dz / l) * d; } caught = l - d < 0.3; k = Math.min(1, (l - d) / Math.max(0.1, L.dist)); }
  p.y = w.ground(p.x, p.z) + 1.1 + L.top * k; p.vx = (p.x - ax) / dt; p.vy = (p.y - ay) / dt; p.vz = (p.z - az) / dt;
  if (!L.called && pass(w, s, ax, az) || !L.home && L.left <= 1e-6) { L.home = true; L.n = 0; L.hits.length = 0; }
  if (!caught) return true; s.ttl = -99; if (L.called) { back(w, x); return true; } if (!L.main) return true;
  const M = mem(x), mx = h.x - h.px, mz = h.z - h.pz, v = Math.hypot(mx, mz), d = Math.hypot(ax - h.x, az - h.z); M.shot = null; x.cd = Math.max(THROW.rest, M.rest); if (talent(x, 'tora4a') && v > 0.02 && d > 0.01 && (mx * (ax - h.x) + mz * (az - h.z)) / (v * d) >= Math.cos((T('tora4a').ang * Math.PI) / 180)) M.hard = true; return true;
}
/** While the hammer stands somewhere: what her gloves give off. */
const GLOVES = { mul: 0.45, range: 5, period: 0.45 } as const;
function spark(w: World, x: HeroX, a: Attack): void {
  const h = x.h, m = a.target, by = h.id, y = hand(w, x); a.rest = GLOVES.period / own.period; h.shotPeriod *= a.rest; h.shotT = w.time; const from: Point = [h.x + Math.sin(a.aim) * 0.4, y, h.z + Math.cos(a.aim) * 0.4]; if (!m) { w.emit({ e: 'chain', pts: [from, [h.x + Math.sin(a.aim) * 2.5, y - 0.4, h.z + Math.cos(a.aim) * 2.5]], tower: 0 }); return; }
  const crit = w.rng.chance(x.m.crit), dmg = onHit(w, x, { burn: 0, p: { crit } }, m, a.dmg * GLOVES.mul * (crit ? x.m.critMul : 1)); w.emit({ e: 'chain', pts: [from, [m.e.x, m.y, m.e.z]], tower: 0 }); w.damage(m, dmg, 'spark', by, x.m.ap, crit);
}

// ---------- Called Home ----------
/** how fast it comes when she calls; how near she must come to pick it up, and how far she must have been */
const CALL = 40, GRASP = 1.1, AWAY = 1.6;
function plant(w: World, x: HeroX, c: Cast): void {
  const h = x.h, by = h.id, M = mem(x); if (M.out) { if (!c.echo && maxCharges(x, 'a') > 1) M.out.kept++; return; } /* an echo of it, which has cost nothing; or something has filled the store in this very step, and she keeps what she has paid */ const S = shapeOf('calledhome', formOf(x, 'a'), c.rank), stay = talent(x, 'tora8a') ? T('tora8a').stay : c.n('stay'); let fx = h.x, fy = hand(w, x), fz = h.z;
  if (M.shot) { const p = M.shot.p; fx = p.x; fy = p.y; fz = p.z; M.shot.ttl = -99; M.shot = null; x.cd = Math.min(x.cd, THROW.rest); }   // there is only one hammer
  const O: Out = (M.out = { at: 'goes', x: c.l.x, z: c.l.z, t0: 0, B: c.B, least: x.least[0], zone: null, left: false, long: formed(x, c, 'thelongway'), wire: formed(x, c, 'livewire'), beat: 0, kept: 0 }); putAway(w, x, O); w.lob('hammer', by, fx, fy, fz, c.l.x, c.l.z, S.delay, 0, 0, 'hammer');
  w.after(S.delay, () => {
    if (M.out !== O) return; for (const m of within(w, c.l, S)) { w.stun(m, c.n('stun'), 'stun'); w.damage(m, c.B * c.n('land'), 'hammer', by, x.m.ap); }
    w.emit({ e: 'burst', kind: 'landing', x: O.x, z: O.z, r: c.l.r, dir: c.l.dir, by }); O.at = 'stands'; O.t0 = w.time; O.zone = w.addZone('hammer', O.x, O.z, c.l.r, stay + 1, by); open(x, 'a', stay, O.x, O.z);
  });
}
const WAY: Spread = { shape: 'line', reach: 99, r: 1.2, delay: 0, air: true, ground: true };
/** It comes, straight to where she stands now, through everybody in between. */
function call(w: World, x: HeroX, l: Landing, B: number): void {
  const M = mem(x), O = M.out, h = x.h, by = h.id, ab = ABILITIES.calledhome, i = Math.max(0, h.aR - 1); if (!O || O.at !== 'stands') return; O.at = 'comes'; open(x, 'a', 0, 0, 0); if (O.zone) O.zone.z.dur = O.zone.z.t;
  const P = T('tora8a'), D = B * ab.n.home[i] * (1 + ab.n.each[i] * Math.min(ab.n.most[i], l.len)) * (talent(x, 'tora8a') ? 1 + Math.min(P.most, P.each * (w.time - O.t0)) : 1), all = within(w, l, { ...WAY, r: l.r }), at = (m: Mob): number => Math.max(0, Math.min(l.len, (m.e.x - l.x0) * Math.sin(l.dir) + (m.e.z - l.z0) * Math.cos(l.dir)));
  const s = w.fire('hammer', by, l.x0, w.ground(l.x0, l.z0) + 0.9, l.z0, null, CALL, 0, 'hammer', { dir: l.dir, reach: l.len, pierce: 999 }), L = fly(s); L.x = x; L.home = L.called = true; L.back = CALL; L.dist = l.len;
  for (const m of all) w.after(at(m) / CALL, () => { if (!m.dead) w.from(l.x0, l.z0, () => w.damage(m, D, 'hammer', by, x.m.ap)); });
  if (talent(x, 'tora8b')) { const V = T('tora8b'); for (const m of along(w, l.x0, l.z0, l.x, l.z, V.r)) if (m.air) bringDown(w, m, V.dur); }
  if (O.long) {
    const V = F('calledhome', 0), off = (m: Mob): number => to(m.e.x, m.e.z, l.x0, l.z0, l.x, l.z); const l2 = along(w, l.x0, l.z0, l.x, l.z, V.r).filter((m) => !all.includes(m) && !w.safe(m)).sort((a, b) => off(a) - off(b) || a.e.id - b.e.id).slice(0, V.n);
    for (const m of l2) { const a = at(m), px = l.x0 + Math.sin(l.dir) * a, pz = l.z0 + Math.cos(l.dir) * a; w.after(a / CALL + 0.08, () => { if (m.dead) return; w.emit({ e: 'chain', pts: [[px, w.ground(px, pz) + 1, pz], [m.e.x, m.y, m.e.z]], tower: 0 }); w.from(px, pz, () => w.damage(m, D * V.mul, 'hammer', by, x.m.ap)); }); }
  }
}
/** While it is out the key is as good as resting, so that no press counts as a throw. What fills up meanwhile is laid by, and the dial runs on for the next one until the store is full. */
function putAway(w: World, x: HeroX, O: Out): void {
  const h = x.h, most = maxCharges(x, 'a'); if (most <= 1) { h.aCd = h.aCdMax; x.least[0] = O.least; return; }
  O.kept = Math.min(most, O.kept + h.aN); h.aN = 0; if (O.kept < most && h.aCd <= EARLY + 1e-6) { const left = h.aCd; if (++O.kept < most) { startCd(w, x, 'a'); h.aCd += left; } } if (O.kept >= most) h.aCd = h.aCdMax; x.least[0] = Math.max(x.least[0], EARLY + TICK);
}
/** She has it again, and only now the rest begins. */
function back(w: World, x: HeroX): void { const M = mem(x); if (!M.out) return; giveBack(x, M.out); if (M.out.zone) M.out.zone.z.dur = Math.min(M.out.zone.z.dur, M.out.zone.z.t); M.out = null; open(x, 'a', 0, 0, 0); x.cd = Math.max(x.cd, THROW.rest); if (maxCharges(x, 'a') <= 1) startCd(w, x, 'a'); }
function giveBack(x: HeroX, O: Out): void { const h = x.h, most = maxCharges(x, 'a'); if (most <= 1) return; h.aN = Math.min(most, O.kept + h.aN); if (h.aN >= most) h.aCd = 0; }
function wait(w: World, x: HeroX, O: Out): void {
  const h = x.h; putAway(w, x, O); if (O.at !== 'stands') return; const d = Math.hypot(h.x - O.x, h.z - O.z); if (d > AWAY) O.left = true; else if (O.left && d < GRASP) { back(w, x); return; }
  if (O.wire) { O.beat -= TICK; if (O.beat <= 0) { const V = F('calledhome', 1); O.beat = V.beat; w.emit({ e: 'chain', pts: [[O.x, w.ground(O.x, O.z) + 0.8, O.z], [h.x, hand(w, x), h.z]], tower: 0 }); shock(w, along(w, O.x, O.z, h.x, h.z, V.w), O.B * V.mul, V.slow, V.beat, h.id, x.m.ap); } }
  // the time is out, or the wave is
  if (h.again !== 1 || O.zone && O.zone.z.t >= O.zone.z.dur) { h.againX = O.x; h.againZ = O.z; const l = again(groundOf(w.def, w.state.towers), h, 'a', formOf(x, 'a'), Math.max(1, h.aR), null); w.with(fresh(), () => call(w, x, l, bowDamage(w, x))); }
}
/** What runs between two ends gives a shock to whoever crosses. It is no cast: one reaction at the time. */
const WIRE: Deal = { el: STORM, great: null, jump: null };
function shock(w: World, l: readonly Mob[], dmg: number, slow: number, beat: number, by: number, ap: number): void { w.with(WIRE, () => w.mute(() => { for (const m of l) { if (m.dead || w.safe(m) || m.burrow > 0) continue; w.slow(m, slow, beat + 0.1); w.damage(m, dmg, 'spark', by, ap); } })); }

// ---------- Temper ----------
/** These never strike. They only come loose, and nothing can jam them meanwhile. */
const QUIET: ReadonlySet<TowerId> = new Set<TowerId>(['musicbox', 'moonwell', 'moneybox', 'pylon']);
/** the wave in which it was tempered by somebody with Good Steel */
const kept = memory(() => ({ wave: -1 }));
/** Good Steel: the element of a tower that has none of its own, until this wave is over. Asked by towers/core.ts. */
export const steel = (w: World, t: TowerX): number => (kept(t).wave === w.state.wave ? STORM : 0);
function smith(w: World, x: HeroX, t: TowerX, rank: number, form: string, B: number): void {
  if (!w.towers.includes(t)) return; const N = ABILITIES.temper.n, i = rank - 1, until = w.time + N.dur[i], M = mem(x); if (t.t.disabledT > 0) shakeLoose(w, t); w.emit({ e: 'charmfx', by: x.h.id, id: 'temper', x: t.t.x, z: t.t.z, r: 1.4 }); if (talent(x, 'tora16a')) kept(t).wave = w.state.wave; if (QUIET.has(t.t.type)) { t.free = Math.max(t.free, until); return; }
  const of = (t.temper = { n: N.shots[i], t: until, mul: N.mul[i], form, by: x.h.id }); M.smithed = M.smithed.filter((q) => q.t !== t); M.smithed.push({ t, of, B, over: form === 'overload' });
}
function temper(w: World, x: HeroX, c: Cast): void {
  const t = c.mark?.tower; if (!t) return; const two = formed(x, c, 'twoontheanvil'), form = formed(x, c, 'overload') ? 'overload' : c.form; w.after(shapeOf('temper', formOf(x, 'b'), c.rank).delay, () => {
    smith(w, x, t, c.rank, form, c.B); if (two) { let b: TowerX | null = null, bd = 1e9; for (const o of near(w, t, F('temper', 1).r)) { const d = (o.t.x - t.t.x) ** 2 + (o.t.z - t.t.z) ** 2; if (d < bd) { bd = d; b = o; } } if (b) smith(w, x, b, c.rank, form, c.B); }
  });
}
/** Overload, when the blows are used up or the time is. */
function spent(w: World, x: HeroX): void {
  const M = mem(x); if (!M.smithed.some((q) => q.t.temper !== q.of || q.of.n <= 0 || q.of.t <= w.time)) return; const rest: Smithed[] = []; for (const q of M.smithed) {
    if (q.t.temper !== q.of || !w.towers.includes(q.t)) continue; if (q.of.n > 0 && q.of.t > w.time) { rest.push(q); continue; } q.t.temper = null; if (!q.over) continue; const V = F('temper', 0), { x: tx, z: tz } = q.t.t, top: Point = [tx, w.ground(tx, tz) + 1.8, tz];
    const l = w.spot(tx, tz, V.r, Q.heroes).filter((m) => !w.safe(m)).sort((a, b) => w.dist2(a, tx, tz) - w.dist2(b, tx, tz) || a.e.id - b.e.id).slice(0, V.n); if (l.length) w.emit({ e: 'burst', kind: 'overload', x: tx, z: tz, r: V.r, dir: 0, by: x.h.id }); w.with(fresh(), () => { for (const m of l) { w.emit({ e: 'chain', pts: [top, [m.e.x, m.y, m.e.z]], tower: 0 }); w.from(tx, tz, () => w.damage(m, q.B * V.mul, 'spark', x.h.id, x.m.ap)); } });
  } M.smithed = rest;
}

// ---------- Lightning Rod ----------
/** Of one rod: who put it up, how hard, the other one, when the vane struck last, whoever has come to sting it, when the thread between the two gives its next shock. */
const pole = memory(() => ({ x: null as HeroX | null, B: 0, mul: 0, beat: 0.9, pair: null as { x: number; z: number } | null, wire: 0, vane: false, last: -9, drawn: [] as Mob[], catches: false }));
/** how high it is; how near somebody must come to sting it, and how long that may take; how far lightning jumps from the first */
const TOP = 2.2, STING = 1.8, TRIP = 5, JUMP = 4.5;
function rod(w: World, x: HeroX, c: Cast): void {
  const S = shapeOf('rod', formOf(x, 'c'), c.rank), l = c.l, two = formed(x, c, 'betweentwo'), vane = formed(x, c, 'weathervane'), at: { x: number; z: number }[] = two && l.row.length >= 6 ? [{ x: l.row[0], z: l.row[1] }, { x: l.row[3], z: l.row[4] }] : [{ x: l.x, z: l.z }];
  w.after(S.delay, () => at.forEach((q, i) => { const z = w.addZone('rod', q.x, q.z, l.r, c.n('dur') * (c.echo ? x.m.echo : 1), x.h.id, { tick: 0.1 + (i * c.n('beat')) / 2 }), R = pole(z); R.x = x; R.B = c.B; R.mul = c.n('mul'); R.beat = c.n('beat'); R.vane = vane; R.catches = talent(x, 'tora16b'); if (!i && at[1]) R.pair = at[1]; }));
}
/** Lightning from the top of it into this one, and on to one more if it wore a mark. */
function strike(w: World, zx: ZoneX, m: Mob, dmg: number): void {
  const z = zx.z, by = zx.by, pts: Point[] = [[z.x, w.ground(z.x, z.z) + TOP, z.z], [m.e.x, m.y, m.e.z]], ap = pole(zx).x!.m.ap; let b: Mob | null = null; if (m.e.mark > 0) { let bd = 1e9; for (const o of w.spot(m.e.x, m.e.z, JUMP, Q.heroes)) { if (o === m || w.safe(o)) continue; const d = w.dist2(o, m.e.x, m.e.z); if (d < bd || d === bd && b && o.e.id < b.e.id) { bd = d; b = o; } } }
  const o = b as Mob | null; if (o) pts.push([o.e.x, o.y, o.e.z]); w.emit({ e: 'chain', pts, tower: 0 }); w.damage(m, dmg, 'spark', by, ap); if (o) w.damage(o, dmg, 'spark', by, ap);
}
/** Flyers first, then whoever has the shortest way left. */
function prey(w: World, x: number, z: number, r: number): Mob | null { let b: Mob | null = null, bv = -1e9; for (const m of w.spot(x, z, r, Q.zones)) { if (w.safe(m)) continue; const v = (w.isAir(m) ? 1e4 : 0) - w.remaining(m); if (v > bv || v === bv && b && m.e.id < b.e.id) { bv = v; b = m; } } return b; }
function stand(w: World, zx: ZoneX): void {
  const R = pole(zx), z = zx.z, N = ABILITIES.rod.n;
  // those on their way to a tower come here instead, sting it, and fly on
  if ((w.state.tick + z.id) % 4 === 0) for (const m of [...w.query(z.x, z.z, N.draw[0], Q.zones)]) if (m.mode === 'raid' && m.seat && m.e.act !== 'jam' && lure(w, m, z.x, z.z, Math.min(TRIP, z.dur - z.t))) { m.leash = SABOTEUR.rest; R.drawn.push(m); }
  for (let i = R.drawn.length - 1; i >= 0; i--) { const m = R.drawn[i], here = !m.dead && m.lureT > w.time; if (here && w.dist2(m, z.x, z.z) > (STING + m.r) ** 2) continue; if (here) { m.lureT = w.time; z.dur = Math.max(z.t, z.dur - N.sting[0]); w.emit({ e: 'burst', kind: 'star', x: z.x, z: z.z, r: 1, dir: 0, by: zx.by }); } R.drawn.splice(i, 1); }
  if (R.catches) catchIt(w, zx);
  if (R.vane && w.time - R.last >= F('rod', 0).gap - 1e-6) for (const e of w.ev) if (e.e === 'react' && (e.x - z.x) ** 2 + (e.z - z.z) ** 2 <= z.r ** 2) { const m = w.byId.get(e.id), q = m && !m.dead && !w.safe(m) ? m : prey(w, z.x, z.z, z.r); if (q) { R.last = w.time; strike(w, zx, q, R.B * F('rod', 0).mul); } break; }
  if (R.pair) { R.wire -= TICK; if (R.wire <= 0) { const V = F('rod', 1), y = w.ground(z.x, z.z) + 1.4; R.wire = V.beat; w.emit({ e: 'chain', pts: [[z.x, y, z.z], [R.pair.x, y, R.pair.z]], tower: 0 }); shock(w, along(w, z.x, z.z, R.pair.x, R.pair.z, 0.5), R.B * V.mul, V.slow, V.beat, zx.by, R.x!.m.ap); } }
  if (zx.tick > 0) return; zx.tick = R.beat; const m = prey(w, z.x, z.z, z.r); if (m) strike(w, zx, m, R.B * R.mul);
}
/** Draws It In: whatever is thrown at a tower close by ends here. */
function catchIt(w: World, zx: ZoneX): void {
  const z = zx.z, V = T('tora16b'); for (const s of w.shots) {
    const p = s.p; if (p.owner >= 0 || p.kind === 'seed' || !s.lob || s.ttl <= -50 || !w.towers.some((t) => (t.t.x - s.tx) ** 2 + (t.t.z - s.tz) ** 2 < 1 && (t.t.x - z.x) ** 2 + (t.t.z - z.z) ** 2 <= V.r ** 2)) continue;
    s.ttl = -99; s.onLand = null; z.dur = Math.max(z.t, z.dur - V.s); w.emit({ e: 'chain', pts: [[z.x, w.ground(z.x, z.z) + TOP, z.z], [p.x, p.y, p.z]], tower: 0 });
  }
}

// ---------- The Great Hammer ----------
function great(w: World, x: HeroX, c: Cast): void {
  const S = shapeOf('greathammer', formOf(x, 'r'), c.rank), plain = shapeOf('greathammer', 0, c.rank), l = c.l, by = x.h.id, quake = formed(x, c, 'aftershocks'), cloud = formed(x, c, 'thunderhead'), far = talent(x, 'tora20a');
  w.after(S.delay, () => {
    w.emit({ e: 'impact', kind: 'hammer', x: l.x, y: w.ground(l.x, l.z), z: l.z, r: l.r }); const mid = within(w, l, S), ring = within(w, landing2(l, plain)!, plain.also!), dur = c.n('down') * (far ? T('tora20a').mul : 1);
    for (const m of far ? w.mobs.filter((q) => !q.dead && !w.safe(q)) : [...new Set([...ring, ...mid])]) if (m.air) bringDown(w, m, dur, undefined, c.n('boss'));
    for (const m of mid) { w.stun(m, c.n('stun'), 'stun'); w.damage(m, c.B * c.n('mul'), 'hammer', by, 8); } for (const m of ring) if (!m.dead && !mid.includes(m)) w.damage(m, c.B * c.n('air'), 'spark', by, 8);
    if (talent(x, 'tora20b')) for (const t of [...w.towers]) if ((t.t.x - l.x) ** 2 + (t.t.z - l.z) ** 2 <= l.r ** 2) smith(w, x, t, T('tora20b').rank, '', c.B);
    if (quake) { const V = F('greathammer', 0); for (let i = 1; i <= V.n; i++) w.after(V.gap * i, () => { w.emit({ e: 'burst', kind: 'landing', x: l.x, z: l.z, r: V.r, dir: l.dir, by }); w.from(l.x, l.z, () => { for (const m of within(w, c.l2!, S.also!)) { w.stun(m, V.stun, 'stun'); w.damage(m, c.B * V.mul, 'hammer', by, 8); } }); }); }
    if (cloud) { const V = F('greathammer', 1), z = w.addZone('thunder', l.x, l.z, V.r, V.dur, by); const K = storm(z); K.dmg = c.B * V.mul; K.ap = x.m.ap; }
  });
}
/** Of one cloud: how hard, and whom it has struck how often. */
const storm = memory(() => ({ dmg: 0, ap: 0, had: new Map<number, number>() }));
/** Somebody else each time: whoever it has struck least, and of those the one with the shortest way left. */
function rumble(w: World, zx: ZoneX): void {
  if (zx.tick > 0) return; zx.tick = F('greathammer', 1).beat; const z = zx.z, K = storm(zx); let b: Mob | null = null, bn = 1e9, br = 1e9; for (const m of w.spot(z.x, z.z, z.r, Q.zones)) { if (w.safe(m)) continue; const n = K.had.get(m.e.id) ?? 0, r = w.remaining(m); if (n < bn || n === bn && (r < br || r === br && b && m.e.id < b.e.id)) { bn = n; br = r; b = m; } }
  if (!b) return; K.had.set(b.e.id, bn + 1); w.emit({ e: 'chain', pts: [[b.e.x, b.y + 6, b.e.z], [b.e.x, b.y, b.e.z]], tower: 0 }); w.damage(b, K.dmg, 'spark', zx.by, K.ap);
}

export const sim: HeroSim = {
  basic: throwIt, cast: { a: plant, b: temper, c: rod, r: great }, again: (w, x, c) => call(w, x, c.l, c.B),
  tick: (w, x) => {
    const h = x.h, M = mem(x); if (talent(x, 'tora4b')) h.range *= T('tora4b').range / own.range; if (M.smithed.length) spent(w, x);
    if (M.out) wait(w, x, M.out); if (M.out) { h.flags |= HF.EMPTYHAND; h.range = Math.min(h.range, GLOVES.range * (1 - 0.35 * w.state.dim)); }
    else if (M.shot) { if (M.shot.ttl <= -50) { M.shot = null; x.cd = THROW.rest; } else { h.flags |= HF.EMPTYHAND; M.rest -= TICK * M.rate; x.cd = 1; } }   // the next throw has to wait for it
  },
  off: (_w, x) => { const M = mem(x); if (M.shot) M.shot.ttl = -99; if (M.out) giveBack(x, M.out); if (M.out?.zone) M.out.zone.z.dur = M.out.zone.z.t; M.shot = null; M.out = null; M.smithed = []; open(x, 'a', 0, 0, 0); },
  shots: { hammer: { step: wing, hit: () => { /* `pass` has seen to everybody */ } } }, zones: { rod: { step: stand }, thunder: { step: rumble }, hammer: {} },
  bot: {
    /** one that is stuck, or the one that does most, while there is somebody to hit */ b: (s, _h, at) => { const t = s.towers.find((q) => q.id === at.id); if (!t) return false; return !!t.jam || s.phase === 'wave' && !QUIET.has(t.type) && s.time - t.shotT < 2 && t.damage > 0; },
    /** a boss, three flyers with six on foot below them, or eight of them near */ r: (s, h, at) => { const S = shapeOf('greathammer', 0, h.rR); let air = 0, low = 0, boss = false; for (const e of s.enemies) { if (e.flags & (EF.INSIDE | EF.FRESH)) continue; const d = (e.x - at.x) ** 2 + (e.z - at.z) ** 2; if (d > S.also!.r ** 2) continue; if (e.alt > 1.25) air++; else if (d < (S.r + 1) ** 2) low++; else continue; if (ENEMIES[e.type].boss) boss = true; } return boss || air >= 3 && low >= 6 || air + low >= 8; },
  },
};
