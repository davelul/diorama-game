/** Four boss fights; the fifth is in monsters/dragon.ts. They go for towers, walls, soldiers and the Hearth; every heavy move is announced: an 'act' for the animation and a 'tell' for the floor, with the towers it will put out of action. */
import type { JamKind } from './types';
import { hurtSoldier } from './soldiers';
import { isFree } from './states';
import { damageBarricade, jamTower } from './towers';
import { TICK, type Mob, type TowerX, type World } from './world';

/** the towers beside the road within r, in the order they were built */
export const works = (w: World, x: number, z: number, r: number): TowerX[] => w.towers.filter((t) => t.t.type !== 'pins' && (t.t.x - x) ** 2 + (t.t.z - z) ** 2 < r * r);
const ids = (l: TowerX[]): number[] => l.map((t) => t.t.id);
/** Circle that lands after `dur`: soldiers are hurt, towers in it stand still for `jam` seconds. */
function slam(w: World, m: Mob, x: number, z: number, r: number, dur: number, dmg: number, jam: number, kind: JamKind, then?: () => void): void {
  w.emit({ e: 'tell', id: m.e.id, x, z, r, dir: 0, len: 0, dur, towers: jam > 0 ? ids(works(w, x, z, r)) : [] });
  w.after(dur, () => { if (m.dead) return; if (m.stunT > w.time || m.freezeT > w.time) return; if (jam > 0) for (const t of works(w, x, z, r)) jamTower(w, t, jam, kind); for (const s of w.state.soldiers) if (s.hp > 0 && (s.x - x) ** 2 + (s.z - z) ** 2 < r * r) hurtSoldier(w, s, dmg * w.biteMul * 1.5, m); for (const b of w.towers) if (b.t.type === 'pins' && (b.t.x - x) ** 2 + (b.t.z - z) ** 2 < r * r) damageBarricade(w, b, dmg * w.biteMul * 2, m); then?.(); });
}
function barricade(w: World, m: Mob): TowerX | undefined { return m.block >= 0 ? w.towers.find((x) => x.t.id === m.block) : undefined; }
function trample(w: World, m: Mob, dps: number): void { for (const s of w.state.soldiers) if (s.hp > 0 && s.kind !== 'stag' && (s.x - m.e.x) ** 2 + (s.z - m.e.z) ** 2 < (m.r + 0.7) ** 2) hurtSoldier(w, s, dps * TICK, m, true); }
/** Phase change: a roar that gives everybody a second to look. */
function phase(w: World, m: Mob, at: number): boolean { if (m.e.hp / m.e.maxHp < at) { m.phase++; w.act(m, 'roar', 1); m.ab = Math.min(m.ab, 1.4); m.kb = 0; return true; } return false; }

export function bossThink(w: World, m: Mob, speed: number): number {
  if (m.ab > 0) m.ab -= TICK; if (m.ab2 > 0) m.ab2 -= TICK; if (m.timer > 0) m.timer -= TICK; trample(w, m, 40 * w.biteMul);
  switch (m.d.id) { case 'spider': return spider(w, m, speed); case 'centipede': return centipede(w, m, speed); case 'mouse': return mouse(w, m, speed); case 'hawkmoth': return hawkmoth(w, m, speed); default: return speed; }
}

/** Silk on towers: at most so many at once, and seconds of peace after each throw, a little more for every further figure. Holds for all spiders together. */
export const WEB = { most: 2, rest: 8.5, more: 0.5 };
/** Webs the dearest towers in sight and the soldiers in her way, drops spiderlings; below a quarter she is in a hurry. */
function spider(w: World, m: Mob, speed: number): number {
  const e = m.e, f = e.hp / e.maxHp; if (e.act === 'roar' || e.act === 'summon' || e.act === 'spit') return 0;
  if (m.phase === 0 && phase(w, m, 0.6)) return 0; if (m.phase === 1 && phase(w, m, 0.28)) return 0;
  const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.9; damageBarricade(w, b, m.bite * 2.2, m); }
  if (m.ab2 <= 0 && isFree(m)) {   // brood
    m.ab2 = [11, 9, 6.5][m.phase]; w.act(m, 'summon', 1.1); const n = 3 + m.phase * 2; w.after(0.7, () => { if (m.dead) return; for (let i = 0; i < n; i++) { const k = w.spawn('spiderling', e.path, Math.max(0.2, e.s - 0.5 + w.rng.range(-1, 1.2)), { hp: m.hpMul > 0 ? w.hpMul : 1, lane: w.rng.range(-1, 1), out: true }); k.laneT = w.rng.range(-1.2, 1.2); if (m.mode === 'lamp') k.mode = 'road'; } }); return 0;
  }
  if (m.ab <= 0 && isFree(m)) {
    m.ab = [5.5, 4.6, 4][m.phase]; m.tie = (m.tie * 7.13 + 0.31) % 1; let room = w.time < w.webT ? 0 : WEB.most; for (const t of w.towers) if (t.t.disabledT > 0 && t.t.jam === 'web') room--;
    const g = w.state.soldiers.find((s) => s.hp > 0 && s.kind !== 'stag' && (s.x - e.x) ** 2 + (s.z - e.z) ** 2 < 11 * 11); if (g && (m.phase > 0 || room <= 0) && (m.tie < 0.4 || room <= 0)) { w.act(m, 'spit', 1.1); const x = g.x, z = g.z; w.emit({ e: 'tell', id: e.id, x, z, r: 2.8, dir: 0, len: 0, dur: 1, towers: [] }); w.after(0.4, () => { if (!m.dead) w.lob('web', -1, e.x, m.y + 0.4, e.z, x, z, 0.6, 0, 0, 'melee', { onLand: () => { w.addZone('web', x, z, 2.8, 5, -1); } }); }); return 0; }
    if (room <= 0) { m.ab = 1; return speed; } w.act(m, 'spit', 1.1); let team = -1; for (const h of w.heroes) if (h.h.state === 'alive') team++; w.webT = w.time + WEB.rest + WEB.more * Math.max(0, team);
    const list = works(w, e.x, e.z, 14).filter((t) => t.t.disabledT <= 0).sort((a, b2) => b2.t.invested - a.t.invested || a.t.id - b2.t.id);
    for (let i = 0; i < Math.min(list.length, 1 + m.phase, room); i++) { const t = list[Math.floor(m.tie * Math.min(3, list.length) + i) % list.length]; w.emit({ e: 'tell', id: e.id, x: t.t.x, z: t.t.z, r: 1.7, dir: 0, len: 0, dur: 1.2 + i * 0.12, towers: [t.t.id] }); w.after(0.5 + i * 0.12, () => { if (!m.dead) w.lob('web', -1, e.x, m.y + 0.4, e.z, t.t.x, t.t.z, 0.7, 0, 0, 'melee', { ty: w.ground(t.t.x, t.t.z) + 2.2, onLand: () => jamTower(w, t, 7, 'web') }); }); } return 0;
  }
  return speed * (f < 0.28 ? 1.45 : 1);
}
/** The more it hurts the faster it runs; curls up (armoured), then stampedes and shakes everything beside the road out of true. */
function centipede(w: World, m: Mob, speed: number): number {
  const e = m.e, f = e.hp / e.maxHp; if (e.act === 'roar') return 0;
  if (e.act === 'curl') { m.phase |= 8; return 0; }
  if (m.phase & 8) { m.phase &= ~8; w.act(m, 'charge', 3.4); m.timer = 3.4; m.atk = 0; }
  if (e.act === 'charge' && m.timer > 0) { const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.35; damageBarricade(w, b, m.bite * 3, m); } if (w.state.tick % 6 === 0) for (const t of works(w, e.x, e.z, 4.6)) if (t.t.disabledT <= 0 && t.shakeT < w.time) { t.shakeT = w.time + 6; jamTower(w, t, 3, 'knock'); } return speed * 2.7; }
  const stage = m.phase & 7; if (stage < 3 && f < [0.75, 0.5, 0.25][stage]) { m.phase++; m.kb = 0; w.act(m, 'curl', 1.5); const near: number[] = []; for (let s = 0; s < 12; s += 2) { const p = m.path.at(Math.min(m.path.length, e.s + s)); for (const t of works(w, p.x, p.z, 4.6)) if (!near.includes(t.t.id)) near.push(t.t.id); } w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: 1.6, dir: e.dir, len: 12, dur: 1.5, towers: near }); return 0; }
  const b = barricade(w, m); if (b && m.atk <= 0) { m.atk = 0.6; damageBarricade(w, b, m.bite * 2.4, m); }
  if (m.ab <= 0) { if (w.state.soldiers.some((s) => s.hp > 0 && s.kind !== 'stag' && w.dist2(m, s.x, s.z) < 3.6 * 3.6)) { m.ab = 6; w.act(m, 'sweep', 0.95); slam(w, m, e.x, e.z, 3.6, 0.8, 20, 0, ''); return speed * 0.3; } m.ab = 0.4; } if (e.act === 'sweep') return speed * 0.3;
  return speed * (1 + 1.15 * (1 - f));
}
/** Eats barricades whole, pockets coins, sweeps towers with its tail and charges down the road. Returns the loot when it falls. */
function mouse(w: World, m: Mob, speed: number): number {
  const e = m.e, s = w.state; if (e.act === 'roar' || e.act === 'windup' || e.act === 'sweep') return 0;
  if (e.act === 'eat') return 0; if (m.phase === 0 && phase(w, m, 0.62)) return 0; if (m.phase === 1 && phase(w, m, 0.3)) return 0;
  if (m.stings === 1) { m.stings = 0; w.act(m, 'charge', 2.6); m.timer = 2.6; }
  const b = barricade(w, m);
  if (e.act === 'charge' && m.timer > 0) { if (b) { damageBarricade(w, b, 320 * w.biteMul, m); e.act = ''; m.timer = 0; w.stun(m, 1.5, 'stun'); return 0; } return speed * 3.1; }
  if (b) { m.block = -1; w.act(m, 'eat', 1.6); w.after(1.4, () => { if (m.dead) return; damageBarricade(w, b, 1e6, m); const heal = Math.min(e.maxHp - e.hp, e.maxHp * 0.035); e.hp += heal; w.emit({ e: 'heal', what: 'enemy', id: e.id, x: e.x, z: e.z, value: Math.round(heal) }); }); return 0; }
  let got = 0; for (const p of s.pickups) if ((p.kind === 'coin' || p.kind === 'bigcoin' || p.kind === 'silver') && isFree(m) && p.to < 0 && p.value > 0 && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < 2.8 * 2.8 && w.time - p.bornT > 0.8) { got += p.value; p.value = 0; } if (got > 0) { m.bag += got; w.emit({ e: 'steal', id: e.id, x: e.x, z: e.z, value: got }); }
  if (m.ab2 <= 0 && isFree(m)) { m.ab2 = [13, 10.5, 8][m.phase]; if (m.phase > 0) { const k = Math.min(s.gold, Math.round(12 + s.gold * 0.06), 60); if (k > 0) { s.gold -= k; m.bag += k; w.act(m, 'steal', 0.6); w.emit({ e: 'steal', id: e.id, x: e.x, z: e.z, value: k }); } } }
  if (m.ab <= 0) {
    if (works(w, e.x, e.z, 4.8).some((t) => t.t.disabledT <= 0) || s.soldiers.some((q) => q.hp > 0 && q.kind !== 'stag' && (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 4 * 4)) { m.ab = [7, 6, 5][m.phase]; w.act(m, 'sweep', 1.1); slam(w, m, e.x, e.z, 5, 0.95, 26, 4, 'knock'); return 0; }
    if (m.path.length - e.s > 9 && m.mode === 'road') { m.ab = [11, 9, 6.5][m.phase]; m.stings = 1; w.act(m, 'windup', 1.1); w.emit({ e: 'tell', id: e.id, x: e.x, z: e.z, r: m.r, dir: e.dir, len: 13, dur: 1.1, towers: [] }); return 0; } m.ab = 1;
  }
  return speed;
}
/** Flies the whole way. Dust storms over the dearest towers, darkness from above; dives low enough for everything to reach it. */
function hawkmoth(w: World, m: Mob, speed: number): number {
  const e = m.e; if (e.act === 'roar') return 0; if (m.phase === 0 && phase(w, m, 0.65)) return 0; if (m.phase === 1 && phase(w, m, 0.32)) return 0;
  if (e.act === 'dive') return speed * 0.45; if (e.act === 'gust' || e.act === 'dim' || e.act === 'summon') return speed * 0.25;
  if (m.stings === 1) { m.stings = 0; w.act(m, 'dive', 5); m.ab = Math.max(m.ab, 5.5); return speed * 0.45; }
  if (m.phase > 0 && m.ab2 <= 0 && isFree(m)) { m.ab2 = m.phase > 1 ? 15 : 19; w.act(m, 'dim', 1.6); w.after(1.2, () => { if (!m.dead) w.dimT = w.time + 7; }); return speed * 0.25; }
  if (m.ab <= 0 && isFree(m)) {
    m.ab = [8, 7, 5.5][m.phase]; m.tie = (m.tie * 5.31 + 0.37) % 1; m.stings = 1;
    if (m.phase > 0 && m.tie < 0.4) { w.act(m, 'summon', 1.1); const n = 3 + m.phase; w.after(0.7, () => { if (m.dead) return; for (let i = 0; i < n; i++) { const k = w.spawn('moth', e.path, Math.max(0.2, e.s - 1 - i * 0.8), { hp: w.hpMul, lane: w.rng.range(-1.6, 1.6), out: true }); k.e.alt = e.alt; } }); return speed * 0.25; }
    const list = works(w, e.x, e.z, 15).sort((a, b) => b.t.invested - a.t.invested || a.t.id - b.t.id), spots: TowerX[] = []; for (let i = m.phase % 2; i < list.length && spots.length < 1 + (m.phase > 1 ? 1 : 0); i++) if (!spots.some((q) => (q.t.x - list[i].t.x) ** 2 + (q.t.z - list[i].t.z) ** 2 < 36)) spots.push(list[i]);
    if (!spots.length) { m.stings = 1; m.ab = 3; return speed; } w.act(m, 'gust', 1.3);
    for (const { t: { x, z } } of spots) slam(w, m, x, z, 4, 1.2, 14, 1.5, 'dust', () => { w.addZone('dust', x, z, 4.4, 6.5, -1); }); return speed * 0.25;
  }
  return speed;
}
