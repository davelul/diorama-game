/** What falls, what lies there, who gets it. Light and gold belong to everybody; what is eaten works on the one who eats it. */
import { TRAIT } from '../content/figures';
import { FF, type Crate, type DropKind } from '../types';
import type { Heroes } from './heroes';
import { isGlim, type Mob, type World } from './world';

/** what jars and lanterns hold: kind, weight */ const JAR: [DropKind, number][] = [['coin', 42], ['jam', 20], ['purse', 6], ['magnet', 5], ['sugar', 5], ['ward', 5], ['lens2x', 4], ['firework', 4], ['bell', 4], ['mushroom', 3], ['cloak', 2]];
export const FOUND = { jam: 0.3 /* of all health, and 12 */, sugar: 12, mushroom: 12, ward: 20, cloak: 8, lens2x: 25, bell: 4.5, coin: 2, purse: 10, frenzy: 12 };
/** how a glimmer flies home: starts backwards, then faster and faster (units a second) */ export const FLY = { v0: -3.5, acc: 46, max: 34 };
const PICK_R = 0.9;
export class Drops {
  /** jars broken so far without jam: bad luck has a limit */ private dry = 0; /** how much jam there is tonight */ jam = 1; /** gives light to the party (progress of the level) */ light: (v: number) => void = () => {}; chest: (slot: number, x: number, z: number, gold: boolean) => void = () => {}; /** the first great pest leaves everybody a curiosity of their choice */ trophy: () => void = () => {};
  constructor(readonly w: World, readonly heroes: Heroes) { w.onCrate = (c, by) => this.crate(c, by); }
  private pick(): DropKind { const low = this.w.heroes.some((h) => h.h.state === 'alive' && h.h.hp < h.h.maxHp * 0.45); if (this.jam > 0 && ((low && this.dry >= 2 / this.jam) || this.dry >= 7 / this.jam)) { this.dry = 0; return 'jam'; } const k = (j: [DropKind, number]): number => (j[0] === 'jam' ? j[1] * this.jam : j[1]); let t = 0; for (const j of JAR) t += k(j); let r = this.w.rng.next() * t; for (const j of JAR) if ((r -= k(j)) <= 0) { this.dry = j[0] === 'jam' ? 0 : this.dry + 1; return j[0]; } return 'coin'; }
  private crate(c: Crate, by: number): void { const w = this.w; w.state.stats.crates++; w.emit({ e: 'crate', id: c.id, kind: c.kind, x: c.x, z: c.z }); void by; const k = this.pick(); w.drop(k, c.x, c.z, k === 'coin' ? FOUND.coin : k === 'purse' ? FOUND.purse : 1); }
  /** what a monster leaves; `by`: who felled it */
  fell(m: Mob, by: number): void {
    const w = this.w, f = m.f, k = w.heroes[by]; if (m.elite && !m.boss && k?.h.hero === 'ravn' && k.kit.trait === 2) { for (let i = 1; i < TRAIT.ravn2.times; i++) { w.drop('glim1', f.x - 0.8, f.z + 0.5, Math.max(1, Math.round(m.xp))); w.drop('purse', f.x + 0.9, f.z + 0.5, FOUND.purse); } } if (f.flags & FF.THIEF) { for (let i = 0; i < 6; i++) { const a = i * 1.047; w.drop('purse', f.x + Math.sin(a) * 1.3, f.z + Math.cos(a) * 1.3, 8); } return; } let xp = m.xp; const frac = xp % 1; xp = Math.floor(xp) + (frac > 0 && w.rng.next() < frac ? 1 : 0);
    if (m.boss) { for (let i = 0; i < 12; i++) { const a = i * 0.5236, r = 1.5 + (i % 3); w.drop('glim1', f.x + Math.sin(a) * r, f.z + Math.cos(a) * r, Math.max(1, Math.round(m.xp / 12))); } for (let i = 0; i < 3; i++) w.drop('purse', f.x + (i - 1) * 1.4, f.z + 1.5, FOUND.purse); w.drop('goldchest', f.x, f.z, 1); if (this.jam > 0) w.drop('jam', f.x, f.z - 1.6, 1); if (m.phase === 8) { w.drop('magnet', f.x, f.z + 3, 1); w.after(1.6, () => this.trophy()); } return; }
    if (xp > 0) w.drop('glim1', f.x, f.z, xp); if (m.elite) w.drop('chest', f.x, f.z, 1); else if (!m.ev && w.rng.next() < 0.004) w.drop('coin', f.x + 0.4, f.z, FOUND.coin); else if (w.rng.next() < 0.0016 * this.jam) w.drop('jam', f.x, f.z + 0.4, 1);
  }
  /** every glimmer on the ground sets out for that figure */
  fetch(slot: number): void { for (const d of this.w.state.drops) if (isGlim(d.kind) && d.to < 0) d.to = slot; }
  step(dt: number): void {
    const w = this.w, l = w.state.drops, ds = w.dropsX, hs = w.heroes; for (let i = 0; i < l.length; i++) {
      const d = l[i], x = ds[i]; d.px = d.x; d.pz = d.z; if (d.to < 0) { const glim = isGlim(d.kind); for (const me of hs) { const h = me.h; if (h.state !== 'alive') continue; const r = glim || d.kind === 'coin' || d.kind === 'purse' ? h.stats.magnet : Math.min(2, PICK_R + 0.35), dx = h.x - d.x, dz = h.z - d.z; if (dx * dx + dz * dz < r * r && (glim || w.now - d.bornT > 0.35)) { d.to = h.id; x.v = FLY.v0; break; } } if (d.to < 0) continue; }
      const h = hs[d.to]?.h; if (!h || h.state !== 'alive') { d.to = -1; x.v = 0; continue; } x.v = Math.min(FLY.max, x.v + FLY.acc * dt); const dx = h.x - d.x, dz = h.z - d.z, q = Math.hypot(dx, dz); if (q < PICK_R || (x.v > 0 && q < x.v * dt)) { this.take(d.kind, d.value, d.to, d.x, d.z); l[i] = l[l.length - 1]; ds[i] = ds[ds.length - 1]; l.length--; ds.length--; i--; continue; } d.x += dx / q * x.v * dt; d.z += dz / q * x.v * dt;
    }
  }
  private take(kind: DropKind, value: number, slot: number, x: number, z: number): void {
    const w = this.w, me = w.heroes[slot]; value = me.pickup(w, kind, value); w.emit({ e: 'pickup', kind, x, z, value, by: slot }); const s = w.state;
    switch (kind) {
      case 'glim1': case 'glim2': case 'glim3': this.light(value * me.h.stats.growth); return;
      case 'coin': case 'purse': this.gold(value); return; case 'jam': this.heroes.heal(slot, 12 + me.h.maxHp * FOUND.jam, 'jam'); return; case 'magnet': this.fetch(slot); return;
      case 'chest': case 'goldchest': this.chest(slot, x, z, kind === 'goldchest'); return;
      case 'sugar': w.buff(slot, 'frenzy', FOUND.frenzy); return; case 'mushroom': w.buff(slot, 'giant', FOUND.mushroom); return; case 'cloak': w.buff(slot, 'cloak', FOUND.cloak); return; case 'lens2x': w.buff(slot, 'double', FOUND.lens2x); return; case 'ward': w.buff(slot, 'shield', FOUND.ward, 25 + me.h.maxHp * 0.25); return;
      case 'bell': for (const m of w.mobs) w.ail(m, 'freeze', FOUND.bell); w.emit({ e: 'boom', by: slot, src: 'event', evolved: false, x, z, r: 30 }); return;
      case 'firework': w.emit({ e: 'boom', by: slot, src: 'event', evolved: true, x, z, r: 24 }); for (const m of w.query(x, z, 24)) w.hurt(m, m.boss ? m.f.maxHp * 0.04 : m.elite ? m.f.maxHp * 0.35 : 40 + 12 * s.level, { by: slot, src: 'event', from: { x, z }, knock: 1.5, pure: true }); return;
    }
  }
  /** everybody gets all of it: nobody has to race a friend for a coin */
  gold(v: number): void { for (const me of this.w.heroes) if (me.h.state !== 'gone') { const q = v * me.h.stats.greed + (me.mem.change ?? 0), n = Math.floor(q); me.mem.change = q - n; me.h.gold += n; } this.w.state.stats.gold += v; }
}
