/** Heroes: automatic bows and abilities. Nothing can hurt them. Walking lives in move.ts. */
import { CHARMS } from '@/content/charms';
import { ABILITY, HEROES } from '@/content/heroes';
import { wrapAngle } from '@/core/math';
import { castShards, dart, dartTick, shardsTick, swing } from './blade';
import { lunge } from './move';
import { castBlot, castChapter } from './quill';
import { addSoldier } from './soldiers';
import { mendLamp } from './lamp';
import { chain, releaseTower } from './towers';
import type { HeroMods } from './mods';
import { HF, type Hero, type ProjectileKind } from './types';
import { TICK, type HeroX, type HitSrc, type Mob, type World } from './world';

const SRC: Partial<Record<ProjectileKind, HitSrc>> = { arrow: 'arrow', bolt: 'bolt', firearrow: 'arrow', needle: 'needle', ink: 'ink' };
/** Weapon damage of one ordinary shot right now. */
export function bowDamage(w: World, x: HeroX): number {
  const m = x.m, s = w.state; let k = m.dmg + (isNight(s.day) ? m.night : 0); if (m.collectCap > 0) k += Math.min(m.collectCap, s.gold / m.collectPer / 100);
  return HEROES[x.h.hero].dmg * k * (1 + 0.055 * (Math.min(s.wave, 40) - 1)) * w.mut.heroDmg;
}
export const isNight = (day: number): boolean => day > 0.52 && day < 0.985;

/** After locomotion: timers, regeneration, stats that the view and prediction read. */
export function tickHero(w: World, x: HeroX): void {
  const h = x.h, m = x.m, t = w.time, d = HEROES[h.hero]; let f = h.flags & HF.DASHING;
  if (h.qCd > 0) h.qCd = Math.max(0, h.qCd - TICK); if (x.crane > 0) x.crane -= TICK;
  h.qCdMax = d.q.cd * m.q; h.dashCdMax = m.dash; h.speed = m.speed * w.mut.heroSpeed;
  h.range = m.range * (1 - 0.35 * w.state.dim) * (m.lampFar > 0 && byLamp(w, h, m) ? 1 + m.lampFar : 1);
  if (h.state !== 'alive') { h.flags = 0; x.dart = x.shards = null; return; }
  if (w.state.phase === 'wave') h.rCharge = Math.min(1, h.rCharge + (TICK / d.r.cd) * m.ult);
  const moved = Math.hypot(h.x - h.px, h.z - h.pz); if (m.socks > 0 && moved > 0) { x.walked += moved; if (x.walked >= m.socks) { x.walked = 0; x.charged = true; } }
  if (m.steadyRate > 0 && h.stillT >= m.steadyT) f |= HF.STEADY; if (m.fullDraw > 0 && h.stillT >= m.fullDraw) x.bigReady = true; if (x.hasteT > t || x.dashEnd + m.afterDashT > t && m.afterDash > 0) f |= HF.HASTE; if (h.rCharge >= 1) f |= HF.NEAR_FULL_ULT; if (x.shards) { f |= HF.SHARDS; h.speed *= 1 + ABILITY.shards.speed; } h.flags = f | (h.flags & HF.POURING);
  if (x.strike) strikeTick(w, x); if (x.dart) dartTick(w, x); if (x.shards) shardsTick(w, x);
}
const byLamp = (w: World, h: Hero, m: HeroMods): boolean => (h.x - w.lampX) ** 2 + (h.z - w.lampZ) ** 2 < m.lampR ** 2;
export function endDash(w: World, x: HeroX): void { x.dashEnd = w.time; }

export function rateOf(w: World, x: HeroX): number {
  const h = x.h, m = x.m, t = w.time; let r = 1 + m.rate + x.aura; if (h.flags & HF.STEADY) r += m.steadyRate; if (m.restless > 0 && h.moving > 0.1) r += m.restless; if (x.hasteT > t) r += x.haste; if (m.afterDash > 0 && x.dashEnd + m.afterDashT > t) r += m.afterDash;
  if (m.lampRate > 0 && byLamp(w, h, m)) r += m.lampRate; return r * x.mechRate * w.mut.heroRate;
}
export function shoot(w: World, x: HeroX, focus: number): void {
  const h = x.h, m = x.m, t = w.time, d = HEROES[h.hero]; const rate = rateOf(w, x); x.mechRate = 1; h.shotPeriod = d.period / rate; if (x.cd > 0) x.cd -= TICK * rate;
  if (h.state !== 'alive') { h.targetId = 0; return; }
  // keep the current target unless something is clearly closer; a focused target wins outright
  const list = w.query(h.x, h.z, h.range); let best: Mob | null = null, bd = 1e9; const keep = h.targetId; const foc = focus ? w.byId.get(focus) : undefined;
  if (foc && !foc.dead && !w.safe(foc) && foc.burrow <= 0 && w.dist2(foc, h.x, h.z) < (h.range + foc.r) ** 2) best = foc;
  else for (const q of list) { let v = Math.sqrt(w.dist2(q, h.x, h.z)) - q.r; if (q.e.id === keep) v = v * 0.72 - 0.4; if (q.mode === 'lamp') v -= 2; if (q.mode === 'raid' || q.mode === 'flee') v -= 2.5; if (v < bd) { bd = v; best = q; } }
  h.targetId = best ? best.e.id : 0; if (best) h.aim = Math.atan2(best.e.x - h.x, best.e.z - h.z); else h.aim = h.dir;
  const y = w.ground(h.x, h.z) + 1.1; if (m.crane > 0 && x.crane <= 0 && list.length) { let c: Mob | null = null, cd = -1; const r2 = m.craneRange ** 2; for (const q of w.query(h.x, h.z, m.craneRange, 1)) { const v = (q.e.x - h.x) ** 2 + (q.e.z - h.z) ** 2; if (q !== best && v > cd && v < r2 * 1.2) { cd = v; c = q; } } c ??= best; if (c) { x.crane = m.cranePeriod / (m.crane * Math.max(1, rate * 0.7)); const a = t * 2 + h.id; w.fire('needle', h.id, h.x + Math.sin(a) * 0.9, y + 1.2, h.z + Math.cos(a) * 0.9, c, 26, bowDamage(w, x) * m.craneMul * (HEROES.linnea.dmg / d.dmg), 'needle', { hero: x, ap: m.ap }); } }
  if (h.hero === 'saga') { swing(w, x, best); return; }
  if (!best || x.cd > 0 || h.dashT > 0) { if (x.cd < 0) x.cd = 0; return; }
  x.cd = Math.max(0, x.cd + d.period); h.shotT = t; x.shots++; const steady = !!(h.flags & HF.STEADY); let dmg = bowDamage(w, x) * (steady ? 1 + m.steadyDmg : 1); const big = m.fullDraw > 0 && x.bigReady; if (big) { dmg *= m.fullDrawMul; x.bigReady = false; h.stillT = Math.min(h.stillT, m.steadyT + 0.01); w.emit({ e: 'charmfx', by: h.id, id: 'fulldraw', x: h.x, z: h.z, r: 1 }); }
  const sx = h.x + Math.sin(h.aim) * 0.5, sz = h.z + Math.cos(h.aim) * 0.5; const src = SRC[d.arrow]!;
  const one = (mul: number, spread: number, quiet: boolean, tgt: Mob | null = best): void => { const crit = w.rng.chance(m.crit); w.fire(d.arrow, h.id, sx, y, sz, tgt, d.arrowSpeed, dmg * mul * (crit ? m.critMul : 1), src, { hero: x, crit, ap: m.ap, pierce: m.pierce + (steady ? m.steadyPierce : 0) + (big ? 20 : 0), bounce: m.bounce, bounceMul: m.bounceMul, splash: m.splash, splashR: m.splashR, knock: d.knock, burn: m.burn, spread: spread || undefined, seek: d.arrow === 'ink', reach: m.pierce || steady && m.steadyPierce || big ? h.range * 1.35 : spread ? h.range * 1.2 : undefined, quiet }); };
  one(1, 0, false);
  if (m.split > 0) { const others = list.filter((q) => q !== best && !q.dead).sort((a, b) => (a.e.x - h.x) ** 2 + (a.e.z - h.z) ** 2 - (b.e.x - h.x) ** 2 - (b.e.z - h.z) ** 2 || a.e.id - b.e.id); for (let i = 0; i < m.split; i++) if (others[i]) one(m.splitMul, 0, true, others[i]); else one(m.splitMul, (i % 2 ? -1 : 1) * 0.12, true); }
  if (m.volleyEvery > 0 && x.shots % m.volleyEvery === 0) for (let i = 0; i < m.volleyN - 1; i++) one(m.volleyMul, (i % 2 ? -1 : 1) * (0.1 + 0.1 * (i >> 1)), true);
}
/** Everything a hero's arrow does on contact besides raw damage. Returns the final damage. */
export function onArrowHit(w: World, x: HeroX, s: { burn: number; p: { crit: boolean } }, m: Mob, dmg: number): number {
  const k = x.m, by = x.h.id; if (k.first > 0) { const bit = 1 << w.heroes.indexOf(x); if (!(m.met & bit)) { m.met |= bit; dmg *= 1 + k.first; } } if (k.chill < 1) w.slow(m, k.chill, k.chillT); if (s.burn > 0) w.burn(m, s.burn * (bowDamage(w, x) / HEROES[x.h.hero].dmg), k.burnT, by);
  if (k.freeze > 0 && s.p.crit && m.chillImm < w.time) { m.chillImm = w.time + k.freezeIcd; w.stun(m, k.freeze, 'freeze'); }
  if (x.charged) { x.charged = false; w.after(0, () => { const t = m.dead ? w.query(m.e.x, m.e.z, 5)[0] : m; if (t) chain(w, by, 0, [x.h.x, w.ground(x.h.x, x.h.z) + 1.2, x.h.z], t, k.socksN, bowDamage(w, x) * k.socksMul * (HEROES.linnea.dmg / HEROES[x.h.hero].dmg), 5); }); }
  if (k.execute > 0 && !m.boss && m.e.hp - dmg > 0 && (m.e.hp - dmg) / m.e.maxHp < k.execute * (m.elite ? 0.5 : 1)) { dmg += m.e.hp + m.e.shield + 50; m.bounty += CHARMS.pinningneedle.v.coin; w.emit({ e: 'charmfx', by, id: 'pinningneedle', x: m.e.x, z: m.e.z, r: 0.5 }); const { r, stare } = CHARMS.pinningneedle.v, px = m.e.x, pz = m.e.z; w.after(0, () => { for (const q of [...w.query(px, pz, r)]) if (q !== m && !q.dead) w.stun(q, stare, 'stun'); }); } return dmg;
}

// ---------- abilities ----------
export function castQ(w: World, x: HeroX, px?: number, pz?: number): boolean {
  const h = x.h; if (h.state !== 'alive') return false; if (h.qCd > 0) { w.emit({ e: 'denied', by: h.id, why: 'cooldown' }); return false; }
  if (x.m.qe === 'twostrokes') { const T = CHARMS.twostrokes.v; x.again = !x.again; h.qCd = x.again ? T.gap : h.qCdMax * T.longer; } else h.qCd = h.qCdMax; h.rCharge = Math.min(1, h.rCharge + 0.02); aimAt(w, x, px, pz); doQ(w, x, 1); if (x.m.echo > 0) w.after(x.m.echoDelay, () => { if (h.state === 'alive') { aimAt(w, x, undefined, undefined); doQ(w, x, x.m.echo); w.emit({ e: 'charmfx', by: h.id, id: 'echo', x: h.x, z: h.z, r: 1.5 }); } });
  if (x.m.key > 0) { for (const t of w.towers) if ((t.t.x - h.x) ** 2 + (t.t.z - h.z) ** 2 < x.m.keyR ** 2) { if (t.t.jam) releaseTower(w, t); t.key = Math.max(t.keyT > w.time ? t.key : 0, x.m.key); t.keyT = Math.max(t.keyT, w.time + x.m.keyT); } w.emit({ e: 'charmfx', by: h.id, id: 'masterkey', x: h.x, z: h.z, r: x.m.keyR }); } return true;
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
    case 'linnea': { const k = Math.min(1, A.arrowRain.reach / d); dx *= k; dz *= k; const cx = h.x + dx, cz = h.z + dz; ev(cx, cz); const C = CHARMS, wide = x.m.qe === 'cloudburst', along = x.m.qe === 'followingrain'; w.addZone('rainarrows', cx, cz, A.arrowRain.r * (wide ? C.cloudburst.v.r : 1), A.arrowRain.dur * (wide ? 1 + C.cloudburst.v.dur : 1), h.id, { chase: along ? C.followingrain.v.speed : 0, dps: dmg * A.arrowRain.mul * (along ? 1 + C.followingrain.v.dmg : 1), slow: A.arrowRain.slow, tick: 0.35, src: 'arrow' }); break; }
    case 'tinn': {
      ev(h.x, h.z); const N = CHARMS.naileddown.v, D = CHARMS.doubleload.v, nail = x.m.qe === 'naileddown'; const bolt = (k: number): void => { const s = w.fire('bolt', h.id, h.x + Math.sin(dir) * 0.6, y, h.z + Math.cos(dir) * 0.6, null, 30, dmg * A.punchBolt.mul * k, 'bolt', { dir, reach: A.punchBolt.reach, pierce: 99, knock: nail ? 0 : A.punchBolt.knock, w: A.punchBolt.width, ap: 12, hero: x, crit: true }); if (nail) { s.stun = N.stun; s.crack = N.brittle; s.crackT = N.brittleT; } };
      bolt(1); if (x.m.qe === 'doubleload') w.after(D.delay, () => { if (h.state === 'alive') { h.shotT = w.time; bolt(D.mul); } }); break;
    }
    case 'flint': ev(h.x, h.z); x.strike = { t: 0.3, hits: new Set(), mul, lastX: h.x, lastZ: h.z }; lunge(h, dir, d); trail(w, x, dmg); break;
    case 'saga': ev(h.x, h.z); dart(w, x, dir, d, mul); break;
    case 'rune': { const k = Math.min(1, A.blot.reach / d), cx = h.x + dx * k, cz = h.z + dz * k; ev(cx, cz); castBlot(w, x, cx, cz, dmg); break; }
    case 'naal': { ev(x.qx, x.qz); const O = CHARMS.overlock.v, over = x.m.qe === 'overlock'; const near = w.query(x.qx, x.qz, 7, 1).filter((m) => (m.e.x - h.x) ** 2 + (m.e.z - h.z) ** 2 < (A.stitch.r + 4) ** 2).sort((a, b) => (b.boss ? 50 : 0) - (a.boss ? 50 : 0) || (a.e.x - x.qx) ** 2 + (a.e.z - x.qz) ** 2 - (b.e.x - x.qx) ** 2 - (b.e.z - x.qz) ** 2)
        .slice(0, over ? O.n : x.m.qe === 'drawstring' ? CHARMS.drawstring.v.n : A.stitch.n); const id = w.nextId++; const pts: [number, number, number][] = [[h.x, y, h.z]]; for (const m of near) { m.stitch = id; m.stitchK = over ? O.share : A.stitch.share; m.stitchT = w.time + A.stitch.dur * mul; pts.push([m.e.x, m.y, m.e.z]); } if (pts.length > 1) w.emit({ e: 'charmfx', by: h.id, id: 'stitch', x: x.qx, z: x.qz, r: 3 }); for (const m of near) w.damage(m, dmg * A.stitch.mul, 'needle', h.id, 5, false, false, true);
      if (x.m.qe === 'drawstring') { const D = CHARMS.drawstring.v, l = near.filter((m) => !m.dead && m.mode === 'road'); for (const m of l) { let sum = 0, n = 0; for (const o of l) if (o.path === m.path) { sum += o.e.s; n++; } const ahead = Math.max(0, m.e.s - sum / n); if (m.boss) m.kb += Math.min(1.5, ahead); else { m.kb = Math.max(m.kb, Math.min(D.max, ahead)); m.laneT = 0; } w.stun(m, D.stun, 'stun'); } } break; }
  }
}
function trail(w: World, x: HeroX, dmg: number): void { const A = ABILITY.strike, S = CHARMS.slowburn.v, slow = x.m.qe === 'slowburn'; w.addZone('fire', x.h.x, x.h.z, A.fireR, A.fireDur * (slow ? 1 + S.dur : 1), x.h.id, { dps: dmg * A.fireMul, src: 'fire', slow: slow ? 1 - S.slow : 1 }); }
function strikeTick(w: World, x: HeroX): void {
  const h = x.h, st = x.strike!, A = ABILITY.strike; st.t -= TICK; const dmg = bowDamage(w, x) * st.mul;
  for (const m of [...w.query(h.x, h.z, 1.1, 1)]) if (!st.hits.has(m.e.id) && !(w.isAir(m) && m.e.alt > 2.6)) { st.hits.add(m.e.id); w.burn(m, x.m.burn * (dmg / HEROES.flint.dmg), 4, h.id); w.damage(m, dmg * A.mul, 'fire', h.id, 4); w.knock(m, 0.8); }
  if ((h.x - st.lastX) ** 2 + (h.z - st.lastZ) ** 2 > 1.5 * 1.5) { st.lastX = h.x; st.lastZ = h.z; trail(w, x, dmg); } if (st.t <= 0 || h.dashT <= 0) x.strike = null;
}
export function castR(w: World, x: HeroX, px?: number, pz?: number): boolean {
  const h = x.h, A = ABILITY; if (h.state !== 'alive') return false; if (h.rCharge < 1) { w.emit({ e: 'denied', by: h.id, why: 'cooldown' }); return false; } h.rCharge = 0; aimAt(w, x, px, pz); const dmg = bowDamage(w, x);
  w.emit({ e: 'r', by: h.id, hero: h.hero, x: h.x, z: h.z, dir: h.aim });
  const road = (ox: number, oz: number): { i: number; s: number } => { let b = { i: 0, s: 0 }, bd = 1e9; w.paths.forEach((p, i) => { const q = p.nearest(ox, oz); if (q.d < bd) { bd = q.d; b = { i, s: q.s }; } }); return b; };
  const near0 = road(h.x, h.z);
  switch (h.hero) {
    case 'saga': castShards(w, x, dmg); break;
    case 'rune': castChapter(w, x, dmg); break;
    case 'linnea': {
      const busy = w.paths.map((_, i) => ({ i, n: w.mobs.reduce((a, m) => a + (!m.dead && !w.safe(m) && !m.air && m.e.path === i ? m.d.cost : 0), 0) + (i === near0.i ? 0.5 : 0) })).sort((a, b) => b.n - a.n || a.i - b.i); const H = CHARMS.herd.v, herd = x.m.re === 'herd', rime = x.m.re === 'frostriders';
      for (let k = 0; k < (herd ? H.n : 1); k++) { const p = w.paths[busy[k % busy.length].i], q = p.at(p.length); addSoldier(w, 'stag', q.x, q.z, q.x, q.z, 1, { owner: h.id, by: h.id, dmg: dmg * A.wildHunt.mul * (herd ? H.mul : 1), ttl: 20, src: x, run: { path: p, s: p.length, hits: new Set(), width: A.wildHunt.width, stun: A.wildHunt.stun, wait: Math.floor(k / busy.length) * 0.7, rime } }); } break;
    }
    case 'tinn': {
      const r = road(x.qx, x.qz), p = w.paths[r.i], more = x.m.re === 'reserves', keg = x.m.re === 'powderkegs', n = more ? CHARMS.reserves.v.n : A.holdLine.guards; for (let i = 0; i < n; i++) { const row = i >> 2, q = p.at(r.s + 0.4 + row * 1.1, ((i % 4) - (n - row * 4 > 3 ? 1.5 : 0.5)) * 0.85); addSoldier(w, 'guard', h.x + ((i % 4) - 1.5) * 0.5, h.z, q.x, q.z, A.holdLine.guardHp * w.team.barrier * (1 + 0.09 * (w.state.wave - 1)), { owner: h.id, by: h.id, dmg: A.holdLine.guardDmg * (dmg / HEROES.tinn.dmg), period: 0.8, ttl: A.holdLine.dur * (more ? 1 + CHARMS.reserves.v.dur : 1), src: x, slot: i, keg: keg ? CHARMS.powderkegs.v.r : 0, kegDmg: dmg * CHARMS.powderkegs.v.mul }); }
      for (const t of w.towers) if (t.t.type === 'pins') t.t.hp = t.t.maxHp; for (const q of w.state.soldiers) if (q.kind !== 'stag') q.hp = q.maxHp; break;
    }
    case 'flint': {
      const B = CHARMS.beacon.v, M = CHARMS.midsummer.v, far = x.m.re === 'beacon'; let fx = h.x, fz = h.z; if (far) { const dx = x.qx - h.x, dz = x.qz - h.z, k = Math.min(1, 11 / (Math.hypot(dx, dz) || 1)); fx += dx * k; fz += dz * k; }
      w.emit({ e: 'impact', kind: 'firearrow', x: fx, y: w.ground(fx, fz), z: fz, r: A.bonfire.r }); for (const m of w.query(fx, fz, A.bonfire.r, 1)) { if (x.m.re === 'midsummer') { m.tinderT = w.time + M.t; m.tinderBy = h.id; m.tinder = dmg * M.mul; } for (let i = 0; i < 3; i++) w.burn(m, x.m.burn * A.bonfire.burnMul * (dmg / HEROES.flint.dmg), 5, h.id); }
      w.blast(fx, fz, A.bonfire.r, dmg * A.bonfire.mul, 'fire', h.id, { ap: 8, knock: 1.6 }); w.addZone('fire', fx, fz, A.bonfire.fireR, far ? B.dur : A.bonfire.fireDur, h.id, { dps: dmg * 1.2, src: 'fire', boostR: far ? B.r : 0, boost: far ? B.rate : 0 }); break;
    }
    case 'naal': {
      const s = w.state, P = A.patchwork, L = CHARMS.lining.v, T = CHARMS.tailorsrush.v, thick = x.m.re === 'lining', rush = x.m.re === 'tailorsrush', haste = rush ? T.haste : P.haste, until = w.time + (rush ? T.dur : P.dur); mendLamp(w, thick ? L.heal : P.lampHeal, h.id); s.lampShield = Math.max(s.lampShield, thick ? L.shield : P.lampShield);
      for (const o of w.heroes) if (o.h.state === 'alive') { o.hasteT = until; o.haste = haste; }
      for (const t of w.towers) { if (t.t.jam) releaseTower(w, t); if (t.t.type === 'pins') t.t.hp = t.t.maxHp; t.key = Math.max(t.keyT > w.time ? t.key : 0, haste); t.keyT = Math.max(t.keyT, until); w.emit({ e: 'heal', what: 'tower', id: t.t.id, x: t.t.x, z: t.t.z, value: 0 }); } for (const q of s.soldiers) q.hp = q.maxHp; break;
    }
  } return true;
}
/** Coins as ammunition. */
export function hotPenny(w: World, x: HeroX): void {
  const h = x.h; if (x.m.pennies <= 0) return; const l = w.query(h.x, h.z, x.m.penniesR, 1).slice().sort((a, b) => w.dist2(a, h.x, h.z) - w.dist2(b, h.x, h.z) || a.e.id - b.e.id);
  for (let i = 0; i < Math.min(l.length, CHARMS.hotpennies.v.n); i++) w.fire('spark', h.id, h.x, w.ground(h.x, h.z) + 1, h.z, l[i], 24, bowDamage(w, x) * x.m.pennies * (HEROES.linnea.dmg / HEROES[h.hero].dmg), 'fire', { ap: 3 });
}
export const facing = (h: Hero): number => wrapAngle(h.dir);
