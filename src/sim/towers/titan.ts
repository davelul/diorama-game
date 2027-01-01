/**
 * The Titan's Fist (towers.md 6.15): strikes the ground, and everybody on their feet within reach gets the same of it, those in the earth too; they come up. No door helps against it. Awake, he tries to get up.
 * With one branch he waits for a crowd or for somebody large, and armour cracks with it; with the other the blow runs on along the road.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { clamp } from '@/core/math';
import { surface } from '../enemies';
import { memory } from '../memory';
import { putBack } from '../states';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import type { Bench } from './core';
import { front } from './pick';
import type { ActSim, Goal, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.titan.ways[i].v;
/** Seconds until the fist is down; and so much longer than that he looks ahead, lest somebody slips away. */
const UP = 0.35, AHEAD = 0.15;
/** The Mountain King: so many make a crowd, a large one counts for all of them; so much more for each, and at most; how long armour stays cracked. */
const KING = { crowd: 4, each: 0.12, most: 1, cracked: 4 };
/** The shock waves: how far along the road, how fast, how wide (half), what is left of the blow. */
const WAVE = { far: 12, pace: 11, half: 1.6, mul: 0.75, stun: 0.3 };
interface Wave { path: number; s: number; dir: 1 | -1; left: number; dmg: number; ap: number; by: number; had: Set<number> }
/** up: the arm is in the air right now. */
const mem = memory(() => ({ up: false, waves: [] as Wave[] }));
/** Whoever has been shaken out of the earth does not dig again before this. */
const STAY = 3.5;
const large = (m: Mob): boolean => m.boss || m.elite || m.d.cost >= 8;

/** Everybody on the ground in this circle; those below it are brought up first. A list of its own. */
function shaken(w: World, x: TowerX, r: number): Mob[] { const t = x.t; for (const m of w.under(t.x, t.z, r)) { surface(w, m); m.ab = Math.max(m.ab, STAY); } return w.query(t.x, t.z, r, Q.yours).filter((m) => !w.isAir(m)); }

function strike(w: World, x: TowerX, b: Bench, k: number): void {
  const t = x.t, st = x.st, all = shaken(w, x, b.range), king = t.branch === 'a', n = all.length, V = way(1); t.shotT = w.time; w.emit({ e: 'tower', k: 'quake', id: t.id, x: t.x, z: t.z, x2: t.x, z2: t.z, r: b.range });
  const dmg = st.dmg * b.D * k * (king ? 1 + Math.min(KING.most, KING.each * n) : 1) * (b.way === 2 && n < V.n ? TOWERS.titan.ways[1].less?.few ?? 1 : 1);
  for (const m of all) { w.stun(m, st.stun, 'stun'); w.damage(m, dmg, 'blast', b.by, b.ap); if (king && !m.dead) { m.brittle = Math.max(m.brittleT > w.time ? m.brittle : 0, st.brittle); m.brittleT = Math.max(m.brittleT, w.time + KING.cracked); } }
  if (t.branch !== 'b') return; const F = front(w, x); if (!F) return; const had = new Set(all.map((m) => m.e.id)), P = w.paths[F.path];
  for (const dir of [1, -1] as const) { const left = dir > 0 ? Math.min(WAVE.far, P.length - F.s) : Math.min(WAVE.far, F.s - P.gate); if (left <= 0) continue; const q = P.at(F.s + dir * left); mem(x).waves.push({ path: F.path, s: F.s, dir, left, dmg: dmg * WAVE.mul, ap: b.ap, by: b.by, had }); w.emit({ e: 'tower', k: 'quake', id: t.id, x: F.x, z: F.z, x2: q.x, z2: q.z, r: WAVE.half }); }
}
/** The ground goes on shaking, also when he has been jammed in the meantime. */
function waves(w: World, x: TowerX): void {
  const L = mem(x).waves; if (!L.length) return; w.mute(() => { for (const v of L) { const P = w.paths[v.path], d = Math.min(v.left, WAVE.pace * TICK); v.left -= d; v.s += v.dir * d; const q = P.at(v.s); for (const m of [...w.query(q.x, q.z, WAVE.half, Q.yours)]) { if (w.isAir(m) || v.had.has(m.e.id)) continue; v.had.add(m.e.id); w.stun(m, WAVE.stun, 'stun'); w.damage(m, v.dmg, 'blast', v.by, v.ap); } } });
  if (L.some((v) => v.left <= 1e-6)) mem(x).waves = L.filter((v) => v.left > 1e-6);
}

/** The great blow: the same for everybody near the middle, and a little less further out. */
function rise(w: World, x: TowerX, b: Bench, g: Goal, share: number): void {
  const V = wakeOf('titan', x.t.branch).v, t = x.t; t.shotT = w.time; w.emit({ e: 'tower', k: 'quake', id: t.id, x: t.x, z: t.z, x2: t.x, z2: t.z, r: g.r });
  for (const m of shaken(w, x, g.r)) { const f = 1 - (1 - V.rim) * clamp((Math.sqrt(w.dist2(m, t.x, t.z)) - m.r) / g.r, 0, 1); w.stun(m, V.hold, 'stun'); w.damage(m, V.dmg * b.D * f * share, 'blast', b.by, V.through); if (!m.dead) putBack(w, m, V.back); }
}
const act: ActSim = {
  warn: 1,
  ready: (w, x, b) => { const t = x.t, r = b.range * wakeOf('titan', t.branch).v.wide; return w.spot(t.x, t.z, r, Q.towers).some((m) => !w.isAir(m)) ? { x: t.x, z: t.z, x2: t.x, z2: t.z, r } : null; },
  go: (w, x, b, g) => rise(w, x, b, g, 1),
  sig: (w, x, b, g) => { const V = wakeOf('titan', x.t.branch).v; w.emit({ e: 'wake', id: x.t.id, t: V.after, x: g.x, z: g.z, x2: g.x2, z2: g.z2, r: g.r }); w.after(V.after, () => w.mute(() => rise(w, x, b, g, V.half))); },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    waves(w, x); const t = x.t, st = x.st, M = mem(x), V = way(1), soon = b.way & 2 && x.cd <= st.period * (1 - V.gone); if (M.up || (x.cd > 0 && !soon)) { if (x.tick % 6 === 0) t.targetId = b.list().find((m) => !w.isAir(m))?.e.id ?? 0; return; }
    let n = 0, weight = 0, slips = false, one: Mob | null = null; for (const m of b.list()) { if (w.isAir(m)) continue; n++; weight += large(m) ? KING.crowd : 1; one ??= m; if (t.branch === 'a' && !slips && m.mode !== 'lamp' && m.block < 0) { const p = w.predict(m, UP + AHEAD); if ((p.x - t.x) ** 2 + (p.z - t.z) ** 2 > (b.range + m.r) ** 2) slips = true; } }
    t.targetId = one ? one.e.id : 0; if (!n || (x.cd > 0 && n < V.n) || (x.cd <= 0 && t.branch === 'a' && weight < KING.crowd && !slips)) return;
    M.up = true; x.cd = st.period;
    w.after(UP, () => { M.up = false; if (!w.towers.includes(x) || t.disabledT > 0) return; w.blow(x, (k) => w.mute(() => strike(w, x, b, k))); });
  },
  stuck: waves,
  fresh: (_w, x) => { const M = mem(x); M.up = false; M.waves = []; },
  act,
};
