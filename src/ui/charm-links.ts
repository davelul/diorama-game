/** How charms belong together, in words: which of the ones you own a new one works with, and the colour of its card.
 *  Every sentence here is a fact of the simulation (sim/heroes.ts, sim/world.ts); change it when the rule changes. */
import type { L } from '@/core/i18n';
import { CHARMS, charmPartners, type CharmDef, type CharmTag } from '@/content';

/** colours of cards: b sky · r coral · y yellow · g green · p violet · n wood · s steel */
const HUE: [CharmTag, string][] = [['fire', 'r'], ['frost', 'b'], ['spark', 'y'], ['smoke', 'p'], ['lamp', 'y'], ['coin', 'y'], ['tower', 'g'], ['ability', 'p'], ['dash', 'g'], ['steady', 's'], ['body', 'n'], ['bow', 'b']];
export const charmHue = (c: CharmDef): string => HUE.find(([k]) => c.tags.includes(k))?.[1] ?? 'b';

/** `Q`/`R`: any new form of the first/the great ability */
type Side = string;
const more = 'splitquill sparehands ricochet', LINKS: [a: Side, b: Side, en: string, no: string][] = [
  [more, 'coldthread', 'Every extra hit slows, too.', 'Hvert ekstra treff bremser også.'], [more, 'sulphurtip', 'Every extra hit burns, too.', 'Hvert ekstra treff brenner også.'], [more, 'pinningneedle', 'Every extra hit can pin, too.', 'Hvert ekstra treff kan nåle fast.'],
  ['splitquill sparehands', 'snowbead', 'The extra arrows can freeze, too.', 'De ekstra pilene kan også fryse.'], ['papercrane', 'coldthread', "The crane's needles slow, too.", 'Nålene fra tranen bremser også.'], ['papercrane', 'pinningneedle', "The crane's needles can pin, too.", 'Nålene fra tranen kan nåle fast.'],
  ['fulldraw', 'firstimpression', 'One big arrow counts for both.', 'Én stor pil teller for begge.'], ['lampkeeper', 'fulldraw', 'Stand still by the Lamp for both.', 'Stå stille ved Lampen og få begge.'], ['oilcan', 'lampkeeper', 'Both mend the Lamp.', 'Begge lapper Lampen.'],
  ['lavendersachet', 'afterdash', 'One dash gives you both.', 'Én rulling gir deg begge.'], ['restless', 'afterdash', 'Keep moving and both add up.', 'Hold deg i fart, så legges de sammen.'],
  ['quickfingers', 'Q', 'The new form is ready sooner.', 'Den nye formen er klar raskere.'], ['echo', 'Q', 'The echo has the new form, too.', 'Ekkoet får også den nye formen.'], ['pocketwatch oilcan', 'R', 'The new form comes round more often.', 'Den nye formen kommer oftere.'],
];
const is = (id: string, side: Side): boolean => (side === 'Q' ? CHARMS[id]?.evo === 'q' : side === 'R' ? CHARMS[id]?.evo === 'r' : side.split(' ').includes(id));
/** What two charms do for each other, or null. The pairs named in content/summary.ts come first, those above fill in. */
export function link(a: string, b: string): L | null { const named = charmPartners(a, [b])[0]; if (named) return named.text; for (const [x, y, en, no] of LINKS) if ((is(a, x) && is(b, y)) || (is(b, x) && is(a, y))) return { en, no }; return null; }
export function partners(id: string, own: readonly string[]): { with: string; text: L }[] {
  const out: { with: string; text: L }[] = []; for (const o of new Set(own)) { if (o === id || !CHARMS[o]) continue; const text = link(id, o); if (text) out.push({ with: o, text }); } return out;
}
