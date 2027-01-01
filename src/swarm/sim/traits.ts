/** What the figures are and learn, beyond plain numbers (content/figures.ts): the same hooks as relics have. `<hero>` always runs, `<hero>1` and `<hero>2` when worn. */
import { TRAIT } from '../content/figures';
import type { HeroId, Helper } from '../types';
import type { Hooks, HeroX, SwarmWorld } from './api';
import { blast, blow, boom, force, standing } from './arms/common';
import { DASH } from './move';

/** what a `hurt` hook gives back when the blow went through without touching anybody: no number, no shield, hardly a sound */ export const SLIP = -1;
const T = TRAIT, plain = (me: HeroX): { crit: number; critMul: number; knock: number } => ({ crit: me.h.stats.crit, critMul: me.h.stats.critMul, knock: 0 });
/** the strongest one near her, whoever it is */
function bolt(w: SwarmWorld, me: HeroX): boolean { const h = me.h; let b = null, v = 0; for (const m of w.query(h.x, h.z, T.tora.reach)) { if (m.hid) continue; if (m.f.hp > v) { v = m.f.hp; b = m; } } if (!b) return false; boom(w, me.slot, 'sledge', b.f.x, b.f.z, 1.3, true); if (!w.hurt(b, force(w, me, T.tora.beetles), blow(me, 'sledge', plain(me)))) w.ail(b, 'stun', T.tora.stun); return true; }
const wolf = (w: SwarmWorld, me: HeroX): Helper | null => { for (const q of w.state.helpers) if (q.kind === 'grim' && q.owner === me.slot) return q; return null; };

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
  tora: { tick: (w, me, dt) => { const M = me.mem; if ((M.bolt = (M.bolt ?? T.tora.every) - dt) > 0) return; M.bolt = bolt(w, me) ? T.tora.every : 0.5; } },
  tora1: { hurt: (w, me, d, from) => { const M = me.mem, now = w.state.time; if (!from || (M.gloves ?? 0) > now) return d; M.gloves = now + T.tora1.rest; blast(w, from.f.x, from.f.z, T.tora1.r, force(w, me, T.tora1.beetles), blow(me, 'sledge', plain(me))); return d; } },
  embla1: { heal: (w, me, v, why) => { if (why !== 'regen') { me.mem.fed = w.state.time + T.embla1.dur; me.mem.feast = T.embla1.bite; } return v; } },
  embla2: { tick: (w, me) => { const M = me.mem, h = me.h, now = w.state.time; if (h.hp >= h.maxHp * T.embla2.below || (M.guard ?? 0) > now || !standing(me)) return; M.guard = now + T.embla2.rest; M.round = now + 0.5; w.buff(me.slot, 'shield', 15, T.embla2.shield); } },
  ylva: { tick: (w, me, dt) => { const M = me.mem; if ((M.count = (M.count ?? 0) - dt) > 0) return; M.count = 0.2; const n = Math.min(Math.round(T.ylva.max / T.ylva.each), w.query(me.h.x, me.h.z, T.ylva.r).length); if (n !== (M.pack ?? 0)) { M.pack = n; me.dirty = true; } } },
  ylva1: { deal: (w, me, m, d) => (m.slowT > 0 || m.freezeT > 0 ? d * T.ylva1.more : d) },
  ylva2: { tick: (w, me, dt) => { const M = me.mem; if ((M.finds = (M.finds ?? T.ylva2.every) - dt) > 0) return; M.finds = T.ylva2.every; const g = wolf(w, me) ?? me.h, r = w.rng.next(); w.drop(r < 0.7 ? 'glim2' : r < 0.9 ? 'coin' : 'jam', g.x, g.z, r < 0.7 ? 5 : r < 0.9 ? 2 : 1); } },
  ravn: { hurt: (w, _me, d) => (w.rng.next() < Math.min(T.ravn.max, T.ravn.each * w.state.level) ? SLIP : d) },
  ravn1: { dash: (w, me) => { me.mem.dark = w.state.time + DASH.time + T.ravn1.dur; } },
  tinn1: { tick: (w, me) => { const q = me.h.stillT >= 1 ? 1 : 0; if (q !== (me.mem.still ?? 0)) { me.mem.still = q; me.dirty = true; } } },
  tinn2: { tick: (w, me, dt) => { me.mem.old = Math.max(0, (me.mem.old ?? 0) - dt); }, hurt: (w, me, d) => { if ((me.mem.old ?? 0) > 0) return d; me.mem.old = 12; return 0; } },
};
export const traitIds = (h: HeroId, worn: number): string[] => [h, ...(worn > 0 ? [h + worn] : [])].filter((k) => TRAITS[k]);
