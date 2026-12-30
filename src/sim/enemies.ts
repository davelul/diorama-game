/** Pest behaviour: walking the road, queueing, hunting, burrowing, rolling, chewing. Bosses add their fights in bosses.ts. */
import { clamp, lerpAngle, wrapAngle } from '@/core/math';
import { hurtHero } from './heroes';
import { hurtSoldier } from './soldiers';
import { slide } from './move';
import { damageBarricade, jamTower } from './towers';
import { bossThink } from './bosses';
import { EF, SEG, TICK, type HeroX, type Mob, type TowerX, type World } from './world';

const ps = { x: 0, z: 0, tx: 0, tz: 0 };
const LAMP_BITE = 1.5;

export function updateMobs(w: World): void {
  const t = w.time; queue(w);
  for (const m of w.mobs) {
    if (m.dead) continue; const e = m.e; e.px = e.x; e.pz = e.z; e.pdir = e.dir;
    // damage over time
    if (m.burnT > t) w.damage(m, m.burn * m.burnN * TICK, 'fire', m.burnBy, 0, false, true);
    if (!m.dead && m.poisonT > t) w.damage(m, m.poison * TICK, 'smoke', m.poisonBy, 0, false, true);
    if (m.dead) continue; w.flushDot(m);
    if (e.act && t > e.actT + e.actD && e.act !== 'chew') e.act = '';
    if (m.atk > 0) m.atk -= TICK;
    const out = m.stunT > t || m.freezeT > t || m.sleepT > t; const conf = m.confT > t; let flags = m.elite ? EF.ELITE : 0;
    let mul = m.aura; m.aura = 1; if (m.slowT > t && m.slow < mul) mul = m.slow; if (m.stitchT > t && mul > 0.5) mul = 0.5; mul = 1 - (1 - mul) * (0.25 + 0.75 * m.cc);
    if (mul < 0.98) flags |= EF.SLOWED; if (m.freezeT > t) flags |= EF.FROZEN; if (m.stunT > t) flags |= EF.STUNNED; if (m.sleepT > t) flags |= EF.ASLEEP; if (m.burnT > t) flags |= EF.BURNING; if (m.poisonT > t) flags |= EF.POISONED; if (m.stitchT > t) flags |= EF.STITCHED; if (m.brittleT > t) flags |= EF.BRITTLE; if (conf) flags |= EF.CONFUSED; if (m.healT > t) flags |= EF.HEALING; if (e.shield > 0) flags |= EF.SHIELDED;
    let speed = out ? 0 : m.base * mul * m.haste; let bites = !out;
    if (m.boss) { if (!out) speed = bossThink(w, m, speed); }
    else if (!out) speed = think(w, m, speed, mul);
    if (m.dead) continue;
    // knockback and pushes walk the pest backwards
    let back = m.push; m.push = 0; if (m.kb > 0) { const k = Math.min(m.kb, Math.max(3, m.kb * 7) * TICK); m.kb -= k; if (m.kb < 0.02) m.kb = 0; back += k / TICK; }
    const x0 = e.x, z0 = e.z; const v = speed - back;
    if (m.mode === 'road') roadStep(w, m, v, conf); else if (m.mode === 'lamp') { if (back > 0.5) { m.mode = 'road'; roadStep(w, m, -back, false); } else lampStep(w, m, out); } else freeStep(w, m, speed, back);
    if (m.held && (m.held.hp <= 0 || m.mode !== 'road')) m.held = null; if (m.held) { flags |= EF.ATTACKING; if (!out && m.atk <= 0) { m.atk = 0.95; hurtSoldier(w, m.held, m.bite, m); } }
    if (m.block >= 0) flags |= EF.ATTACKING; if (m.mode === 'lamp') flags |= EF.ATTACKING;
    m.vx = (e.x - x0) / TICK; m.vz = (e.z - z0) / TICK; e.speed = Math.max(0, m.held || m.block >= 0 || m.mode === 'lamp' ? 0 : Math.min(speed, Math.hypot(m.vx, m.vz) + 0.3)); const walked = Math.hypot(e.x - x0, e.z - z0); e.walk += walked;
    if (mul < 0.45 && walked < 0.02) flags |= EF.STUCK; if (m.roll > 0) flags |= EF.ROLLING; if (m.burrow > 0) flags |= EF.BURROWED; e.flags = flags;
    // altitude
    const alt = altitude(w, m, out); e.alt += clamp(alt - e.alt, -4.5 * TICK, 4 * TICK); m.y = w.ground(e.x, e.z) + e.alt + m.h * 0.5;
    if (m.segs) trail(m);
    // bites for heroes who stand too close
    if (bites && m.atk <= 0 && m.burrow <= 0 && e.act !== 'summon' && e.act !== 'curl') for (const h of w.heroes) {
      if (h.h.state !== 'alive') continue; const rr = m.r + 0.85; if (w.dist2(m, h.h.x, h.h.z) > rr * rr || m.e.alt > 1.75) continue;
      m.atk = m.boss ? 1.1 : 0.9; m.bitT = t; hurtHero(w, h, m.bite * (m.boss ? 0.7 : 1), m, m.boss ? 2 : 0); if (m.mode === 'hunt') m.stings++; break;
    }
  }
}
function altitude(w: World, m: Mob, out: boolean): number {
  if (m.burrow > 0) return -1.1; if (!m.air) return 0; if (out && !m.boss) return 0.5;
  if (m.e.act === 'dive') return 0.5; if (m.mode === 'hunt') return m.e.act === 'charge' ? 0.9 : 1.6;
  if (m.mode === 'lamp') return clamp(w.def.lamp.y - w.ground(m.e.x, m.e.z), m.d.alt * 0.8, 7) + Math.sin(w.time * 2.3 + m.ang * 3) * 0.35;
  return m.d.alt + Math.sin(w.time * 1.7 + m.ang) * 0.25;
}
/** Long bodies follow the head along the road. */
function trail(m: Mob): void { const s = m.segs!; for (let i = 0; i < SEG.n; i++) { const p = m.path.at(Math.max(0, m.e.s - (i + 1) * SEG.gap * m.e.scale), m.e.lane, ps); s[i * 2] = p.x; s[i * 2 + 1] = p.z; } }

/** Softly keep pests on the same road from standing inside each other: shuffle sideways, and queue when there is no room. */
const lanes: Mob[][] = [];
function queue(w: World): void {
  const n = w.paths.length + w.airPaths.length; while (lanes.length < n) lanes.push([]); for (let i = 0; i < n; i++) lanes[i].length = 0;
  for (const m of w.mobs) { m.haste = 1; if (!m.dead && (m.mode === 'road' || (m.mode === 'lamp' && !m.air)) && m.burrow <= 0 && !m.boss) lanes[m.air ? w.paths.length + m.e.path : m.e.path].push(m); }
  for (const l of lanes) {
    if (l.length < 2) continue; l.sort((a, b) => b.e.s - a.e.s || a.e.id - b.e.id);
    for (let i = 1; i < l.length; i++) {
      const m = l[i]; const lim = Math.max(0.1, m.path.width * 0.5 - m.r * 0.8); let block = 1;
      for (let j = i - 1, c = 0; j >= 0 && c < 7; j--, c++) {
        const o = l[j], ds = o.e.s - m.e.s, rr = (m.r + o.r) * 0.92; if (ds > rr + 0.9) break; const dl = m.e.lane - o.e.lane, ad = Math.abs(dl);
        if (ad < rr) {
          const dir = ad < 0.02 ? (m.tie > o.tie ? 1 : -1) : Math.sign(dl); const push = (rr - ad) * 1.6 * TICK; m.laneT = clamp(m.laneT + dir * push * 1.4, -lim, lim); if (o.mode === 'road') o.laneT = clamp(o.laneT - dir * push * 0.6, -(o.path.width * 0.5 - o.r * 0.8), o.path.width * 0.5 - o.r * 0.8);
          if (ds < rr && o.e.speed < m.base) { const slow = o.e.speed / m.base; block = Math.min(block, ds < rr * 0.55 ? Math.min(0.35, slow) : Math.max(slow, (ds / rr) * 0.8)); if (o.held || o.block >= 0 || o.mode === 'lamp') block = Math.min(block, ds < rr * 0.85 ? 0.02 : 0.5); }
        }
      }
      if (m.roll <= 0) m.haste = Math.min(m.haste, block);
    }
  }
}
function roadStep(w: World, m: Mob, v: number, conf: boolean): void {
  const e = m.e, L = m.path.length; const lim = Math.max(0.1, m.path.width * 0.5 - m.r * 0.7); m.block = -1;
  if (conf) v = v > 0 ? -v * 0.85 : v; if (m.held && v > 0) v = 0;
  let s = Math.max(0, e.s + v * TICK);
  if (!m.air && m.burrow <= 0 && v >= 0) for (const b of w.towers) { // barricades
    if (b.t.type !== 'pins') continue; for (const k of b.blocks) { if (k.path !== e.path) continue; const stop = k.s - 0.55 - m.r; if (e.s <= stop + 0.7 && s >= stop) { s = Math.max(e.s, Math.min(s, stop)); if (s >= stop - 0.05) { m.block = b.t.id; atBarricade(w, m, b); } } }
  }
  if (s >= L - 1.2 - m.tie * 1.6 && v > 0) { m.mode = 'lamp'; m.atk = 0.7; w.state.stats.leaked++; m.burrow = 0; m.roll = 0; }
  e.s = Math.min(L, s); e.lane += clamp(clamp(m.laneT, -lim, lim) - e.lane, -1.1 * TICK, 1.1 * TICK);
  const p = m.path.at(e.s, e.lane, ps); e.x = p.x; e.z = p.z; const want = Math.atan2(p.tx, p.tz) + (conf && v < 0 ? Math.PI : 0); e.dir = wrapAngle(lerpAngle(e.dir, want, Math.min(1, TICK * 9)));
}
function atBarricade(w: World, m: Mob, b: TowerX): void {
  if (m.roll > 0) { m.roll = 0; m.ab = 5; damageBarricade(w, b, 34 * w.biteMul, m); w.stun(m, 0.6, 'stun'); return; }
  if (m.stunT > w.time || m.freezeT > w.time || m.sleepT > w.time) return;
  if (m.boss) return;   // bosses have their own table manners
  if (m.atk <= 0) { m.atk = 0.9; damageBarricade(w, b, m.bite * (m.d.id === 'stag' ? 2.2 : 1), m); }
}
function lampStep(w: World, m: Mob, out: boolean): void {
  const e = m.e, s = w.state; const lx = w.lampX, lz = w.lampZ;
  if (m.air) { m.ang += (m.boss ? 0.55 : 1.3) * TICK * (m.tie > 0.5 ? 1 : -1); const R = (m.boss ? 3.4 : 1.7) + m.tie * 0.9; const tx = lx + Math.sin(m.ang) * R, tz = lz + Math.cos(m.ang) * R; if (!out) { const k = Math.min(1, TICK * 3); e.x += (tx - e.x) * k; e.z += (tz - e.z) * k; } e.dir = wrapAngle(lerpAngle(e.dir, Math.atan2(tx - e.x, tz - e.z), 0.15)); }
  else { const p = m.path.at(e.s, e.lane, ps); const k = Math.min(1, TICK * 6); e.x += (p.x - e.x) * k; e.z += (p.z - e.z) * k; e.lane += clamp(m.laneT - e.lane, -1.1 * TICK, 1.1 * TICK); e.dir = wrapAngle(lerpAngle(e.dir, Math.atan2(lx - e.x, lz - e.z), 0.12)); }
  if (!out && m.atk <= 0 && m.burrow <= 0 && s.phase === 'wave') { m.atk = LAMP_BITE; if (e.act !== 'chew') w.act(m, 'chew', 1e4); s.stats.lampBy[e.type] = (s.stats.lampBy[e.type] ?? 0) + m.lamp; hurtLamp(w, m.lamp, e.x, e.z); }
}
export function hurtLamp(w: World, dmg: number, x: number, z: number): void {
  const s = w.state; if (s.phase !== 'wave' || s.lampHp <= 0) return; if (s.lampShield > 0) { const k = Math.min(s.lampShield, dmg); s.lampShield -= k; dmg -= k; }
  s.lampHitT = w.time; if (dmg > 0) { dmg = Math.min(dmg, s.lampHp); s.lampHp -= dmg; s.stats.lampDmg += dmg; if (s.lampHp < 0.01) s.lampHp = 0; } w.emit({ e: 'lamp', dmg: Math.round(dmg * 10) / 10, x, z });
}
/** Off the road: chasing a hero, or walking back. */
function freeStep(w: World, m: Mob, speed: number, back: number): void {
  const e = m.e; let tx: number, tz: number; const h = m.target >= 0 ? w.heroes[m.target] : undefined;
  if (m.mode === 'hunt' && h && h.h.state === 'alive') { tx = h.h.x; tz = h.h.z; if (e.act === 'charge') { tx = m.tx; tz = m.tz; } else if (m.timer > 0) { tx = e.x + (e.x - tx) + Math.sin(m.ang) * 2; tz = e.z + (e.z - tz) + Math.cos(m.ang) * 2; } }
  else { m.mode = 'return'; const q = m.path.nearest(e.x, e.z); const p = m.path.at(Math.max(q.s, 0.5), clamp(e.lane, -0.8, 0.8), ps); tx = p.x; tz = p.z; if (Math.hypot(tx - e.x, tz - e.z) < 0.7) { m.mode = 'road'; e.s = Math.max(q.s, 0.5); m.laneT = clamp(e.lane, -0.8, 0.8); e.lane = m.laneT; return; } }
  let dx = tx - e.x, dz = tz - e.z; const d = Math.hypot(dx, dz) || 1e-4; dx /= d; dz /= d;
  if (m.air) for (const o of w.query(e.x, e.z, 0.6, 2)) if (o !== m && o.air) { const ax = e.x - o.e.x, az = e.z - o.e.z, l = Math.hypot(ax, az) || 1; dx += (ax / l) * 0.5; dz += (az / l) * 0.5; }
  const stop = m.mode === 'hunt' && m.timer <= 0 && e.act !== 'charge' ? m.r + 0.5 : 0; const go = d > stop ? speed : 0; const vx = dx * (go - back * 0.6) * TICK, vz = dz * (go - back * 0.6) * TICK;
  if (m.air) { e.x += vx; e.z += vz; } else { const moved = slide(w.def, e, vx, vz, m.r * 0.7); if (go > 0 && moved < go * TICK * 0.25) { m.leash += TICK * 4; if (m.mode === 'return') { m.stings += 1; if (m.stings > 40) { const q = m.path.nearest(e.x, e.z); m.mode = 'road'; e.s = q.s; m.stings = 0; } } } }
  if (d > 0.3) e.dir = wrapAngle(lerpAngle(e.dir, Math.atan2(dx, dz), Math.min(1, TICK * 10)));
}
export const nearestHero = (w: World, x: number, z: number, r: number): HeroX | null => { let b: HeroX | null = null, bd = r * r; for (const h of w.heroes) { if (h.h.state !== 'alive') continue; const d = (h.h.x - x) ** 2 + (h.h.z - z) ** 2; if (d < bd) { bd = d; b = h; } } return b; };

/** Species-specific behaviour; returns the speed to walk at. */
function think(w: World, m: Mob, speed: number, mul: number): number {
  const e = m.e, t = w.time; if (m.timer > 0) m.timer -= TICK; if (m.ab > 0) m.ab -= TICK;
  switch (m.d.id) {
    case 'pillbug':
      if (m.roll > 0) { m.roll -= TICK; if (m.roll <= 0) m.ab = w.rng.range(5, 8); if (m.held) m.held = null; return speed * 2.9; }
      if (m.mode === 'road' && !m.held && m.block < 0 && (m.ab <= 0 || (m.first && e.hp < e.maxHp * 0.55)) && e.s > 6) { m.first = false; m.roll = 2.4; w.act(m, 'curl', 0.35); } if (e.act === 'curl') return 0; return speed;
    case 'larva': if (m.first && e.shield <= 0) { m.first = false; w.act(m, 'roar', 0.4); } return m.first ? speed : speed * 2;
    case 'woodworm':
      if (m.mode !== 'road') { m.burrow = 0; return speed; }
      if (m.burrow > 0) { m.burrow -= TICK; if (m.burrow <= 0 || m.path.length - e.s < 5) { m.burrow = 0; m.ab = w.rng.range(3.5, 5); } return m.base * 1.25; }
      if (m.ab <= 0 && e.s > 4 && m.path.length - e.s > 12 && !m.held) { m.burrow = w.rng.range(2.6, 3.6); m.block = -1; w.emit({ e: 'act', id: e.id, act: 'dive', x: e.x, z: e.z, dur: m.burrow }); } return speed;
    case 'earwig': hunt(w, m, 9.5, 11, 13); return m.mode === 'hunt' ? speed * 1.2 : speed;
    case 'hornet': {
      hunt(w, m, 13, 16, 18); if (m.mode !== 'hunt') return speed; const h = w.heroes[m.target]; if (!h) return speed; const d = Math.hypot(h.h.x - e.x, h.h.z - e.z);
      if (e.act === 'windup') return 0; if (e.act === 'charge') return speed * 2.7;
      if (m.phase === 1) { m.phase = 0; m.tx = h.h.x + (h.h.x - e.x) * 0.35; m.tz = h.h.z + (h.h.z - e.z) * 0.35; w.act(m, 'charge', 0.55); m.timer = 0; m.atk = 0; m.ab = 2.6; return speed; }
      if (m.ab <= 0 && d < 5.5 && d > 1.5) { w.act(m, 'windup', 0.45); m.phase = 1; return 0; } if (t - m.bitT < 0.1) m.timer = 0.9; return speed;
    }
    case 'weevil':
      if (e.act === 'spit') return 0;
      if (m.ab <= 0 && !m.held && e.s > 3) {
        let b: TowerX | null = null, bd = 8.5 * 8.5; for (const x of w.towers) { if (x.t.type === 'pins' || x.t.type === 'moneybox' || x.t.disabledT > 0.5) continue; const d = (x.t.x - e.x) ** 2 + (x.t.z - e.z) ** 2; if (d < bd) { bd = d; b = x; } }
        if (b) { const tw = b; m.ab = 8.5; w.act(m, 'spit', 0.7); e.dir = Math.atan2(tw.t.x - e.x, tw.t.z - e.z); w.after(0.4, () => { if (m.dead) return; w.lob('spit', -1, e.x, m.y + 0.3, e.z, tw.t.x, tw.t.z, 0.35 + Math.sqrt(bd) / 14, 0, 0, 'smoke', { ty: w.ground(tw.t.x, tw.t.z) + 2, onLand: () => jamTower(w, tw, 4.5) }); }); return 0; } m.ab = 0.4;
      } return speed;
    case 'mold':
      if (m.ab <= 0) { m.ab = 1; let sum = 0; for (const o of w.query(e.x, e.z, 4.6, 2)) if (o !== m && o.d.id !== 'mold' && o.e.hp < o.e.maxHp) { const h = Math.min(o.e.maxHp - o.e.hp, (o.boss ? 0.004 : 0.045) * o.e.maxHp + (o.boss ? 0 : 2 * m.hpMul)); o.e.hp += h; o.healT = t + 1; sum += h; } if (sum > 0) w.emit({ e: 'heal', what: 'enemy', id: e.id, x: e.x, z: e.z, value: Math.round(sum) }); } return speed;
    case 'stag': {
      if (m.held) m.held = null; for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && (s.x - e.x) ** 2 + (s.z - e.z) ** 2 < 2.4 && m.atk <= 0) { m.atk = 0.55; hurtSoldier(w, s, m.bite * 1.4, m); }
      if (e.act === 'windup') return 0; if (m.phase === 1) { m.phase = 2; w.act(m, 'charge', 3); }
      if (m.phase === 2) { if (m.block >= 0) { const b = w.towers.find((x) => x.t.id === m.block); if (b) damageBarricade(w, b, 190 * w.biteMul * (m.elite ? 1.5 : 1), m); m.phase = 0; m.ab = 7; e.act = ''; w.stun(m, 0.9, 'stun'); return 0; } if (!e.act) { m.phase = 0; m.ab = 6; } return m.base * Math.max(mul, 0.7) * 3.4; }
      if (m.ab <= 0) { for (const b of w.towers) if (b.t.type === 'pins') for (const k of b.blocks) if (k.path === e.path && k.s - e.s > 3 && k.s - e.s < 10) { m.phase = 1; w.act(m, 'windup', 0.8); w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: m.r, dir: e.dir, len: k.s - e.s, dur: 0.8 }); return 0; } m.ab = 0.3; } return speed;
    }
  }
  return speed;
}
/** Leave the road for a hero within `see`; give up beyond `leash` from the road or after a while. */
function hunt(w: World, m: Mob, see: number, secs: number, leash: number): void {
  if (m.confT > w.time) return;
  if (m.mode === 'road') { if (m.leash > 0) { m.leash -= TICK * 1.5; return; } if (m.held || m.block >= 0) return; const h = nearestHero(w, m.e.x, m.e.z, see); if (h) { m.mode = 'hunt'; m.target = h.h.id; m.leash = 0; m.stings = 0; m.ab = 1; } return; }
  if (m.mode !== 'hunt') return; m.leash += TICK; const h = w.heroes[m.target]; if (!h || h.h.state !== 'alive' || m.leash > secs || m.stings >= 5 || (h.h.x - m.e.x) ** 2 + (h.h.z - m.e.z) ** 2 > leash * leash) { m.mode = 'return'; m.leash = 5; m.stings = 0; m.phase = 0; if (m.e.act) m.e.act = ''; }
}
