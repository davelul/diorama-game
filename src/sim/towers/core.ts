/** What all towers have in common: being built and torn down, getting stuck and being shaken free, how fast they work and how hard they hit right now. What one of them does is in its own file. */
import { elementOf, HIGH_BONUS, muzzle, towerStats, wayOf } from '@/content/towers';
import * as bless from '../bless';
import { elCode, HF, type JamKind, type Tower, type TowerId, type TowerLevel } from '../types';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import { TOWER_SIM } from './index';
import { wakeStep } from './wake';

/** What a tower gets handed for one step. */
export interface Bench {
  range: number; /** height of the muzzle */ y: number; /** and how far out it is along aim */ out: number;
  /** everything on damage: rules of the day × what neighbours and Wardens add */ D: number; /** in whose name: 100 + id */ by: number;
  /** wayOf(craft): test with way & 1, way & 2. What the ways cost is in towerStats already */ way: 0 | 1 | 2 | 3;
  /** those it may choose among: in range and seen. Made once a step */ list(): Mob[];
}
/** How close a hero has to stand to shake a jammed tower free. */
const FREE_REACH = 3.2;
/** Nothing that stands makes a tower work faster than this. */
const FASTEST = 2.6;
/** On everything a tower does. */
export const tdmg = (w: World): number => w.mut.towerDmg;

// ---------- built and gone ----------
export function makeTower(w: World, plot: number, type: TowerId, invested: number, by = -1, craft = 0, level: TowerLevel = 1): TowerX {
  const p = w.def.plots[plot], s = w.state; let aim = p.rot ?? 0; const blocks: { path: number; s: number }[] = []; let rally: TowerX['rally'] = null, bd = 1e9;
  w.paths.forEach((q, i) => { const n = q.nearest(p.x, p.z); if (p.kind === 'path' && n.d < q.width * 0.5 + 0.8) blocks.push({ path: i, s: n.s }); if (n.d < bd) { bd = n.d; const c = q.at(n.s); rally = { x: c.x, z: c.z, path: i, s: n.s }; if (p.kind !== 'path') aim = Math.atan2(c.x - p.x, c.z - p.z); } });
  const t: Tower = { id: w.nextId++, plot, type, level, branch: '', x: p.x, z: p.z, hp: 100, maxHp: 100, aim, pitch: 0, targetId: 0, shotT: -9, period: 1, ramp: 0, disabledT: 0, jam: '', boost: 1, range: 10, builtT: s.time, invested, kills: 0, damage: 0, beams: [], by, craft, mode: 0, act: 0, lent: 0 };
  const x: TowerX = {
    t, st: towerStats(type, level, '', craft), cd: 0.3, rate: 1, mechRate: 1, keyT: -1, key: 0, targets: [], ramps: [], sweep: 0, drum: 0, music: 0, soldiers: [], respawn: 0, muster: 0, rally, blocks, zone: null, high: p.bonus === 'high', tuned: false, dust: 1, range: 0, tick: 0, shakeT: -1,
    el: 0, reach: 1, hit: 1, quick: 0, reactT: -1, actCd: 0, store: 0, passT: -1, signal: null, hard: null, temper: null, line: null, free: -1,
  };
  s.towers.push(t); w.towers.push(x); refresh(w, x, true); return x;
}
/** Its numbers anew, after a level, a card or a star. heal: and good as new. */
export function restat(w: World, x: TowerX, heal = false): void {
  const t = x.t, st = (x.st = towerStats(t.type, t.level, t.branch, t.craft)); x.range = t.range = st.range * (x.high ? 1 + HIGH_BONUS : 1); t.period = st.period || 1;
  // only what stands across a road and is bitten has health of its own
  if (t.type === 'pins') { const mh = Math.round(st.hp * w.team.barrier); const f = heal ? 1 : t.hp / t.maxHp; t.maxHp = mh; t.hp = mh * f; } else t.hp = t.maxHp = 100;
}
/** Everything of its own starts anew: what it has sent out, what it has warmed up, what lies round it. */
export function fresh(w: World, x: TowerX): void { TOWER_SIM[x.t.type].fresh?.(w, x); if (x.zone) { x.zone.dur = 0; x.zone = null; } x.targets.length = 0; x.ramps.length = 0; x.t.beams = []; }
export function refresh(w: World, x: TowerX, heal = false): void { restat(w, x, heal); fresh(w, x); }
export function removeTower(w: World, x: TowerX): void {
  TOWER_SIM[x.t.type].gone?.(w, x); if (x.zone) x.zone.dur = 0; for (const s of w.soldiers) if (s.src === x) s.s.hp = 0; for (const m of w.mobs) if (m.block === x.t.id) m.block = -1; w.towers = w.towers.filter((q) => q !== x); w.state.towers = w.state.towers.filter((q) => q !== x.t);
}

// ---------- stuck and free ----------
export function jamTower(w: World, x: TowerX, dur: number, kind: JamKind): void {
  if (!w.towers.includes(x) || x.free > w.time || (x.line && x.line.t > w.time)) return; dur *= w.team.jam; if (dur > x.t.disabledT) { x.t.disabledT = dur; x.t.jam = kind; } w.emit({ e: 'jam', tower: x.t.id, dur, kind });
}
/** Works again. A hero standing next to it gets the credit. */
export function releaseTower(w: World, x: TowerX): void { const t = x.t; if (!t.jam) return; t.jam = ''; t.disabledT = 0; let by = -1; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - t.x) ** 2 + (h.h.z - t.z) ** 2 < FREE_REACH ** 2) by = h.h.id; if (by >= 0) { w.heroes[by].h.freed++; w.state.stats.freed++; } w.emit({ e: 'free', tower: t.id, by }); }
/** Somebody bites what stands in the road, and gets pricked. */
export function damageBarricade(w: World, x: TowerX, dmg: number, by: Mob): void {
  const t = x.t; if (t.hp <= 0 || !w.towers.includes(x)) return; t.hp -= dmg; t.shotT = w.time;
  if (!by.dead) w.damage(by, x.st.dmg * tdmg(w) * (by.boss ? 0.5 : 1), 'thorn', 100 + t.id, 4);
  if (t.hp <= 0) { t.hp = 0; const v = Math.round(t.invested * 0.4); w.emit({ e: 'broke', plot: t.plot }); removeTower(w, x); w.dropCoins(t.x, t.z, v, 1.6); }
}

// ---------- what others may ask ----------
/** The towers within r of this one, itself not counted. */
export const near = (w: World, x: TowerX, r: number): TowerX[] => w.towers.filter((o) => o !== x && (o.t.x - x.t.x) ** 2 + (o.t.z - x.t.z) ** 2 < r * r);
/** How many units of road lie within r of it. */
export function coverOf(w: World, x: TowerX, r: number): number { let n = 0; for (const p of w.paths) for (let s = p.gate; s < p.length; s += 0.5) { const q = p.at(s); if ((q.x - x.t.x) ** 2 + (q.z - x.t.z) ** 2 < r * r) n += 0.5; } return n; }
/** It has beaten, pulsed, sung: a ring for the eye. */
export function pulse(w: World, x: TowerX, r: number): void { x.t.shotT = w.time; w.emit({ e: 'pulse', tower: x.t.id, type: x.t.type, x: x.t.x, z: x.t.z, r }); }
/** Lightning from `from` through up to `n` pests, each within `reach` of the one before. `tower`: its id, 0 when a hero has let it loose. */
export function chain(w: World, by: number, tower: number, from: [number, number, number], m: Mob, n: number, dmg: number, reach: number): void {
  const pts: [number, number, number][] = [from]; const seen: Mob[] = []; let cur: Mob | null = m, d = dmg; while (cur && seen.length < n) {
    seen.push(cur); const cx: number = cur.e.x, cz: number = cur.e.z; pts.push([cx, cur.y, cz]); w.damage(cur, d, 'spark', by, 3); d *= 0.93; let b: Mob | null = null, bd = 1e9; const l: Mob[] = w.query(cx, cz, reach, Q.heroes); for (const o of l) { if (seen.includes(o)) continue; const q = (o.e.x - cx) ** 2 + (o.e.z - cz) ** 2; if (q < bd) { bd = q; b = o; } } cur = b;
  } w.emit({ e: 'chain', pts, tower });
}

// ---------- at work ----------
export function benchOf(w: World, x: TowerX): Bench {
  const t = x.t, [my, out] = muzzle(t.type, t.level, t.branch), line = x.line && x.line.t > w.time ? 1 + x.line.far : 1, range = (t.range = x.range * x.reach * line * (1 - 0.35 * w.state.dim)); let list: Mob[] | null = null;
  return { range, y: w.ground(t.x, t.z) + my, out, D: tdmg(w) * x.hit * (x.hard && x.hard.t > w.time ? 1 + x.hard.k : 1), by: 100 + t.id, way: wayOf(t.craft), list: () => (list ??= w.spot(t.x, t.z, range, Q.towers)) };
}
export function updateTowers(w: World): void {
  const t0 = w.time;
  // what they give each other comes first, and is given anew every step
  for (const x of w.towers) { x.rate = 1 + w.team.towerRate; x.reach = 1; x.hit = 1; x.quick = 0; }
  for (const h of w.heroes) { h.aura = 0; h.quick = 0; h.free = h.m.free; }
  for (const x of w.towers) if (x.t.disabledT <= 0) TOWER_SIM[x.t.type].aid?.(w, x);
  bless.bands(w);
  for (const x of [...w.towers]) {
    const t = x.t, st = x.st, S = TOWER_SIM[t.type], call = x.signal && x.signal.t > t0 ? x.signal.rate : 1; x.rate += x.drum + x.music + (x.keyT > t0 ? x.key : 0); x.tuned = x.music > 0; x.drum = 0; x.music = 0; x.rate = Math.min(FASTEST, x.rate) * call * x.mechRate * x.dust; x.mechRate = 1; x.dust = 1; t.boost = x.rate; x.tick++; x.el = elCode(elementOf(t)); x.reach = Math.min(1.5, x.reach);
    if (t.disabledT > 0) {
      let k = 1; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - t.x) ** 2 + (h.h.z - t.z) ** 2 < FREE_REACH ** 2) { k += 2 * h.free; h.h.flags |= HF.FREEING; } t.disabledT = Math.max(0, t.disabledT - TICK * k); if (t.disabledT === 0) releaseTower(w, x);
      // needles prick whether anything turns in them or not
      if (t.type !== 'pins') { S.stuck?.(w, x); t.beams = []; t.targetId = 0; t.ramp *= 0.96; continue; }
    }
    if (x.cd > 0) x.cd -= TICK * x.rate; t.period = st.period > 0 ? st.period / x.rate : 1; const b = benchOf(w, x); S.step(w, x, b); if (t.level >= 5) wakeStep(w, x, b);
  }
}
