/** Heroes: automatic bows, abilities, getting hurt, falling over, getting up again. Walking lives in move.ts. */
import { ABILITY, HEROES, HERO_COMMON } from '@/content/heroes';
import { clamp01, wrapAngle } from '@/core/math';
import { pushHero } from './move';
import { addSoldier } from './soldiers';
import { chain } from './towers';
import { HF, type Hero, type ProjectileKind } from './types';
import { TICK, type HeroX, type HitSrc, type Mob, type Shot, type World } from './world';

const SRC: Partial<Record<ProjectileKind, HitSrc>> = { arrow: 'arrow', bolt: 'bolt', firearrow: 'arrow', needle: 'needle' };
/** Bow damage of one ordinary shot right now. */
export function bowDamage(w: World, x: HeroX): number {
  const m = x.m, s = w.state; let k = m.dmg + (isNight(s.day) ? m.night : 0); if (m.collectCap > 0) k += Math.min(m.collectCap, s.gold / m.collectPer / 100);
  return HEROES[x.h.hero].dmg * k * (1 + 0.055 * (Math.min(s.wave, 40) - 1)) * w.mut.heroDmg;
}
export const isNight = (day: number): boolean => day > 0.52 && day < 0.985;

/** After locomotion: timers, regeneration, stats that the view and prediction read. */
export function tickHero(w: World, x: HeroX): void {
  const h = x.h, m = x.m, t = w.time, d = HEROES[h.hero]; let f = h.flags & HF.DASHING;
  if (h.qCd > 0) h.qCd = Math.max(0, h.qCd - TICK); if (h.shield > 0) h.shield = Math.max(0, h.shield - (t > x.armourT ? 6 : 0.5) * TICK); if (x.crane > 0) x.crane -= TICK;
  h.qCdMax = d.q.cd * m.q; h.dashCdMax = m.dash; h.speed = m.speed * w.mut.heroSpeed * (x.slowT > t ? x.slow : 1); x.slow = 1;
  h.range = m.range * (1 - 0.35 * w.state.dim) * (x.dimT > t ? 0.6 : 1);
  if (h.state === 'down') { down(w, x); h.flags = 0; return; } if (h.state !== 'alive') { h.flags = 0; return; }
  if (t - x.hurtT > HERO_COMMON.regenDelay && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + m.regen * TICK);
  if (w.state.phase === 'wave') h.rCharge = Math.min(1, h.rCharge + (TICK / d.r.cd) * m.ult);
  const moved = Math.hypot(h.x - h.px, h.z - h.pz); if (m.socks > 0 && moved > 0) { x.walked += moved; if (x.walked >= m.socks) { x.walked = 0; x.charged = true; } }
  if (m.steadyRate > 0 && h.stillT >= m.steadyT) f |= HF.STEADY; if (m.fullDraw > 0 && h.stillT >= m.fullDraw) x.bigReady = true; if (h.shield > 0.5) f |= HF.SHIELDED; if (x.hasteT > t || x.dashEnd + m.afterDashT > t && m.afterDash > 0) f |= HF.HASTE; if (x.invulnT > t || h.dashT > 0) f |= HF.INVULN; if (h.rCharge >= 1) f |= HF.NEAR_FULL_ULT; h.flags = f | (h.flags & HF.POURING);
  if (x.strike) strikeTick(w, x);
}
export function endDash(w: World, x: HeroX): void { x.dashEnd = w.time; }

export function rateOf(w: World, x: HeroX): number {
  const h = x.h, m = x.m, t = w.time; let r = 1 + m.rate + x.aura; if (h.flags & HF.STEADY) r += m.steadyRate; if (m.restless > 0 && h.moving > 0.1) r += m.restless; if (x.hasteT > t) r += x.haste; if (m.afterDash > 0 && x.dashEnd + m.afterDashT > t) r += m.afterDash;
  if (m.lampRate > 0 && (h.x - w.lampX) ** 2 + (h.z - w.lampZ) ** 2 < m.lampR ** 2) r += m.lampRate; return r * x.mechRate * w.mut.heroRate;
}
export function shoot(w: World, x: HeroX, focus: number): void {
  const h = x.h, m = x.m, t = w.time, d = HEROES[h.hero]; const rate = rateOf(w, x); x.mechRate = 1; h.shotPeriod = d.period / rate; if (x.cd > 0) x.cd -= TICK * rate;
  if (h.state !== 'alive') { h.targetId = 0; return; }
  // keep the current target unless something is clearly closer; a focused target wins outright
  const list = w.query(h.x, h.z, h.range); let best: Mob | null = null, bd = 1e9; const keep = h.targetId; const foc = focus ? w.byId.get(focus) : undefined;
  if (foc && !foc.dead && foc.burrow <= 0 && w.dist2(foc, h.x, h.z) < (h.range + foc.r) ** 2) best = foc;
  else for (const q of list) { let v = Math.sqrt(w.dist2(q, h.x, h.z)) - q.r; if (q.e.id === keep) v = v * 0.72 - 0.4; if (q.mode === 'lamp') v -= 2; if (q.mode === 'hunt' && q.target === h.id) v -= 1.5; if (v < bd) { bd = v; best = q; } }
  h.targetId = best ? best.e.id : 0; if (best) h.aim = Math.atan2(best.e.x - h.x, best.e.z - h.z); else h.aim = h.dir;
  const y = w.ground(h.x, h.z) + 1.1; if (m.crane > 0 && x.crane <= 0 && list.length) { let c: Mob | null = null, cd = -1; const r2 = m.craneRange ** 2; for (const q of w.query(h.x, h.z, m.craneRange, 1)) { const v = (q.e.x - h.x) ** 2 + (q.e.z - h.z) ** 2; if (q !== best && v > cd && v < r2 * 1.2) { cd = v; c = q; } } c ??= best; if (c) { x.crane = m.cranePeriod / (m.crane * Math.max(1, rate * 0.7)); const a = t * 2 + h.id; w.fire('needle', h.id, h.x + Math.sin(a) * 0.9, y + 1.2, h.z + Math.cos(a) * 0.9, c, 26, bowDamage(w, x) * m.craneMul * (HEROES.linnea.dmg / d.dmg), 'needle', { hero: x, ap: m.ap }); } }
  if (!best || x.cd > 0 || h.dashT > 0) { if (x.cd < 0) x.cd = 0; return; }
  x.cd = Math.max(0, x.cd + d.period); h.shotT = t; x.shots++; const steady = !!(h.flags & HF.STEADY); let dmg = bowDamage(w, x) * (steady ? 1 + m.steadyDmg : 1); const big = m.fullDraw > 0 && x.bigReady; if (big) { dmg *= m.fullDrawMul; x.bigReady = false; h.stillT = Math.min(h.stillT, m.steadyT + 0.01); w.emit({ e: 'charmfx', by: h.id, id: 'fulldraw', x: h.x, z: h.z, r: 1 }); }
  const sx = h.x + Math.sin(h.aim) * 0.5, sz = h.z + Math.cos(h.aim) * 0.5; const src = SRC[d.arrow]!;
  const one = (mul: number, spread: number, quiet: boolean, tgt: Mob | null = best): void => { const crit = w.rng.chance(m.crit); w.fire(d.arrow, h.id, sx, y, sz, tgt, d.arrowSpeed, dmg * mul * (crit ? m.critMul : 1), src, { hero: x, crit, ap: m.ap, pierce: m.pierce + (steady ? m.steadyPierce : 0) + (big ? 20 : 0), bounce: m.bounce, bounceMul: m.bounceMul, splash: m.splash, splashR: m.splashR, knock: d.knock, burn: m.burn, spread: spread || undefined, reach: m.pierce || steady && m.steadyPierce || big ? h.range * 1.35 : spread ? h.range * 1.2 : undefined, quiet }); };
  one(1, 0, false);
  if (m.split > 0) { const others = list.filter((q) => q !== best && !q.dead).sort((a, b) => (a.e.x - h.x) ** 2 + (a.e.z - h.z) ** 2 - (b.e.x - h.x) ** 2 - (b.e.z - h.z) ** 2 || a.e.id - b.e.id); for (let i = 0; i < m.split; i++) if (others[i]) one(m.splitMul, 0, true, others[i]); else one(m.splitMul, (i % 2 ? -1 : 1) * 0.12, true); }
  if (m.volleyEvery > 0 && x.shots % m.volleyEvery === 0) for (let i = 0; i < m.volleyN - 1; i++) one(m.volleyMul, (i % 2 ? -1 : 1) * (0.1 + 0.1 * (i >> 1)), true);
}
/** Everything a hero's arrow does on contact besides raw damage. Returns the final damage. */
export function onArrowHit(w: World, x: HeroX, s: Shot, m: Mob, dmg: number): number {
  const k = x.m, by = x.h.id; if (k.first > 0 && m.e.hp >= m.e.maxHp - 0.01) dmg *= 1 + k.first; if (k.chill < 1) w.slow(m, k.chill, k.chillT); if (s.burn > 0) w.burn(m, s.burn * (bowDamage(w, x) / HEROES[x.h.hero].dmg), k.burnT, by);
  if (k.freeze > 0 && s.p.crit && m.chillImm < w.time) { m.chillImm = w.time + k.freezeIcd; w.stun(m, k.freeze, 'freeze'); }
  if (x.charged) { x.charged = false; w.after(0, () => { const t = m.dead ? w.query(m.e.x, m.e.z, 5)[0] : m; if (t) chain(w, by, 0, [x.h.x, w.ground(x.h.x, x.h.z) + 1.2, x.h.z], t, k.socksN, bowDamage(w, x) * k.socksMul * (HEROES.linnea.dmg / HEROES[x.h.hero].dmg), 5); }); }
  if (k.execute > 0 && !m.boss && m.e.hp - dmg > 0 && (m.e.hp - dmg) / m.e.maxHp < k.execute * (m.elite ? 0.5 : 1)) { dmg += m.e.hp + m.e.shield + 50; w.emit({ e: 'charmfx', by, id: 'pinningneedle', x: m.e.x, z: m.e.z, r: 0.5 }); } return dmg;
}

// ---------- getting hurt ----------
export function hurtHero(w: World, x: HeroX, dmg: number, by: Mob | null, shove = 0): void {
  const h = x.h; if (h.state !== 'alive' || h.dashT > 0 || x.invulnT > w.time || w.state.phase === 'victory') return; dmg *= x.m.taken * (x.armourT > w.time ? 1 - ABILITY.holdLine.armour : 1);
  if (h.shield > 0) { const k = Math.min(h.shield, dmg); h.shield -= k; dmg -= k; } h.hp -= dmg; x.hurtT = w.time; w.emit({ e: 'herohit', by: h.id, dmg: Math.round(dmg), x: h.x, z: h.z });
  if (by && x.m.thorns > 0) { w.damage(by, x.m.thorns * (1 + 0.1 * (w.state.wave - 1)), 'thorn', h.id, 6); w.knock(by, 0.8); }
  if (shove > 0 && by) { x.invulnT = w.time + 0.35; pushHero(h, Math.atan2(h.x - by.e.x, h.z - by.e.z), shove, 0.22); }
  if (h.hp <= 0) {
    if (x.m.lastMatch > 0 && !x.matchUsed) { x.matchUsed = true; h.hp = h.maxHp * x.m.lastMatchHp; x.invulnT = w.time + 1.5; w.emit({ e: 'charmfx', by: h.id, id: 'lastmatch', x: h.x, z: h.z, r: x.m.lastMatchR }); w.blast(h.x, h.z, x.m.lastMatchR, bowDamage(w, x) * x.m.lastMatch, 'fire', h.id, { knock: 3 }); return; }
    h.hp = 0; h.state = 'down'; h.reviveP = 0; h.dashT = 0; x.strike = null; x.downs++; w.state.stats.downs++; const team = w.heroes.filter((q) => q.h.state === 'alive').length > 0; h.downT = (team ? HERO_COMMON.downTeam : HERO_COMMON.downSolo + Math.min(5, x.downs - 1)) * x.m.revive; w.emit({ e: 'herodown', by: h.id, x: h.x, z: h.z });
  }
}
function down(w: World, x: HeroX): void {
  const h = x.h; h.downT = Math.max(0, h.downT - TICK); let k = 0, who: HeroX | null = null; for (const o of w.heroes) if (o !== x && o.h.state === 'alive' && (o.h.x - h.x) ** 2 + (o.h.z - h.z) ** 2 < HERO_COMMON.reviveReach ** 2) { k += 1 / (HERO_COMMON.reviveTime * o.m.revive); who = o; }
  h.reviveP = clamp01(h.reviveP + (k > 0 ? k : -0.25) * TICK); if (h.reviveP >= 1 && who) { who.h.revives++; revive(w, x, 0.6); } else if (h.downT <= 0) revive(w, x, HERO_COMMON.reviveHp);
}
export function revive(w: World, x: HeroX, share: number): void { const h = x.h; if (h.state !== 'down') return; h.state = 'alive'; h.hp = h.maxHp * share; h.downT = 0; h.reviveP = 0; x.invulnT = w.time + 2; w.emit({ e: 'herorevive', by: h.id, x: h.x, z: h.z }); }

// ---------- abilities ----------
export function castQ(w: World, x: HeroX, px?: number, pz?: number): boolean {
  const h = x.h; if (h.state !== 'alive') return false; if (h.qCd > 0) { w.emit({ e: 'denied', by: h.id, why: 'cooldown' }); return false; }
  h.qCd = h.qCdMax; h.rCharge = Math.min(1, h.rCharge + 0.02); aimAt(w, x, px, pz); doQ(w, x, 1); if (x.m.echo > 0) w.after(x.m.echoDelay, () => { if (h.state === 'alive') { aimAt(w, x, undefined, undefined); doQ(w, x, x.m.echo); w.emit({ e: 'charmfx', by: h.id, id: 'echo', x: h.x, z: h.z, r: 1.5 }); } });
  if (x.m.key > 0) { for (const t of w.towers) if ((t.t.x - h.x) ** 2 + (t.t.z - h.z) ** 2 < x.m.keyR ** 2) { t.key = x.m.key; t.keyT = w.time + x.m.keyT; } w.emit({ e: 'charmfx', by: h.id, id: 'masterkey', x: h.x, z: h.z, r: x.m.keyR }); } return true;
}
/** Where an ability goes: the given point, the densest group nearby, the current target, or straight ahead. */
function aimAt(w: World, x: HeroX, px?: number, pz?: number): void {
  const h = x.h; if (px !== undefined && pz !== undefined && Number.isFinite(px + pz)) { x.qx = px; x.qz = pz; } else {
    const list = w.query(h.x, h.z, ABILITY.arrowRain.reach, 1); let b: Mob | null = null, bs = -1; for (const m of list) { let v = m.boss ? 5 : m.elite ? 2 : 1; for (const o of list) if (o !== m && (o.e.x - m.e.x) ** 2 + (o.e.z - m.e.z) ** 2 < 10) v += 1; if (m.e.id === h.targetId) v += 0.5; if (v > bs) { bs = v; b = m; } }
    if (b) { const q = w.predict(b, 0.5); x.qx = q.x; x.qz = q.z; } else { x.qx = h.x + Math.sin(h.dir) * 6; x.qz = h.z + Math.cos(h.dir) * 6; } }
}
function doQ(w: World, x: HeroX, mul: number): void {
  const h = x.h, A = ABILITY, dmg = bowDamage(w, x) * mul, y = w.ground(h.x, h.z) + 1.1; let dx = x.qx - h.x, dz = x.qz - h.z; const d = Math.hypot(dx, dz) || 1e-3; const dir = Math.atan2(dx, dz); h.aim = dir; const ev = (ex: number, ez: number): void => w.emit({ e: 'q', by: h.id, hero: h.hero, x: ex, z: ez, dir });
  switch (h.hero) {
    case 'linnea': { const k = Math.min(1, A.arrowRain.reach / d); dx *= k; dz *= k; const cx = h.x + dx, cz = h.z + dz; ev(cx, cz); w.addZone('rainarrows', cx, cz, A.arrowRain.r, A.arrowRain.dur, h.id, { dps: dmg * A.arrowRain.mul, slow: A.arrowRain.slow, tick: 0.35, src: 'arrow' }); break; }
    case 'tinn': ev(h.x, h.z); w.fire('bolt', h.id, h.x + Math.sin(dir) * 0.6, y, h.z + Math.cos(dir) * 0.6, null, 30, dmg * A.punchBolt.mul, 'bolt', { dir, reach: A.punchBolt.reach, pierce: 99, knock: A.punchBolt.knock, w: A.punchBolt.width, ap: 12, hero: x, crit: true }); break;
    case 'flint': ev(h.x, h.z); x.strike = { t: 0.3, hits: new Set(), mul, lastX: h.x, lastZ: h.z }; x.invulnT = Math.max(x.invulnT, w.time + 0.42); pushHero(h, dir, Math.min(A.strike.reach, Math.max(4, d + 1.5)), 0.28); h.dir = dir; w.addZone('fire', h.x, h.z, A.strike.fireR, A.strike.fireDur, h.id, { dps: dmg * A.strike.fireMul, src: 'fire' }); break;
    case 'naal': { ev(x.qx, x.qz); const near = w.query(x.qx, x.qz, 7, 1).filter((m) => (m.e.x - h.x) ** 2 + (m.e.z - h.z) ** 2 < (A.stitch.r + 4) ** 2).sort((a, b) => (b.boss ? 50 : 0) - (a.boss ? 50 : 0) || (a.e.x - x.qx) ** 2 + (a.e.z - x.qz) ** 2 - (b.e.x - x.qx) ** 2 - (b.e.z - x.qz) ** 2).slice(0, A.stitch.n); const id = w.nextId++; const pts: [number, number, number][] = [[h.x, y, h.z]]; for (const m of near) { m.stitch = id; m.stitchT = w.time + A.stitch.dur * mul; pts.push([m.e.x, m.y, m.e.z]); } if (pts.length > 1) w.emit({ e: 'charmfx', by: h.id, id: 'stitch', x: x.qx, z: x.qz, r: 3 }); for (const m of near) w.damage(m, dmg * A.stitch.mul, 'needle', h.id, 5, false, false, true); break; }
  }
}
function strikeTick(w: World, x: HeroX): void {
  const h = x.h, st = x.strike!, A = ABILITY.strike; st.t -= TICK; const dmg = bowDamage(w, x) * st.mul;
  for (const m of [...w.query(h.x, h.z, 1.1, 1)]) if (!st.hits.has(m.e.id) && !(w.isAir(m) && m.e.alt > 2.6)) { st.hits.add(m.e.id); w.burn(m, x.m.burn * (dmg / HEROES.flint.dmg), 4, h.id); w.damage(m, dmg * A.mul, 'fire', h.id, 4); w.knock(m, 0.8); }
  if ((h.x - st.lastX) ** 2 + (h.z - st.lastZ) ** 2 > 1.5 * 1.5) { st.lastX = h.x; st.lastZ = h.z; w.addZone('fire', h.x, h.z, A.fireR, A.fireDur, h.id, { dps: dmg * A.fireMul, src: 'fire' }); } if (st.t <= 0 || h.dashT <= 0) x.strike = null;
}
export function castR(w: World, x: HeroX, px?: number, pz?: number): boolean {
  const h = x.h, A = ABILITY; if (h.state !== 'alive') return false; if (h.rCharge < 1) { w.emit({ e: 'denied', by: h.id, why: 'cooldown' }); return false; } h.rCharge = x.m.encore; aimAt(w, x, px, pz); const dmg = bowDamage(w, x);
  w.emit({ e: 'r', by: h.id, hero: h.hero, x: h.x, z: h.z, dir: h.aim });
  const road = (ox: number, oz: number): { i: number; s: number } => { let b = { i: 0, s: 0 }, bd = 1e9; w.paths.forEach((p, i) => { const q = p.nearest(ox, oz); if (q.d < bd) { bd = q.d; b = { i, s: q.s }; } }); return b; };
  switch (h.hero) {
    case 'linnea': { let bi = road(h.x, h.z).i, bn = -1; w.paths.forEach((_, i) => { const n = w.mobs.reduce((a, m) => a + (!m.dead && !m.air && m.e.path === i ? m.d.cost : 0), 0) + (i === bi ? 0.5 : 0); if (n > bn) { bn = n; bi = i; } }); const p = w.paths[bi], q = p.at(p.length); addSoldier(w, 'stag', q.x, q.z, q.x, q.z, 1, { owner: h.id, by: h.id, dmg: dmg * A.wildHunt.mul, ttl: 20, src: x, run: { path: p, s: p.length, hits: new Set(), width: A.wildHunt.width, stun: A.wildHunt.stun } }); break; }
    case 'tinn': { const r = road(x.qx, x.qz), p = w.paths[r.i]; for (let i = 0; i < A.holdLine.guards; i++) { const q = p.at(r.s + 0.4, (i - 1.5) * 0.85); addSoldier(w, 'guard', h.x + (i - 1.5) * 0.5, h.z, q.x, q.z, A.holdLine.guardHp * w.team.barrier * (1 + 0.09 * (w.state.wave - 1)), { owner: h.id, by: h.id, dmg: A.holdLine.guardDmg * (dmg / HEROES.tinn.dmg), period: 0.8, ttl: A.holdLine.dur, src: x, slot: i }); } for (const o of w.heroes) if (o.h.state === 'alive') { o.h.shield = Math.max(o.h.shield, A.holdLine.shield); o.armourT = w.time + A.holdLine.dur; } break; }
    case 'flint': { w.emit({ e: 'impact', kind: 'firearrow', x: h.x, y: w.ground(h.x, h.z), z: h.z, r: A.bonfire.r }); for (const m of w.query(h.x, h.z, A.bonfire.r, 1)) for (let i = 0; i < 3; i++) w.burn(m, x.m.burn * A.bonfire.burnMul * (dmg / HEROES.flint.dmg), 5, h.id); w.blast(h.x, h.z, A.bonfire.r, dmg * A.bonfire.mul, 'fire', h.id, { ap: 8, knock: 1.6 }); w.addZone('fire', h.x, h.z, A.bonfire.fireR, A.bonfire.fireDur, h.id, { dps: dmg * 1.2, src: 'fire' }); break; }
    case 'naal': { const s = w.state, P = A.patchwork; for (const o of w.heroes) { if (o.h.state === 'down') revive(w, o, 0.6); if (o.h.state !== 'alive') continue; const v = Math.min(o.h.maxHp - o.h.hp, P.heal); o.h.hp += v; o.h.shield = Math.max(o.h.shield, P.shield); o.armourT = Math.max(o.armourT, w.time + 6); o.hasteT = w.time + P.dur; o.haste = P.haste; w.emit({ e: 'heal', what: 'hero', id: o.h.id, x: o.h.x, z: o.h.z, value: Math.round(v) }); }
      const v = Math.min(s.lampMaxHp - s.lampHp, P.lampHeal); s.lampHp += v; s.lampShield = Math.max(s.lampShield, P.lampShield); w.emit({ e: 'heal', what: 'lamp', id: 0, x: w.lampX, z: w.lampZ, value: Math.round(v) }); for (const t of w.towers) { t.t.disabledT = 0; if (t.t.type === 'pins') t.t.hp = t.t.maxHp; } for (const q of s.soldiers) q.hp = q.maxHp; break; }
  } return true;
}
/** Coins as ammunition. */
export function hotPenny(w: World, x: HeroX): void {
  const h = x.h; if (x.m.pennies <= 0) return; let b: Mob | null = null, bd = 1e9; for (const m of w.query(h.x, h.z, x.m.penniesR, 1)) { const d = (m.e.x - h.x) ** 2 + (m.e.z - h.z) ** 2; if (d < bd) { bd = d; b = m; } }
  if (b) w.fire('spark', h.id, h.x, w.ground(h.x, h.z) + 1, h.z, b, 24, bowDamage(w, x) * x.m.pennies * (HEROES.linnea.dmg / HEROES[h.hero].dmg), 'fire', { ap: 3 });
}
export const facing = (h: Hero): number => wrapAngle(h.dir);
