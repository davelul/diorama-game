/** Tin soldiers, guards, the nutcracker, the marching band, and one spectral stag. */
import { CHARMS } from '@/content/charms';
import { clamp, lerpAngle, wrapAngle } from '@/core/math';
import type { SoldierKind } from './types';
import { TICK, type Mob, type SoldierX, type World } from './world';
import type { Soldier } from './types';

export function addSoldier(w: World, kind: SoldierKind, x: number, z: number, hx: number, hz: number, hp: number, o: Partial<SoldierX> & { owner: number; ttl?: number }): SoldierX {
  const dir = Math.atan2(hx - x, hz - z); const s: Soldier = { id: w.nextId++, kind, owner: o.owner, x, z, px: x, pz: z, dir, pdir: dir, hp, maxHp: hp, shotT: -9, moving: 0, ttl: o.ttl ?? 9999 };
  const { owner: _o, ttl: _t, ...rest } = o; const sx: SoldierX = { s, hx, hz, target: null, dmg: 0, cd: 0, period: 0.9, cleave: 0, ap: 0, src: null, by: -1, idle: 0, slot: 0, webT: -1, keg: 0, kegDmg: 0, run: null, ...rest }; w.soldiers.push(sx); w.state.soldiers.push(s); return sx;
}
export function hurtSoldier(w: World, s: Soldier, dmg: number, by: Mob, quiet = false): void {
  if (s.hp <= 0 || s.kind === 'stag') return; const x = w.soldiers.find((q) => q.s === s); if (w.team.parade > 0 && x?.src && 'tuned' in x.src && x.src.tuned) dmg *= 1 - w.team.paradeLess; s.hp -= dmg; if (x) { x.idle = 0; if (!x.target && !quiet) x.target = by; } if (s.hp <= 0) { s.hp = 0; if (x) x.target = null; }
}
const holdable = (m: Mob, s: Soldier, t: number): boolean => !m.dead && !m.air && m.burrow <= 0 && m.roll <= 0 && m.mode === 'road' && !m.boss && m.d.id !== 'stag' && m.confT < t && m.slipT <= t && (m.held === null || m.held === s || m.held.hp <= 0);
const fightable = (m: Mob, w: World): boolean => !m.dead && m.burrow <= 0 && !w.isAir(m);

export function updateSoldiers(w: World): void {
  const t = w.time;
  for (const x of w.soldiers) {
    const s = x.s; s.px = s.x; s.pz = s.z; s.pdir = s.dir; if (s.hp <= 0) continue; s.ttl -= TICK; if (s.ttl <= 0) { s.hp = 0; continue; }
    if (x.run) { charge(w, x); continue; } if (x.webT > t) { s.moving = 0; continue; }
    x.idle += TICK; if (x.idle > 3 && s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.06 * TICK); if (x.cd > 0) x.cd -= TICK * (x.src && 'rate' in x.src ? x.src.rate : 1);
    let m = x.target; if (m && (!fightable(m, w) || (m.e.x - x.hx) ** 2 + (m.e.z - x.hz) ** 2 > 5.2 * 5.2 || (((m.held && m.held !== s && m.held.hp > 0) || m.slipT > t) && w.state.tick % 10 === 0))) m = x.target = null;
    if (!m && s.kind !== 'drummer' && (w.state.tick + s.id) % 4 === 0) {
      let b: Mob | null = null, bs = -1e9; for (const o of w.query(x.hx, x.hz, 3.8, 1)) { if (!fightable(o, w)) continue; const h = holdable(o, s, t); const v = (h ? 100 : 0) - Math.sqrt((o.e.x - s.x) ** 2 + (o.e.z - s.z) ** 2) + (o.held ? -20 : 0); if (v > bs) { bs = v; b = o; } } m = x.target = b;
    }
    let tx = x.hx, tz = x.hz, stop = 0.05; if (m) { const n = nearestPart(w, m, s.x, s.z); tx = n.x; tz = n.z; stop = m.r + 0.6; x.idle = 0; }
    const dx = tx - s.x, dz = tz - s.z, d = Math.sqrt(dx * dx + dz * dz); s.moving = 0;
    if (d > stop) { const v = Math.min(d - stop, 3.8 * TICK); s.x += (dx / d) * v; s.z += (dz / d) * v; s.moving = clamp(v / (3.8 * TICK), 0, 1); }
    if (d > 0.15) s.dir = wrapAngle(lerpAngle(s.dir, Math.atan2(dx, dz), 0.25));
    if (m && d < stop + 0.35) { const dmg = x.dmg * (w.team.parade > 0 && x.src && 'tuned' in x.src && x.src.tuned ? 1 + w.team.parade : 1);
      if (holdable(m, s, t)) m.held = s;
      if (x.cd <= 0) { x.cd = x.period; s.shotT = t; if (x.cleave > 0) w.blast(m.e.x, m.e.z, x.cleave, dmg, 'melee', x.by, { ap: x.ap, ground: true, flat: true }); else w.damage(m, dmg, 'melee', x.by, x.ap); }
    } else if (m && m.held === s) m.held = null;
  }
  for (const x of w.soldiers) if (x.s.hp > 0 && !x.run) for (const y of w.soldiers) { if (y === x || y.s.hp <= 0 || y.run) continue; const dx = x.s.x - y.s.x, dz = x.s.z - y.s.z, d2 = dx * dx + dz * dz; if (d2 < 0.55 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (0.74 - d) * 0.2; x.s.x += (dx / d) * k; x.s.z += (dz / d) * k; } }
  if (w.soldiers.some((x) => x.s.hp <= 0)) {
    for (const x of w.soldiers) if (x.s.hp <= 0 && x.keg > 0) { const { x: kx, z: kz } = x.s; w.emit({ e: 'charmfx', by: Math.max(0, x.by), id: 'powderkegs', x: kx, z: kz, r: x.keg }); w.blast(kx, kz, x.keg, x.kegDmg, 'blast', x.by, { ap: 8, knock: 1.2, stun: 0.4 }); x.keg = 0; }
    w.soldiers = w.soldiers.filter((x) => x.s.hp > 0); w.state.soldiers = w.state.soldiers.filter((s) => s.hp > 0); }
}
const np = { x: 0, z: 0 };
function nearestPart(w: World, m: Mob, x: number, z: number): { x: number; z: number } { np.x = m.e.x; np.z = m.e.z; if (m.segs) { let b = (m.e.x - x) ** 2 + (m.e.z - z) ** 2; for (let i = 0; i < m.segN * 2; i += 2) { const d = (m.segs[i] - x) ** 2 + (m.segs[i + 1] - z) ** 2; if (d < b) { b = d; np.x = m.segs[i]; np.z = m.segs[i + 1]; } } } void w; return np; }
/** The Wild Hunt: gallops against the traffic, from the Lamp to the edge of the world. */
function charge(w: World, x: SoldierX): void {
  const s = x.s, r = x.run!; if (r.wait > 0) { r.wait -= TICK; return; } r.s -= 15 * TICK; if (r.s <= 0) { s.hp = 0; return; } const p = r.path.at(r.s, 0); s.x = p.x; s.z = p.z; s.dir = Math.atan2(-p.tx, -p.tz); s.moving = 1;
  for (const m of [...w.query(s.x, s.z, r.width, 1)]) { if (r.hits.has(m.e.id)) continue; if (w.isAir(m) && !m.boss && m.e.alt > 3.2) continue; r.hits.add(m.e.id); s.shotT = w.time; w.stun(m, r.stun, 'stun'); w.knock(m, 2.5); w.damage(m, x.dmg, 'melee', x.by, 8); if (r.rime && !m.dead) { const F = CHARMS.frostriders.v; w.stun(m, F.dur, 'freeze'); m.brittle = Math.max(m.brittleT > w.time ? m.brittle : 0, F.brittle); m.brittleT = w.time + F.brittleT; } }
}
