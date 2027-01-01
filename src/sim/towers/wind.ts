/**
 * The Wind Shrine (towers.md 6.14): a gust in a cone that pushes back along the road and brings down whatever flies. With one branch the gust is a whirlwind that walks up the road, with the other nothing flies near it at all. Awake, the North Wind.
 * Nobody is taken by a gust more than once in three seconds, by whichever shrine: that is what keeps two of them from holding a road shut (Mob.gustT), together with the rule of four units in putBack. That rule looks at one cast, and a gust is never that long: somebody slow, or slowed by a neighbour, would walk less between two gusts than one takes back, and the wave would never end. So each of them can only be blown so far altogether (TIRED).
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { memory } from '../memory';
import { bringDown, putBack, STATE } from '../states';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import type { ZoneSim } from '../zones';
import type { ActSim, TowerSim } from './index';
import { pick } from './pick';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.wind.ways[i].v;
/** rest: seconds before anybody is taken by a gust again; heavy, boss: their share of the push; door: what gets through to somebody behind a door; go: how fast a flyer goes on that has been brought down; look: seconds until it looks again when nobody was there */
const GUST = { rest: 3, heavy: 0.4, boss: 0.12, door: 0.25, go: 0.6, look: 0.2 };
const SHARE = { heavy: GUST.heavy, boss: GUST.boss };
/** Units that gusts may take one and the same monster back in all, from whichever shrine: the whole push up to `far`, then the share of everybody who has just been put back, and from `most` on it leans into the wind and stays where it is. */
const TIRED = { far: 16, most: 24 };
/** A monster: how far it has been taken back until now, by gusts and by whatever goes through shove(). One book for all of them, or two kinds of towers would hold together what one of them may not. */
const blown = memory(() => ({ far: 0 }));
/** A small knock for towers that hit the same one again and again: it gives way like any other until it has been taken `far` units back in all, and then it does not any more. */
export function shove(w: World, m: Mob, dist: number, far: number): void { const B = blown(m); if (B.far >= far) return; const was = m.kb; w.knock(m, dist); B.far += m.kb - was; }
/** The whirlwind: how fast it walks, how high it reaches, and how far in front of the first one it begins. */
const TWISTER = { v: 7, high: 4, ahead: 0.8 };
/** Downdraught: so long at a time, whoever is inside stays down; what it takes the first time; and the pace up there. */
const PRESS = { hold: 0.2, first: 0.25, pace: 0.85, boss: 2 };
/** `swift`: the Warden has the wind at its back in this tick already. */
const guest = memory(() => ({ tick: -9 }));
/** Whom the North Wind has just taken. */
const taken = memory(() => ({ last: [] as Mob[] }));

/** What one gust does to one of them. Flyers are pushed first and come down then. */
function gust(w: World, m: Mob, by: number, G: { dmg: number; ap: number; push: number; down: number; cold: boolean }, share: { heavy?: number; boss?: number } = SHARE): void {
  m.gustT = w.time + GUST.rest; const k = w.caught(m, by) ? GUST.door : 1; w.damage(m, G.dmg, 'spark', by, G.ap); if (m.dead) return; const B = blown(m); if (B.far < TIRED.most) B.far += putBack(w, m, G.push * k * (B.far < TIRED.far ? 1 : STATE.share), share); if (G.down > 0 && m.air) bringDown(w, m, G.down, GUST.go); if (G.cold) w.slow(m, way(1).pace, way(1).t);
}
const free = (w: World, m: Mob): boolean => m.gustT <= w.time;

// ---------- a: the whirlwind ----------
const walk = memory(() => ({ from: -1, hit: new Set<number>(), dmg: 0, ap: 0, push: 0, down: 0, cold: false }));
/** Which line it follows: the roads come first, and after them the flyways (Zone.path). */
const lineOf = (w: World, i: number): World['paths'][number] => (i < w.paths.length ? w.paths[i] : w.airPaths[i - w.paths.length]);
const twister: ZoneSim = { step: (w, x) => {
  const z = x.z, M = walk(x), p = lineOf(w, z.path), s = M.from - TWISTER.v * z.t; if (M.from < 0) return; const q = p.at(Math.max(p.gate, s)); z.x = q.x; z.z = q.z; z.dir = Math.atan2(-q.tx, -q.tz); if (s <= p.gate) z.dur = Math.min(z.dur, z.t + TICK);
  for (const m of [...w.query(z.x, z.z, z.r, Q.zones)]) { if (M.hit.has(m.e.id) || !free(w, m) || m.e.alt > TWISTER.high) continue; M.hit.add(m.e.id); gust(w, m, x.by, M); }
} };
function release(w: World, x: TowerX, m: Mob, by: number, dmg: number, ap: number): void {
  const st = x.st, p = m.path, n = p.nearest(m.e.x, m.e.z), from = Math.min(p.length, (m.mode === 'road' ? m.e.s : n.s) + (w.isAir(m) ? 0 : m.r + TWISTER.ahead)), q = p.at(from), x1 = q.x, z1 = q.z;
  const z = w.addZone('twister', x1, z1, st.radius, st.count / TWISTER.v, by, { src: 'spark' }); z.z.path = (p.air ? w.paths.length : 0) + p.id; z.z.v = -TWISTER.v;
  const M = walk(z); M.from = from; M.dmg = dmg; M.ap = ap; M.push = st.push; M.down = st.stun; M.cold = (wayOf(x.t.craft) & 2) > 0;
}

// ---------- b: nothing flies here ----------
/** Down as long as it is in there. Being brought down falls off like every other hold, so it is asked for once, and then the clock is held where it is. */
function press(w: World, t: TowerX['t'], r: number): void {
  const t0 = w.time; for (const m of w.query(t.x, t.z, r, Q.towers)) {
    if (!m.air || m.liftT > t0 || m.toadT > t0) continue; m.aura = Math.min(m.aura, PRESS.pace); if (m.downT > t0) { if (!m.boss) m.downT = Math.max(m.downT, t0 + PRESS.hold); continue; }
    if (m.boss) bringDown(w, m, PRESS.boss, GUST.go); else bringDown(w, m, PRESS.first / Math.max(0.01, m.cc * 0.62 ** (t0 > m.ccT ? 0 : m.ccN)), GUST.go);
  }
}

const act: ActSim = {
  warn: 0.6,
  ready: (w, x, b) => { const V = wakeOf('wind', x.t.branch).v, r = b.range * V.far; return w.spot(x.t.x, x.t.z, r, Q.towers).length >= V.few ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r } : null; },
  /** One cast for all of it, so that everybody goes the whole way (Deal.great is one and the same). */
  go: (w, x, b, g) => {
    const V = wakeOf('wind', x.t.branch).v, L = (taken(x).last = [...w.query(x.t.x, x.t.z, g.r, Q.yours)]), G = { dmg: V.dmg * b.D, ap: V.through, push: V.back, down: V.down, cold: (b.way & 2) > 0 }, share = { boss: V.bossBack / V.back }; x.t.shotT = w.time;
    w.emit({ e: 'tower', k: 'gust', id: x.t.id, x: g.x, z: g.z, x2: g.x, z2: g.z, r: g.r }); for (const m of L) gust(w, m, b.by, G, share);
  },
  sig: (w, x) => { const V = wakeOf('wind', x.t.branch).v, t0 = w.time; for (const m of taken(x).last) { if (m.dead) continue; w.slow(m, V.pace, V.t); if (m.air && !m.boss && m.downT > t0) m.downT = t0 + ((m.downT - t0) * V.stay) / V.down; } },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, st = x.st; if (t.branch === 'b') press(w, t, b.range); if (x.cd > 0) return;
    // the first flyer, if there is one; then whoever has come furthest. Whoever has just been pushed is no reason
    const m = pick(w, x, b.list().filter((o) => free(w, o)), (o) => (w.isAir(o) ? 1000 : 0) - w.remaining(o)); if (!m) { x.cd = GUST.look; return; } x.cd = st.period; t.shotT = w.time; t.targetId = m.e.id; t.aim = Math.atan2(m.e.x - t.x, m.e.z - t.z);
    if (t.branch === 'a') { w.blow(x, (k) => release(w, x, m, b.by, st.dmg * b.on(m) * k, b.ap)); return; }
    const all = st.arc >= 360, half = (st.arc * Math.PI) / 360, sx = Math.sin(t.aim), sz = Math.cos(t.aim), G = { dmg: 0, ap: b.ap, push: st.push, down: st.stun, cold: (b.way & 2) > 0 };
    w.emit({ e: 'tower', k: 'gust', id: t.id, x: t.x, z: t.z, x2: all ? t.x : t.x + sx * b.range, z2: all ? t.z : t.z + sz * b.range, r: all ? b.range : Math.tan(half) * b.range });
    w.blow(x, (k) => { for (const o of [...w.query(t.x, t.z, b.range, Q.towers)]) {
      if (!free(w, o)) continue; if (!all) { const dx = o.e.x - t.x, dz = o.e.z - t.z, d = Math.hypot(dx, dz); if (d > o.r && Math.abs(Math.atan2(dx * sz - dz * sx, dx * sx + dz * sz)) > half + Math.asin(Math.min(1, o.r / d))) continue; }
      G.dmg = st.dmg * b.on(o) * k; gust(w, o, b.by, G);
    } });
  },
  /** At Your Back: of two shrines one is enough */
  aid: (w, x) => { if (!(wayOf(x.t.craft) & 1)) return; const V = way(0), tick = w.state.tick; for (const h of w.heroes) { if (h.h.state !== 'alive' || (h.h.x - x.t.x) ** 2 + (h.h.z - x.t.z) ** 2 > V.near * V.near) continue; const G = guest(h); if (G.tick === tick) continue; G.tick = tick; h.h.speed *= V.run; h.h.dashCdMax *= V.dash; } },
  act, zones: { twister },
};
