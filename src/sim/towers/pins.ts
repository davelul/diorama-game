/**
 * The Bramble Wall (towers.md 6.3): stands across the road and is bitten. With one branch it pricks everybody close by, with the other its vines hold on to those in front of it. Awake, roots come up along the whole road.
 * It is never stuck: its step goes on whatever happens. Torn down means gone() with no health left; sold is something else.
 */
import { hasSig, TOWERS, wakeOf, wayOf } from '@/content/towers';
import { touch } from '../elements';
import { memory } from '../memory';
import { root } from '../states';
import { BRANCH_LEVEL, EF, TOP_LEVEL } from '../types';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import { leave, mayWake } from '../plots';
import { benchOf, makeTower, pulse, refresh, tdmg } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.pins.ways[i].v;
/** Health at the end of its last step, when it was last bitten, and the wave in which it has sprouted again. */
const mem = memory(() => ({ hp: 0, bitT: -99, again: -1 }));
/** Pricks those within r for a share of what it does to whoever bites; and so much armour its thorns go through. */
const PRICK = { r: 1.7, share: 0.55 }, THORN = 4;

/** Does it stand on the ground somewhere along the roads this wall blocks, from `ahead` before it to `behind`? */
function before(w: World, x: TowerX, m: Mob, ahead: number, behind: number): boolean {
  if (m.dead || w.safe(m) || m.burrow > 0 || w.isAir(m)) return false;
  for (const B of x.blocks) { if (m.mode === 'road' && !m.air) { if (m.path.id === B.path && m.e.s >= B.s - ahead && m.e.s <= B.s + behind) return true; continue; } const P = w.paths[B.path], n = P.nearest(m.e.x, m.e.z); if (n.d < P.width * 0.5 + m.r && n.s >= B.s - ahead && n.s <= B.s + behind) return true; } return false;
}
/**
 * Up it comes again in the same place: as it was, with half its health, and its clock has gone on. What lay in it is worth what the coins it lost have left of it.
 * It was torn down, and so it kept nobody's place meanwhile. Has whoever woke it (`who`) got another one awake by now, or under way, then it comes back asleep, at its branch. Have they left the game, it comes back awake and belongs to nobody, like everything else they had awake.
 */
function sprout(w: World, x: TowerX, wave: number, who: string): void {
  const s = w.state, t = x.t, q = s.plots[t.plot], at = t.by, h = s.heroes[at]; if (s.phase === 'victory' || s.phase === 'defeat' || q.poured > 0 || w.towers.some((o) => o.t.plot === t.plot)) return;
  const V = wakeOf('pins', t.branch).v, theirs = h !== undefined && h.playerId === who, awake = !theirs || h.state === 'gone' || mayWake(s, at, t) !== 'taken', n = makeTower(w, t.plot, 'pins', Math.round(t.invested * 0.6), theirs ? at : -1, t.craft, awake ? t.level : BRANCH_LEVEL), v = n.t;
  v.branch = t.branch; v.kills = t.kills; v.damage = t.damage; v.aim = t.aim; if (awake) { v.act = t.act; n.actCd = x.actCd; } refresh(w, n, true); if (s.phase === 'wave' && s.wave === wave) v.hp = v.maxHp * V.again; const M = mem(n); M.hp = v.hp; M.again = wave;
  // the same wall: whoever finds what they had awake when their line is back (plots.ts) finds this one too, whether they left before it fell or after
  s.towers[s.towers.indexOf(v)] = n.t = Object.assign(t, v); if (theirs && h.state === 'gone') leave(w, at); w.emit({ e: 'build', plot: t.plot, tower: 'pins', by: t.by });
}

const act: ActSim = {
  warn: 0.6,
  ready: (w, x) => {
    const V = wakeOf('pins', x.t.branch).v, B = x.blocks[0]; if (!B || !w.mobs.some((m) => !(m.e.flags & EF.HIDDEN) && before(w, x, m, V.ahead, 0.6))) return null;
    const P = w.paths[B.path], a = P.at(Math.max(P.gate, B.s - V.ahead)), ax = a.x, az = a.z, z = P.at(Math.min(P.length, B.s + V.behind)); return { x: ax, z: az, x2: z.x, z2: z.z, r: P.width / 2 };
  },
  go: (w, x, b) => { const V = wakeOf('pins', x.t.branch).v, t = x.t; for (const m of w.mobs.filter((o) => before(w, x, o, V.ahead, V.behind))) { w.damage(m, V.dmg * b.D, 'thorn', b.by, V.through); root(w, m, V.hold, { mul: V.slow, dur: V.slowFor }); } t.hp = Math.min(t.maxHp, t.hp + t.maxHp * V.mend); mem(x).hp = t.hp; },
  // the signature waits until it is torn down: see gone()
};

export const sim: TowerSim = {
  step: (w, x, { range, D, by, ap, way: has }) => {
    const t = x.t, st = x.st, M = mem(x); if (t.hp < M.hp - 1e-6) M.bitT = w.time;
    let mend = w.team.mend; if (has & 1 && w.time - M.bitT >= way(0).rest) mend += way(0).p / 100; if (mend > 0 && t.hp < t.maxHp) t.hp = Math.min(t.maxHp, t.hp + t.maxHp * mend * TICK); M.hp = t.hp;
    if (st.slow < 1) { const beat = x.tick % 15 === 0; for (const m of w.query(t.x, t.z, range, Q.towers)) if (!w.isAir(m)) { m.aura = Math.min(m.aura, st.slow); if (beat) touch(w, m, by); } if (!x.zone) x.zone = w.addZone('sticky', t.x, t.z, range, 1e6, by).z; }
    if (t.branch === 'a' && x.cd <= 0) { x.cd = st.period; w.blow(x, (k) => w.mute(() => { let n = 0; for (const m of [...w.query(t.x, t.z, PRICK.r, Q.towers)]) if (!w.isAir(m)) { w.damage(m, st.dmg * PRICK.share * D * k, 'thorn', by, Math.max(THORN, ap)); n++; } if (n) t.shotT = w.time; })); }
  },
  fresh: (_w, x) => { const M = mem(x); M.hp = x.t.hp; M.bitT = -99; },
  calm: (_w, x) => { x.t.hp = x.t.maxHp; mem(x).hp = x.t.hp; },
  gone: (w, x) => {
    const t = x.t, wave = w.state.wave, again = mem(x).again; if (t.hp > 0) return;
    if (w.state.phase === 'wave' && t.level >= TOP_LEVEL && hasSig(t.craft) && again !== wave) { const who = w.state.heroes[t.by]?.playerId ?? ''; w.after(wakeOf('pins', t.branch).v.after, () => sprout(w, x, wave, who)); }
    // the last word, and only one in a wave: a wall that has come back has had it
    if (wayOf(t.craft) & 2 && again !== wave) { const V = way(1); pulse(w, x, V.near); w.mute(() => w.blast(t.x, t.z, V.near, t.maxHp * V.share * tdmg(w), 'thorn', 100 + t.id, { ap: Math.max(V.through, benchOf(w, x).ap), ground: true, flat: true })); }
  },
  act,
};
