/**
 * The Portal Arch (towers.md 6.20): stands across a road and sends whoever walks through it back along it, as long as it has charges. Awake, Glutton: a whole queue at once.
 * Nobody goes through the same arch twice (Mob.arch), nobody through the act of any arch twice in a wave, and it counts as being put back by more than four units: no arrangement of arches, shrines and abilities can hold a wave for ever.
 */
import { hasSig, TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { touch } from '../elements';
import { memory } from '../memory';
import { putBack, STATE } from '../states';
import { TOP_LEVEL } from '../types';
import { TICK, type Mob, type TowerX, type World } from '../world';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.portal.ways[i].v;
/** How near its line one has to come, and how near the mouth of the gate one is let out at most. What they cost in charges; from which weight on one is large. A boss is never sent, only pushed so far. least: for less than this nobody is sent. */
const ARCH = { near: 0.7, mouth: 5, one: 1, crowned: 2, large: 3, boss: 2, bossBack: 2, weighs: 8, least: 1 };
/** An arch: whether it has looked since it stands there, and the coins of this wave. */
const mem = memory(() => ({ seen: false, coins: 0 }));
/** A monster: the arches that have sent it by a charge, and by one more; the wave in which it has been through the act of one. */
const sent = memory(() => ({ once: 0, twice: 0, wave: -1 }));

/** Each road plot has a bit of its own. */
function bitOf(w: World, x: TowerX): number { let n = 0; for (let i = 0; i < x.t.plot; i++) if (w.def.plots[i].kind === 'path') n++; return 1 << (n % 31); }
/** On its own feet on this road, on the way to the Hearth, and not a thief on the way home. */
const walks = (w: World, m: Mob, path: number): boolean => m.path === w.paths[path] && m.mode === 'road' && !m.dead && !w.safe(m) && m.burrow <= 0 && m.turn <= 0 && m.liftT <= w.time && !w.isAir(m);
/** In a flash: there instead of here, in the same lane. What it was doing it does no longer. */
function move(w: World, x: TowerX, m: Mob, s: number): void {
  const e = m.e, x1 = e.x, z1 = e.z, p = m.path.at(s, e.lane); m.held = null; m.block = -1; m.kb = 0; m.roll = 0; if (e.act === 'chew') e.act = ''; e.s = s; e.x = e.px = p.x; e.z = e.pz = p.z; e.dir = Math.atan2(p.tx, p.tz); m.movedT = w.time + STATE.tired;
  w.emit({ e: 'tower', k: 'port', id: e.id, x: x1, z: z1, x2: e.x, z2: e.z, r: m.r }); x.t.targetId = e.id; x.t.shotT = w.time; const V = way(1), M = mem(x); if (wayOf(x.t.craft) & 2 && M.coins < V.n && w.extraLeft > 0) { M.coins++; w.extra(1, x1, z1); }
}
/** Somebody stands in it. True if it has done something. */
function through(w: World, x: TowerX, b: Bench, m: Mob, bit: number): boolean {
  const st = x.st, S = sent(m), again = (m.arch & bit) !== 0; if (again && !(x.t.level >= TOP_LEVEL && hasSig(x.t.craft) && S.once & bit && !(S.twice & bit))) return false;
  const price = m.boss ? ARCH.boss : m.d.cost >= ARCH.weighs ? ARCH.large : m.elite ? ARCH.crowned : ARCH.one; if (x.store + 1e-6 < price) return false;
  if (m.boss) { x.store -= price; m.arch |= bit; S.once |= bit; x.t.shotT = w.time; w.blow(x, (k) => { if (st.dmg > 0) w.damage(m, st.dmg * b.on(m) * k, 'frost', b.by, b.ap); else touch(w, m, b.by); }); if (!m.dead) putBack(w, m, ARCH.bossBack, { boss: 1 }); return true; }
  const back = st.push * (again ? wakeOf('portal', x.t.branch).v.half : 1) * (m.movedT > w.time ? STATE.share : 1), s = Math.max(m.path.gate + ARCH.mouth, m.e.s - back); if (m.e.s - s < ARCH.least) return false;
  x.store -= price; m.arch |= bit; if (again) S.twice |= bit; else S.once |= bit;
  w.blow(x, (k) => { if (st.dmg > 0) w.damage(m, st.dmg * b.on(m) * k, 'frost', b.by, b.ap); else touch(w, m, b.by); }); if (m.dead) return true;
  move(w, x, m, s); if (st.stun > 0) w.stun(m, st.stun, 'freeze'); if (b.way & 1) w.slow(m, way(0).pace, way(0).t); return true;
}
/** Those on its own road whom the act can take, the nearest first. */
function queue(w: World, x: TowerX): Mob[] {
  const V = wakeOf('portal', x.t.branch).v, bit = bitOf(w, x), out: { m: Mob; d: number }[] = []; for (const k of x.blocks) for (const m of w.mobs) { if (!walks(w, m, k.path) || m.boss || m.arch & bit || sent(m).wave === w.state.wave) continue; const d = Math.abs(m.e.s - k.s); if (d <= V.near && m.e.s > m.path.gate + V.last + ARCH.least) out.push({ m, d }); }
  return out.sort((a, c) => a.d - c.d || a.m.e.id - c.m.e.id).slice(0, V.most).map((q) => q.m);
}
const act: ActSim = {
  warn: 0.5,
  ready: (w, x) => { const V = wakeOf('portal', x.t.branch).v; return queue(w, x).length >= V.few ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r: V.near } : null; },
  go: (w, x, b) => {
    const V = wakeOf('portal', x.t.branch).v, bit = bitOf(w, x), L = queue(w, x); L.forEach((m, i) => {
      if (m.dead) return; m.arch |= bit; sent(m).wave = w.state.wave; w.damage(m, V.dmg * b.D, x.t.branch === 'b' ? 'frost' : 'beam', b.by, V.through); if (m.dead) return;
      move(w, x, m, m.path.gate + V.out + ((V.last - V.out) * i) / Math.max(1, V.most - 1)); w.slow(m, V.pace, V.t);
    });
  },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    const st = x.st, M = mem(x), t = x.t; if (!M.seen) { M.seen = true; x.store = x.store > 0 ? Math.min(1, x.store) * st.count : st.count; }   // a new one is full; after a change of host the share has come along
    x.store = Math.min(st.count, x.store + (TICK * x.rate) / st.period);
    if (x.store + 1e-6 >= ARCH.one) { const bit = bitOf(w, x); for (const k of x.blocks) for (const m of w.mobs) if (Math.abs(m.e.s - k.s) <= ARCH.near && walks(w, m, k.path) && through(w, x, b, m, bit) && x.store + 1e-6 < ARCH.one) break; }
    t.ramp = x.store / st.count;
  },
  stuck: (_w, x) => { x.t.ramp = x.store / x.st.count / 0.96; },
  fresh: (_w, x) => { mem(x).seen = false; x.store = 0; },
  calm: (_w, x) => { mem(x).coins = 0; },
  act,
};
