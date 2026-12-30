/** How charms belong together, in words: which of the ones you own a new one works with, and the colour of its card.
 *  Every sentence here is a fact of the simulation (sim/heroes.ts, sim/world.ts); change it when the rule changes. */
import type { L } from '@/core/i18n';
import { CHARMS, type CharmDef, type CharmTag } from '@/content';

/** colours of cards: b sky · r coral · y yellow · g green · p violet · n wood · s steel */
const HUE: [CharmTag, string][] = [['fire', 'r'], ['frost', 'b'], ['spark', 'y'], ['smoke', 'p'], ['lamp', 'y'], ['coin', 'y'], ['tower', 'g'], ['ability', 'p'], ['dash', 'g'], ['steady', 's'], ['body', 'n'], ['bow', 'b']];
export const charmHue = (c: CharmDef): string => HUE.find(([k]) => c.tags.includes(k))?.[1] ?? 'b';

/** `Q`/`R`: any new form of the first/the great ability */
type Side = string;
const more = 'splitquill sparehands ricochet', LINKS: [a: Side, b: Side, en: string, no: string][] = [
  [more, 'coldthread', 'Every extra hit slows, too.', 'Hvert ekstra treff bremser også.'], [more, 'sulphurtip', 'Every extra hit burns, too.', 'Hvert ekstra treff brenner også.'], [more, 'pinningneedle', 'Every extra hit can pin, too.', 'Hvert ekstra treff kan nåle fast.'],
  ['splitquill sparehands', 'snowbead', 'The extra arrows can freeze, too.', 'De ekstra pilene kan også fryse.'], ['splitquill', 'firstimpression', 'The extra arrow finds unhurt pests.', 'Den ekstra pila finner uskadde dyr.'],
  ['papercrane', 'coldthread', "The crane's needles slow, too.", 'Nålene fra tranen bremser også.'], ['papercrane', 'pinningneedle', "The crane's needles can pin, too.", 'Nålene fra tranen kan nåle fast.'],
  ['sharpeye', 'snowbead', 'More telling hits freeze more pests.', 'Flere kritiske treff fryser flere.'], ['fulldraw', 'firstimpression', 'One big arrow counts for both.', 'Én stor pil teller for begge.'],
  ['steadyhand', 'fulldraw', 'Both reward standing still.', 'Begge lønner å stå stille.'], ['lampkeeper', 'steadyhand fulldraw', 'Stand still by the Lamp for both.', 'Stå stille ved Lampen og få begge.'],
  ['feltsoles', 'lavendersachet', 'More dashes, more smoke.', 'Flere rullinger, mer røyk.'], ['feltsoles', 'afterdash', 'More dashes, more fast shooting.', 'Flere rullinger, mer rask skyting.'], ['lavendersachet', 'afterdash', 'One dash gives you both.', 'Én rulling gir deg begge.'],
  ['restless', 'woolsocks', 'Both work while you walk.', 'Begge virker mens du går.'], ['restless', 'afterdash', 'Keep moving and both add up.', 'Hold deg i fart, så legges de sammen.'],
  ['woolsocks', 'perfume', 'Your lightning sets smoke off, too.', 'Lynet ditt antenner også røyken.'], ['lavendersachet', 'perfume', 'Your own smoke can be set off, too.', 'Din egen røyk kan også antennes.'], ['sulphurtip', 'fuse', 'Your arrows light what the mortars want.', 'Pilene dine tenner det morterne vil ha.'],
  ['quickfingers', 'Q', 'The new form is ready sooner.', 'Den nye formen er klar raskere.'], ['quickfingers', 'echo', 'More uses, more echoes.', 'Flere ganger, flere ekko.'], ['quickfingers', 'masterkey', 'Towers get their push more often.', 'Tårnene får draghjelp oftere.'], ['echo', 'Q', 'The echo has the new form, too.', 'Ekkoet får også den nye formen.'],
  ['pocketwatch oilcan', 'R', 'The new form comes round more often.', 'Den nye formen kommer oftere.'], ['pocketwatch', 'oilcan', 'Both charge the great ability.', 'Begge lader den store evnen.'], ['oilcan', 'lampkeeper', 'Both mend the Lamp.', 'Begge lapper Lampen.'],
  ['deeppockets', 'hotpennies', 'You reach more coins, each with a spark.', 'Du når flere mynter, alle med gnist.'], ['deeppockets', 'openpurse', 'All coins fall, and yours are worth more.', 'Alt faller, og du får mer for det.'], ['hotpennies', 'openpurse', 'More coins on the ground, more sparks.', 'Flere mynter på bakken, flere gnister.'], ['collector', 'advance', 'It counts until you spend it.', 'Det teller helt til du bruker det.'],
  ['baton', 'grandfatherclock', 'Both speed up the same towers.', 'Begge får opp farten på de samme tårnene.'],
];
const is = (id: string, side: Side): boolean => (side === 'Q' ? CHARMS[id]?.evo === 'q' : side === 'R' ? CHARMS[id]?.evo === 'r' : side.split(' ').includes(id));
/** What two charms do for each other, or null. */
export function link(a: string, b: string): L | null { for (const [x, y, en, no] of LINKS) if ((is(a, x) && is(b, y)) || (is(b, x) && is(a, y))) return { en, no }; return null; }
export function partners(id: string, own: readonly string[]): { with: string; text: L }[] {
  const out: { with: string; text: L }[] = []; for (const o of new Set(own)) { if (o === id || !CHARMS[o]) continue; const text = link(id, o); if (text) out.push({ with: o, text }); } return out;
}
