/** Ylva's rules: a spear whose tip is what counts, a leap that brings down what flies, a wolf who does not let go, a howl that turns everybody round, and a whole winter over one place. */
import { ABILITIES, HEROES } from '@/content/heroes';
import { GRIM, SPEAR } from '@/content/heroes/ylva';
import { shapeOf } from '@/content/shapes';
import { lerpAngle, wrapAngle } from '@/core/math';
import { pack } from '../bless';
import { formOf, maxCharges, refund, type Cast } from '../cast';
import { react, touch, type Deal } from '../elements';
import { letGo } from '../enemies';
import { foesOf, within } from '../foes';
import type { Landing } from '../landing';
import { memory } from '../memory';
import { flyTo, PET } from '../pets';
import { bringDown, halt, putBack, root, shakeLoose, STATE, turn, weaken } from '../states';
import { addSoldier } from '../soldiers';
import { Q, TICK, type HeroX, type Mob, type SoldierX, type World, type ZoneX } from '../world';
import { onHit, type Attack } from './basic';
import { bowDamage, T, talent } from './core';
import { formed } from './dash';
import { calm, quicken } from './embla';
import type { HeroSim } from './index';
import { splinters } from './saga';

type Ab = 'leap' | 'seize' | 'howl' | 'fimbul';
const F = (ab: Ab, i: 0 | 1): Readonly<Record<string, number>> => ABILITIES[ab].forms[i].v;
const own = HEROES.ylva, AP = own.ap;
/** what counts as heavy, as everywhere */
const HEAVY = 8;
/** Hold It, from the word until he is back. `got`: he has had one between his teeth; before that he runs. `held`: he hangs on to this one; `keeps`: and it cannot move for it. `t`: seconds he still has. */
interface Hold { c: Cast; deal: Deal; m: Mob | null; got: boolean; held: boolean; keeps: boolean; t: number; beat: number; shook: number; paid: boolean }
const mem = memory(() => ({
  /** thrusts in a row, and when the last one was; the one she last hit; seconds until he bites again */ n: 0, last: -9, prey: null as Mob | null, bite: 0,
  /** she is in a dash; when the last one ended; leaps she has been given in this row, and until when it is one */ runs: false, ranT: -9, row: 0, rowT: -9,
  hold: null as Hold | null, /** Soft Paws: where he comes down with her, and how long he is in the air */ paws: null as { x: number; z: number; t: number } | null,
  /** whom her last howl has turned */ howled: new Set<Mob>(),
  snow: null as ZoneX | null, /** whom the winter has frozen, and the deal of that winter */ iced: new Set<Mob>(), deal: null as Deal | null, fresh: true,
}));
type Mem = ReturnType<typeof mem>;
const gone = (w: World, m: Mob): boolean => m.dead || w.safe(m) || m.burrow > 0;
const heavy = (m: Mob): boolean => m.d.cost > HEAVY;

// ---------- Ice Spear ----------
/** Straight ahead through everybody in the way. Whoever stands where it ends gets the tip. */
function stab(w: World, x: HeroX, a: Attack): void {
  const h = x.h, k = x.m, M = mem(x), V = T('ylva4b'); M.n = w.time - M.last > SPEAR.lapse ? 1 : M.n + 1; M.last = h.shotT = w.time; const long = talent(x, 'ylva4b') && M.n % V.every === 0, reach = h.range * (long ? V.mul : 1), tip = talent(x, 'ylva4a') ? T('ylva4a').tip : SPEAR.tip, aim = a.aimed ? a.aim : h.aim;
  h.step = 1 + (M.n & 1); w.emit({ e: 'swing', by: h.id, step: h.step, x: h.x, z: h.z, dir: aim, reach, arc: 0.1, dur: h.shotPeriod, up: !!a.target && w.isAir(a.target) });
  w.after(SPEAR.hit, () => {
    if (h.state !== 'alive') return; const s = Math.sin(aim), c = Math.cos(aim), l: Landing = { shape: 'line', x0: h.x, z0: h.z, x: h.x + s * reach, z: h.z + c * reach, dir: aim, len: reach, r: SPEAR.width, ang: 0, end: 0, over: 0, pd: aim, pl: reach, path: -1, id: 0, n: 1, row: [] }; let first: Mob | null = null, fd = 1e9;
    for (const m of within(w, l, { shape: 'line', reach, r: SPEAR.width, delay: 0, air: true, ground: true })) {
      const f = (m.e.x - h.x) * s + (m.e.z - h.z) * c, clean = f >= reach - tip, crit = w.rng.chance(k.crit); if (f < fd) { fd = f; first = m; }
      const dmg = onHit(w, x, { burn: k.burn, p: { crit: crit || clean } }, m, a.dmg * (clean ? own.tip! : 1) * (crit ? k.critMul : 1) * pack(w, x, m, true)); w.damage(m, dmg, 'spear', h.id, k.ap, crit || clean);
      if (m === a.target) { first = m; fd = -1e9; }
    } if (first) M.prey = first;
  });
  splinters(w, x, a);
}

// ---------- Grim ----------
/** how near he has to be to bite: so far from its edge */
const JAWS = 0.7;
/** At its heels, on the side he comes from. True when he can bite. */
function after(h: HeroX['h'], m: Mob, d: number): boolean {
  const dx = h.petX - m.e.x, dz = h.petZ - m.e.z, l = Math.hypot(dx, dz) || 1, at = m.r + 0.35; if (l > at + 0.02) flyTo(h, m.e.x + (dx / l) * at, m.e.z + (dz / l) * at, d); h.petDir = Math.atan2(m.e.x - h.petX, m.e.z - h.petZ); return (h.petX - m.e.x) ** 2 + (h.petZ - m.e.z) ** 2 <= (m.r + JAWS) ** 2;
}
/** He goes for the one she last hit, as long as it is near her. */
function bites(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), m = M.prey; if (M.bite > 0) M.bite -= TICK; if (!m || gone(w, m) || w.dist2(m, h.x, h.z) > (GRIM.leash + m.r) ** 2) { M.prey = null; if (h.petS === PET.attacks) h.petS = PET.home; return; }
  h.petS = PET.attacks; if (!after(h, m, GRIM.speed * TICK) || M.bite > 0) return; M.bite = GRIM.period;
  w.with({ el: 0, great: null }, () => w.from(h.petX, h.petZ, () => { w.damage(m, bowDamage(w, x) * GRIM.mul * pack(w, x, m, false), 'bite', h.id, AP); w.slow(m, GRIM.slow, GRIM.slowT); }));
}

// ---------- Leap ----------
function leap(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x), V = T('ylva8a'), run = talent(x, 'ylva8a') && (M.runs || w.time - M.ranT <= V.t + 1e-6) ? V.mul : 1, spec = shapeOf('leap', formOf(x, 'a'), c.rank), bare = shapeOf('leap', 0, c.rank), ring = formed(x, c, 'icecrown'), R = F('leap', 1), P = T('ylva8b'), paws = talent(x, 'ylva8b') && !M.hold; M.runs = false;
  if (paws) { M.paws = { x: c.l.x, z: c.l.z, t: spec.delay }; h.petS = PET.attacks; } w.after(spec.delay, () => {
    let won = false; for (const m of within(w, { ...c.l, end: bare.end ?? c.l.end }, bare)) {
      const up = w.isAir(m) || m.air && m.downT > w.time; w.damage(m, c.B * c.n('mul') * run * (up ? c.n('air') : 1), 'spear', h.id, AP); if (m.dead || w.isAir(m) && bringDown(w, m, c.n('down'), undefined, c.n('boss'))) won = true;
    }
    const round = (r: number): Mob[] => within(w, { ...c.l, shape: 'self', r, end: 0, over: 0, n: 1 }, { shape: 'self', reach: 0, r, delay: 0, air: true, ground: true });
    if (ring) { w.emit({ e: 'burst', kind: 'icebreak', x: c.l.x, z: c.l.z, r: R.r, dir: c.l.pd, by: h.id }); for (const m of round(R.r)) { w.damage(m, c.B * R.mul * run, 'frost', h.id, AP); if (m.dead) won = true; else root(w, m, R.dur); } }
    if (won && formed(x, c, 'fromonetothenext')) again(w, x);
    if (paws) w.with({ el: 0 }, () => { for (const m of round(P.r)) { w.damage(m, c.B * P.mul, 'bite', h.id, AP); w.slow(m, P.slow, P.dur); } });
  });
}
/** From One to the Next: at once once more, and so many times in a row. When what she was given last would have rested out by itself, it is a new row. Whoever has several in store gets the one back that she has just used, and the rest that is running goes on. */
function again(w: World, x: HeroX): void {
  const h = x.h, M = mem(x), most = maxCharges(x, 'a'), many = most > 1; if (w.time > M.rowT) M.row = 0; if (M.row >= F('leap', 0).n) return; M.row++; M.rowT = w.time + (many ? h.aCdMax : h.aCd);
  if (many) h.aN = Math.min(most, h.aN + 1); if (!many || h.aN >= most) refund(x, 'a', h.aCd);
}

// ---------- Hold It ----------
/** the one he was sent for is gone before he is there: whoever is as near to that spot */
const OTHER = 1.8;
function seize(w: World, x: HeroX, c: Cast): void { const M = mem(x); if (M.hold) letOff(w, x, M.hold); M.paws = null; M.hold = { c, deal: w.deal, m: c.mark?.mob ?? null, got: false, held: false, keeps: false, t: c.n('hold'), beat: 0, shook: -9, paid: false }; x.h.petS = PET.attacks; }
function nearest(w: World, x: number, z: number, r: number): Mob | null { let b: Mob | null = null, bd = 1e9; for (const m of w.spot(x, z, r, Q.yours)) { if (m.e.held === HELD) continue; const d = (m.e.x - x) ** 2 + (m.e.z - z) ** 2; if (d < bd) { bd = d; b = m; } } return b; }
/** Enemy.held: between the wolf's teeth */
const HELD = 5;
function holdTick(w: World, x: HeroX, H: Hold): void {
  const h = x.h, { c } = H, shakes = formed(x, c, 'shakeit'), S = F('seize', 0); if (H.got) H.t -= TICK;
  if (H.m && gone(w, H.m)) {   // it has fallen. Good boy. Or it went underground, or home
    if (H.got && H.m.dead && !H.paid && talent(x, 'ylva16a')) { H.paid = true; refund(x, 'b', h.bCdMax * T('ylva16a').back); } const first = !H.got, next = first ? nearest(w, c.l.x, c.l.z, OTHER) : shakes && H.t > 0 ? nearest(w, h.petX, h.petZ, S.r) : null; loose(H); H.m = next;
  }
  const m = H.m; if (!m || H.got && H.t <= 0) { letOff(w, x, H); return; }
  const there = after(h, m, c.n('speed') * TICK); if (!H.held && !there) { h.petS = PET.attacks; return; } h.petS = PET.carries;
  w.with(H.deal, () => w.from(h.petX, h.petZ, () => {
    if (!H.held) { if (shakes && !m.boss && !m.elite && m.d.cost <= S.cost) { if (w.time - H.shook < c.n('tick') - 1e-6) return; H.got = true; H.shook = w.time; w.damage(m, (m.e.hp + m.e.shield) * 20, 'bite', h.id, 999); return; } grip(w, H, m); }
    H.beat -= TICK; if (H.beat <= 1e-6) { H.beat += c.n('tick'); w.damage(m, c.B * c.n('mul'), 'bite', h.id, AP); if (m.dead) return; }
    if (!H.keeps || m.e.held === 2) return; if (!m.air) m.e.held = HELD; halt(m, 0); m.roll = 0; if (m.d.id === 'woodworm' || m.d.id === 'pillbug') m.ab = Math.max(m.ab, 0.1);   // neither digs nor rolls
    if (formed(x, c, 'draghome')) putBack(w, m, (heavy(m) ? F('seize', 1).heavy : F('seize', 1).speed) * TICK);
  }));
}
/** Got it. What flies comes down for it; what is large shakes him off sooner; a boss only notices. The seconds are those every hold shares (states.ts), and from then on it is he who keeps it where it is. */
function grip(w: World, H: Hold, m: Mob): void {
  const { c } = H, first = !H.got; H.got = H.held = true; H.beat = 0; if (m.e.held === HELD) return; /* another wolf has it: this one only bites */ if (m.boss) { root(w, m, H.t, { mul: c.n('boss'), dur: H.t }); return; } const dur = H.t * (m.elite || heavy(m) ? c.n('big') / Math.max(0.1, m.cc) : 1);   // that much of it, all told: how tough they are is in it
  if (m.air) { if (w.isAir(m) ? bringDown(w, m, dur) : m.downT > w.time) { H.keeps = true; H.t = Math.min(H.t, m.downT - w.time); } return; } const d = root(w, m, dur); if (!d) { if (first) H.t = dur; return; } m.rootT = w.time; H.keeps = true; m.held = null; H.t = Math.min(H.t, d);
}
function loose(H: Hold): void { if (H.m && H.m.e.held === HELD) H.m.e.held = 0; H.m = null; H.held = H.keeps = false; }
function letOff(_w: World, x: HeroX, H: Hold): void { loose(H); mem(x).hold = null; x.h.petS = PET.home; }

// ---------- Howl ----------
/** One flock: they turn together, and for longer. */
const FLOCK = 'bats';
/** The echo meets those who are on their way back already: it keeps them at it for longer. By the one series all of them share, and by how tough they are (states.ts). */
function longer(w: World, m: Mob, dur: number): void { const d = dur * m.cc * STATE.falls ** m.ccN; if (d < STATE.least) return; m.ccN++; m.confT += d; m.confImm += d; m.ccT = Math.max(m.ccT, m.confT + STATE.lasts); }
function howl(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x), backs = formed(x, c, 'backsturned'), part = c.echo ? c.mul : 1, met = c.echo ? M.howled : (M.howled = new Set()), { r } = c.l, near = (o: { x: number; z: number }, d: number): boolean => (o.x - h.x) ** 2 + (o.z - h.z) ** 2 <= d * d;
  for (const m of within(w, c.l, shapeOf('howl', formOf(x, 'c'), c.rank))) {
    if (m.bag > 0 || m.mode === 'raid' || m.mode === 'flee') letGo(w, m); const t = (m.boss ? c.n('bossT') : c.n('fear') * (m.d.id === FLOCK ? c.n('flock') : 1)) * part;
    // nobody is slowed on his way back, whoever has turned him: it comes when he walks on. And the shorter one of an echo takes nothing from the first
    const slow = (): void => { if (m.dead) return; const left = m.confT - w.time, k = c.n('slow'), sec = c.n('slowT') * part; if (left > 1e-6) w.after(left, slow); else if (m.slow > k || m.slowT < w.time + sec) w.slow(m, k, sec); };
    if (c.echo && met.has(m) && m.confT > w.time) longer(w, m, t); else { const turned = turn(w, m, t); if (m.boss) continue; slow(); if (!turned) continue; met.add(m); } if (backs) weaken(w, m, 'backs', F('howl', 0).k, m.confT - w.time);
  }
  if (talent(x, 'ylva16b')) { for (const t of w.towers) if (near(t.t, r) && (t.t.jam || t.t.disabledT > 0)) shakeLoose(w, t); for (const o of w.heroes) if (o.h.state === 'alive' && near(o.h, r)) o.h.dashCd = 0; }
  if (formed(x, c, 'answered')) { const V = F('howl', 1); for (const o of w.heroes) if (o.h.state === 'alive' && near(o.h, V.r) && (o.hasteT <= w.time || o.haste <= V.rate)) { o.haste = V.rate; o.hasteT = Math.max(o.hasteT, w.time + V.dur); } }
}

// ---------- Fimbulwinter ----------
/** armour the breaking ice ignores; how far apart the wolves come out of the snow, as a share of its radius; how far they look */
const BREAK = 12, RING = 0.7, NOSE = 12;
function fimbul(w: World, x: HeroX, c: Cast): void {
  const h = x.h, M = mem(x), spec = shapeOf('fimbul', formOf(x, 'r'), c.rank), l = c.l; M.iced.clear(); M.deal = w.deal; w.after(spec.delay, () => {
    // every fire goes out, and there is steam where it was
    const wet = new Set<Mob>(); for (const q of w.zones) { const z = q.z; if (z.kind !== 'fire' || z.t >= z.dur || (z.x - l.x) ** 2 + (z.z - l.z) ** 2 > l.r ** 2) continue; for (const m of w.query(z.x, z.z, z.r, Q.zones)) if (!w.isAir(m)) wet.add(m); q.onEnd = null; z.t = z.dur; } for (const m of wet) react(w, m, 0, h.id);
    for (const m of within(w, l, spec)) if (m.boss) root(w, m, c.n('bossT'), { mul: c.n('boss'), dur: c.n('bossT') }); else if (w.stun(m, c.n('freeze'), 'freeze') > 0) M.iced.add(m);
    M.snow = w.addZone('winter', l.x, l.z, l.r, c.n('dur'), h.id, { dps: c.B * c.n('mul'), mul: c.B * c.n('end'), src: 'frost' });
    if (formed(x, c, 'longwinter')) { const V = F('fimbul', 1); w.addZone('ice', l.x, l.z, l.r, V.dur, h.id, { slow: V.slow, src: 'frost', mul: V.mark }); }
    if (formed(x, c, 'thepack')) { const V = F('fimbul', 0); for (let i = 0; i < V.n; i++) { const a = l.dir + (i + 0.5) * (Math.PI * 2 / V.n), px = l.x + Math.sin(a) * l.r * RING, pz = l.z + Math.cos(a) * l.r * RING; addSoldier(w, 'icewolf', px, pz, px, pz, 1, { owner: h.id, by: h.id, dmg: c.B * V.mul, period: V.tick, ttl: V.dur, src: x, slot: i }); } }
  });
}
/** A wolf of ice: always after the one that has come furthest. */
function hunts(w: World, q: SoldierX): void {
  const s = q.s, V = F('fimbul', 0); if (q.cd > 0) q.cd -= TICK; if (!q.target || gone(w, q.target) || (w.state.tick + s.id) % 12 === 0) { let b: Mob | null = null, bd = 1e9; for (const m of w.spot(s.x, s.z, NOSE, Q.heroes)) { const d = w.remaining(m); if (d < bd) { bd = d; b = m; } } q.target = b; }
  const m = q.target, dx = (m ? m.e.x : q.hx) - s.x, dz = (m ? m.e.z : q.hz) - s.z, d = Math.hypot(dx, dz), stop = m ? m.r + 0.35 : 0.1, v = Math.min(Math.max(0, d - stop), V.speed * TICK); s.moving = v / (V.speed * TICK); if (v > 0) { s.x += (dx / d) * v; s.z += (dz / d) * v; } if (d > 0.1) s.dir = wrapAngle(lerpAngle(s.dir, Math.atan2(dx, dz), 0.35));
  if (!m || q.cd > 0 || d > m.r + JAWS) return; q.cd = q.period; s.shotT = w.time; w.from(s.x, s.z, () => { w.damage(m, q.dmg, 'bite', q.by, AP); w.slow(m, V.slow, 1); });
}
/** Long Winter: how long until it marks again */
const rime = memory(() => ({ t: 0 }));

export const sim: HeroSim = {
  basic: stab, cast: { a: leap, b: seize, c: howl, r: fimbul },
  dash: (w, x, at) => { const M = mem(x); if (at === 'go') M.runs = true; else if (M.runs) { M.runs = false; M.ranT = w.time; } },
  tick: (w, x) => {
    const h = x.h, M: Mem = mem(x); calm(w); if (M.fresh) { M.fresh = false; h.petS = PET.home; for (const m of w.mobs) if (m.e.held === HELD && !w.heroes.some((o) => o !== x && mem(o).hold?.m === m)) m.e.held = 0; }   // she may have been somebody else's until just now
    if (M.hold) holdTick(w, x, M.hold); else if (M.paws) { const P = M.paws; flyTo(h, P.x, P.z, Math.hypot(P.x - h.petX, P.z - h.petZ) * Math.min(1, TICK / P.t)); if ((P.t -= TICK) <= 1e-6) { M.paws = null; h.petS = PET.home; M.bite = GRIM.period; } } else bites(w, x);
    const S = M.snow; if (!S) return; if (S.z.t >= S.z.dur) { M.snow = null; return; } if (talent(x, 'ylva20a')) { const V = T('ylva20a'); for (const o of w.heroes) if ((o.h.x - S.z.x) ** 2 + (o.h.z - S.z.z) ** 2 < S.z.r ** 2) quicken(w, o, V.speed, V.rate); }
  },
  kill: (w, x, m) => {
    const M = mem(x); if (!M.iced.delete(m) || m.freezeT <= w.time || !talent(x, 'ylva20b')) return; const V = T('ylva20b'), px = m.e.x, pz = m.e.z, dmg = bowDamage(w, x) * V.mul;
    w.with(M.deal ?? w.deal, () => w.after(0.06, () => { w.emit({ e: 'burst', kind: 'icebreak', x: px, z: pz, r: V.r, dir: 0, by: x.h.id }); w.blast(px, pz, V.r, dmg, 'frost', x.h.id, { ap: AP, flat: true }); }));
  },
  off: (w, x) => { const M = mem(x); if (M.hold) letOff(w, x, M.hold); M.prey = M.paws = M.snow = null; M.iced.clear(); M.howled.clear(); x.h.petS = PET.home; calm(w, true); },
  zones: {
    winter: { beat: 0.5, hit: (w, x, m) => { w.damage(m, x.dps, 'frost', x.by, AP); }, end: (w, x) => { const z = x.z; w.emit({ e: 'burst', kind: 'icebreak', x: z.x, z: z.z, r: z.r, dir: 0, by: x.by }); w.blast(z.x, z.z, z.r, x.mul, 'frost', x.by, { ap: BREAK, flat: true }); } },
    ice: { beat: 0.25, flat: true, step: (w, x, dt) => { const R = rime(x); R.t -= dt; if (R.t > 1e-6) return; R.t += x.mul; for (const m of w.query(x.z.x, x.z.z, x.z.r, Q.zones)) if (!w.isAir(m)) touch(w, m, x.by); }, hit: (w, x, m) => { w.slow(m, x.slow, 0.4); } },
  },
  soldiers: { icewolf: { think: hunts } },
  bot: {
    /** four who hear it, and the first of them has more than half of its way behind it */ c: (s, h, _at, def) => { const r = shapeOf('howl', h.cF as 0 | 1 | 2, h.cR).r; let n = 0, far = false; for (const f of foesOf(s, def, 0)) { if ((f.x - h.x) ** 2 + (f.z - h.z) ** 2 > (r + f.r) ** 2) continue; n++; const e = s.enemies.find((q) => q.id === f.id); if (e && e.s > f.left) far = true; } return n >= 4 && far; },
  },
};
