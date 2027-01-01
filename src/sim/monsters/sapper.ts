/** The Powder Goblin: runs at walls, soldiers and the Hearth with a lit keg. Felled before it gets there, the bang hits its own. */
import { elementOf } from '@/content/towers';
import { weaponEl } from '../heroes/core';
import { hurtLamp } from '../lamp';
import { memory } from '../memory';
import { hurtSoldier } from '../soldiers';
import { damageBarricade } from '../towers/core';
import { elCode } from '../types';
import { TICK, type Mob, type World } from '../world';
import type { MonsterSim } from './index';

/** touch: how near is near enough; warn: seconds the fuse burns; away: thrown this far back from where it lit the match, the match is out; r: how far it reaches; wall, men: what walls and soldiers take, by the bite of the wave; dead: seconds until it goes off after it has been felled; dmg: what other monsters take, by their health; hot: set off by fire; pass: it pushes past the queue at no less than this pace; crowned: two kegs */
export const FUSE = { touch: 1.2, warn: 0.9, away: 0.6, r: 2.2, wall: 150, men: 60, dead: 0.25, dmg: 42, ap: 8, hot: 1.3, pass: 0.8, crowned: { r: 2.9, dmg: 2, wall: 300 } } as const;
const NONE = { el: 0, great: null, jump: null };
/** a keg goes off once; how far along its road it lit the match (the crowd may shuffle it sideways), at which wall, or whether at the Hearth */
const mem = memory(() => ({ spent: false, wall: -1, hearth: false, s: 0 }));
const reach = (m: Mob): number => (m.elite ? FUSE.crowned.r : FUSE.r);

/** What it has run up against: a wall ahead, a soldier, the Hearth. */
function touching(w: World, m: Mob): number[] | null {
  const e = m.e; if (m.mode === 'lamp') return [];
  for (const b of w.towers) if (b.t.type === 'pins') for (const k of b.blocks) if (k.path === e.path && k.s > e.s && k.s - 0.55 - e.s <= FUSE.touch) return [b.t.id];
  for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && s.kind !== 'copy' && (s.x - e.x) ** 2 + (s.z - e.z) ** 2 <= FUSE.touch ** 2) return [];
  return null;
}
/** Everybody on the ground around it, whoever set it off. */
function bang(w: World, m: Mob, x: number, z: number, by: number, hot: boolean): void {
  const k = hot ? FUSE.hot : 1, r = reach(m) * k; w.emit({ e: 'bang', x, z, r, by, ok: true });
  w.with(NONE, () => w.from(x, z, () => { const was = w.killer; w.killer = 'keg'; w.blast(x, z, r, FUSE.dmg * m.hpMul * k * (m.elite ? FUSE.crowned.dmg : 1), 'keg', by, { ap: FUSE.ap, ground: true }); w.killer = was; }));
}
/** It has got where it wanted. */
function arrive(w: World, m: Mob): void {
  const e = m.e, { x, z } = e, r = reach(m), hot = m.burnT > w.time, M = mem(m); M.spent = true;
  if (M.hearth) { m.dead = true; w.state.stats.lampBy[e.type] = (w.state.stats.lampBy[e.type] ?? 0) + m.lamp; hurtLamp(w, m.lamp, x, z, m); } else w.kill(m, -1);
  for (const s of w.state.soldiers) if (s.hp > 0 && (s.x - x) ** 2 + (s.z - z) ** 2 < r * r) hurtSoldier(w, s, FUSE.men * w.biteMul, m);
  for (const b of [...w.towers]) if (b.t.type === 'pins' && (b.t.id === M.wall || (b.t.x - x) ** 2 + (b.t.z - z) ** 2 < r * r)) damageBarricade(w, b, (m.elite ? FUSE.crowned.wall : FUSE.wall) * w.biteMul, m);
  bang(w, m, x, z, -1, hot);
}
/** What it was felled with: the element of the blow, or of whoever struck it. */
function felledBy(w: World, by: number): number { if (w.deal.el >= 0) return w.deal.el; if (by < 0) return 0; if (by < 100) { const h = w.heroes[by]; return h ? weaponEl(w, h) : 0; } const t = w.towerOf(by); return t ? t.el || elCode(elementOf(t.t)) : 0; }

export const sim: MonsterSim = {
  /** nobody gets hold of it: soldiers step aside */
  born(_w, m) { m.slipT = 1e9; },
  /** a stun puts the match out, and so does being thrown or lured away from what it stood at: it has to begin again. What it has announced goes off there or not at all */
  step(w, m) {
    if (m.phase !== 1) return; const t = w.time, e = m.e, M = mem(m);
    if (m.stunT > t || m.freezeT > t || m.sleepT > t || m.toadT > t || e.held > 1 || Math.abs(e.s - M.s) > FUSE.away) { m.phase = 0; if (e.act === 'windup') e.act = ''; }
  },
  think(w, m, speed) {
    m.atk = 9; /* it has no teeth */ const e = m.e;
    if (m.phase === 1) { m.timer -= TICK; if (m.timer <= 0) arrive(w, m); return 0; }
    if (m.confT > w.time || m.kb > 0 || m.push > speed) return speed; /* nobody strikes a match while he is being thrown */ const at = touching(w, m); if (!at) return speed; const M = mem(m);
    m.phase = 1; m.timer = FUSE.warn; M.wall = at.length ? at[0] : -1; M.hearth = m.mode === 'lamp'; M.s = e.s; w.act(m, 'windup', FUSE.warn); w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: reach(m), dir: 0, len: 0, dur: FUSE.warn, towers: at }); return 0;
  },
  /** too early for it, just in time for us. Frost makes the powder damp, fire makes it hot */
  felled(w, m, by) {
    const M = mem(m); if (M.spent) return; M.spent = true; const t = w.time, el = felledBy(w, by), damp = m.freezeT > t || el === elCode('frost'), hot = m.burnT > t || el === elCode('fire'), { x, z } = m.e;
    w.after(FUSE.dead, () => { if (damp) w.emit({ e: 'bang', x, z, r: reach(m), by, ok: false }); else bang(w, m, x, z, by, hot); });
  },
};
