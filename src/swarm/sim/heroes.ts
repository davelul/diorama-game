/** The figures: walking, dashing, being hurt, falling and getting up again, the great ability, whatever they have eaten. */
import { FF, SHF, type BuffId, type MoveInput, type SwarmHero } from '../types';
import { toward } from './arms/common';
import { ULTS } from './arms/ults';
import type { Hand } from './hand';
import { startSwarmDash, stepSwarmHero } from './move';
import { SLIP } from './traits';
import type { Mob, World } from './world';

/** seconds nobody can touch a figure after a blow */ export const MERCY = 0.6;
/** lies this long, needs this long with one friend beside it, and a second more for every time it has been helped up before, at most this long */ export const DOWN = { t: 30, help: 3, most: 6, r: 3.2, hp: 0.4 };
/** light needed for the great ability, in levels' worth of glimmers */ const ULT_LEVELS = 3.4;

/** in pieces, or high up on a dragon: nothing reaches them as long as their great ability lasts */ const aloof = (h: SwarmHero): boolean => h.ultT > 0 && (h.hero === 'saga' || h.hero === 'embla');
/** Glo is faster than she is */ const RIDE = 1.4;

export class Heroes {
  /** steps to come in which they stand still by themselves are none: figures always obey */ private readonly idle: MoveInput = { mx: 0, mz: 0 };
  constructor(readonly w: World) { w.strike = (h, x, z, d, m) => this.strike(h, x, z, d, m); w.healBy = (s, v, why) => this.heal(s, v, why); w.buff = (s, id, dur, v) => this.buff(s, id, dur, v ?? 0); }
  step(input: readonly MoveInput[], dt: number): void {
    const w = this.w, now = w.now; for (const me of w.heroes) {
      const h = me.h; if (h.state === 'gone') continue; if (me.slowT > 0) me.slowT -= dt; for (let i = 0; i < h.buffs.length; i++) { const b = h.buffs[i]; b.t -= dt; if (b.t <= 0) { h.buffs.splice(i--, 1); if (b.id === 'shield') h.shield = 0; me.dirty = true; } }
      if (me.dirty) me.refresh(w.state.level); const rage = aloof(h), m = input[h.id]; me.hold(m, now);
      h.speed = me.pace * (me.slowT > 0 && !rage ? me.slowK : 1) * (1 - Math.min(0.2, me.crowd * 0.04)) * (rage && h.hero === 'embla' ? RIDE : 1); stepSwarmHero(h, m ?? this.idle, w.grid, dt);
      h.flags = (h.flags & SHF.DASHING) | (now < me.safe || rage ? SHF.INVULNERABLE : 0) | (h.ult >= 1 ? SHF.ULT_READY : 0) | (h.reviveP > 0 ? SHF.REVIVING : 0) | (me.slowT > 0 ? SHF.SLOWED : 0); for (const b of h.buffs) if (b.id === 'frenzy') h.flags |= SHF.FRENZY; else if (b.id === 'giant') h.flags |= SHF.GIANT; else if (b.id === 'cloak') h.flags |= SHF.CLOAKED;
      if (h.state === 'down') { this.lies(me, dt); continue; } if ((me.regen += h.stats.regen * dt) >= 0.5) { const v = me.regen; me.regen = 0; this.heal(h.id, v, 'regen'); }
      if (w.stage.creek) this.wade(me, dt); if (h.ultT > 0) { h.ultT = Math.max(0, h.ultT - dt); w.src = 'ult'; ULTS[h.hero].tick?.(w, me, dt); }
    }
  }
  private wade(me: Hand, dt: number): void { const c = this.w.stage.creek!, h = me.h, k = c.at(h.x, h.z); if (k <= 0 || h.dashT > 0 || aloof(h)) return; me.mire(c.slow, 0.1); me.mem.wade = (me.mem.wade ?? 0) + dt; if (me.mem.wade > 0.5) { me.mem.wade = 0; this.strike(me, h.x, h.z, c.dps * 0.5 + h.stats.armour, null); } }
  /** weapons, relics, boons and traits of everybody on their feet */
  work(dt: number): void { for (const me of this.w.heroes) if (me.h.state === 'alive') me.work(this.w, dt); }
  dash(me: Hand, m: MoveInput | undefined): void { const h = me.h; if (!startSwarmDash(h, m)) { if (h.dashCd > 0.3 && h.state === 'alive') this.w.emit({ e: 'denied', by: h.id, why: 'cooldown', slot: 'dash' }); return; } me.safe = Math.max(me.safe, this.w.now + 0.34); this.w.emit({ e: 'dash', by: h.id, x: h.x, z: h.z, dir: h.dashDir }); me.tell(this.w, 'dash'); }
  /** `at`: the point of the hand, null = nobody has pointed */
  ult(me: Hand, at: { x: number; z: number } | null = null): void {
    const h = me.h, w = this.w; if (h.state !== 'alive') return; if (h.ult < 1) { w.emit({ e: 'denied', by: h.id, why: 'cooldown', slot: 'r' }); return; } h.ult = 0; w.src = 'ult'; const U = ULTS[h.hero], p = U.where?.(w, me, at) ?? null; if (p) h.aim = toward(h.x, h.z, p.x, p.z);
    w.emit({ e: 'ult', by: h.id, hero: h.hero, x: h.x, z: h.z, dir: h.aim }); w.emit({ e: 'cast', by: h.id, hero: h.hero, slot: 'r', x: h.x, z: h.z, tx: p ? p.x : h.x, tz: p ? p.z : h.z, dir: h.aim }); U.start(w, me, p ?? h); me.safe = Math.max(me.safe, w.now + 0.6); me.tell(w, 'ult'); }
  /** glimmers charge the great ability of everybody: `share` = part of a level */
  charge(share: number): void { for (const me of this.w.heroes) if (me.h.state === 'alive' && me.h.ultT <= 0) me.h.ult = Math.min(1, me.h.ult + share / ULT_LEVELS * me.h.stats.ult); }
  strike(me: Hand, x: number, z: number, dmg: number, from: Mob | null): boolean {
    const h = me.h, w = this.w, now = w.now; if (h.state !== 'alive' || now < me.safe || h.dashT > 0 || w.god || aloof(h)) return false;
    dmg = me.hurt(w, dmg, from); if (!(dmg > 0)) { me.safe = now + MERCY; w.emit(dmg === SLIP ? { e: 'slip', by: h.id } : { e: 'shieldhit', by: h.id }); return false; }
    dmg = Math.max(dmg * 0.25, 1, dmg - h.stats.armour); me.safe = now + MERCY; h.hurtT = now; if (h.shield > 0) { const q = Math.min(h.shield, dmg); h.shield -= q; dmg -= q; w.emit({ e: 'shieldhit', by: h.id }); if (dmg <= 0.01) return true; }
    h.hp -= dmg; h.taken += dmg; me.lastBy = from ? from.type : me.lastBy; w.emit({ e: 'hurt', by: h.id, dmg, x, z, from: from ? from.f.id : -1 }); if (h.hp <= 0) this.falls(me); else if (from) for (const m of w.query(h.x, h.z, 1.3)) { const dx = m.f.x - h.x, dz = m.f.z - h.z, q = Math.hypot(dx, dz) || 1; w.push(m, dx / q * 3.2, dz / q * 3.2); } return true;
  }
  private falls(me: Hand): void {
    const h = me.h, w = this.w; if (me.fall(w)) { h.hp = Math.max(1, h.hp); me.safe = w.now + 2; return; }
    h.hp = 0; w.state.stats.downs++; w.emit({ e: 'down', by: h.id, x: h.x, z: h.z }); if (h.lives > 0) { h.lives--; this.rise(me, 0.5, -1); this.shove(me, 9, 7); return; }
    h.state = 'down'; h.downT = DOWN.t; h.reviveP = 0; h.ultT = 0; h.againAt = 0; h.buffs.length = 0; h.shield = 0; me.dirty = true;
  }
  /** makes room around somebody who gets up */
  private shove(me: Hand, r: number, k: number): void { const w = this.w, h = me.h; for (const m of w.query(h.x, h.z, r)) { const dx = m.f.x - h.x, dz = m.f.z - h.z, q = Math.hypot(dx, dz) || 1; w.push(m, dx / q * k, dz / q * k); w.ail(m, 'stun', 1.2); } w.emit({ e: 'boom', by: h.id, src: 'event', evolved: false, x: h.x, z: h.z, r }); }
  rise(me: Hand, hp: number, who: number): void { const h = me.h; h.state = 'alive'; h.hp = Math.max(1, h.maxHp * hp); h.reviveP = 0; h.downT = 0; h.hurtT = -9; me.safe = this.w.now + 3; me.dirty = true; this.w.emit({ e: 'up', by: h.id, who, x: h.x, z: h.z }); }
  private lies(me: Hand, dt: number): void {
    const h = me.h, w = this.w; if (h.downT <= 0) return; let n = 0, who = -1; for (const o of w.heroes) if (o !== me && o.h.state === 'alive' && (o.h.x - h.x) ** 2 + (o.h.z - h.z) ** 2 < DOWN.r ** 2) { n++; if (who < 0) who = o.slot; }
    if (n) { h.reviveP += dt / Math.min(DOWN.most, DOWN.help + (me.mem.helped ?? 0)) * (1 + (n - 1) * 0.7); if (h.reviveP >= 1) { me.mem.helped = (me.mem.helped ?? 0) + 1; w.heroes[who].h.revived++; w.state.stats.revives++; this.rise(me, DOWN.hp, who); this.shove(me, 5, 4); } return; }
    h.reviveP = Math.max(0, h.reviveP - dt * 0.12); h.downT -= dt; if (h.downT <= 0) { h.downT = 0; h.reviveP = 0; w.emit({ e: 'out', by: h.id }); }
  }
  /** those whose light has gone out come back when a boss falls */
  comeBack(): void { for (const me of this.w.heroes) { const h = me.h; if (h.state !== 'down') continue; const n = this.w.closest(h.x, h.z, true); if (n >= 0 && h.downT <= 0) { const o = this.w.heroes[n].h, p = this.w.free(o.x + 1.5, o.z + 1, 0.5); h.x = h.px = p.x; h.z = h.pz = p.z; } this.rise(me, 0.5, n); } }
  heal(slot: number, v: number, why: 'jam' | 'regen' | 'level' | 'other'): void { const me = this.w.heroes[slot], h = me?.h; if (!h || h.state !== 'alive' || !(v > 0)) return; v = me.heal(this.w, v * h.stats.mending, why); const q = Math.min(v, h.maxHp - h.hp); if (q <= 0) return; h.hp += q; h.healed += q; if (why !== 'regen') this.w.emit({ e: 'heal', by: slot, v: q }); }
  buff(slot: number, id: BuffId, dur: number, v: number): void { const me = this.w.heroes[slot], h = me?.h; if (!h || h.state !== 'alive') return; const b = h.buffs.find((q) => q.id === id); if (b) { b.t = Math.max(b.t, dur); b.dur = b.t; b.v = Math.max(b.v, v); } else h.buffs.push({ id, t: dur, dur, v }); if (id === 'shield') h.shield = Math.max(h.shield, v); if (id === 'cloak') for (const m of this.w.mobs) if (m.to === slot) m.think = 0; me.dirty = true; if (dur >= 1.5) this.w.emit({ e: 'buff', by: slot, id, dur }); }
  /** nobody left standing, and nobody who could be helped up */ get lost(): boolean { return !this.w.heroes.some((h) => h.h.state === 'alive'); }
}
export { FF };
