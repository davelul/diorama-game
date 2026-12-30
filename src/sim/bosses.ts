/** Four boss fights. Every heavy move is announced: an 'act' for the animation and a 'tell' for the floor. */
import { hurtHero } from './heroes';
import { hurtSoldier } from './soldiers';
import { damageBarricade, jamTower } from './towers';
import { TICK, type HeroX, type Mob, type TowerX, type World } from './world';

const alive = (w: World): HeroX[] => w.heroes.filter((h) => h.h.state === 'alive');
const near = (w: World, m: Mob, r: number): HeroX[] => alive(w).filter((h) => w.dist2(m, h.h.x, h.h.z) < r * r);
/** Circle that hurts after `dur`. */
function slam(w: World, m: Mob, x: number, z: number, r: number, dur: number, dmg: number, then?: () => void): void {
  w.emit({ e: 'tell', id: m.e.id, x, z, r, dir: 0, len: 0, dur });
  w.after(dur, () => { if (m.dead) return; for (const h of alive(w)) if ((h.h.x - x) ** 2 + (h.h.z - z) ** 2 < (r + 0.3) ** 2) { hurtHero(w, h, dmg * w.biteMul, m, 3); } for (const s of w.state.soldiers) if (s.hp > 0 && (s.x - x) ** 2 + (s.z - z) ** 2 < r * r) hurtSoldier(w, s, dmg * w.biteMul * 1.5, m); then?.(); });
}
function barricade(w: World, m: Mob): TowerX | undefined { return m.block >= 0 ? w.towers.find((x) => x.t.id === m.block) : undefined; }
function trample(w: World, m: Mob, dps: number): void { for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && (s.x - m.e.x) ** 2 + (s.z - m.e.z) ** 2 < (m.r + 0.7) ** 2) hurtSoldier(w, s, dps * TICK, m, true); }
/** Phase change: a roar that gives everybody a second to look. */
function phase(w: World, m: Mob, at: number): boolean { if (m.e.hp / m.e.maxHp < at) { m.phase++; w.act(m, 'roar', 1); m.ab = Math.min(m.ab, 1.4); m.kb = 0; return true; } return false; }

export function bossThink(w: World, m: Mob, speed: number): number {
  if (m.ab > 0) m.ab -= TICK; if (m.ab2 > 0) m.ab2 -= TICK; if (m.timer > 0) m.timer -= TICK; trample(w, m, 40 * w.biteMul);
  switch (m.d.id) { case 'spider': return spider(w, m, speed); case 'centipede': return centipede(w, m, speed); case 'mouse': return mouse(w, m, speed); case 'hawkmoth': return hawkmoth(w, m, speed); default: return speed; }
}

/** Webs towers, spits web at heroes, drops spiderlings; below a quarter she is in a hurry. */
function spider(w: World, m: Mob, speed: number): number {
  const e = m.e, f = e.hp / e.maxHp; if (e.act === 'roar' || e.act === 'summon' || e.act === 'spit') return 0;
  if (m.phase === 0 && phase(w, m, 0.6)) return 0; if (m.phase === 1 && phase(w, m, 0.28)) return 0;
  const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.9; damageBarricade(w, b, m.bite * 2.2, m); }
  if (m.ab2 <= 0) {   // brood
    m.ab2 = [11, 9, 6.5][m.phase]; w.act(m, 'summon', 1.1); const n = 3 + m.phase * 2; w.after(0.7, () => { if (m.dead) return; for (let i = 0; i < n; i++) { const k = w.spawn('spiderling', e.path, Math.max(0.2, e.s - 0.5 + w.rng.range(-1, 1.2)), { hp: m.hpMul > 0 ? w.hpMul : 1, lane: w.rng.range(-1, 1) }); k.laneT = w.rng.range(-1.2, 1.2); if (m.mode === 'lamp') k.mode = 'road'; } }); return 0;
  }
  if (m.ab <= 0) {
    m.ab = [5.5, 4.6, 4][m.phase]; w.act(m, 'spit', 0.8); m.tie = (m.tie * 7.13 + 0.31) % 1;
    const h = near(w, m, 13)[0]; if (h && m.phase > 0 && m.tie < 0.5) { const x = h.h.x, z = h.h.z; slam(w, m, x, z, 2.6, 1, 10, () => { w.addZone('web', x, z, 2.8, 6, -1, { slow: 0.45 }); }); w.after(0.4, () => { if (!m.dead) w.lob('web', -1, e.x, m.y + 0.4, e.z, x, z, 0.6, 0, 0, 'melee'); }); return 0; }
    const list = w.towers.filter((t) => t.t.type !== 'pins' && t.t.disabledT <= 0 && (t.t.x - e.x) ** 2 + (t.t.z - e.z) ** 2 < 14 * 14).sort((a, b2) => b2.t.invested - a.t.invested || a.t.id - b2.t.id);
    for (let i = 0; i < Math.min(list.length, 1 + m.phase); i++) { const t = list[Math.floor(m.tie * Math.min(3, list.length) + i) % list.length]; w.after(0.4 + i * 0.12, () => { if (!m.dead) w.lob('web', -1, e.x, m.y + 0.4, e.z, t.t.x, t.t.z, 0.7, 0, 0, 'melee', { ty: w.ground(t.t.x, t.t.z) + 2.2, onLand: () => jamTower(w, t, 7) }); }); } return 0;
  }
  return speed * (f < 0.28 ? 1.45 : 1);
}
/** The more it hurts the faster it runs; curls up (armoured), then stampedes. */
function centipede(w: World, m: Mob, speed: number): number {
  const e = m.e, f = e.hp / e.maxHp; if (e.act === 'roar') return 0;
  if (e.act === 'curl') { m.phase |= 8; return 0; }
  if (m.phase & 8) { m.phase &= ~8; w.act(m, 'charge', 3.4); m.timer = 3.4; }
  if (e.act === 'charge' && m.timer > 0) { const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.35; damageBarricade(w, b, m.bite * 3, m); } if (m.atk <= 0) for (const h of near(w, m, m.r + 1)) { m.atk = 0.6; hurtHero(w, h, m.bite * 1.1, m, 3.5); } return speed * 2.7; }
  const stage = m.phase & 7; if (stage < 3 && f < [0.75, 0.5, 0.25][stage]) { m.phase++; m.kb = 0; w.act(m, 'curl', 1.5); w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: 1.6, dir: e.dir, len: 12, dur: 1.5 }); return 0; }
  const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.6; damageBarricade(w, b, m.bite * 2.4, m); }
  if (m.ab <= 0 && near(w, m, 3.6).length) { m.ab = 6; w.act(m, 'sweep', 0.95); slam(w, m, e.x, e.z, 3.6, 0.8, 20); return speed * 0.3; } if (e.act === 'sweep') return speed * 0.3;
  return speed * (1 + 1.15 * (1 - f));
}
/** Eats barricades whole, pockets coins, and charges down the road. Returns the loot when it falls. */
function mouse(w: World, m: Mob, speed: number): number {
  const e = m.e, s = w.state; if (e.act === 'roar' || e.act === 'windup' || e.act === 'sweep') return 0;
  if (e.act === 'eat') return 0; if (m.phase === 0 && phase(w, m, 0.62)) return 0; if (m.phase === 1 && phase(w, m, 0.3)) return 0;
  if (m.stings === 1) { m.stings = 0; w.act(m, 'charge', 2.6); m.timer = 2.6; }
  const b = barricade(w, m);
  if (e.act === 'charge' && m.timer > 0) { if (b) { damageBarricade(w, b, 320 * w.biteMul, m); e.act = ''; m.timer = 0; w.stun(m, 1.5, 'stun'); return 0; } if (m.atk <= 0) for (const h of near(w, m, m.r + 0.9)) { m.atk = 0.5; hurtHero(w, h, m.bite * 1.2, m, 5); } return speed * 3.1; }
  if (b) { m.block = -1; w.act(m, 'eat', 1.6); w.after(1.4, () => { if (m.dead) return; damageBarricade(w, b, 1e6, m); const heal = Math.min(e.maxHp - e.hp, e.maxHp * 0.035); e.hp += heal; w.emit({ e: 'heal', what: 'enemy', id: e.id, x: e.x, z: e.z, value: Math.round(heal) }); }); return 0; }
  let got = 0; for (const p of s.pickups) if ((p.kind === 'coin' || p.kind === 'bigcoin') && p.to < 0 && p.value > 0 && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < 2.8 * 2.8 && w.time - p.bornT > 0.8) { got += p.value; p.value = 0; } if (got > 0) { m.bag += got; w.emit({ e: 'steal', id: e.id, x: e.x, z: e.z, value: got }); }
  if (m.ab2 <= 0) { m.ab2 = [13, 10.5, 8][m.phase]; if (m.phase > 0) { const k = Math.min(s.gold, Math.round(12 + s.gold * 0.06), 60); if (k > 0) { s.gold -= k; m.bag += k; w.act(m, 'steal', 0.6); w.emit({ e: 'steal', id: e.id, x: e.x, z: e.z, value: k }); } } }
  if (m.ab <= 0) {
    if (near(w, m, 4.2).length) { m.ab = 5; w.act(m, 'sweep', 1); slam(w, m, e.x, e.z, 4.4, 0.85, 26); return 0; }
    if (m.path.length - e.s > 9 && m.mode === 'road') { m.ab = [11, 9, 6.5][m.phase]; m.stings = 1; w.act(m, 'windup', 1.1); w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: m.r, dir: e.dir, len: 13, dur: 1.1 }); return 0; } m.ab = 1;
  }
  return speed;
}
/** Flies the whole way. Dust storms on the ground, darkness from above; dives low enough for everything to reach it. */
function hawkmoth(w: World, m: Mob, speed: number): number {
  const e = m.e; if (e.act === 'roar') return 0; if (m.phase === 0 && phase(w, m, 0.65)) return 0; if (m.phase === 1 && phase(w, m, 0.32)) return 0;
  if (e.act === 'dive') return speed * 0.45; if (e.act === 'gust' || e.act === 'dim' || e.act === 'summon') return speed * 0.25;
  if (m.stings === 1) { m.stings = 0; w.act(m, 'dive', 5); m.ab = Math.max(m.ab, 5.5); return speed * 0.45; }
  if (m.phase > 0 && m.ab2 <= 0) { m.ab2 = m.phase > 1 ? 15 : 19; w.act(m, 'dim', 1.6); w.after(1.2, () => { if (!m.dead) w.dimT = w.time + 7; }); return speed * 0.25; }
  if (m.ab <= 0) {
    m.ab = [8, 7, 5.5][m.phase]; m.tie = (m.tie * 5.31 + 0.37) % 1; m.stings = 1;
    if (m.phase > 0 && m.tie < 0.4) { w.act(m, 'summon', 1.1); const n = 3 + m.phase; w.after(0.7, () => { if (m.dead) return; for (let i = 0; i < n; i++) { const k = w.spawn('moth', e.path, Math.max(0.2, e.s - 1 - i * 0.8), { hp: w.hpMul, lane: w.rng.range(-1.6, 1.6) }); k.e.alt = e.alt; } }); return speed * 0.25; }
    w.act(m, 'gust', 1.3); const hs = alive(w).sort((a, b) => w.dist2(m, a.h.x, a.h.z) - w.dist2(m, b.h.x, b.h.z)); const list = hs.filter((h) => w.dist2(m, h.h.x, h.h.z) < 16 * 16).slice(0, 1 + (m.phase > 1 ? 1 : 0)).map((h) => [h.h.x, h.h.z] as const);
    const tw = w.towers.filter((t) => t.t.type !== 'pins' && (t.t.x - e.x) ** 2 + (t.t.z - e.z) ** 2 < 14 * 14).sort((a, b) => b.t.invested - a.t.invested || a.t.id - b.t.id)[m.phase % 2]; const spots = tw ? [...list, [tw.t.x, tw.t.z] as const] : list;
    for (const [x, z] of spots) slam(w, m, x, z, 4, 1.2, 14, () => { w.addZone('dust', x, z, 4.4, 6.5, -1, { slow: 0.6 }); }); return speed * 0.25;
  }
  return speed;
}
