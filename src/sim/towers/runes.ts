/**
 * The Rune Stones (towers.md 6.16): write runes on the road, in the calm too, and they lie there until somebody on the ground steps on one. With one branch there are more of them and they stun, with the other two great ones that wait for somebody worth it. Awake, the Long Sentence.
 * The runes are zones (ZoneKind rune, p 1 = a great one) and go off by themselves, also while the stones are stuck; what they hit with is what the stones have at that moment.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { clamp } from '@/core/math';
import { memory } from '../memory';
import { Q, type Mob, type TowerX, type World, type ZoneX } from '../world';
import type { ZoneSim } from '../zones';
import { benchOf, type Bench } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.runes.ways[i].v;
/** Where one may lie: each so many units of road, so far from the mouth of the gate and from the Hearth; so many times its radius from the next one of the same stones, and so far from those of others. live: seconds before it can go off. most: of all stones on the island together; those that have stood longest wait. ever: it lies until somebody comes. */
const LAY = { each: 1.1, gate: 6, hearth: 2, own: 1.2, others: 1.6, live: 0.8, most: 18, ever: 1e5 };
/** How near one has to step; a great one is larger, and asks for one who weighs so much or for so many. */
const STEP = { r: 0.9, great: 1.6, large: 8, many: 5 };
interface Spot { x: number; z: number; /** how far from the Hearth, along the road */ left: number }
/** Some stones: their runes, the points they may choose among and for which range that holds, whether they have looked since they stand there; where the sentence of the act is written. */
const mem = memory(() => ({ on: [] as ZoneX[], spots: [] as Spot[], range: -1, seen: false, line: [] as Spot[] }));
/** A rune of some stones that waits. The ones of the act do not: they are only there to be seen. */
const lies = memory(() => ({ of: null as TowerX | null }));

/** Every point on a road that they reach. */
function spots(w: World, x: TowerX, range: number): Spot[] {
  const M = mem(x); if (Math.abs(M.range - range) < 0.01) return M.spots; M.range = range; M.spots = [];
  for (const p of w.paths) for (let s = p.gate + LAY.gate; s <= p.length - LAY.hearth; s += LAY.each) { const q = p.at(s); if ((q.x - x.t.x) ** 2 + (q.z - x.t.z) ** 2 <= range * range) M.spots.push({ x: q.x, z: q.z, left: p.length - s }); } return M.spots;
}
const isRune = (z: ZoneX): boolean => z.z.kind === 'rune' && lies(z).of !== null && z.z.t < z.z.dur;
/** How many of them these stones may have lying: what the younger ones may have comes off the top first. */
function share(w: World, x: TowerX): number { let n = LAY.most; for (const o of w.towers) if (o.t.type === 'runes' && o.t.id > x.t.id) n -= o.st.cap; return clamp(n, 0, x.st.cap); }
function lay(w: World, x: TowerX, range: number, ways: number): boolean {
  const M = mem(x), r = x.st.radius, all: ZoneX[] = w.zones.filter(isRune); if (all.length >= LAY.most) return false; const ok = spots(w, x, range).filter((q) => all.every((z) => (q.x - z.z.x) ** 2 + (q.z - z.z.z) ** 2 >= (lies(z).of === x ? LAY.own * r : LAY.others) ** 2)); if (!ok.length) return false;
  let at = ok[0]; if (ways & 2) { for (const q of ok) if (q.left > at.left) at = q; } else at = ok[Math.floor(w.rng.next() * ok.length)];   // by lot, and the lot travels with the host
  const z = w.addZone('rune', at.x, at.z, r, LAY.ever, 100 + x.t.id, { src: 'spark' }); z.z.p = x.t.branch === 'b' ? 1 : 0; lies(z).of = x; M.on.push(z); return true;
}
/** Somebody has stepped on it, or a great one has found what it waits for. */
function trodden(w: World, z: ZoneX, r: number): boolean {
  const great = z.z.p === 1; let there = false, large = false; for (const m of w.query(z.z.x, z.z.z, great ? STEP.great : STEP.r, Q.zones)) { if (w.isAir(m)) continue; there = true; if (m.boss || m.elite || m.d.cost >= STEP.large) large = true; } if (!there || !great || large) return there;
  let n = 0; for (const m of w.query(z.z.x, z.z.z, r, Q.zones)) if (!w.isAir(m)) n++; return n >= STEP.many;
}
const rune: ZoneSim = { step: (w, z) => {
  const x = lies(z).of; if (!x || z.z.t < LAY.live || !trodden(w, z, x.st.radius)) return; const b = benchOf(w, x), st = x.st, old = b.way & 1 && z.z.t >= way(0).t ? 1 + way(0).p / 100 : 1; z.z.dur = 0; x.t.shotT = w.time;
  w.blow(x, (k) => w.blast(z.z.x, z.z.z, st.radius, st.dmg * b.D * k * old, 'spark', b.by, { ap: b.ap, stun: st.stun, ground: true, flat: true }));
} };

/** The stretch with most of them on it, as they will stand in the middle of the reading. */
function fullest(w: World, x: TowerX, b: Bench): Spot[] {
  const V = wakeOf('runes', x.t.branch).v, r2 = (b.range * V.far) ** 2, t = x.t, when = V.wait + (V.runes * V.apart) / 2; let best = 0, out: Spot[] = [];
  for (const p of w.paths) {
    const at: number[] = []; for (const m of w.mobs) if (m.path === p && m.mode === 'road' && !m.dead && !w.safe(m) && m.burrow <= 0 && !w.isAir(m) && w.dist2(m, t.x, t.z) < r2) at.push(Math.min(p.length, m.e.s + m.e.speed * when)); if (at.length <= best) continue; at.sort((a, c) => a - c);
    for (let i = 0, j = 0; i < at.length; i++) { while (j < at.length && at[j] <= at[i] + V.road) j++; if (j - i <= best) continue; best = j - i; const slack = (V.road - (at[j - 1] - at[i])) / 2, from = clamp(at[i] - slack, p.gate, Math.max(p.gate, p.length - V.road)); out = []; for (let k = 0; k < V.runes; k++) { const s = Math.min(p.length, from + (k * V.road) / (V.runes - 1)), q = p.at(s); out.push({ x: q.x, z: q.z, left: p.length - s }); } }
  } return out;
}
const act: ActSim = {
  warn: 0.6,
  ready: (w, x, b) => {
    const M = mem(x), V = wakeOf('runes', x.t.branch).v; M.line = fullest(w, x, b); const n = M.line.length; if (!n) return null;
    // they are written one after the other, so that one sees the sentence before it is read
    M.line.forEach((q, i) => { w.addZone('rune', q.x, q.z, V.r, V.wait + i * V.apart, b.by, { src: 'spark' }); }); return { x: M.line[0].x, z: M.line[0].z, x2: M.line[n - 1].x, z2: M.line[n - 1].z, r: V.r };
  },
  go: (w, x, b) => { const V = wakeOf('runes', x.t.branch).v, D = b.D; x.t.shotT = w.time; mem(x).line.forEach((q, i) => w.after(i * V.apart, () => w.mute(() => w.blast(q.x, q.z, V.r, V.dmg * D, 'spark', b.by, { ap: V.through, ground: true, flat: true })))); },
  /** Lightning stays on the ground where each of them was. The zone is for the eye; the beats are here, in the same purse as everything else the sentence sets off. */
  sig: (w, x, b) => {
    const V = wakeOf('runes', x.t.branch).v, D = b.D; mem(x).line.forEach((q, i) => w.after(i * V.apart, () => {
      w.addZone('static', q.x, q.z, V.wide, V.lasts, b.by, { src: 'spark' }); for (let t = BEAT; t <= V.lasts + 1e-6; t += BEAT) w.after(t, () => w.mute(() => { for (const m of [...w.query(q.x, q.z, V.wide, Q.yours)] as Mob[]) if (!w.isAir(m)) w.damage(m, V.spark * D, 'spark', b.by, V.through); }));
    }));
  },
};
/** Seconds between two sparks of what is left behind. */
const BEAT = 0.5;
export const sim: TowerSim = {
  step: (w, x, b) => {
    const M = mem(x), t = x.t; M.on = M.on.filter((z) => z.z.t < z.z.dur);
    if (!M.seen) { M.seen = true; for (let n = Math.round(x.store); n > M.on.length;) if (!lay(w, x, b.range, b.way)) break; }   // a new host: as many lie there as before
    if (M.on.length >= share(w, x)) x.cd = Math.max(x.cd, x.st.period); else if (x.cd <= 0) { x.cd = lay(w, x, b.range, b.way) ? x.st.period : 0.5; } x.store = t.ramp = M.on.length;
  },
  stuck: (_w, x) => { const M = mem(x); M.on = M.on.filter((z) => z.z.t < z.z.dur); x.store = M.on.length; x.t.ramp = x.store / 0.96; },
  /** Raised: what lies there grows with the stones. Only a great rune is another thing altogether. */
  fresh: (_w, x) => { const M = mem(x), great = x.t.branch === 'b' ? 1 : 0; M.range = -1; for (const z of M.on) if (z.z.p === great) z.z.r = x.st.radius; else z.z.dur = 0; M.on = M.on.filter((z) => z.z.t < z.z.dur); },
  gone: (_w, x) => { for (const z of mem(x).on) z.z.dur = 0; },
  act, zones: { rune },
};
