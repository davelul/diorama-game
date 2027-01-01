/** What a stand-in player learns in a run: which card it takes, and where its points go. */
import { CHARMS, charmCount } from '@/content/charms';
import { suggest } from '@/content/growth';
import type { Bot } from '../bot';
import type { Command, GameState } from '../types';

/** Reads for three seconds, then takes the card that suits it best. */
export function cards(b: Bot, s: GameState, out: Command[]): void {
  const d = s.draft!; if (d.picked[b.slot] !== null || !d.options[b.slot]?.length) return; if (b.draftAt !== d.round) { b.draftAt = d.round; b.readT = s.tick + 90; } if (s.tick < b.readT) return; let best = '', bv = -1; const h = s.heroes[b.slot];
  for (const id of d.options[b.slot]) { const c = CHARMS[id]; if (!c || (b.avoid.includes(id) && best)) continue; let v = 1 + c.rarity * 0.5 + (c.tags.includes('bow') ? 0.5 : 0) + (c.kind === 'evolution' ? 0.7 : 0) + (c.kind === 'partner' ? 0.4 * Math.min(3, s.towers.filter((t) => c.towers!.includes(t.type)).length) : 0) + b.r.range(0, 0.6);
    if (c.kind === 'coin' && s.wave > s.waves * 0.5) v *= 0.5; if (c.tags.includes('steady') && b.skill.dodge > 0.5) v *= 0.85; v *= 1 + 0.12 * charmCount(h.charms, id); if (b.skill.build < 0.8) v = b.r.next(); if (v > bv) { bv = v; best = id; } }
  if (best) out.push({ t: 'charm', id: best });
}
/** A point to spend: where the book says it does most good. */
export function points(b: Bot, s: GameState, out: Command[]): void { const h = s.heroes[b.slot]; if (h.points <= 0) return; const slot = suggest(h, s.level); if (slot) out.push({ t: 'rank', slot, ...(h[`${slot}R`] === 2 ? { form: b.r.chance(0.5) ? 1 as const : 2 as const } : {}) }); }
