/** What the figures are and learn, beyond plain numbers (content/figures.ts): the same hooks as relics have. `<hero>` always runs, `<hero>1` and `<hero>2` when worn. */
import type { HeroId } from '../types';
import type { Hooks } from './api';

export const TRAITS: Record<string, Hooks> = {
  linnea1: { deal: (w, me, m, d) => (Math.hypot(m.f.x - me.h.x, m.f.z - me.h.z) > 8 ? d * 1.25 : d) },
  linnea2: { dash: (w, me) => w.buff(me.slot, 'haste', 2, 0.5) },
  saga1: { kill: (w, me) => { if ((me.mem.gold = (me.mem.gold ?? 0) + 1) >= 30) { me.mem.gold = 0; w.heal(me.slot, 4); } } },
  saga2: { tick: (w, me) => { const q = Math.round(me.h.hp / me.h.maxHp * 10); if (q !== me.mem.cracks) { me.mem.cracks = q; me.dirty = true; } } },
  rune2: { kill: (w, me, m) => { if (me.mem.busy || (me.mem.notes = (me.mem.notes ?? 0) + 1) < 12) return; me.mem.notes = 0; me.mem.busy = 1; const r = 2.6 * me.h.stats.area, x = m.f.x, z = m.f.z; w.emit({ e: 'boom', by: me.slot, src: 'quill', evolved: false, x, z, r }); for (const q of w.query(x, z, r)) w.hurt(q, 14 * me.h.stats.might * (1 + w.state.level * 0.08), { by: me.slot, src: 'quill', from: { x, z }, knock: 0.4 }); me.mem.busy = 0; } },
  flint: { kill: (w, me, m, o) => { if (m.burnT <= 0 && o.src !== 'burn') return; let n = 0; for (const q of w.query(m.f.x, m.f.z, 2.2)) { if (q.burnT > 0.6) continue; w.ail(q, 'burn', 2.5, Math.max(2, m.burnDps * 0.7) / me.h.stats.ails, me.slot); if (++n >= 3) break; } } },
  flint1: { deal: (w, me, m, d) => (m.burnT > 0 ? d * 1.2 : d) },
  flint2: { tick: (w, me, dt) => { if (me.h.dashT <= 0) { me.mem.heel = 0; return; } if ((me.mem.heel = (me.mem.heel ?? 0) - dt) > 0) return; me.mem.heel = 0.06; w.area({ kind: 'fire', owner: me.slot, src: 'matches', x: me.h.x, z: me.h.z, r: 1.1 * me.h.stats.area, dur: 2.5 * me.h.stats.lasting, dmg: 5 * me.h.stats.might * (1 + w.state.level * 0.06), beat: 0.4 }); } },
  naal2: { heal: (w, me, v) => { v *= 1.5; const over = me.h.hp + v - me.h.maxHp; if (over > 0) me.h.shield = Math.min(me.h.maxHp * 0.4, me.h.shield + over); return v; } },
  tinn1: { tick: (w, me) => { const q = me.h.stillT >= 1 ? 1 : 0; if (q !== (me.mem.still ?? 0)) { me.mem.still = q; me.dirty = true; } } },
  tinn2: { tick: (w, me, dt) => { me.mem.old = Math.max(0, (me.mem.old ?? 0) - dt); }, hurt: (w, me, d) => { if ((me.mem.old ?? 0) > 0) return d; me.mem.old = 12; return 0; } },
};
export const traitIds = (h: HeroId, worn: number): string[] => [h, ...(worn > 0 ? [h + worn] : [])].filter((k) => TRAITS[k]);
