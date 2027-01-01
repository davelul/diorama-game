/**
 * The Falcon Loft (towers.md 6.11): one bird after another at whatever flies, and at nothing else. Nobody who walks is a target unless somebody has thrown them into the air. Awake, the Sky Queen herself, and she does not mind what it is.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { memory } from '../memory';
import { bringDown, inAir } from '../states';
import type { EnemyId } from '../types';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import type { ShotSim } from '../shots';
import type { Bench } from './core';
import { face, pick } from './pick';
import type { ActSim, Goal, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.falcon.ways[i].v;
/** Units a second; how long a bird holds on to somebody who has landed in the meantime; what cloth gets on top. */
const BIRD = { v: 28, late: 0.6, cloth: 1.5 };
/** Those that attack towers and soldiers (Riders First). */
const RIDERS: ReadonlySet<EnemyId> = new Set<EnemyId>(['hornet', 'wyvern', 'balloon', 'hawkmoth', 'dragon']);
/** Whom the last bird went for; since when nothing has flown; the wave, how many coins have been fetched in it, and when the next one is there. */
const mem = memory(() => ({ last: 0, seenT: -99, wave: -1, n: 0, nextT: 0 }));
/** Of a bird: at whom, for how much, and when that one was last in the air. */
const flight = memory(() => ({ to: 0, dmg: 0, airT: 0, down: 0 }));

/** Prey: whatever can fly, also when it has been brought down, and whoever hangs in the air right now. */
const prey = (w: World, m: Mob): boolean => m.air || inAir(w, m);
const first = (w: World, m: Mob): number => -w.remaining(m) + (m.mode === 'lamp' ? 50 : 0) + (m.mode === 'flee' || m.mode === 'raid' ? 20 : 0);

/** She takes everybody who flies; if nobody does, the strongest of those who walk. */
function sweep(w: World, x: TowerX, b: Bench, g: Goal, share: number): void {
  const V = wakeOf('falcon', x.t.branch).v, r = b.range * V.far, fly = w.query(x.t.x, x.t.z, r, Q.yours).filter((m) => prey(w, m)); x.t.shotT = w.time;
  if (fly.length) { for (const m of fly) { w.damage(m, V.dmg * b.D * share, 'bite', b.by, V.through); if (!m.dead) bringDown(w, m, V.down); } return; }
  const m = g.m && !g.m.dead && g.m.burrow <= 0 ? g.m : strongest(w.spot(x.t.x, x.t.z, r, Q.yours)); if (m) w.damage(m, V.ground * b.D * share, 'bite', b.by, V.through);
}
const strongest = (list: readonly Mob[]): Mob | null => { let b: Mob | null = null, bs = -1; for (const m of list) { const s = m.e.hp + m.e.shield + (m.boss ? 1e7 : 0); if (s > bs) { bs = s; b = m; } } return b; };
const act: ActSim = {
  warn: 0.8,
  ready: (w, x, b) => { const t = x.t, r = b.range * wakeOf('falcon', t.branch).v.far, l = w.spot(t.x, t.z, r, Q.towers); if (!l.length) return null; if (l.some((m) => prey(w, m))) return { x: t.x, z: t.z, x2: t.x, z2: t.z, r }; const m = strongest(l)!, p = w.predict(m, act.warn); return { x: p.x, z: p.z, x2: p.x, z2: p.z, r: 1.2, m }; },
  go: (w, x, b, g) => sweep(w, x, b, g, 1),
  sig: (w, x, b, g) => { const V = wakeOf('falcon', x.t.branch).v; w.emit({ e: 'wake', id: x.t.id, t: V.back, x: g.x, z: g.z, x2: g.x2, z2: g.z2, r: g.r }); w.after(V.back, () => w.mute(() => sweep(w, x, b, g, V.half))); },
};

/** A bird never misses. Whom it was after is gone: then it turns back. */
const bird: ShotSim = {
  step: (w, s, dt) => {
    const F = flight(s), p = s.p, m = w.byId.get(F.to); if (!m || m.dead || m.burrow > 0) { s.ttl = -99; return true; } if (prey(w, m)) F.airT = w.time; else if (w.time - F.airT > BIRD.late) { s.ttl = -99; return true; }
    const dx = m.e.x - p.x, dy = m.y - p.y, dz = m.e.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3, v = BIRD.v * dt; p.vx = (dx / d) * BIRD.v; p.vy = (dy / d) * BIRD.v; p.vz = (dz / d) * BIRD.v;
    if (d > v + m.r * 0.5) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; s.ttl = 1; return true; }
    p.x = m.e.x; p.y = m.y; p.z = m.e.z; s.ttl = -99; w.damage(m, F.dmg, 'bite', p.owner, s.ap); if (F.down > 0 && !m.dead) bringDown(w, m, F.down); return true;
  },
  hit: () => { /* whoever is merely in its way */ },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, st = x.st, M = mem(x), t0 = w.time; if (x.cd > 0.12 && x.tick % 3) return; const list = b.list().filter((m) => prey(w, m));
    if (st.brittle > 0) for (const m of list) { m.brittle = Math.max(m.brittleT > t0 ? m.brittle : 0, st.brittle); m.brittleT = Math.max(m.brittleT, t0 + 0.3); }
    if (!list.length) { t.targetId = 0; if (b.way & 1) fetch(w, x); return; } M.seenT = t0;
    const V = way(1), riders = (b.way & 2) > 0, score = (m: Mob): number => first(w, m) + (riders && RIDERS.has(m.d.id) ? 1e6 : 0), some = list.length > 1 ? list.filter((m) => m.e.id !== M.last) : list;
    let m = pick(w, x, some, score); if (!m) { let bs = -1e9; for (const o of some) { const v = score(o); if (v > bs) { bs = v; m = o; } } }   // pick() knows how high they are, not what they are: a wing that rests on the ground is still prey
    if (!m) return; t.targetId = m.e.id; face(t, m, b.y, 0.5); if (x.cd > 0) return; x.cd = Math.max(0, x.cd) + st.period / Math.max(1, st.count); t.shotT = t0; M.last = m.e.id; const o = m;
    const mul = (o.d.id === 'balloon' ? BIRD.cloth : 1) * (!riders ? 1 : RIDERS.has(o.d.id) ? 1 + V.p / 100 : b.way === 2 ? TOWERS.falcon.ways[1].less?.others ?? 1 : 1);
    w.blow(x, (k) => { const s = w.fire('falcon', b.by, t.x + Math.sin(t.aim) * b.out, b.y, t.z + Math.cos(t.aim) * b.out, o, BIRD.v, 0, 'bite', { ap: b.ap, pierce: 1e6, w: 0 }), F = flight(s); F.to = o.e.id; F.dmg = st.dmg * b.on(o) * mul * k; F.airT = t0; F.down = st.stun; s.ttl = 1; });
  },
  fresh: (_w, x) => { const M = mem(x); M.last = 0; M.seenT = -99; },
  act, shots: { falcon: bird },
};
/** Retrievers: nothing has flown for a while, and out of the grass comes a coin. */
function fetch(w: World, x: TowerX): void {
  const M = mem(x), V = way(0), t0 = w.time, s = w.state; if (s.phase !== 'wave') return; if (M.wave !== s.wave) { M.wave = s.wave; M.n = 0; M.nextT = 0; }
  if (t0 - M.seenT < V.rest || M.n >= V.n || w.extraLeft < 1) return; if (!(M.nextT > 0)) { M.nextT = t0 + V.each; x.t.shotT = t0; return; } if (t0 < M.nextT - TICK / 2) return; M.nextT = 0; M.n++; w.extra(1, x.t.x, x.t.z);
}
