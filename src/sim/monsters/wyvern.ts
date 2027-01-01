/** The Wyvern: shrugs off small hits up there, and comes down for soldiers and walls. Down there everybody reaches it, and its scales are half as hard (World.damage). */
import { memory } from '../memory';
import { hurtSoldier } from '../soldiers';
import { isFree } from '../states';
import { damageBarricade } from '../towers/core';
import { TICK, type Mob, type World } from '../world';
import type { MonsterSim } from './index';

/** see: how far it looks for prey; warn: seconds it hangs there first; pace: how much faster it dives, and at most how many seconds; r: how far it strikes (crowned ones further); men, wall: what it does there, by the bite of the wave; low: seconds it stays down; first: seconds before its first one; cd: between two; again: how soon it looks once more */
export const SWOOP = { see: 9, warn: 0.8, pace: 2.6, most: 0.9, r: 1.6, crowned: 2.1, men: 30, wall: 60, low: 1.6, first: 4, cd: [8, 11], again: 0.5 } as const;
/** phase: 0 on its way, 1 hanging, 2 diving, 3 down. v: how fast this dive goes */
const mem = memory(() => ({ v: 0 }));
const spot = { x: 0, z: 0 };

/** The nearest soldier, and only if there is none the nearest wall. */
function prey(w: World, m: Mob): boolean {
  const e = m.e; let bd = SWOOP.see ** 2, got = false;
  for (const { s, run } of w.soldiers) { if (s.hp <= 0 || run || s.kind === 'stag' || s.kind === 'copy') continue; const d = (s.x - e.x) ** 2 + (s.z - e.z) ** 2; if (d < bd) { bd = d; spot.x = s.x; spot.z = s.z; got = true; } }
  if (!got) for (const { t } of w.towers) { if (t.type !== 'pins' || t.hp <= 0) continue; const d = (t.x - e.x) ** 2 + (t.z - e.z) ** 2; if (d < bd) { bd = d; spot.x = t.x; spot.z = t.z; got = true; } }
  return got;
}
/** Back to where it was going, and some peace first. */
function leave(w: World, m: Mob): void { m.phase = 0; m.plan = null; if (m.mode === 'raid') m.mode = 'return'; if (m.e.act === 'dive' || m.e.act === 'windup') m.e.act = ''; m.ab = w.rng.range(SWOOP.cd[0], SWOOP.cd[1]); }
function strike(w: World, m: Mob): void {
  const { x, z } = m.e, r = m.elite ? SWOOP.crowned : SWOOP.r;
  for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && (s.x - x) ** 2 + (s.z - z) ** 2 < r * r) hurtSoldier(w, s, SWOOP.men * w.biteMul, m);
  for (const b of [...w.towers]) if (b.t.type === 'pins' && (b.t.x - x) ** 2 + (b.t.z - z) ** 2 < r * r) damageBarricade(w, b, SWOOP.wall * w.biteMul, m);
}
export const sim: MonsterSim = {
  born(_w, m) { m.ab = SWOOP.first; },
  step(w, m) {
    const t = w.time; if (m.inside) return; if (m.phase === 0) { if (m.ab > 0) m.ab -= TICK; return; }
    // stunned, or carried off: what it had announced is off. Once it is down, nothing changes that
    if (!m.plan || (m.phase < 3 ? m.stunT > t || m.freezeT > t || m.sleepT > t || m.toadT > t || m.e.held > 1 || (m.phase === 2 && m.mode !== 'raid') : m.mode !== 'raid')) { leave(w, m); return; } m.timer -= TICK;
  },
  think(w, m, speed) {
    const e = m.e;
    if (m.phase === 0) {
      if (m.ab > 0 || m.mode !== 'road' || m.confT > w.time || !isFree(m)) return speed; if (!prey(w, m)) { m.ab = SWOOP.again; return speed; }
      const d = Math.hypot(spot.x - e.x, spot.z - e.z), v = Math.max(m.base * SWOOP.pace, d / SWOOP.most); mem(m).v = v; m.phase = 1; m.timer = SWOOP.warn; m.plan = { s: e.s, road: -1, rs: 0, x: spot.x, z: spot.z }; w.act(m, 'windup', SWOOP.warn);
      w.emit({ e: 'tell', id: e.id, x: spot.x, z: spot.z, r: m.elite ? SWOOP.crowned : SWOOP.r, dir: 0, len: 0, dur: SWOOP.warn + Math.max(d / v, 0.35), towers: [] }); return 0;
    }
    if (m.phase === 1) { if (m.timer > 0) return 0; m.phase = 2; m.mode = 'raid'; m.timer = 2; w.act(m, 'dive', SWOOP.most + SWOOP.low); return mem(m).v; }
    if (m.phase === 2) {
      const P = m.plan!; if ((P.x - e.x) ** 2 + (P.z - e.z) ** 2 < 0.04 && !w.isAir(m)) { m.phase = 3; m.timer = SWOOP.low; e.actD = w.time - e.actT + SWOOP.low; strike(w, m); return 0; }
      if (m.timer <= 0) { leave(w, m); return speed; } return mem(m).v;
    }
    if (m.timer <= 0) { leave(w, m); return speed; } return 0;
  },
};
