/**
 * The Soul Lantern (towers.md 6.19): gathers a light from everybody who falls near it and sends it after the next ones. With one branch six lights become a ghost who fights like a knight, with the other it saves up and throws all of it at somebody large. Awake, All Hallows.
 * The lights are TowerX.store and travel as Tower.ramp. They stay when the wave is over, and when the lantern is raised.
 */
import { hasSig, TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { clamp } from '@/core/math';
import { memory } from '../memory';
import type { ShotSim } from '../shots';
import { addSoldier } from '../soldiers';
import { weaken } from '../states';
import { TOP_LEVEL } from '../types';
import { Q, TICK, type Mob, type Shot, type TowerX, type World } from '../world';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';
import { pick } from './pick';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.souls.ways[i].v;
/** What somebody who falls is worth: a large one (from this weight on), a Crowned, a boss, and the very small (under this weight). way: seconds until the light is there; each: seconds of a wave for one that comes by itself */
const GIVES = { one: 1, small: 0.5, tiny: 0.5, large: 6, weighs: 8, crowned: 5, boss: 20, way: 0.8, each: 2 };
/** A light: units a second, and how far it looks for somebody else when the one it was after has fallen. */
const LIGHT = { v: 16, next: 5 };
/** A ghost: how many lights, its blow as a share of a light's, how often it strikes and how long it stays. */
const GHOST = { lights: 6, dmg: 130 / 86, period: 0.9, t: 14 };
/** All of it: from so many lights on, or from so few when there is somebody large; each at this share; how long it flies. */
const ALL = { full: 24, few: 10, share: 0.8, fly: 0.6, rest: 0.6 };

/** A lantern: how many ordinary ones have fallen to it (Heavy Hearts). */
const mem = memory(() => ({ n: 0 }));
/** The island: who was there in the last step, and when that was looked through. */
const last = memory(() => ({ tick: -1, mobs: [] as Mob[] }));
/** Its light has been gathered. */
const done = memory(() => ({ gone: false }));
/** Of a light: at whom, and for how much. */
const aim = memory(() => ({ to: 0, dmg: 0 }));

const give = (w: World, x: TowerX, n: number): void => { if (w.towers.includes(x)) x.store = Math.min(x.st.cap, x.store + n); };
/** What this one is worth to this lantern. */
function worth(x: TowerX, m: Mob): number {
  const ways = wayOf(x.t.craft), heavy = ways & 2 ? way(1).heavy : 1; if (m.boss) return GIVES.boss; if (m.d.cost >= GIVES.weighs) return GIVES.large * heavy; if (m.elite) return GIVES.crowned * heavy;
  const third = ways === 2 ? TOWERS.souls.ways[1].less?.small ?? 0 : 0, M = mem(x); M.n++; if (third && M.n % third === 0) return 0; return m.d.cost < GIVES.tiny ? GIVES.small : GIVES.one;
}
/** Once a step, for all lanterns together: everybody who has fallen since the last one gives its light to the nearest lantern that is at work. Whoever has got away does not count as fallen. */
function gather(w: World): void {
  const L = last(w); if (L.tick === w.state.tick) return; const t0 = L.tick === w.state.tick - 1; L.tick = w.state.tick; const was = L.mobs; L.mobs = w.mobs; if (!t0) return;
  for (const m of was) {
    if (!m.dead || m.e.hp > 0) continue; const D = done(m); if (D.gone) continue; D.gone = true; let b: TowerX | null = null, bd = 1e9; const e = m.e;
    for (const x of w.towers) { if (x.t.type !== 'souls' || x.t.disabledT > 0) continue; const r = x.t.range + (wayOf(x.t.craft) & 1 ? way(0).n : 0), d = (x.t.x - e.x) ** 2 + (x.t.z - e.z) ** 2; if (d < r * r && d < bd) { bd = d; b = x; } } if (!b) continue;
    const x = b, n = worth(x, m); if (!n) continue; w.emit({ e: 'tower', k: 'soul', id: x.t.id, x: e.x, z: e.z, x2: x.t.x, z2: x.t.z, r: n }); w.after(GIVES.way, () => give(w, x, n));
  }
}
/** The signature: a light has felled somebody and comes back with company. All that Fit to Burst throws at once counts as one, however many fall: two for each of them would be five times the tower in a crowd. */
const company = (w: World, x: TowerX): void => { if (x.t.level >= TOP_LEVEL && hasSig(x.t.craft)) give(w, x, wakeOf('souls', x.t.branch).v.back); };
/** A light finds its way. If the one it was after has fallen it takes the nearest within a few steps, and if there is nobody it goes out. */
const soul: ShotSim = {
  step: (w, s, dt) => {
    const A = aim(s), p = s.p; if (s.lob) return false; let m = w.byId.get(A.to); if (!m || m.dead || m.burrow > 0) { m = undefined; let bd = 1e9; for (const o of w.spot(p.x, p.z, LIGHT.next, Q.shots)) { const d = (o.e.x - p.x) ** 2 + (o.e.z - p.z) ** 2; if (d < bd) { bd = d; m = o; } } if (!m) { s.ttl = -99; return true; } A.to = m.e.id; }
    const dx = m.e.x - p.x, dy = m.y - p.y, dz = m.e.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3, v = LIGHT.v * dt; p.vx = (dx / d) * LIGHT.v; p.vy = (dy / d) * LIGHT.v; p.vz = (dz / d) * LIGHT.v;
    if (d > v + m.r * 0.5) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; s.ttl = 1; return true; }
    p.x = m.e.x; p.y = m.y; p.z = m.e.z; s.ttl = -99; w.damage(m, A.dmg, 'beam', p.owner, s.ap); if (m.dead && s.tower) company(w, s.tower); return true;
  },
  hit: () => { /* whoever is merely in its way */ },
};
function send(w: World, x: TowerX, b: Bench, m: Mob): void {
  const t = x.t, st = x.st; x.store -= 1; x.cd = st.period; t.shotT = w.time; t.targetId = m.e.id; t.aim = Math.atan2(m.e.x - t.x, m.e.z - t.z);
  w.blow(x, (k) => { const s: Shot = w.fire('soul', b.by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, m, LIGHT.v, 0, 'beam', { ap: b.ap, tower: x, pierce: 1e6, w: 0.01 }), A = aim(s); A.to = m.e.id; A.dmg = st.dmg * b.on(m) * k; });
}
/** One more of them at his post on the nearest road. */
function rise(w: World, x: TowerX, b: Bench): void {
  const r = x.rally!, t = x.t, st = x.st, i = [0, 1, 2, 3, 4, 5].find((k) => !x.soldiers.some((s) => s.slot === k)) ?? 0, p = w.paths[r.path], c = p.at(clamp(r.s + (i > 2 ? 1.1 : 0), 0, p.length), ((i % 3) + (i > 2 ? 0.5 : 0) - 1) * 1.05);
  x.store -= GHOST.lights; x.cd = st.period; t.shotT = w.time; x.soldiers.push(addSoldier(w, 'ghost', t.x, t.z, c.x, c.z, st.hp * w.team.barrier, { owner: b.by, by: b.by, dmg: st.dmg * GHOST.dmg * b.D, period: GHOST.period, ap: b.ap, src: x, slot: i, ttl: GHOST.t }));
}
const strong = (m: Mob): number => (m.boss ? 1e7 : 0) + m.e.hp + m.e.shield;
const act: ActSim = {
  warn: 0.6,
  ready: (w, x, b) => { const r = b.range * wakeOf('souls', x.t.branch).v.far; return w.spot(x.t.x, x.t.z, r, Q.towers).length ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r } : null; },
  go: (w, x, b, g) => {
    const V = wakeOf('souls', x.t.branch).v, size = (m: Mob): number => (m.boss ? 1e9 : 0) + m.d.cost * (m.elite ? 2 : 1) * 1e5 + Math.min(99999, m.e.hp + m.e.shield); x.t.shotT = w.time;
    for (const m of [...w.query(x.t.x, x.t.z, g.r, Q.yours)].sort((p, q) => size(q) - size(p) || p.e.id - q.e.id).slice(0, V.most)) { w.stun(m, V.stop, 'stun'); weaken(w, m, 'hallows', m.boss ? V.bossMore : V.more, V.t); w.emit({ e: 'tower', k: 'soul', id: x.t.id, x: m.e.x, z: m.e.z, x2: x.t.x, z2: x.t.z, r: 0 }); } give(w, x, V.lights);
  },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    gather(w); const t = x.t, st = x.st; if (w.state.phase === 'wave') x.store = Math.min(st.cap, x.store + TICK / GIVES.each); t.ramp = x.store; if (x.cd > 0 || x.store < 1) return; const list = b.list(); if (t.branch === 'a') { x.soldiers = x.soldiers.filter((s) => s.s.hp > 0); for (const s of x.soldiers) s.dmg = st.dmg * GHOST.dmg * b.D; } if (!list.length) return;
    if (t.branch === 'b') {
      const n = Math.floor(x.store); if (n < ALL.few || (n < ALL.full && !list.some((m) => m.boss || m.d.cost >= GIVES.weighs))) return; const m = pick(w, x, list, strong); if (!m) return; x.store -= n; x.cd = ALL.rest; t.shotT = w.time; t.targetId = m.e.id; t.aim = Math.atan2(m.e.x - t.x, m.e.z - t.z);
      w.blow(x, (k) => { const p = w.predict(m, ALL.fly); w.lob('soul', b.by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, p.x, p.z, ALL.fly, 0, st.radius, 'beam', { ty: w.ground(p.x, p.z) + (w.isAir(m) ? m.e.alt : 0.1), tower: x, onLand: (s) => { const at = [...w.query(s.tx, s.tz, st.radius, Q.yours)]; w.blast(s.tx, s.tz, st.radius, n * st.dmg * ALL.share * b.on(m) * k, 'beam', b.by, { ap: b.ap, airMul: 1, flat: true }); if (at.some((o) => o.dead)) company(w, x); } }); }); return;
    }
    // it saves for a ghost as long as there is room for one, a road for him to stand on and somebody on foot to fight; whoever only flies gets the lights themselves
    if (t.branch === 'a' && x.soldiers.length < st.count && list.some((m) => !w.isAir(m)) && x.rally && (x.rally.x - t.x) ** 2 + (x.rally.z - t.z) ** 2 < b.range * b.range) { if (x.store >= GHOST.lights) rise(w, x, b); return; }
    const m = pick(w, x, list); if (m) send(w, x, b, m);
  },
  stuck: (w, x) => { gather(w); x.t.ramp = x.store / 0.96; },
  act, shots: { soul },
};
