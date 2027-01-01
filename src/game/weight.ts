/**
 * Weight in the heavy hits (docs/round4/controls.md, 13.1): the figure and whom it has struck stand still for a blink, the picture gets a push and the pad a knock.
 * Only in the own picture, only for what the own hand did (a boss counts for everybody), never the clock, never the rules, never anybody else's picture. It reads what has happened and hangs up what stands still on the board `pauseUi`; monsters (view/enemies.ts) and figures (view/heroes.ts) look there.
 */
import { ENEMIES } from '@/content';
import { SWING_HIT, abilityOf } from '@/content/heroes';
import { SPEAR } from '@/content/heroes/ylva';
import { shapeOf } from '@/content/shapes';
import { EF, type AbilitySlot, type GameState, type SimEvent } from '@/sim/types';
import { FF, type SwarmEvent, type SwarmState } from '@/swarm/types';
import { pauseUi } from '@/view/boards';

/** What a blow is worth: seconds of standing still, the push on the picture, and on the pad how strong and how long. */
interface Blow { t: number; kick: number; buzz: number; ms: number }
const BLOWS = {
  /** the third stroke, the hammer's first one on its way out, the tip of the spear */ blade: { t: 0.045, kick: 0.35, buzz: 0.4, ms: 60 },
  /** an ability that fells three at once, or takes a good piece out of somebody */ able: { t: 0.055, kick: 0.45, buzz: 0.5, ms: 80 },
  /** the great ability, the first time it bites */ great: { t: 0.08, kick: 0.7, buzz: 0.8, ms: 160 },
  /** one of the crowned falls to the own hand */ elite: { t: 0.07, kick: 0.5, buzz: 0.6, ms: 120 },
  /** a boss falls, whoever did it */ boss: { t: 0.11, kick: 1, buzz: 1, ms: 260 },
} as const satisfies Record<string, Blow>;
/** the great ability is charged: a knock in the hand, nothing to see */ const CHARGED = { buzz: 0.25, ms: 40 };
/** Not more than one in so many seconds, and not more standing still than that in so many: otherwise it is a slide show. */
const APART = 0.25, MOST = 0.3, IN = 2, LEAST = 0.03;
/** so much of somebody's full health in one hit is a blow, and he must have had this much to begin with: every hit is a good piece of a beetle */ const PIECE = 0.12, STOUT = 60;
/** how long after it has been cast an ability may still be the one that did it, seconds: clouds and rain go on for a while */ const LONG = 5;

export interface WeightHands {
  /** the clock of the picture, seconds: engine.time */ now(): number;
  /** the blink is wanted: the setting, and not with reduced motion */ on(): boolean;
  /** a push on the picture, 0..1 */ kick(k: number): void; rumble(strong: number, ms: number): void;
}
interface Cast { slot: AbilitySlot; t: number; from: number; x: number; z: number; r: number; bitten: boolean }

export class Weight {
  /** what has stood still lately: when, and how long */ private past: { t: number; d: number }[] = []; private began = -9; private charge = 0;
  /** the blow of this frame, the longest wins */ private best: Blow | null = null; private readonly ids = new Set<number>();
  /** who wears a crown: whoever has fallen is no longer in the list */ private readonly crowned = new Set<number>(); private full = new Map<number, number>();
  private cast: Cast | null = null; private stroke = -9; private hammer = false; /** what the own hand has done so far, and when it last grew */ private dealt = 0; private struck = -9;
  constructor(private o: WeightHands) {}
  /** The run is over, or begins. */
  clear(): void { pauseUi.ids.clear(); pauseUi.until = 0; pauseUi.hero = false; this.past.length = 0; this.cast = null; this.crowned.clear(); this.full.clear(); this.charge = 0; this.began = this.stroke = -9; this.hammer = false; this.dealt = 0; this.struck = -9; }
  private note(b: Blow, id: number): void { if (!this.best || b.t > this.best.t) { this.best = b; } this.ids.add(id); }

  /** The tower game: what has happened since the last frame. */
  day(ev: readonly SimEvent[], s: GameState, slot: number): void {
    this.best = null; this.ids.clear(); const h = s.heroes[slot], now = s.time; let felled = 0; const near = (c: Cast, x: number, z: number): boolean => now >= c.from && Math.hypot(x - c.x, z - c.z) <= c.r;
    if (!h) return; const falls: number[] = [];
    // nobody says who struck. Somebody in the place of the own ability, just after it, in a moment in which the own hand has done damage: that will do
    if (h.damage > this.dealt) this.struck = now; this.dealt = h.damage; const mine = now - this.struck < 0.5;
    for (const e of ev) switch (e.e) {
      case 'swing': if (e.by === slot && e.step === 3) this.stroke = now; break;
      case 'shot': if (e.owner === slot && e.kind === 'hammer') this.hammer = true; break;
      case 'cast': if (e.by === slot) { const a = abilityOf(e.hero, e.slot), S = shapeOf(a.id, e.form, Math.max(1, e.rank)); this.cast = { slot: e.slot, t: now, from: now, x: e.tx, z: e.tz, r: S.shape === 'global' || S.shape === 'road' ? 999 : Math.max(S.r, S.end ?? 0, S.shape === 'line' || S.shape === 'path' || S.shape === 'cone' ? S.reach : 0) + 1.6, bitten: false }; } break;
      case 'hit': {
        const c = this.cast, most = this.full.get(e.id) ?? 0;
        if (e.src === 'blade' && now - this.stroke < SWING_HIT[3] + 0.12) { this.note(BLOWS.blade, e.id); break; }
        if (e.src === 'hammer' && this.hammer && h.hero === 'tora') { this.hammer = false; this.note(BLOWS.blade, e.id); break; }
        if (e.src === 'spear' && e.crit && h.hero === 'ylva' && Math.hypot(e.x - h.x, e.z - h.z) > h.range - SPEAR.tip - 0.6 && now - h.shotT < 0.3) { this.note(BLOWS.blade, e.id); break; }
        if (!c || now - c.t > LONG || !mine || !near(c, e.x, e.z)) break;
        if (c.slot === 'r' && !c.bitten) { this.note(BLOWS.great, e.id); } else if (c.slot !== 'r' && most >= STOUT && e.dmg >= most * PIECE && now - c.t < 1.5) this.note(BLOWS.able, e.id);
        break;
      }
      case 'die': {
        if (ENEMIES[e.type].boss) { this.note(BLOWS.boss, e.id); break; } if (e.by !== slot) break; if (this.crowned.has(e.id)) this.note(BLOWS.elite, e.id);
        felled++; falls.push(e.id); break;
      }
    }
    const c = this.cast; if (c && this.best === BLOWS.great) c.bitten = true;
    if (felled >= 3 && c && now - c.t < LONG) for (const id of falls) this.note(BLOWS.able, id);
    if (this.charge < 1 && h.rCharge >= 1 && this.charge > 0) this.o.rumble(CHARGED.buzz, CHARGED.ms); this.charge = h.rCharge;
    this.full.clear(); for (const e of s.enemies) { this.full.set(e.id, e.maxHp); if (e.flags & EF.ELITE) this.crowned.add(e.id); } if (!s.enemies.length) this.crowned.clear();
    this.land();
  }
  /** The Horde: only the last three, a hundred hits a second would be a slide show. */
  night(ev: readonly SwarmEvent[], s: SwarmState, slot: number): void {
    this.best = null; this.ids.clear();
    for (const e of ev) switch (e.e) {
      case 'ult': if (e.by === slot) this.cast = { slot: 'r', t: s.time, from: s.time, x: e.x, z: e.z, r: 14, bitten: false }; break;
      case 'cast': if (e.by === slot && e.slot === 'r') this.cast = { slot: 'r', t: s.time, from: s.time, x: e.x, z: e.z, r: 14, bitten: false }; break;
      case 'hit': if (this.cast && !this.cast.bitten && e.src === 'ult' && s.time - this.cast.t < LONG) { this.cast.bitten = true; this.note(BLOWS.great, e.id); } break;
      case 'die': if (e.flags & FF.BOSS) this.note(BLOWS.boss, e.id); else if (e.by === slot && e.flags & FF.ELITE) this.note(BLOWS.elite, e.id); break;
    }
    this.land();
  }
  private land(): void {
    const b = this.best; if (!b) return; const now = this.o.now(), P = this.past; while (P.length && now - P[0].t > IN) P.shift();
    // a heavier one while a light one is still on takes over; otherwise one at a time
    const last = P[P.length - 1], over = last && now - this.began < APART; if (over && b.t <= last.d) return;
    this.o.rumble(b.buzz, b.ms); if (!this.o.on()) { this.began = now; P.push({ t: now, d: b.t }); return; }
    let sum = over ? -last.d : 0; for (const p of P) sum += p.d; const d = Math.min(b.t, MOST - sum); if (d < LEAST) return; if (over) P.pop();
    P.push({ t: now, d }); this.began = now; pauseUi.ids.clear(); for (const id of this.ids) pauseUi.ids.add(id); pauseUi.hero = true; pauseUi.until = now + d; this.o.kick(b.kick);
  }
  /** Once a frame: what has stood still long enough goes on. */
  rest(): void { if (pauseUi.until && this.o.now() >= pauseUi.until) { pauseUi.until = 0; pauseUi.hero = false; pauseUi.ids.clear(); } }
}
