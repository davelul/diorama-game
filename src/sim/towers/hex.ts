/**
 * The Hex Totem (towers.md 6.23): curses the strongest, so that it takes more from everybody and is poisoned, and turns small ones into toads for a while. What a toad can not do is in enemies.ts (Mob.toadT); its armour and its shield are put away here and given back. Awake, the Hour of the Toads.
 */
import { hasSig, TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { elCode } from '../types';
import { touch } from '../elements';
import { memory } from '../memory';
import { brittle } from '../states';
import { TOP_LEVEL } from '../types';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';
import { pick } from './pick';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.hex.ways[i].v;
/** Seconds a curse lasts; what a boss takes of it; with less than `late` left somebody counts as free again. look: seconds until it looks again when nobody was there. */
const CURSE = { t: 5, boss: 0.6, late: 1, look: 0.2 };
/** Word Gets Round: how often, and how long each time. Evil Eye: how far it goes on, and with how much more time; `most` seconds after it was laid it is over, however often it has gone on: where somebody falls all the time it would never end otherwise, and after a while everybody would have it. */
const ROUND = { beat: 0.5, t: 0.6 }, EYE = { r: 6, more: 2, most: 8 };
/** Nobody is a toad again before so many seconds have passed. */
const AGAIN = 4;
const WILD = elCode('wild');

interface Curse { m: Mob; k: number; dps: number; until: number; /** when it was laid */ from: number }
interface Toad { m: Mob; deal: World['deal'] }
/** A totem: whom it has cursed, whom it has turned, when the neighbours hear of it again, and the coins of this wave. */
const mem = memory(() => ({ on: [] as Curse[], toads: [] as Toad[], beat: 0, coins: 0 }));
/** A monster: until when it is cursed, by whichever totem. Who has made a toad of it, and what it had on before. */
const spell = memory(() => ({ until: -1, toad: false, by: 0, armour: 0, shield: 0 }));

const cursed = (w: World, m: Mob): boolean => spell(m).until > w.time + CURSE.late;
const strong = (w: World, m: Mob): number => (m.boss ? 1e7 : 0) + m.e.hp + m.e.shield - (cursed(w, m) ? 1e9 : 0);
function curse(w: World, x: TowerX, m: Mob, k: number, dps: number, t: number, from = w.time): void {
  const S = spell(m); S.until = Math.max(S.until, w.time + t); brittle(w, m, k * (m.boss ? CURSE.boss : 1), t); if (dps > 0) w.poison(m, dps, t, 100 + x.t.id); touch(w, m, 100 + x.t.id);
  const L = mem(x).on, q = L.find((c) => c.m === m); if (q) { q.k = Math.max(q.k, k); q.dps = Math.max(q.dps, dps); q.until = Math.max(q.until, w.time + t); q.from = Math.max(q.from, from); } else L.push({ m, k, dps, until: w.time + t, from });
}
/** Hops about for so long. Somebody who is one already stays one for longer, if it is longer. */
export function toad(w: World, x: TowerX, m: Mob, t: number): void {
  const S = spell(m), until = w.time + t; S.by = x.t.id; if (until > m.toadT) { m.toadT = until; m.toadAgain = until + AGAIN; } if (!S.toad) { S.toad = true; S.armour = m.armour; S.shield = m.e.shield; m.armour = 0; m.e.shield = 0; w.with({ el: 0, great: null, jump: null }, () => w.after(t, () => back(w, m))); }
  touch(w, m, 100 + x.t.id); w.emit({ e: 'tower', k: 'toad', id: x.t.id, x: m.e.x, z: m.e.z, x2: m.e.x, z2: m.e.z, r: m.r }); const L = mem(x).toads; if (!L.some((q) => q.m === m)) L.push({ m, deal: w.deal });
}
/** Itself again, with everything it had on. */
function back(w: World, m: Mob): void { const S = spell(m); if (m.toadT > w.time + 1e-6) { w.after(m.toadT - w.time, () => back(w, m)); return; } S.toad = false; m.armour = S.armour; if (!m.dead) m.e.shield = Math.max(m.e.shield, S.shield); }

/** What goes on whether the totem is stuck or not: who of them has fallen, and who stands beside the cursed. */
function tend(w: World, x: TowerX): void {
  const M = mem(x), t0 = w.time, ways = wayOf(x.t.craft), by = 100 + x.t.id;
  if (M.toads.length) { let n = 0; const burst = x.t.level >= TOP_LEVEL && hasSig(x.t.craft), fallen: Toad[] = []; for (const q of M.toads) { if (q.m.dead) { if (q.m.e.hp <= 0 && spell(q.m).by === x.t.id) fallen.push(q); } else if (q.m.toadT > t0) M.toads[n++] = q; } M.toads.length = n;
    for (const q of fallen) {
      const e = q.m.e; if (ways & 2 && M.coins < way(1).n && w.extraLeft > 0) { M.coins++; w.extra(1, e.x, e.z); } if (!burst) continue;
      const V = wakeOf('hex', x.t.branch).v, dmg = Math.min(V.most, e.maxHp * V.share); w.with({ ...q.deal, el: WILD }, () => w.mute(() => { for (const o of [...w.query(e.x, e.z, V.r, Q.towers)]) w.damage(o, dmg, 'curse', by, 0); }));
    } }
  if (M.on.length) { let n = 0; const gone: Curse[] = []; for (const c of M.on) { if (c.m.dead) { if (c.m.e.hp <= 0 && c.until > t0) gone.push(c); } else if (c.until > t0) M.on[n++] = c; } M.on.length = n;
    if (x.t.branch === 'b') for (const c of gone) { let b: Mob | null = null, bs = -1e12; for (const o of w.query(c.m.e.x, c.m.e.z, EYE.r, Q.towers)) { const s = strong(w, o); if (s > bs) { bs = s; b = o; } } if (b) curse(w, x, b, c.k, c.dps, Math.min(c.until + EYE.more, c.from + EYE.most) - t0, c.from); }
    if (ways & 1 && (M.beat -= TICK) <= 0) { M.beat = ROUND.beat; const V = way(0); for (const c of M.on) for (const o of w.query(c.m.e.x, c.m.e.z, V.near, Q.towers)) {
      if (o === c.m || spell(o).until > t0) continue; const k = c.k * V.half * (o.boss ? CURSE.boss : 1); if (!(o.brittleT > t0 && o.brittle > k)) brittle(w, o, k, ROUND.t); if (c.dps > 0) w.poison(o, c.dps * V.half, ROUND.t, by);
    } } }
}
const act: ActSim = {
  warn: 0.7,
  ready: (w, x, b) => { const V = wakeOf('hex', x.t.branch).v, r = b.range * V.far; return w.spot(x.t.x, x.t.z, r, Q.towers).length >= V.few ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r } : null; },
  go: (w, x, b, g) => {
    const V = wakeOf('hex', x.t.branch).v; x.t.shotT = w.time;
    for (const m of [...w.query(x.t.x, x.t.z, g.r, Q.yours)]) { if (m.d.cost < V.under && !m.elite && !m.boss) { toad(w, x, m, V.toad); brittle(w, m, V.more, V.toad); } else { curse(w, x, m, V.curse, 0, V.t); w.damage(m, V.dmg * b.D, 'curse', b.by, b.ap); } }
  },
};
/** The dearest of the small ones it sees: never a Crowned, never a boss, never one it has cursed, and nobody who has just been one. */
function small(w: World, x: TowerX, b: Bench, n: number, but: Mob | null): Mob[] {
  const t0 = w.time, cap = x.st.cap; return b.list().filter((m) => m !== but && !m.dead && m.d.cost <= cap && !m.elite && !m.boss && m.toadT <= t0 && m.toadAgain <= t0 && spell(m).until <= t0).sort((p, q) => q.d.cost - p.d.cost || w.remaining(p) - w.remaining(q) || p.e.id - q.e.id).slice(0, n);
}
export const sim: TowerSim = {
  step: (w, x, b) => {
    tend(w, x); if (x.cd > 0) return; const t = x.t, st = x.st, list = b.list(); if (!list.length) { x.cd = CURSE.look; return; }
    const m = pick(w, x, list, (o) => strong(w, o)); if (!m) { x.cd = CURSE.look; return; } x.cd = st.period; t.shotT = w.time; t.targetId = m.e.id; t.aim = Math.atan2(m.e.x - t.x, m.e.z - t.z);
    w.blow(x, (k) => { curse(w, x, m, st.brittle, st.dps * b.on(m) * k, CURSE.t); for (const o of small(w, x, b, st.count, m)) toad(w, x, o, st.stun); });
  },
  stuck: tend,
  calm: (_w, x) => { mem(x).coins = 0; },
  act,
};
