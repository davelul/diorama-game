/**
 * The Ash Dragon: flies her route, comes down on the road, breathes along it and has to get her breath back. That is the moment.
 * A whole round hangs on one clock in step(), which runs also while she is stunned: nothing makes it longer, nothing changes it once she is on her way down.
 */
import { elementOf } from '@/content/towers';
import { clamp, lerpAngle, wrapAngle } from '@/core/math';
import { works } from '../bosses';
import { memory } from '../memory';
import { hurtSoldier } from '../soldiers';
import { brittle, isFree } from '../states';
import { damageBarricade, jamTower } from '../towers/core';
import { elCode } from '../types';
import { TICK, type Mob, type TowerX, type World } from '../world';
import type { MonsterSim } from './index';

/**
 * at: health at which she changes her temper. first, every: seconds of flight until she comes down, by temper. see: how far she looks for a place, left: that much road must be left there, route: and that much of her own; room: with less road than this behind her she breathes forward twice.
 * warn: seconds she glides; land: whom it hits; knock: towers this near are shaken, at most `shaken` of them for `jam` seconds; still: folding her wings.
 * breath: wind-up (the second one is shorter), how long the front runs, how long the strip is by temper, its half width, how far from its edge towers are still rimed, what soldiers take in a second and a wall once, seconds of rime, how many towers at most (in a team of three: more).
 * rest: out of breath, and how much softer she is; up; bats: how many rise with her, by temper.
 */
export const ASH = {
  at: [0.62, 0.3], first: 7, every: [15, 13, 11], see: 10, left: 10, route: 12, room: 6, again: 0.5, warn: 1.4, land: 2.6, men: 60, wall: 120, knock: 3.4, shaken: 2, jam: 3, still: 1.2,
  breath: { warn: 1.4, twice: 1, dur: 2.2, len: [12, 13, 16], half: 1.5, side: 3.2, men: 45, wall: 160, rime: 5, most: 2, more: 3 }, rest: 3.4, soft: 1.25, up: 0.8, low: 0.3, roar: 1.5, bats: [0, 8, 12],
} as const;
const FLY = 0, GLIDE = 1, FOLD = 2, DRAW = 3, BLOW = 4, PANT = 5, UP = 6;
/** every half step of the strip: x, z */ const N = ASH.breath.len[2] * 2 + 1;
interface Round {
  out: boolean; stage: number; /** when this stage ends */ t: number; roar: boolean; /** where she came from */ x0: number; z0: number; dir: number; plan: NonNullable<Mob['plan']>;
  /** the strip: +1 along the road, -1 against it; how long; its points; where each tower that will be rimed lies on it, by tower id */ way: number; /** breaths still to come */ more: number; /** who was told that her landing will shake them */ shake: TowerX[]; len: number; n: number; pts: Float32Array; rime: { x: TowerX; s: number }[]; walls: { x: TowerX; s: number }[];
}
const mem = memory((): Round => ({ out: false, stage: FLY, t: 0, roar: false, x0: 0, z0: 0, dir: 0, plan: { s: 0, road: 0, rs: 0, x: 0, z: 0 }, way: 1, more: 0, shake: [], len: 0, n: 0, pts: new Float32Array(N * 2), rime: [], walls: [] }));
const ps = { x: 0, z: 0, tx: 0, tz: 0 };

/** The place worth most: coins in towers along the next stretch of road, the nearer the better; where nothing stands, the nearest. */
function place(w: World, m: Mob, D: Round): boolean {
  const e = m.e, P = D.plan, B = ASH.breath; let best = -1, near = 1e9;
  for (const R of w.paths) for (let s = R.gate + 2; s <= R.length - ASH.left; s += 2) {
    const p = R.at(s, 0, ps), x = p.x, z = p.z, d = Math.hypot(x - e.x, z - e.z); if (d > ASH.see) continue; let coins = 0;
    for (const { t } of w.towers) { if (t.type === 'pins') continue; for (let k = 0; k <= B.len[0]; k += 2) { const q = R.at(Math.min(R.length, s + k), 0, ps); if ((q.x - t.x) ** 2 + (q.z - t.z) ** 2 < 36) { coins += t.invested; break; } } }
    const v = coins / (4 + d); if (v > best + 1e-9 || (v > best - 1e-9 && d < near)) { best = v; near = d; P.road = R.id; P.rs = s; P.x = x; P.z = z; }
  }
  P.s = e.s; return best >= 0;
}
/** the towers she will shake when she lands: the dearest */
const shaken = (w: World, x: number, z: number): TowerX[] => works(w, x, z, ASH.knock).sort((a, b) => b.t.invested - a.t.invested || a.t.id - b.t.id).slice(0, ASH.shaken);
/** nearest point of the strip, as units along it; -1 = farther than r */
function along(D: Round, x: number, z: number, r: number, upTo: number): number { let b = -1, bd = r * r; for (let i = 0; i < D.n && i * 0.5 <= upTo; i++) { const d = (D.pts[i * 2] - x) ** 2 + (D.pts[i * 2 + 1] - z) ** 2; if (d < bd) { bd = d; b = i * 0.5; } } return b; }

/** Draws breath, and shows where it will go: along the road, towards the Hearth first, and back again when she is furious. */
function draw(w: World, m: Mob, D: Round, way: number, dur: number): void {
  const e = m.e, P = D.plan, R = w.paths[P.road], B = ASH.breath; D.way = way; D.len = Math.min(B.len[m.phase], way > 0 ? R.length - P.rs : P.rs - R.gate); D.n = Math.floor(D.len * 2) + 1;
  for (let i = 0; i < D.n; i++) { const p = R.at(P.rs + way * i * 0.5, 0, ps); D.pts[i * 2] = p.x; D.pts[i * 2 + 1] = p.z; } const p = R.at(P.rs, 0, ps); D.dir = Math.atan2(p.tx * way, p.tz * way);
  // the dearest beside it, but never more under rime at once than so many
  let team = 0; for (const h of w.heroes) if (h.h.state === 'alive') team++; let room: number = team >= 3 ? B.more : B.most; for (const { t } of w.towers) if (t.jam === 'rime' && t.disabledT > 0) room--;
  D.rime.length = D.walls.length = 0; const near = w.towers.filter((x) => along(D, x.t.x, x.t.z, x.t.type === 'pins' ? B.half : B.half + B.side, D.len) >= 0).sort((a, b) => b.t.invested - a.t.invested || a.t.id - b.t.id);
  for (const x of near) { const at = { x, s: along(D, x.t.x, x.t.z, B.half + B.side, D.len) }; if (x.t.type === 'pins') D.walls.push(at); else if (x.t.jam === 'rime' && x.t.disabledT > 0) D.rime.push(at); else if (room > 0) { room--; D.rime.push(at); } }
  w.act(m, 'windup', dur); w.emit({ e: 'tell', id: e.id, x: P.x, z: P.z, r: B.half, dir: D.dir, len: D.len, dur, towers: [...D.rime, ...D.walls].map((q) => q.x.t.id), road: P.road, s: way > 0 ? P.rs : P.rs - D.len });
}
/** The front runs from her to the far end. */
function blow(w: World, m: Mob, D: Round): void {
  const B = ASH.breath, f = D.len * clamp(1 - (D.t - w.time) / B.dur, 0, 1);
  for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && along(D, s.x, s.z, B.half, f) >= 0) hurtSoldier(w, s, B.men * w.biteMul * TICK, m, true);
  for (const q of D.walls) if (q.s >= 0 && q.s <= f) { q.s = -1; damageBarricade(w, q.x, B.wall * w.biteMul, m); }
  for (const q of D.rime) if (q.s >= 0 && q.s <= f) { q.s = -1; jamTower(w, q.x, B.rime * (q.x.el === elCode('fire') || elementOf(q.x.t) === 'fire' ? 0.5 : 1), 'rime'); }
}
function land(w: World, m: Mob, D: Round): void {
  const { x, z } = D.plan, r = ASH.land ** 2; for (const s of w.state.soldiers) if (s.hp > 0 && (s.x - x) ** 2 + (s.z - z) ** 2 < r) hurtSoldier(w, s, ASH.men * w.biteMul, m);
  for (const b of [...w.towers]) if (b.t.type === 'pins' && (b.t.x - x) ** 2 + (b.t.z - z) ** 2 < r) damageBarricade(w, b, ASH.wall * w.biteMul, m); for (const t of D.shake) jamTower(w, t, ASH.jam, 'knock'); D.shake.length = 0;
}
/** They rise from under her wings, and find the route by themselves. */
function bats(w: World, m: Mob, n: number): void {
  const e = m.e; for (let i = 0; i < n; i++) {
    const k = w.spawn('bats', e.path, e.s, { hp: w.hpMul, bounty: 0, out: true, alt: e.alt + 0.6 }), a = (i / n) * 6.283, x = e.x + Math.sin(a) * 1.4, z = e.z + Math.cos(a) * 1.4; k.e.x = k.e.px = x; k.e.z = k.e.pz = z; k.mode = 'return';
    const ev = w.ev[w.ev.length - 1]; if (ev?.e === 'spawn') { ev.x = x; ev.z = z; }
  }
}
function next(w: World, m: Mob, D: Round): void {
  const B = ASH.breath, t = w.time, go = (stage: number, dur: number): void => { D.stage = stage; D.t = t + dur; };
  switch (D.stage) {
    case GLIDE: land(w, m, D); go(FOLD, ASH.still); return;
    case FOLD: D.more = m.phase > 1 ? 1 : 0; draw(w, m, D, 1, B.warn); go(DRAW, B.warn); return;
    case DRAW: w.act(m, 'gust', B.dur); go(BLOW, B.dur); return;
    case BLOW: blow(w, m, D); /* to the very end of the strip */ if (D.more > 0) { D.more--; draw(w, m, D, D.plan.rs - w.paths[D.plan.road].gate < ASH.room ? 1 : -1, B.twice); go(DRAW, B.twice); return; } w.act(m, 'pant', ASH.rest); brittle(w, m, ASH.soft - 1, ASH.rest); go(PANT, ASH.rest); return;
    case PANT: w.act(m, 'gust', ASH.up); go(UP, ASH.up); bats(w, m, ASH.bats[m.phase]); return;
    default: D.stage = FLY; m.ab = ASH.every[m.phase]; m.plan = null; m.mode = 'return'; if (m.e.act === 'gust') m.e.act = '';
  }
}
export const sim: MonsterSim = {
  think: (w, m, speed) => (mem(m).stage !== FLY || m.e.act === 'roar' ? 0 : speed),
  step(w, m) {
    if (m.inside) return; const e = m.e, D = mem(m), t = w.time; if (!D.out) { D.out = true; m.ab = ASH.first; }
    while (m.phase < 2 && e.hp / e.maxHp < ASH.at[m.phase]) { m.phase++; D.roar = true; }
    if (D.stage === FLY) {
      if (m.turn > 0 || m.gnaw > 0 || (m.mode !== 'road' && m.mode !== 'return')) return; if (m.fresh) { m.ab -= TICK; return; }
      if (D.roar && e.act !== 'roar') { D.roar = false; w.act(m, 'roar', ASH.roar); m.ab = Math.max(m.ab, ASH.roar + ASH.again); return; }
      m.ab -= TICK; if (m.ab > 0 || e.act === 'roar' || m.mode !== 'road' || !isFree(m)) return; if (m.path.length - e.s < ASH.route || !place(w, m, D)) { m.ab = ASH.again; return; }
      D.stage = GLIDE; D.t = t + ASH.warn; D.x0 = e.x; D.z0 = e.z; D.shake = shaken(w, D.plan.x, D.plan.z); w.act(m, 'dive', ASH.warn); w.emit({ e: 'tell', id: e.id, x: D.plan.x, z: D.plan.z, r: ASH.land, dir: 0, len: 0, dur: ASH.warn, towers: D.shake.map((x) => x.t.id) });
      const q = w.paths[D.plan.road].at(D.plan.rs, 0, ps); D.dir = Math.atan2(q.tx, q.tz);
    }
    // from here to the last beat of her wings nobody moves her
    m.mode = 'raid'; m.plan = D.plan; e.s = D.plan.s; m.kb = m.push = 0; if (t >= D.t) { next(w, m, D); if (m.dead) return; if (D.stage === FLY) return; }
    const P = D.plan; if (D.stage === GLIDE) { const k = 1 - clamp((D.t - t) / ASH.warn, 0, 1), f = k * k * (3 - 2 * k); e.x = D.x0 + (P.x - D.x0) * f; e.z = D.z0 + (P.z - D.z0) * f; if (k < 0.7) e.dir = wrapAngle(lerpAngle(e.dir, Math.atan2(P.x - D.x0, P.z - D.z0), 0.2)); }
    else { e.x = P.x; e.z = P.z; } if (D.stage !== GLIDE) e.dir = wrapAngle(lerpAngle(e.dir, D.dir, 0.12)); if (D.stage === BLOW) blow(w, m, D);
  },
  alt: (w, m) => { const D = mem(m); if (D.stage === FLY) return null; if (D.stage === GLIDE) { const k = 1 - clamp((D.t - w.time) / ASH.warn, 0, 1); return m.d.alt + (ASH.low - m.d.alt) * k; } return D.stage === UP ? m.d.alt : ASH.low; },
};
