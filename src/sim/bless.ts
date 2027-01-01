/** Cards and stars at work in a fight. Everything they do beside plain numbers (mods.ts) is done here, called from fixed places in the rules; nobody else asks who carries which card. */
import { CHARMS } from '@/content/charms';
import { HEROES } from '@/content/heroes';
import type { Cast } from './cast';
import { bowDamage } from './heroes/core';
import { loose, type Attack } from './heroes/basic';
import { splinters } from './heroes/saga';
import { mendLamp } from './lamp';
import { chain, releaseTower } from './towers/core';
import type { TowerId } from './types';
import { Q, TICK, type HitSrc, type HeroX, type Mob, type Shot, type SoldierX, type TowerX, type World } from './world';

/** Damage that is the same whoever carries the card: reckoned in the weapon of Linnea. */
const alike = (w: World, x: HeroX): number => HEROES.linnea.dmg / HEROES[x.h.hero].dmg;

// ---------- the weapon ----------
/** Once per attack, right after it has left the hand: extra shots and fans. */
export function attack(w: World, x: HeroX, a: Attack): void {
  const h = x.h, m = x.m; if (HEROES[h.hero].melee) { splinters(w, x, a); return; }
  if (m.split > 0) { const others = w.spot(h.x, h.z, h.range, Q.heroes).filter((q) => q !== a.target && !q.dead).sort((p, q) => (p.e.x - h.x) ** 2 + (p.e.z - h.z) ** 2 - (q.e.x - h.x) ** 2 - (q.e.z - h.z) ** 2 || p.e.id - q.e.id); for (let i = 0; i < m.split; i++) if (others[i]) loose(w, x, a, m.splitMul, 0, true, others[i]); else loose(w, x, a, m.splitMul, (i % 2 ? -1 : 1) * 0.12, true); }
  if (m.volleyEvery > 0 && a.n % m.volleyEvery === 0) for (let i = 0; i < m.volleyN - 1; i++) loose(w, x, a, m.volleyMul, (i % 2 ? -1 : 1) * (0.1 + 0.1 * (i >> 1)), true);
}
/** The Paper Crane fights along, at those one is not looking at. Every tick, also between two attacks. */
export function crane(w: World, x: HeroX, best: Mob | null, near: number, rate: number): void {
  const h = x.h, m = x.m; if (x.crane > 0) x.crane -= TICK; if (m.crane <= 0 || x.crane > 0 || !near) return; let c: Mob | null = null, cd = -1; const r2 = m.craneRange ** 2; for (const q of w.spot(h.x, h.z, m.craneRange, Q.heroes)) { const v = (q.e.x - h.x) ** 2 + (q.e.z - h.z) ** 2; if (q !== best && v > cd && v < r2 * 1.2) { cd = v; c = q; } } c ??= best; if (!c) return;
  x.crane = m.cranePeriod / (m.crane * Math.max(1, rate * 0.7)); const a = w.time * 2 + h.id; w.fire('needle', h.id, h.x + Math.sin(a) * 0.9, w.ground(h.x, h.z) + 1.1 + 1.2, h.z + Math.cos(a) * 0.9, c, 26, bowDamage(w, x) * m.craneMul * alike(w, x), 'needle', { hero: x, ap: m.ap });
}
/** What touches: a shot, or a blade that only says whether it was a telling blow. */
export type Touch = Pick<Shot, 'burn'> & { p: { crit: boolean } };
/** Every hit of the weapon, before it hurts. Returns the damage. */
export function hit(w: World, x: HeroX, m: Mob, dmg: number, s: Touch): number {
  const k = x.m, by = x.h.id; if (k.first > 0) { const bit = 1 << w.heroes.indexOf(x); if (!(m.met & bit)) { m.met |= bit; dmg *= 1 + k.first; } } if (k.chill < 1) w.slow(m, k.chill, k.chillT); if (s.burn > 0) w.burn(m, s.burn * (bowDamage(w, x) / HEROES[x.h.hero].dmg), k.burnT, by);
  if (k.freeze > 0 && s.p.crit && m.chillImm < w.time) { m.chillImm = w.time + k.freezeIcd; w.stun(m, k.freeze, 'freeze'); }
  if (x.charged) { x.charged = false; w.after(0, () => { const t = m.dead ? w.query(m.e.x, m.e.z, 5, Q.yours)[0] : m; if (t) chain(w, by, 0, [x.h.x, w.ground(x.h.x, x.h.z) + 1.2, x.h.z], t, k.socksN, bowDamage(w, x) * k.socksMul * alike(w, x), 5); }); }
  if (k.execute > 0 && !m.boss && m.e.hp - dmg > 0 && (m.e.hp - dmg) / m.e.maxHp < k.execute * (m.elite ? 0.5 : 1)) { dmg += m.e.hp + m.e.shield + 50; m.bounty += CHARMS.pinningneedle.v.coin; w.emit({ e: 'charmfx', by, id: 'pinningneedle', x: m.e.x, z: m.e.z, r: 0.5 }); const { r, stare } = CHARMS.pinningneedle.v, px = m.e.x, pz = m.e.z; w.after(0, () => { for (const q of [...w.query(px, pz, r, Q.yours)]) if (q !== m && !q.dead) w.stun(q, stare, 'stun'); }); } return dmg;
}
/** Partnerships between towers: what a blow of this kind is worth to this one. */
export function pairs(w: World, m: Mob, amt: number, src: HitSrc, by: number): number {
  const T = w.team, t = w.time, e = m.e;
  if (T.perfume > 0 && src === 'spark' && m.poisonT > t && m.perfT <= t) { m.perfT = t + T.perfumeIcd; amt *= 1 + T.perfume; const d = amt * T.perfumeSplash, x = e.x, z = e.z, skip = e.id; w.after(0, () => { w.blast(x, z, T.perfumeR, d, 'smoke', by, { skip, flat: true }); w.emit({ e: 'charmfx', by: 0, id: 'perfume', x, z, r: T.perfumeR }); }); }
  if (by >= 100) { if (T.fuse > 0 && src === 'blast' && m.burnT > t) amt *= 1 + T.fuse; if (T.thermal > 0 && src === 'beam' && m.coldT > t) amt *= 1 + T.thermal; } return amt;
}
/** Sudden Thaw: the armour no longer helps against this blow of a tower. */
export const bare = (w: World, m: Mob, src: HitSrc): boolean => src === 'beam' && w.team.thermal > 0 && m.coldT > w.time;
const EVEN = { dmg: 1, less: 1 };
/** Parade Step: soldiers whose box hears a music box. × their damage, × what they take. */
export const drill = (w: World, s: SoldierX): { dmg: number; less: number } => (w.team.parade > 0 && s.src && 'tuned' in s.src && s.src.tuned ? { dmg: 1 + w.team.parade, less: 1 - w.team.paradeLess } : EVEN);

// ---------- towers ----------
/** Warden after Warden hurries the towers near them: first the baton, then the foreman. */
export function bands(w: World): void {
  for (const h of w.heroes) if (h.m.baton > 0 && h.h.state === 'alive') for (const x of w.towers) if ((x.t.x - h.h.x) ** 2 + (x.t.z - h.h.z) ** 2 < h.m.batonR ** 2) x.rate += h.m.baton;
  for (const h of w.heroes) if (h.m.foreman > 0 && h.h.state === 'alive') for (const x of w.towers) if ((x.t.x - h.h.x) ** 2 + (x.t.z - h.h.z) ** 2 < h.m.foremanR ** 2) x.rate += h.m.foreman;
}
/** Pointer: what a Warden with that card aims at, if it is among these, and how much harder it is hit. */
export function followed(w: World, near: readonly Mob[]): { m: Mob; k: number } | null { for (const h of w.heroes) if (h.m.spotter > 0 && h.h.targetId) { const m = near.find((q) => q.e.id === h.h.targetId); if (m) return { m, k: h.m.spotter }; } return null; }
/** A new tower stands: at which level. Takes the free one and one of those that come improved off its owner. */
export function order(_w: World, _x: HeroX, _tower: TowerId): 1 | 2 { return 1; }

// ---------- abilities ----------
/** Just before it goes off. */
export function cast(_w: World, _x: HeroX, _c: Cast): void { /* growth.md 4 */ }
/** It has gone off. met: it reached somebody or something. */
export function castEnd(w: World, x: HeroX, c: Cast, _met: boolean): void {
  const h = x.h; if (x.m.key <= 0 || c.echo || c.slot !== HEROES[h.hero].echo) return;
  for (const t of w.towers) if ((t.t.x - h.x) ** 2 + (t.t.z - h.z) ** 2 < x.m.keyR ** 2) { if (t.t.jam) releaseTower(w, t); hurry(w, t, x.m.key, w.time + x.m.keyT); } w.emit({ e: 'charmfx', by: h.id, id: 'masterkey', x: h.x, z: h.z, r: x.m.keyR });
}
/** A tower works faster until then; the larger hurry counts. */
export function hurry(w: World, t: TowerX, k: number, until: number): void { t.key = Math.max(t.keyT > w.time ? t.key : 0, k); t.keyT = Math.max(t.keyT, until); }

// ---------- the Warden ----------
export function dash(w: World, x: HeroX, at: 'go' | 'end'): void { if (at === 'end') x.dashEnd = w.time; }
/** Every tick, after the hero has walked and poured. */
export function step(w: World, x: HeroX): void {
  const h = x.h, m = x.m; if (h.state !== 'alive') return; const moved = Math.hypot(h.x - h.px, h.z - h.pz); if (m.socks > 0 && moved > 0) { x.walked += moved; if (x.walked >= m.socks) { x.walked = 0; x.charged = true; } }
  if (m.fullDraw > 0 && h.stillT >= m.fullDraw) x.bigReady = true;
  if (m.lavender > 0 && h.dashT > 0 && w.state.tick % 4 === 0) w.addZone('smoke', h.x, h.z, m.lavenderR, m.lavenderT, h.id, { dps: 9 * m.lavender * (1 + 0.12 * (w.state.wave - 1)), src: 'smoke' });
}
/** Coins as ammunition. */
export function coin(w: World, x: HeroX, _value: number): void {
  const h = x.h; if (x.m.pennies <= 0) return; const l = w.query(h.x, h.z, x.m.penniesR, Q.heroes).slice().sort((a, b) => w.dist2(a, h.x, h.z) - w.dist2(b, h.x, h.z) || a.e.id - b.e.id);
  for (let i = 0; i < Math.min(l.length, CHARMS.hotpennies.v.n); i++) w.fire('spark', h.id, h.x, w.ground(h.x, h.z) + 1, h.z, l[i], 24, bowDamage(w, x) * x.m.pennies * alike(w, x), 'fire', { ap: 3 });
}

// ---------- somebody falls, a wave ends ----------
/** × what this one pays. */
export const toll = (w: World, m: Mob): number => (w.team.toll > 0 && w.towers.some((t) => t.t.type === 'pins' && (t.t.x - m.e.x) ** 2 + (t.t.z - m.e.z) ** 2 < w.team.tollR ** 2) ? 1 + w.team.toll : 1);
/** Second Wind starts over with every kill. */
export function streak(w: World, by: number): void { const h = by >= 0 && by < 100 ? w.heroes[by] : undefined; if (h && h.m.afterDash > 0 && h.dashEnd + h.m.afterDashT > w.time) h.dashEnd = w.time; }
/** It is down and has paid. */
export function kill(w: World, _by: number, m: Mob): void { if (w.team.gild > 0 && w.rng.chance(w.team.gild)) w.pickup('bigcoin', m.e.x, m.e.z, w.team.gildValue, 0.6); }
export function reaction(_w: World, _k: number, _m: Mob, _by: number): void { /* growth.md 4 */ }
/** Somebody bites the Hearth. */
export function bite(_w: World, _m: Mob | null): void { /* growth.md 4 */ }
/** The wave is over. */
export function calm(w: World): void { mendLamp(w, w.team.lampHeal); }
/** The wave begins. */
export function wave(_w: World): void { /* growth.md 4 */ }
