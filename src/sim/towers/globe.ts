/**
 * The Frost Spire (towers.md 6.4): cold for everybody in range, seen or not. With one branch it comes in a blow now and then and freezes them, with the other it makes them brittle. Awake, midwinter.
 * The field hurts as `dot`, so it says for itself whom it marks: everybody it touches, and that is what makes it half of any reaction.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { touch } from '../elements';
import { memory } from '../memory';
import { STATE } from '../states';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import { pulse } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.globe.ways[i].v;
/** Steps between two bites of the cold; how long it stays on somebody who has left it. */
const BEAT = 6, STAYS = 0.3;
/** Whom midwinter has caught, for as long as they are in the ice; and what Temper adds to the half second of cold that falls now. */
const mem = memory(() => ({ ice: [] as Mob[], k: 1 }));
/** On a monster: until when it is cold, and by which spire (Lingering Cold). For Black Ice, as a spire last saw it: how far it was still to be knocked; how far its last cast had put it back, until when it was tired of that, and whether that cast goes the whole way. */
const cold = memory(() => ({ by: 0, until: -1, tick: -9, kb: 0, moved: 0, tired: -1, whole: true }));
/** putBack() counts in Mob.moved how far one cast has taken somebody and begins at nothing with the next, so two pushes of the same length would look like one. A spire that has looked leaves the count this far below nothing: if it is still there, the same cast is going on, and if not, it was another one. */
const BELOW = 1000;
const large = (m: Mob): boolean => m.boss || m.elite || m.d.cost >= 8;

function chill(w: World, m: Mob, slow: number, brittle: number): void { const t = w.time; m.aura = Math.min(m.aura, slow); m.coldT = t + STAYS; if (brittle > 0) { m.brittle = Math.max(m.brittleT > t ? m.brittle : 0, brittle); m.brittleT = Math.max(m.brittleT, t + STAYS); } }
/** Black Ice. Whoever pushes says so in Mob.kb, and putBack() in Mob.moved: what has come on top since the last step grows by this share, whoever it was. Of several spires only the first one looks. */
function slippery(w: World, m: Mob, k: number): void {
  const C = cold(m), n = w.state.tick, t = w.time; if (C.tick === n) return; const on = C.tick === n - 1;
  const left = C.kb > 0 ? C.kb - Math.min(C.kb, Math.max(3, C.kb * 7) * TICK) : 0, knocked = m.kb - (left < 0.02 ? 0 : left); let put = m.moved;
  if (put >= 0) { C.moved = put; C.whole = C.tired <= t; }
  else { put += BELOW - C.moved; C.moved += put; if (C.whole && C.moved > STATE.far && m.movedT <= t) m.movedT = t + STATE.tired; }   // what putBack() would have seen for itself
  if (on) { const more = (knocked > 0.01 ? knocked : 0) + (put > 0.01 ? put : 0); if (more > 0) m.kb = Math.min(8, m.kb + more * k); }
  m.moved = C.moved - BELOW; C.tick = n; C.kb = m.kb; C.tired = m.movedT;
}

const act: ActSim = {
  warn: 0.5,
  ready: (w, x, b) => { const V = wakeOf('globe', x.t.branch).v, r = b.range * V.far, l = w.spot(x.t.x, x.t.z, r, Q.towers); return l.length >= V.few || l.some(large) ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r } : null; },
  go: (w, x, b, g) => {
    const V = wakeOf('globe', x.t.branch).v, all = [...w.query(g.x, g.z, g.r, Q.towers)]; x.t.shotT = w.time; w.addZone('frost', g.x, g.z, g.r, V.freeze + V.lasts, b.by);
    for (const m of all) { w.stun(m, V.freeze, 'freeze'); w.slow(m, V.slow, V.freeze + V.lasts); w.damage(m, V.dmg * b.D, 'frost', b.by, V.through); } mem(x).ice = all;
  },
  // whoever falls in the ice bursts, those of the blow itself too; the splinters may make others burst. It looks for itself: they stand further off than its range
  sig: (w, x, b) => {
    const V = wakeOf('globe', x.t.branch).v, step = 3 * TICK, end = w.time + V.freeze; let ice = mem(x).ice.filter((m) => !m.boss); mem(x).ice = [];
    const look = (): void => {
      const fell = ice.filter((m) => m.dead && m.freezeT > w.time - step); ice = ice.filter((m) => !m.dead);
      w.mute(() => { for (const f of fell) { const e = f.e; w.emit({ e: 'pulse', tower: x.t.id, type: 'globe', x: e.x, z: e.z, r: V.r }); for (const m of [...w.query(e.x, e.z, V.r, Q.yours)]) w.damage(m, Math.min(V.most, e.maxHp * V.share), 'frost', b.by); } });
      if (ice.length && w.time < end) w.after(step, look);
    }; look();
  },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, st = x.st, t0 = w.time, { range, D, by } = b, list = b.list(), ice = b.way & 1 ? way(0).p / 100 : 0, stay = b.way & 2 ? way(1).t : 0;
    const field = w.query(t.x, t.z, range, Q.yours); for (const m of field) { chill(w, m, st.slow, st.brittle); if (stay) { const C = cold(m); C.by = t.id; C.until = t0 + stay; } if (ice) slippery(w, m, ice); }
    if (stay) for (const m of w.mobs) { const C = cold(m); if (C.until > t0 && C.until < t0 + stay - 1e-6 && C.by === t.id && !m.dead) { chill(w, m, st.slow, st.brittle); if (ice) slippery(w, m, ice); } }
    const M = mem(x); if (x.tick % 15 === 0 && field.length && t.branch !== 'a') w.blow(x, (k) => { M.k = k; });   // half a second of cold is one blow; with a blizzard only that is
    if (x.tick % BEAT === 0 && field.length) w.mute(() => { for (const m of [...field]) { touch(w, m, by); w.damage(m, st.dps * D * TICK * BEAT * x.rate * M.k, 'frost', by, b.ap, false, true); } });
    t.targetId = list.length ? list[0].e.id : 0; if (x.cd > 0 || !list.some((m) => !m.dead)) return;
    if (t.branch !== 'a') { x.cd = 2.4; pulse(w, x, range); return; }   // a breath for the eye
    x.cd = st.period; pulse(w, x, range); w.addZone('frost', t.x, t.z, range, 0.9, by); w.blow(x, (k) => w.mute(() => { for (const m of [...w.query(t.x, t.z, range, Q.yours)]) { w.stun(m, st.stun, 'freeze'); w.damage(m, st.dmg * D * k, 'frost', by, b.ap); } }));
  },
  fresh: (_w, x) => { const M = mem(x); M.ice = []; M.k = 1; },
  act,
};
