/** Ten contraptions at work. */
import { daylight, HIGH_BONUS, LENS_RAMP, muzzle, towerStats, TOWERS } from '@/content/towers';
import { clamp, lerpAngle, wrapAngle } from '@/core/math';
import { addSoldier } from './soldiers';
import type { JamKind, Tower, TowerId } from './types';
import { HF } from './types';
import { TICK, type HitSrc, type Mob, type TowerX, type World } from './world';

export function makeTower(w: World, plot: number, type: TowerId, invested: number): TowerX {
  const p = w.def.plots[plot], s = w.state; let aim = p.rot ?? 0; const blocks: { path: number; s: number }[] = []; let rally: TowerX['rally'] = null, bd = 1e9;
  w.paths.forEach((q, i) => { const n = q.nearest(p.x, p.z); if (p.kind === 'path' && n.d < q.width * 0.5 + 0.8) blocks.push({ path: i, s: n.s }); if (n.d < bd) { bd = n.d; const c = q.at(n.s); rally = { x: c.x, z: c.z, path: i, s: n.s }; if (p.kind !== 'path') aim = Math.atan2(c.x - p.x, c.z - p.z); } });
  const t: Tower = { id: w.nextId++, plot, type, level: 1, branch: '', x: p.x, z: p.z, hp: 100, maxHp: 100, aim, pitch: 0, targetId: 0, shotT: -9, period: 1, ramp: 0, disabledT: 0, jam: '', boost: 1, range: 10, builtT: s.time, invested, kills: 0, damage: 0, beams: [] };
  const x: TowerX = { t, st: towerStats(type, 1), cd: 0.3, rate: 1, mechRate: 1, keyT: -1, key: 0, sleepCd: 2, pulse: 0, targets: [], ramps: [], sweep: 0, drum: 0, music: 0, soldiers: [], respawn: 0, muster: 0, rally, blocks, zone: null, high: p.bonus === 'high', tuned: false, dust: 1, range: 0, tick: 0, shakeT: -1 };
  s.towers.push(t); w.towers.push(x); refresh(w, x, true); return x;
}
/** Re-derive stats after a level change. */
export function refresh(w: World, x: TowerX, heal = false): void {
  const t = x.t, st = (x.st = towerStats(t.type, t.level, t.branch)); x.range = t.range = st.range * (x.high ? 1 + HIGH_BONUS : 1); t.period = st.period || 1;
  if (t.type === 'pins') { const mh = Math.round(st.hp * w.team.barrier); const f = heal ? 1 : t.hp / t.maxHp; t.maxHp = mh; t.hp = mh * f; } else t.hp = t.maxHp = 100;
  if (t.type === 'toybox') { for (const s of w.soldiers) if (s.src === x) { s.s.hp = 0; } x.soldiers = []; x.respawn = 0; x.muster = st.count; }
  if (x.zone) { x.zone.dur = 0; x.zone = null; } x.targets.length = 0; x.ramps.length = 0; t.beams = [];
}
export function removeTower(w: World, x: TowerX): void {
  if (x.zone) x.zone.dur = 0; for (const s of w.soldiers) if (s.src === x) s.s.hp = 0; for (const m of w.mobs) if (m.block === x.t.id) m.block = -1; w.towers = w.towers.filter((q) => q !== x); w.state.towers = w.state.towers.filter((q) => q !== x.t);
}
export function jamTower(w: World, x: TowerX, dur: number, kind: JamKind): void { if (!w.towers.includes(x)) return; dur *= w.team.jam; if (dur > x.t.disabledT) { x.t.disabledT = dur; x.t.jam = kind; } w.emit({ e: 'jam', tower: x.t.id, dur, kind }); }
/** Works again. A hero standing next to it gets the credit. */
export function releaseTower(w: World, x: TowerX): void { const t = x.t; if (!t.jam) return; t.jam = ''; t.disabledT = 0; let by = -1; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - t.x) ** 2 + (h.h.z - t.z) ** 2 < FREE_REACH ** 2) by = h.h.id; if (by >= 0) { w.heroes[by].h.freed++; w.state.stats.freed++; } w.emit({ e: 'free', tower: t.id, by }); }
/** How close a hero has to stand to shake a jammed tower free. */
const FREE_REACH = 3.2;
export function damageBarricade(w: World, x: TowerX, dmg: number, by: Mob): void {
  const t = x.t; if (t.hp <= 0 || !w.towers.includes(x)) return; t.hp -= dmg; t.shotT = w.time;
  if (!by.dead) w.damage(by, x.st.dmg * tdmg(w) * (by.boss ? 0.5 : 1), 'thorn', 100 + t.id, 4);
  if (t.hp <= 0) { t.hp = 0; const v = Math.round(t.invested * 0.4); w.emit({ e: 'broke', plot: t.plot }); removeTower(w, x); w.dropCoins(t.x, t.z, v, 1.6); }
}
const tdmg = (w: World): number => w.mut.towerDmg;
const hits = (x: TowerX, w: World, m: Mob): boolean => { const d = TOWERS[x.t.type]; return w.isAir(m) ? d.air : d.ground; };
function first(w: World, x: TowerX, list: Mob[], score?: (m: Mob) => number): Mob | null { let b: Mob | null = null, bs = -1e9; for (const m of list) { if (!hits(x, w, m)) continue; const s = score ? score(m) : -w.remaining(m) + (m.mode === 'lamp' ? 50 : 0) + (m.mode === 'flee' || m.mode === 'raid' ? 20 : 0); if (s > bs) { bs = s; b = m; } } return b; }
function face(t: Tower, m: Mob | { x: number; z: number }, y0: number, y1: number, k = 0.3): void { const x = 'e' in m ? m.e.x : m.x, z = 'e' in m ? m.e.z : m.z; const dx = x - t.x, dz = z - t.z; t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(dx, dz), k)); t.pitch += (Math.atan2(y1 - y0, Math.hypot(dx, dz)) - t.pitch) * k; }

export function updateTowers(w: World): void {
  const s = w.state, t0 = w.time;
  // support first
  for (const x of w.towers) { x.rate = 1 + w.team.towerRate; }
  for (const h of w.heroes) h.aura = 0;
  for (const b of w.towers) {
    const st = b.st; if (st.rate <= 0 || b.t.disabledT > 0) continue; const r2 = b.range * b.range; const drum = b.t.type === 'toybox'; if (drum && !b.soldiers.some((q) => q.s.hp > 0 && q.s.kind === 'drummer')) continue;
    for (const x of w.towers) if (x !== b && (x.t.x - b.t.x) ** 2 + (x.t.z - b.t.z) ** 2 < r2) { if (drum) x.drum = Math.max(x.drum, st.rate); else x.music = Math.max(x.music, st.rate); }
    for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - b.t.x) ** 2 + (h.h.z - b.t.z) ** 2 < r2) { h.aura = Math.max(h.aura, drum ? st.rate : st.bow); }
  }
  for (const h of w.heroes) if (h.m.baton > 0 && h.h.state === 'alive') for (const x of w.towers) if ((x.t.x - h.h.x) ** 2 + (x.t.z - h.h.z) ** 2 < h.m.batonR ** 2) x.rate += h.m.baton;
  for (const h of w.heroes) if (h.m.foreman > 0 && h.h.state === 'alive') for (const x of w.towers) if ((x.t.x - h.h.x) ** 2 + (x.t.z - h.h.z) ** 2 < h.m.foremanR ** 2) x.rate += h.m.foreman;
  for (const x of [...w.towers]) {
    const t = x.t, st = x.st; x.rate += x.drum + x.music + (x.keyT > t0 ? x.key : 0); x.tuned = x.music > 0; x.drum = 0; x.music = 0; x.rate = Math.min(2.6, x.rate) * x.mechRate * x.dust; x.mechRate = 1; x.dust = 1; t.boost = x.rate; x.tick++;
    if (t.disabledT > 0) { let k = 1; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - t.x) ** 2 + (h.h.z - t.z) ** 2 < FREE_REACH ** 2) { k += 2 * h.m.free; h.h.flags |= HF.FREEING; } t.disabledT = Math.max(0, t.disabledT - TICK * k); if (t.disabledT === 0) releaseTower(w, x); if (t.type !== 'pins') { t.beams = []; t.targetId = 0; t.ramp *= 0.96; continue; } }
    if (x.cd > 0) x.cd -= TICK * x.rate; t.period = st.period > 0 ? st.period / x.rate : 1; const range = (t.range = x.range * (1 - 0.35 * s.dim));
    const [my, mf] = muzzle(t.type, t.level, t.branch); const gy = w.ground(t.x, t.z); const D = tdmg(w), by = 100 + t.id;
    switch (t.type) {
      case 'watch': {
        if (x.cd > 0.12 && x.tick % 3) break; const strong = t.branch === 'a'; const near = w.query(t.x, t.z, range), aim = aimed(w, near), D = tdmg(w) * (aim ? 1 + aim.k : 1); const m = aim ? aim.m : first(w, x, near, strong ? (q) => q.e.hp + q.e.shield + (q.boss ? 1e4 : 0) : undefined); t.targetId = m ? m.e.id : 0; if (!m) break;
        face(t, m, gy + my, m.y, 0.55); if (x.cd > 0) break; x.cd += st.period; if (x.cd < 0) x.cd = 0; t.shotT = t0; const y = gy + my, a0 = Math.atan2(m.e.x - t.x, m.e.z - t.z), sx = t.x + Math.sin(a0) * mf, sz = t.z + Math.cos(a0) * mf;
        if (t.branch === 'b') for (let i = 0; i < st.count; i++) w.fire('pin', by, sx, y, sz, m, 30, st.dmg * D, 'arrow', { ap: st.ap, spread: (i - (st.count - 1) / 2) * 0.13, reach: range + 1.5, pierce: 1, quiet: i > 0 });
        else if (strong) w.fire('longshot', by, sx, y, sz, m, 58, st.dmg * D, 'bolt', { ap: st.ap, pierce: 1, reach: range + 3 }); else w.fire('pin', by, sx, y, sz, m, 34, st.dmg * D, 'arrow', { ap: st.ap }); break;
      }
      case 'thimble': {
        if (x.cd > 0.2 && x.tick % 4) break; const list = w.query(t.x, t.z, range); let m: Mob | null = null, bs = 0; const lim = Math.min(list.length, 40);
        for (let i = 0; i < lim; i++) { const a = list[i]; if (w.isAir(a) || a.mode === 'raid') continue; let n = 1; const pa = a.e.x, pz = a.e.z, r2 = st.radius * st.radius; for (let j = 0; j < lim; j++) if (j !== i && (list[j].e.x - pa) ** 2 + (list[j].e.z - pz) ** 2 < r2 && !w.isAir(list[j])) n += Math.min(1, 0.4 + list[j].e.hp / (st.dmg * 2)); const v = n + (a.boss ? 2 : 0) + a.e.s / a.path.length + (a.mode === 'lamp' ? 2 : 0); if (v > bs) { bs = v; m = a; } }
        t.targetId = m ? m.e.id : 0; if (!m) break; const d = Math.hypot(m.e.x - t.x, m.e.z - t.z), tt = (t.branch === 'b' ? 1.15 : 0.75) + d * 0.022; const p = w.predict(m, tt); t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(p.x - t.x, p.z - t.z), 0.3)); t.pitch += (1 - t.pitch) * 0.2; if (x.cd > 0) break; x.cd = st.period; t.shotT = t0;
        const y = gy + my, sx = t.x + Math.sin(t.aim) * mf, sz = t.z + Math.cos(t.aim) * mf;
        w.lob(t.branch === 'b' ? 'iron' : 'button', by, sx, y, sz, p.x, p.z, tt, st.dmg * D, st.radius, 'blast', { ap: st.ap, stun: st.stun, tower: x, onLand: st.count > 1 ? (sh) => { for (let i = 0; i < st.count; i++) { const a = (i / st.count) * 6.283 + w.rng.range(0, 0.6), R = w.rng.range(1.3, 2.7), bx = sh.tx + Math.sin(a) * R, bz = sh.tz + Math.cos(a) * R; w.lob('bead', by, sh.tx, w.ground(sh.tx, sh.tz) + 0.4, sh.tz, bx, bz, w.rng.range(0.38, 0.55), st.dmg * 0.42 * D, 1.5, 'blast', { ap: 2, quiet: true }); } } : null }); break;
      }
      case 'globe': {
        const list = w.query(t.x, t.z, range); for (const m of list) { m.aura = Math.min(m.aura, st.slow); m.coldT = t0 + 0.3; if (st.brittle > 0) { m.brittle = Math.max(m.brittleT > t0 ? m.brittle : 0, st.brittle); m.brittleT = Math.max(m.brittleT, t0 + 0.3); } } if (x.tick % 6 === 0) for (const m of [...list]) w.damage(m, st.dps * D * TICK * 6 * x.rate, 'frost', by, 0, false, true);
        t.targetId = list.length ? list[0].e.id : 0; if (st.stun > 0 && x.cd <= 0 && list.some((m) => !m.dead)) { x.cd = st.period; pulse(w, x, range); w.addZone('frost', t.x, t.z, range, 0.9, by); for (const m of [...w.query(t.x, t.z, range)]) { w.stun(m, st.stun, 'freeze'); w.damage(m, st.dmg * D, 'frost', by, 0); } } else if (st.stun === 0 && x.cd <= 0 && list.length) { x.cd = 2.4; pulse(w, x, range); } break;
      }
      case 'lens': lens(w, x, range, gy + my, D); break;
      case 'leyden': {
        t.ramp = clamp(1 - x.cd / st.period, 0, 1); if (x.cd > 0) break; const list = w.query(t.x, t.z, range); if (!list.length) { x.cd = 0.1; break; }
        if (st.stun > 0) { x.cd = st.period; pulse(w, x, range); w.addZone('static', t.x, t.z, range, 0.6, by); for (const m of [...list]) { w.stun(m, st.stun, 'stun'); w.damage(m, st.dmg * D, 'spark', by, 4); } break; }
        const m = first(w, x, list); if (!m) break; x.cd = st.period; t.shotT = t0; t.targetId = m.e.id; chain(w, by, t.id, [t.x + 0, gy + my, t.z + 0], m, st.count, st.dmg * D, 4.8); break;
      }
      case 'lavender': {
        if (x.cd > 0) break; const list = w.query(t.x, t.z, range); if (t.branch === 'a') {
          const m = first(w, x, list, (q) => (w.isAir(q) ? 40 : 0) - w.remaining(q) * 0.3 + (q.boss ? 10 : 0)); if (!m) { x.cd = 0.15; break; } x.cd = st.period; t.shotT = t0; t.targetId = m.e.id; const d = Math.hypot(m.e.x - t.x, m.e.z - t.z), tt = 0.45 + d * 0.035, p = w.predict(m, tt); t.aim = Math.atan2(p.x - t.x, p.z - t.z);
          w.lob('mothball', by, t.x + Math.sin(t.aim) * mf, gy + my, t.z + Math.cos(t.aim) * mf, p.x, p.z, tt, st.dmg * D, st.radius, 'blast', { ty: w.ground(p.x, p.z) + m.e.alt + m.h * 0.4, airMul: 1 + st.bonus, ap: 6, poison: st.dps * D, tower: x }); break;
        }
        const m = first(w, x, list, (q) => -w.remaining(q) * 0.4 - (q.poisonT > t0 + 1 ? 30 : 0) + (q.boss ? 6 : 0) + Math.min(12, q.e.hp / (st.dps * 6)) + (q.mode === 'raid' ? -20 : 0)); if (!m) { x.cd = 0.15; break; } x.cd = st.period; t.shotT = t0; t.targetId = m.e.id; const p = w.predict(m, 0.9);
        w.addZone(t.branch === 'b' ? 'drowsy' : 'smoke', p.x, p.z, st.radius, 4.2, by, { dps: st.dps * D, src: 'smoke', mul: st.stun }); w.emit({ e: 'pulse', tower: t.id, type: t.type, x: p.x, z: p.z, r: st.radius }); break;
      }
      case 'toybox': toybox(w, x, D); break;
      case 'musicbox': if (st.stun > 0 && x.cd <= 0) { const l = w.query(t.x, t.z, range).filter((m) => m.sleepT < t0 && !m.boss).sort((a, b) => w.remaining(a) - w.remaining(b)).slice(0, st.count); if (l.length) { x.cd = st.period; pulse(w, x, range); for (const m of l) w.stun(m, st.stun, 'sleep'); } else x.cd = 0.2; } else if (st.stun === 0 && x.tick % 60 === 0 && s.phase === 'wave') pulse(w, x, range); break;
      case 'moneybox': if (t.branch === 'b') for (const p of s.pickups) if (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin') && w.time - p.bornT > 0.7) { const dx = t.x - p.x, dz = t.z - p.z, d2 = dx * dx + dz * dz; if (d2 < range * range) { const d = Math.sqrt(d2) || 1; const v = Math.min(d, 9 * TICK); p.x += (dx / d) * v; p.z += (dz / d) * v; if (d < 0.8) { w.bank(p.value, t.x, t.z, p.kind, -1); p.value = 0; } } } break;
      case 'pins':
        if (w.team.mend > 0 && t.hp < t.maxHp) t.hp = Math.min(t.maxHp, t.hp + t.maxHp * w.team.mend * TICK);
        if (st.slow < 1) { for (const m of w.query(t.x, t.z, range)) if (!w.isAir(m)) m.aura = Math.min(m.aura, st.slow); if (!x.zone) { x.zone = w.addZone('sticky', t.x, t.z, range, 1e6, by).z; } }
        if (t.branch === 'a' && x.cd <= 0) { x.cd = st.period; let n = 0; for (const m of [...w.query(t.x, t.z, 1.7)]) if (!w.isAir(m)) { w.damage(m, st.dmg * 0.55 * D, 'thorn', by, 4); n++; } if (n) t.shotT = t0; } break;
    }
  }
}
/** Pointer: what a hero with that charm aims at, if it is among these. */
function aimed(w: World, near: Mob[]): { m: Mob; k: number } | null { for (const h of w.heroes) if (h.m.spotter > 0 && h.h.targetId) { const m = near.find((q) => q.e.id === h.h.targetId); if (m) return { m, k: h.m.spotter }; } return null; }
function pulse(w: World, x: TowerX, r: number): void { x.t.shotT = w.time; w.emit({ e: 'pulse', tower: x.t.id, type: x.t.type, x: x.t.x, z: x.t.z, r }); }
/** Lightning from `from` through up to `n` pests. Used by the jars and by woollen socks. */
export function chain(w: World, by: number, tower: number, from: [number, number, number], m: Mob, n: number, dmg: number, reach: number): void {
  const pts: [number, number, number][] = [from]; const seen: Mob[] = []; let cur: Mob | null = m, d = dmg; while (cur && seen.length < n) {
    seen.push(cur); const cx: number = cur.e.x, cz: number = cur.e.z; pts.push([cx, cur.y, cz]); w.damage(cur, d, 'spark', by, 3); d *= 0.93; let b: Mob | null = null, bd = 1e9; const l: Mob[] = w.query(cx, cz, reach, 1); for (const o of l) { if (seen.includes(o)) continue; const q = (o.e.x - cx) ** 2 + (o.e.z - cz) ** 2; if (q < bd) { bd = q; b = o; } } cur = b;
  } w.emit({ e: 'chain', pts, tower });
}
function lens(w: World, x: TowerX, range: number, y: number, D: number): void {
  const t = x.t, st = x.st, by = 100 + t.id; const lit = w.state.lamp.r > 0 && (t.x - w.lampX) ** 2 + (t.z - w.lampZ) ** 2 < w.state.lamp.r ** 2; const sun = Math.max(lit ? 1 : 0, daylight(w.state.day)) * (1 - 0.6 * w.state.dim); const src: HitSrc = 'beam'; const list = w.query(t.x, t.z, range);
  if (t.branch === 'b') {
    const m = first(w, x, list); t.targetId = m ? m.e.id : 0; if (!m) { t.beams = []; t.ramp = Math.max(0, t.ramp - TICK * 0.7); return; } t.ramp = Math.min(1, t.ramp + TICK / LENS_RAMP.time);
    x.sweep += TICK * 1.15; const want = Math.atan2(m.e.x - t.x, m.e.z - t.z) + Math.sin(x.sweep) * 0.42; t.aim = wrapAngle(lerpAngle(t.aim, want, 0.12)); t.pitch += (Math.atan2(m.y - y, Math.hypot(m.e.x - t.x, m.e.z - t.z)) - t.pitch) * 0.1; t.shotT = w.time;
    const sx = Math.sin(t.aim), sz = Math.cos(t.aim); const ids: number[] = []; for (const o of [...list]) { const dx = o.e.x - t.x, dz = o.e.z - t.z, along = dx * sx + dz * sz; if (along < 0 || Math.abs(dx * sz - dz * sx) > st.radius + o.r) continue; if (ids.length < 10) ids.push(o.e.id); w.damage(o, st.dps * (0.6 + 0.9 * t.ramp) * sun * x.rate * D * TICK, src, by, 0, false, true); } t.beams = ids; return;
  }
  for (let i = x.targets.length - 1; i >= 0; i--) { const m = w.byId.get(x.targets[i]); if (!m || m.dead || m.burrow > 0 || w.dist2(m, t.x, t.z) > (range + 0.8 + m.r) ** 2) { x.targets.splice(i, 1); x.ramps.splice(i, 1); } }
  while (x.targets.length < st.count) { const m = first(w, x, list.filter((q) => !x.targets.includes(q.e.id)), (q) => -w.remaining(q) + Math.min(25, q.e.hp / (st.dps * 2)) + (q.boss ? 20 : 0) + (q.mode === 'lamp' ? 50 : 0)); if (!m) break; x.targets.push(m.e.id); x.ramps.push(t.ramp * LENS_RAMP.keep); }
  let sum = 0; for (let i = 0; i < x.targets.length; i++) { x.ramps[i] = Math.min(1, x.ramps[i] + (TICK * x.rate) / LENS_RAMP.time); sum += x.ramps[i]; const m = w.byId.get(x.targets[i])!; w.damage(m, st.dps * (1 + (LENS_RAMP.max - 1) * x.ramps[i]) * sun * x.rate * D * TICK, src, by, 0, false, true); }
  t.beams = [...x.targets]; t.targetId = x.targets[0] ?? 0; t.ramp = x.targets.length ? sum / x.targets.length : Math.max(0, t.ramp - TICK * 0.8); if (x.targets.length) { const m = w.byId.get(x.targets[0])!; face(t, m, y, m.y, 0.35); t.shotT = w.time; }
}
function toybox(w: World, x: TowerX, D: number): void {
  const st = x.st, t = x.t, r = x.rally, nut = t.branch === 'a'; if (!r) return; x.soldiers = x.soldiers.filter((s) => s.s.hp > 0); if (x.respawn > 0) x.respawn -= TICK * x.rate;
  if (x.soldiers.length < st.count && x.respawn <= 0) {
    const i = [0, 1, 2, 3, 4, 5].find((k) => !x.soldiers.some((s) => s.slot === k)) ?? 0; const p = w.paths[r.path], drum = t.branch === 'b' && i === 0; const c = p.at(clamp(r.s + (drum ? 1.8 : i > 2 ? 1.1 : 0), 0, p.length), nut || drum ? 0 : (((i % 3) + (i > 2 ? 0.5 : 0)) - 1) * 1.05);
    const sx = addSoldier(w, nut ? 'nutcracker' : drum ? 'drummer' : 'tin', t.x, t.z, c.x, c.z, st.hp * w.team.barrier, { owner: 100 + t.id, by: 100 + t.id, dmg: st.dmg * D, period: st.period, cleave: nut ? st.radius : 0, ap: st.ap, src: x, slot: i }); x.soldiers.push(sx);
    if (x.muster > 0) x.muster--; x.respawn = x.muster > 0 || w.state.phase === 'build' ? 0.5 : nut ? 14 : 5; t.shotT = w.time;
  } else if (x.soldiers.length >= st.count) x.respawn = Math.max(x.respawn, nut ? 14 : 5);
}
