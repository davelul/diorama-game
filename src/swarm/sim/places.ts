/** Places worth walking to: lamps, the cursed one, the scales, the fountain, the stall, the secret, and the spot to hold during a siege. Lamps, fountains and secrets work by standing there; the rest is asked for (`use`). */
import { FF, type EnemyId, type Shrine } from '../types';
import type { Heroes } from './heroes';
import type { Table } from './draft';
import type { Mob, World } from './world';

/** seconds in the circle until a lamp burns; how fast it dies down when left */ export const LAMP = { t: 13, fade: 0.05 }; const CURSE = { t: 70, again: 60 }, FOUNTAIN = { share: 0.6 };
export class Places {
  /** fine specimens called by a cursed lamp, per shrine */ private readonly called = new Map<number, Mob[]>(); private beat = 0;
  /** pests of the hour from all sides */ rouse: (slot: number, n: number) => void = () => {}; fine: () => EnemyId = () => 'beetle';
  constructor(readonly w: World, readonly heroes: Heroes, readonly table: Table) {}
  private set(s: Shrine, what: 'start' | 'lit' | 'lost' | 'used'): void { this.w.emit({ e: 'shrine', id: s.id, kind: s.kind, what }); }
  /** can something be had here right now? */ static open(s: Shrine): boolean { return s.state === 'idle' && s.t === 0; }
  step(dt: number): void {
    const w = this.w, l = w.state.shrines; for (const h of w.heroes) { h.h.near = -1; if (h.h.state !== 'alive') continue; for (const s of l) if (Places.open(s) && (s.kind === 'cursed' || s.kind === 'scales' || s.kind === 'stall') && (h.h.x - s.x) ** 2 + (h.h.z - s.z) ** 2 < s.r * s.r) h.h.near = s.id; }
    this.beat -= dt; const beat = this.beat <= 0; if (beat) this.beat += 1;
    for (const s of l) {
      if (s.t > 0 && s.state !== 'busy') { s.t = Math.max(0, s.t - dt); if (s.t === 0) s.state = 'idle'; continue; } let n = 0, who = -1; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - s.x) ** 2 + (h.h.z - s.z) ** 2 < s.r * s.r) { n++; if (who < 0) who = h.slot; }
      switch (s.kind) {
        case 'lamp': if (s.state === 'done') { if (beat && n) for (const h of w.heroes) if ((h.h.x - s.x) ** 2 + (h.h.z - s.z) ** 2 < s.r * s.r) w.healBy(h.slot, 1, 'regen'); break; }
          if (n) { if (s.state === 'idle') { s.state = 'busy'; s.by = who; this.set(s, 'start'); } s.p += dt / LAMP.t * (1 + (n - 1) * 0.4); if (beat) this.rouse(who, 1 + Math.floor(w.state.time / 200)); if (s.p >= 1) { s.p = 1; s.state = 'done'; s.t = -1; w.state.stats.shrines++; this.set(s, 'lit'); w.area({ kind: 'light', owner: who, src: 'event', x: s.x, z: s.z, r: s.r, dur: 1e5 }); for (const m of w.query(s.x, s.z, 8)) { w.push(m, (m.f.x - s.x) * 0.5, (m.f.z - s.z) * 0.5); w.ail(m, 'stun', 1.5); } this.table.ask('lamp'); } }
          else if (s.p > 0) { s.p = Math.max(0, s.p - dt * LAMP.fade); if (s.p === 0) { s.state = 'idle'; this.set(s, 'lost'); } } break;
        case 'cursed': if (s.state === 'busy') { const c = this.called.get(s.id) ?? []; let left = 0; for (const m of c) if (!m.dead) left++; s.p = c.length ? 1 - left / c.length : 1; s.t -= dt; if (!left) { s.state = 'done'; s.t = -1; w.state.stats.shrines++; this.called.delete(s.id); this.set(s, 'lit'); this.table.ask('cursed'); } else if (s.t <= 0) { for (const m of c) m.ev = true; this.called.delete(s.id); s.state = 'done'; s.t = CURSE.again; s.p = 0; this.set(s, 'lost'); } } break;
        case 'fountain': if (n && s.state === 'idle') { let hurt = false; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - s.x) ** 2 + (h.h.z - s.z) ** 2 < s.r * s.r && h.h.hp < h.h.maxHp * 0.8) hurt = true; if (hurt) { s.state = 'done'; s.t = -1; s.p = 1; s.by = who; w.state.stats.shrines++; for (const h of w.heroes) w.healBy(h.slot, h.h.maxHp * FOUNTAIN.share, 'other'); this.set(s, 'used'); } } break;
        case 'secret': if (s.state !== 'done') { s.p = n ? Math.min(1, s.p + dt / 2.5) : Math.max(0, s.p - dt); if (s.p >= 1) { s.state = 'done'; s.t = -1; s.by = who; w.state.stats.secret = true; w.state.stats.shrines++; w.drop('goldchest', s.x, s.z + 1.5, 1); for (let i = 0; i < 4; i++) w.drop('purse', s.x + Math.sin(i * 1.571) * 2, s.z + Math.cos(i * 1.571) * 2, 14); this.set(s, 'lit'); } } break;
      }
    }
  }
  use(slot: number): void {
    const w = this.w, h = w.heroes[slot]?.h; if (!h || h.state !== 'alive' || h.near < 0) return; const s = w.state.shrines.find((q) => q.id === h.near); if (!s || !Places.open(s)) return; s.by = slot;
    if (s.kind === 'cursed') { const k = Math.min(5, 2 + Math.floor(w.state.time / 240) + (w.heroes.length > 2 ? 1 : 0)), c: Mob[] = []; for (let i = 0; i < k; i++) { const a = i * 6.283 / k + 0.4; c.push(w.spawn(this.fine(), s.x + Math.sin(a) * 6, s.z + Math.cos(a) * 6, { elite: true, rising: true, hp: 0.75, xp: 0.6, dir: a + Math.PI })); } this.called.set(s.id, c); s.state = 'busy'; s.t = CURSE.t; s.p = 0; this.set(s, 'start'); }
    else if (s.kind === 'scales') { s.state = 'done'; s.t = 200; w.state.stats.shrines++; this.set(s, 'used'); this.table.ask('scales', [slot]); this.table.next(); }
    else if (s.kind === 'stall') { this.set(s, 'used'); this.table.stall(slot); }
  }
  /** those a cursed lamp has called leave no chest: the relic is the prize */ isCalled(m: Mob): boolean { for (const c of this.called.values()) if (c.includes(m)) return true; return false; }
}
export { FF };
