/** Arrows, buttons, webs and lingering clouds. */
import { onArrowHit } from './heroes';
import { cutLine } from './blade';
import { drawIn, inkBurst, pool, seek } from './quill';
import { hurtSoldier } from './soldiers';
import { TICK, type Mob, type Shot, type World, type ZoneX } from './world';

/** Closest distance² from point c to segment a→b, and where along it. */
function seg(ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l > 0 ? ((cx - ax) * dx + (cz - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - cx, ez = az + dz * t - cz; return ex * ex + ez * ez; }

export function updateShots(w: World): void {
  let gone = false; const list = w.shots; const n = list.length;
  for (let i = 0; i < n; i++) {
    const s = list[i], p = s.p; if (s.ttl <= -50) { gone = true; continue; } p.px = p.x; p.py = p.y; p.pz = p.z; const dt = TICK;
    if (s.lob) {
      p.vy -= s.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; s.tt -= dt;
      if (s.tt <= 0) { p.x = s.tx; p.y = s.ty; p.z = s.tz; w.emit({ e: 'impact', kind: p.kind, x: p.x, y: p.y, z: p.z, r: s.r }); if (s.dmg > 0 && s.r > 0) { if (s.poison > 0) for (const m of w.query(s.tx, s.tz, s.r, 3)) w.poison(m, s.poison, 3, p.owner); w.blast(s.tx, s.tz, s.r, s.dmg, s.src, p.owner, { ap: s.ap, stun: s.stun, ground: s.airMul === 0, airMul: s.airMul || 1 }); } s.onLand?.(s); s.ttl = -99; gone = true; }
      continue;
    }
    if (s.seek) seek(w, s);
    else if (s.target > 0) {   // a whisper of steering, so a pest that suddenly stops is still hit
      const m = w.byId.get(s.target); if (m && !m.dead && m.burrow <= 0 && !s.hits.includes(s.target)) { const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz), dx = m.e.x + m.vx * 0.06 - p.x, dz = m.e.z + m.vz * 0.06 - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1; const c = (p.vx * dx + p.vz * dz) / (v * d); if (c > 0.6) { const k = Math.min(1, 0.25 + 1.5 / d) * 0.8; const nx = p.vx / v + (dx / d - p.vx / v) * k, nz = p.vz / v + (dz / d - p.vz / v) * k, l = Math.sqrt(nx * nx + nz * nz) || 1; p.vx = (nx / l) * v; p.vz = (nz / l) * v; const tt = Math.max(0.05, d / v); p.vy = (m.y - p.y) / tt + 0.5 * s.g * tt; } } else if (m === undefined || m.dead) s.target = 0;
    }
    p.vy -= s.g * dt; const ax = p.x, az = p.z; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; s.ttl -= dt;
    if (s.pierce > 0 || s.ttl < 0.3) { const g = w.ground(p.x, p.z) + 0.5; if (s.pierce > 0 && p.y < g) { p.y = g; p.vy = Math.max(p.vy, 0); } }   // bolts skim the ground instead of diving into it
    const near = w.query((ax + p.x) / 2, (az + p.z) / 2, Math.sqrt((p.x - ax) ** 2 + (p.z - az) ** 2) * 0.5 + s.w, 0); let hit: Mob | null = null;
    if (near.length) {
      if (near.length > 1) near.sort((a, b) => (a.e.x - ax) ** 2 + (a.e.z - az) ** 2 - (b.e.x - ax) ** 2 - (b.e.z - az) ** 2 || a.e.id - b.e.id);
      for (const m of [...near]) {
        if (m.dead || s.hits.includes(m.e.id)) continue; const rr = m.r + s.w; let d2 = seg(ax, az, p.x, p.z, m.e.x, m.e.z); if (d2 > rr * rr && m.segs) for (let k = 0; k < m.segN * 2; k += 2) d2 = Math.min(d2, seg(ax, az, p.x, p.z, m.segs[k], m.segs[k + 1])); if (d2 > rr * rr) continue;
        const dy = Math.abs(p.y - m.y); if (dy > (w.isAir(m) ? 1.1 : 1.5) + m.h * 0.5 && m.e.id !== s.target) continue;
        hit = m; strike(w, s, m); if (s.ttl <= -50) break;
      }
    }
    void hit; if (s.ttl > -50 && (s.ttl <= 0 || p.y < w.ground(p.x, p.z) - 0.15)) { if (Math.abs(p.x) < 40 && Math.abs(p.z) < 40) w.emit({ e: 'impact', kind: p.kind, x: p.x, y: Math.max(p.y, w.ground(p.x, p.z)), z: p.z, r: 0 }); s.ttl = -99; } if (s.ttl <= -50) gone = true;
  }
  if (gone) { w.shots = w.shots.filter((s) => s.ttl > -50); w.state.projectiles = w.shots.map((s) => s.p); }
}
function strike(w: World, s: Shot, m: Mob): void {
  const p = s.p, by = p.owner; s.hits.push(m.e.id); let dmg = s.dmg; if (s.hero) dmg = onArrowHit(w, s.hero, s, m, dmg); if (s.knock > 0) w.knock(m, s.knock); if (s.stun > 0) w.stun(m, s.stun, 'stun'); if (s.crack > 0) { m.brittle = Math.max(m.brittleT > w.time ? m.brittle : 0, s.crack); m.brittleT = Math.max(m.brittleT, w.time + s.crackT); }
  w.damage(m, dmg, s.src, by, s.ap, p.crit);
  if (p.kind === 'ink') inkBurst(w, s, m, dmg); else if (s.splash > 0) { w.blast(p.x, p.z, s.splashR, dmg * s.splash, 'blast', by, { ap: s.ap, skip: m.e.id, flat: true }); w.emit({ e: 'impact', kind: p.kind, x: m.e.x, y: m.y, z: m.e.z, r: s.splashR }); }
  if (s.pierce > 0) { s.pierce--; s.dmg *= 0.87; s.target = 0; return; }
  if (s.bounce > 0) {
    s.bounce--; let b: Mob | null = null, bd = 6.5 * 6.5; for (const o of w.query(m.e.x, m.e.z, 6.5, 2)) { if (o.dead || s.hits.includes(o.e.id)) continue; const d = (o.e.x - m.e.x) ** 2 + (o.e.z - m.e.z) ** 2; if (d < bd) { bd = d; b = o; } }
    if (b) { s.dmg *= s.bounceMul; s.target = b.e.id; const v = Math.max(20, Math.sqrt(p.vx * p.vx + p.vz * p.vz)); const d0 = Math.sqrt(bd) || 0.1, q = w.predict(b, d0 / v), dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 0.1; p.vx = (dx / d) * v; p.vz = (dz / d) * v; const tt = d / v; p.vy = (b.y - p.y) / tt + 0.5 * s.g * tt; s.ttl = tt + 0.3; return; }
  }
  s.ttl = -99;
}

/** Rain that keeps to the pests under it. */
function chase(w: World, x: ZoneX): void {
  const z = x.z; if (!x.prey || x.prey.dead || x.prey.burrow > 0) { x.prey = null; let bd = 1e9; for (const m of w.query(z.x, z.z, z.r + 4, 3)) { const d = (m.e.x - z.x) ** 2 + (m.e.z - z.z) ** 2 - (m.boss ? 40 : 0); if (d < bd) { bd = d; x.prey = m; } } }
  const m = x.prey; if (!m) return; const dx = m.e.x - z.x, dz = m.e.z - z.z, d = Math.hypot(dx, dz), v = Math.min(d, x.chase * TICK); if (d > 0.01) { z.x += (dx / d) * v; z.z += (dz / d) * v; }
}
export function updateZones(w: World): void {
  const s = w.state; let gone = false;
  for (const x of w.zones) {
    const z = x.z; if (x.follow) { z.x = x.follow.x; z.z = x.follow.z; } if (x.chase > 0) chase(w, x); if (x.boost > 0) for (const t of w.towers) if ((t.t.x - z.x) ** 2 + (t.t.z - z.z) ** 2 < x.boostR ** 2) { t.key = Math.max(t.keyT > w.time ? t.key : 0, x.boost); t.keyT = Math.max(t.keyT, w.time + 0.2); } z.t += TICK; if (z.t >= z.dur) { gone = true; x.onEnd?.(); continue; } x.tick -= TICK; const beat = x.tick <= 0;
    switch (z.kind) {
      case 'fire': if (beat) { x.tick = 0.25; for (const m of [...w.query(z.x, z.z, z.r, 3)]) if (!w.isAir(m)) { if (x.slow < 1) w.slow(m, x.slow, 0.4); w.damage(m, x.dps * 0.25, 'fire', x.by, 0, false, true); w.burn(m, x.dps * 0.25, 1.2, x.by); } } break;
      case 'smoke': if (beat) { x.tick = 0.2; for (const m of w.query(z.x, z.z, z.r, 3)) w.poison(m, x.dps, 1.6, x.by); } break;
      case 'drowsy': if (beat) { x.tick = 0.2; for (const m of w.query(z.x, z.z, z.r, 3)) { w.poison(m, x.dps, 1.6, x.by); m.expose += 0.2; if (m.boss) w.slow(m, 0.6, 0.5); else if (m.expose > 0.7 && w.confuse(m, x.mul)) m.expose = 0; } } break;
      case 'rainarrows': if (beat) { x.tick = 0.26; for (const m of [...w.query(z.x, z.z, z.r, 3)]) { w.slow(m, x.slow, 0.6); w.damage(m, x.dps, 'arrow', x.by, 2); } for (let i = 0; i < 2; i++) { const a = w.rng.range(0, 6.283), d = Math.sqrt(w.rng.next()) * z.r, ix = z.x + Math.sin(a) * d, iz = z.z + Math.cos(a) * d; w.emit({ e: 'impact', kind: 'rainarrow', x: ix, y: w.ground(ix, iz), z: iz, r: 0 }); } } break;
      case 'seam': if (beat && x.dps > 0) { x.tick = 0.5; cutLine(w, x, 0.5); } break;
      case 'blot': drawIn(w, x); break;
      case 'ink': if (beat) { x.tick = 0.25; pool(w, x); } break;
      case 'spore': if (beat) { x.tick = 0.5; for (const q of s.soldiers) if ((q.x - z.x) ** 2 + (q.z - z.z) ** 2 < z.r * z.r) hurtSoldier(w, q, 5 * w.biteMul, w.mobs[0], true); for (const m of w.query(z.x, z.z, z.r, 3)) if (!m.boss) m.e.hp = Math.min(m.e.maxHp, m.e.hp + m.e.maxHp * 0.02); } break;
      case 'web': for (const q of w.soldiers) if ((q.s.x - z.x) ** 2 + (q.s.z - z.z) ** 2 < z.r * z.r) q.webT = w.time + 0.1; break;
      case 'dust': for (const t of w.towers) if ((t.t.x - z.x) ** 2 + (t.t.z - z.z) ** 2 < z.r * z.r) t.dust = 0.5; break;
    }
  }
  if (gone) { w.zones = w.zones.filter((x) => x.z.t < x.z.dur); s.zones = s.zones.filter((z) => z.t < z.dur); }
}
