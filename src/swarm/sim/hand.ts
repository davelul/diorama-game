/** A figure with everything it carries, ready for use: numbers worked out only when something has changed, hooks sorted by what they listen to. */
import type { DropKind, EnemyId, HurtSrc, MoveInput, OwnedWeapon, SwarmHero, SwarmKit } from '../types';
import type { Arm, ArmStats, FoeX, HeroX, Hooks, HurtOpts } from './api';
import { ARMS, HOOKS } from './arms';
import { HAND } from './arms/common';
import { DASH } from './move';
import { armStats, emptyArm, heroStats } from './stats';
import { TRAITS, traitIds } from './traits';
import { FIGURES, TRAIT } from '../content/figures';
import { WEAPONS } from '../content/weapons';
import type { Mob, World } from './world';

interface Held { o: OwnedWeapon; arm: Arm; st: ArmStats; level: number; evolved: boolean }
interface Hooked { f: Hooks; n: number }
/** what fights for a figure by itself */ const PETS: readonly string[] = ['glo', 'toybox'];
/** for so long after a shot of its own choice the figure looks at whom it shoots, and then again where the hand is */ const GLANCE = 0.25;
export class Hand implements HeroX {
  readonly slot: number; boons: Record<string, number> = {}; mem: Record<string, number> = {}; dirty = true; held: Held[] = []; hooks: Hooked[] = [];
  /** speed left in webs and mud, and for how long */ slowK = 1; slowT = 0; /** cannot be hurt before this moment */ safe = 0; /** how many pests stand in its way */ crowd = 0; /** what touches it in this step: how many, the worst blow, whose */ touchN = 0; touchD = 0; touchM: Mob | null = null; regen = 0; /** share of all health given away on the scales */ owed = 0; /** the night's own hold on health and dashing (vows) */ night = { health: 1, dash: 1, heal: 1 }; noLives = false; /** where the hand on its own weapon points, how far, whom it means */ point: number | null = null; far = 0; focus = 0; /** the party's level when it left */ missed = 0; /** who hurt it last, for the report */ lastBy: EnemyId | '' = ''; /** second chances from relics already handed out */ given = 0; pace = 6;
  /** no cards, no foes: has left, or has not arrived */ get here(): boolean { return this.h.state !== 'gone'; }
  constructor(readonly h: SwarmHero, readonly kit: SwarmKit) { this.slot = h.id; }
  /** the hand of this step; from a player's machine, so nothing of it is taken for granted */
  hold(m: MoveInput | undefined, now: number): void { const a = m?.aim, atk = a !== undefined && Number.isFinite(a) ? m!.atk ?? 0 : 0, h = this.h; if (atk === 2) { this.point = h.aim = a!; this.far = Math.max(0, m!.dist ?? 0) || 0; this.focus = m!.focus ?? 0; return; } this.point = null; this.focus = 0; if (atk > 0 && now - h.shotT > GLANCE) h.aim = a!; }
  /** slower for a while: k = speed left */ mire(k: number, dur: number): void { this.slowK = Math.min(this.slowT > 0 ? this.slowK : 1, k); this.slowT = Math.max(this.slowT, dur); }
  /** Everything anew. Cheap, but not for every step. */
  refresh(level: number): void {
    const h = this.h, was = h.maxHp; this.dirty = false; h.maxHp = Math.max(10, Math.round(heroStats(h.stats, h, this.kit, this.boons, level) * (1 - this.owed) * this.night.health)); if (h.maxHp > was && h.state === 'alive') h.hp += h.maxHp - was; h.hp = Math.min(h.hp, h.maxHp); if (h.hero === 'ylva') h.stats.haste += Math.min(TRAIT.ylva.max, TRAIT.ylva.each * (this.mem.pack ?? 0)); this.pace = FIGURES[h.hero].speed * h.stats.speed; h.dashCdMax = DASH.cd * h.stats.dash * this.night.dash; h.stats.mending *= this.night.heal;
    if (!this.noLives && h.stats.revives > this.given) { h.lives += h.stats.revives - this.given; this.given = h.stats.revives; }
    const old = this.held; this.held = h.weapons.map((o) => { const q = old.find((k) => k.o === o) ?? { o, arm: ARMS[o.id], st: emptyArm(), level: 0, evolved: false }; this.weigh(q); return q; });
    this.hooks = [...traitIds(h.hero, this.kit.trait).map((k) => ({ f: TRAITS[k], n: 1 })), ...h.relics.filter((r) => HOOKS[r]).map((r) => ({ f: HOOKS[r], n: 1 })), ...Object.keys(this.boons).sort().filter((b) => HOOKS[b]).map((b) => ({ f: HOOKS[b], n: this.boons[b] }))];
  }
  /** the weapon's numbers in these hands, and what the figure itself adds to some of them */
  private weigh(q: Held): void { const o = q.o, h = this.h; armStats(q.st, o, h.stats); q.level = o.level; q.evolved = o.evolved; if (h.hero === 'embla' && PETS.includes(o.id)) q.st.dmg *= TRAIT.embla.helpers; if (h.hero === 'tora' && this.kit.trait === 2 && WEAPONS[o.id].uses.includes('reach')) q.st.dmg *= TRAIT.tora2.might; }
  private find(o: OwnedWeapon): Held { let q = this.held.find((k) => k.o === o); if (!q) { q = { o, arm: ARMS[o.id], st: emptyArm(), level: 0, evolved: false }; this.held.push(q); } if (q.level !== o.level || q.evolved !== o.evolved) this.weigh(q); return q; }
  stats(o: OwnedWeapon): ArmStats { return this.find(o).st; }
  arm(src: HurtSrc): OwnedWeapon | null { for (const o of this.h.weapons) if (o.id === src) return o; return null; }
  work(w: World, dt: number): void { const own = FIGURES[this.h.hero].weapon; for (let i = 0; i < this.held.length; i++) { const q = this.held[i]; w.src = q.o.id; q.arm.tick(w, this, q.o, q.st, this.point !== null && q.o.id === own ? dt * HAND.rate : dt); } w.src = 'relic'; for (const k of this.hooks) k.f.tick?.(w, this, dt, k.n); }
  deal(w: World, m: FoeX, d: number, o: HurtOpts): number { if (this.point !== null && (m.boss || m.elite) && o.src === FIGURES[this.h.hero].weapon && w.now >= m.handT) { m.handT = w.now + HAND.rest; d *= HAND.first; } for (const q of this.held) if (q.arm.deal) d = q.arm.deal(w, this, q.o, q.st, m, d, o); for (const k of this.hooks) if (k.f.deal) d = k.f.deal(w, this, m, d, o, k.n); return d; }
  hit(w: World, m: FoeX, d: number, o: HurtOpts, crit: boolean): void { for (const k of this.hooks) k.f.hit?.(w, this, m, d, o, crit, k.n); }
  kill(w: World, m: FoeX, o: HurtOpts): void { const src = w.src; for (const q of this.held) if (q.arm.kill) { w.src = q.o.id; q.arm.kill(w, this, q.o, q.st, m, o); } w.src = 'relic'; for (const k of this.hooks) k.f.kill?.(w, this, m, o, k.n); w.src = src; }
  hurt(w: World, d: number, from: Mob | null): number { for (const q of this.held) if (q.arm.hurt) d = q.arm.hurt(w, this, q.o, q.st, d, from); for (const k of this.hooks) if (d > 0 && k.f.hurt) d = k.f.hurt(w, this, d, from, k.n); return d; }
  heal(w: World, v: number, why: 'jam' | 'regen' | 'level' | 'other'): number { for (const k of this.hooks) if (k.f.heal) v = k.f.heal(w, this, v, why, k.n); return v; }
  pickup(w: World, kind: DropKind, v: number): number { for (const q of this.held) q.arm.pickup?.(w, this, q.o, q.st, kind, v); for (const k of this.hooks) if (k.f.pickup) v = k.f.pickup(w, this, kind, v, k.n); return v; }
  fall(w: World): boolean { for (const k of this.hooks) if (k.f.fall?.(w, this, k.n)) return true; return false; }
  tell(w: World, what: 'dash' | 'ult' | 'level'): void { w.src = 'relic'; for (const k of this.hooks) k.f[what]?.(w, this, k.n); }
}
