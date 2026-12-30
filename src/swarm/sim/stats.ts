/** Works out what a figure is worth right now: sewing box, practice, traits, passives, relics, boons, whatever it has just eaten. And what a weapon is worth in those hands. */
import { FIGURES, MASTERY_GAIN } from '../content/figures';
import { META_BY } from '../content/meta';
import { PASSIVES } from '../content/passives';
import { RELICS } from '../content/relics';
import { BOONS } from '../content/boons';
import { WEAPONS, armNums } from '../content/weapons';
import type { HeroStats, OwnedWeapon, SwarmHero, SwarmKit } from '../types';
import type { ArmStats } from './api';

export const plainStats = (): HeroStats => ({ might: 1, haste: 1, area: 1, reach: 1, lasting: 1, speed: 1, luck: 1, greed: 1, growth: 1, magnet: 2.4, curse: 1, amount: 0, armour: 0, regen: 0, crit: 0.05, critMul: 2, revives: 0, pierce: 0, knock: 1, ails: 1, mending: 1, dash: 1, ult: 1 });
const PLAIN = plainStats(), KEYS = Object.keys(PLAIN) as (keyof HeroStats)[], tmp = plainStats();
/** Writes into `out`; returns the health the figure should have in all. `level` is the party's. */
export function heroStats(out: HeroStats, h: SwarmHero, kit: SwarmKit, boons: Readonly<Record<string, number>>, level: number): number {
  Object.assign(out, PLAIN); const fig = FIGURES[h.hero]; let mul = 1, hp = fig.hp + MASTERY_GAIN.hp * Math.max(0, kit.mastery - 1); out.might += MASTERY_GAIN.might * Math.max(0, kit.mastery - 1);
  for (const id in kit.meta) { const m = META_BY[id], n = kit.meta[id]; if (!m || !n) continue; m.stats?.(out, n); hp += (m.hp ?? 0) * n; }
  fig.stats(out, level); const tr = kit.trait > 0 ? fig.traits[kit.trait - 1] : undefined; if (tr) { tr.stats?.(out); hp += tr.hp ?? 0; }
  // Nål: passives count for a fifth more (not the whole numbers)
  if (h.hero === 'naal') Object.assign(tmp, out); for (const p of h.passives) { PASSIVES[p.id].stats(out, p.level); hp += (PASSIVES[p.id].hp?.(p.level) ?? 0) * (h.hero === 'naal' ? 1.2 : 1); }
  if (h.hero === 'naal') for (const k of KEYS) if (k !== 'amount' && k !== 'pierce' && k !== 'revives') out[k] += (out[k] - tmp[k]) * 0.2;
  for (const r of h.relics) { const d = RELICS[r]; if (!d) continue; d.stats?.(out, h); hp += d.hp ?? 0; mul *= d.hpMul ?? 1; } for (const id in boons) { const d = BOONS[id]; if (!d) continue; d.stats?.(out, boons[id]); hp += (d.hp ?? 0) * boons[id]; }
  for (const b of h.buffs) switch (b.id) { case 'frenzy': out.haste += 0.6; out.speed += 0.2; break; case 'giant': out.might += 0.5; out.area += 0.35; out.armour += 4; break; case 'haste': out.haste += b.v || 0.5; break; case 'wrath': out.might += b.v || 0.5; break; case 'cloak': out.speed += 0.25; break; case 'double': out.growth *= 2; break; case 'light': out.magnet *= 1.6; break; }
  if (h.hero === 'tinn' && kit.trait === 1 && h.stillT >= 1) { out.armour += 2; out.might += 0.2; }
  if (h.hero === 'saga' && kit.trait === 2) out.might += 0.5 * (1 - Math.max(0, Math.min(1, h.hp / Math.max(1, h.maxHp))));
  out.haste = Math.max(0.3, out.haste); out.might = Math.max(0.1, out.might); out.crit = Math.min(1, out.crit); out.dash = Math.max(0.35, out.dash); out.speed = Math.max(0.5, Math.min(2.2, out.speed)); return Math.max(10, Math.round(hp * mul));
}
export const emptyArm = (): ArmStats => ({ dmg: 0, cd: 1, area: 0, speed: 0, dur: 0, amount: 0, pierce: 0, bounce: 0, knock: 0, crit: 0, critMul: 2, evolved: false, level: 1, v: {} });
/** the weapon in these hands: its own numbers times the figure's */
export function armStats(out: ArmStats, o: OwnedWeapon, h: HeroStats): ArmStats {
  const n = armNums(o.id, o.level, o.evolved); out.dmg = n.dmg * h.might; out.cd = n.cd / h.haste; out.area = n.area * h.area; out.speed = n.speed * h.reach; out.dur = n.dur * h.lasting; out.amount = n.amount > 0 ? Math.round(n.amount + h.amount) : 0; out.pierce = n.pierce + h.pierce; out.bounce = n.bounce; out.knock = n.knock * h.knock; out.crit = n.crit + h.crit; out.critMul = n.critMul + (h.critMul - 2); out.level = o.level; out.evolved = o.evolved;
  for (const k in n.v) out.v[k] = n.v[k]; WEAPONS[o.id].fix?.(out, h); return out;
}
