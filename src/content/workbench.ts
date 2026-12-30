/** The Workbench: permanent improvements, paid for in stars. A PlayerSetup carries the ids of what is owned. Stars can be taken back at any time (`returnPerk`). */
import type { L } from '@/core/i18n';
import { STEADY } from './heroes';
import { fill, l, num } from './text';

export interface PerkDef {
  id: string; name: L; desc: L; cost: number;
  /** must own this first */ requires?: string;
  /** a choice: cannot be owned together with this one */ not?: string;
  /** 'team' perks count once per team, no matter how many bring them */ scope: 'hero' | 'team';
  /** column on the bench */ group: 'bow' | 'body' | 'purse' | 'lamp' | 'tools' | 'charms';
  icon: string; v: Record<string, number>;
}
const P = (id: string, group: PerkDef['group'], scope: PerkDef['scope'], cost: number, icon: string, name: L, desc: L, v: Record<string, number>, requires?: string, not?: string): PerkDef => {
  const p = (s: string): string => s.replace(/\{(\w+)%\}/g, (_, k: string) => `${Math.round(Math.abs(v[k]) * 100)} %`); const vars: Record<string, L> = {}; for (const k in v) vars[k] = num(v[k], 2);
  return { id, group, scope, cost, icon, name, v, requires, not, desc: fill({ en: p(desc.en), no: p(desc.no) }, vars) };
};
const M = { t: 0.2, rate: 0.3, chop: 0.5 };
const LIST: PerkDef[] = [
  P('yew1', 'bow', 'hero', 2, 'bow', l('Better Materials', 'Bedre emner'), l('Your weapon does {dmg%} more damage.', 'Våpenet ditt gjør {dmg%} mer skade.'), { dmg: 0.1 }),
  P('yew2', 'bow', 'hero', 5, 'bow', l('The Best Materials', 'De beste emnene'), l('Another {dmg%} on top.', '{dmg%} til på toppen.'), { dmg: 0.12 }, 'yew1'),
  P('metronome', 'bow', 'hero', 6, 'metronome', l('Metronome', 'Metronom'), l('Steady aim takes {after} seconds instead of {before}, and gives {now%} more speed instead of {was%}. Saga, who never stands still, hits {chop%} harder with every third stroke.', 'Stø sikting tar {after} sekunder i stedet for {before}, og gir {now%} mer fart i stedet for {was%}. Saga, som aldri står stille, slår {chop%} hardere hver tredje gang.'), { ...M, after: Math.round((STEADY.t - M.t) * 100) / 100, before: STEADY.t, now: STEADY.rate + M.rate, was: STEADY.rate }, 'yew1'),
  P('warmup', 'bow', 'hero', 4, 'curtain', l('Dress Rehearsal', 'Generalprøve'), l('Begin with the great ability ready.', 'Begynn med den store evnen klar.'), { charge: 1 }),
  P('soles', 'body', 'hero', 2, 'shoe', l('New Soles', 'Nye såler'), l('Walk {speed%} faster.', 'Går {speed%} raskere.'), { speed: 0.08 }),
  P('tumble', 'body', 'hero', 3, 'spring', l('Tumbling Lessons', 'Turntimer'), l('Dash again {dash%} sooner.', 'Kan rulle igjen {dash%} raskere.'), { dash: 0.2 }, 'soles'),
  P('loosen', 'body', 'hero', 3, 'screwdriver', l('Small Screwdriver', 'Liten skrutrekker'), l('Jammed towers you stand beside come loose {free%} faster.', 'Tårn som har satt seg fast, løsner {free%} raskere når du står ved dem.'), { free: 0.7 }, 'soles'),
  P('bowyer', 'body', 'hero', 6, 'arrowhead', l('Armourer', 'Våpensmed'), l('Attack {rate%} faster. You are either this or a Foreman.', 'Angriper {rate%} raskere. Man er enten dette eller formann.'), { rate: 0.24 }, 'soles', 'foreman'),
  P('foreman', 'body', 'hero', 6, 'baton', l('Foreman', 'Formann'), l('Towers within {r} steps of you work {rate%} faster. You are either this or an Armourer.', 'Tårn innen {r} skritt fra deg jobber {rate%} raskere. Man er enten dette eller våpensmed.'), { rate: 0.28, r: 8 }, 'soles', 'bowyer'),
  P('purse1', 'purse', 'team', 2, 'purse', l('Small Change', 'Småpenger'), l('{gold} more coins to begin with.', '{gold} flere mynter til å begynne med.'), { gold: 40 }),
  P('purse2', 'purse', 'team', 6, 'purse', l('Emergency Fund', 'Nødfond'), l('Another {gold} coins to begin with.', '{gold} mynter til fra start.'), { gold: 70 }, 'purse1'),
  P('magnet', 'purse', 'hero', 2, 'magnet', l('Horseshoe Magnet', 'Hesteskomagnet'), l('Coins and oil come from {pickup%} further away.', 'Mynter og olje kommer fra {pickup%} lenger unna.'), { pickup: 0.5 }),
  P('earlybird', 'purse', 'team', 3, 'bell', l('Early Bird', 'Morgenfugl'), l('A wave called early pays {more%} more.', 'En bølge som kalles inn før tida, betaler {more%} mer.'), { more: 0.6 }, 'purse1'),
  P('discount', 'tools', 'team', 5, 'screwdriver', l('Proper Tools', 'Skikkelig verktøy'), l('Improving a tower costs {cost%} less.', 'Å forbedre et tårn koster {cost%} mindre.'), { cost: 0.1 }),
  P('receipts', 'tools', 'team', 3, 'receipt', l('Kept the Receipts', 'Tok vare på kvitteringene'), l('Taking a tower down returns every coin, instead of three out of four.', 'Når du river et tårn, får du igjen hver krone i stedet for tre av fire.'), { sell: 1 }),
  P('longerpins', 'tools', 'team', 4, 'pin', l('Longer Pins', 'Lengre nåler'), l('Barricades and soldiers have {hp%} more health.', 'Sperringer og soldater har {hp%} mer helse.'), { hp: 0.3 }),
  P('wick1', 'lamp', 'team', 3, 'lamp', l('Thicker Glass', 'Tykkere glass'), l('The Lamp has {hp} more health.', 'Lampen har {hp} mer helse.'), { hp: 20 }),
  P('lampdeal', 'lamp', 'team', 4, 'wick', l('Wick Trimmer', 'Vekesaks'), l('Improving the Lamp costs {cost%} less.', 'Å forbedre Lampen koster {cost%} mindre.'), { cost: 0.25 }, 'wick1'),
  P('wick2', 'lamp', 'team', 7, 'lamp', l('Fresh Wick', 'Ny veke'), l('The Lamp mends by {heal} after every wave.', 'Lampen lappes med {heal} etter hver bølge.'), { heal: 4 }, 'wick1'),
  P('reroll', 'charms', 'hero', 4, 'dice', l('Second Opinion', 'Ny vurdering'), l('Every evening, the first two times you draw charms again are free.', 'De to første gangene du trekker amuletter på nytt hver kveld, er gratis.'), { n: 2 }),
  P('fourth', 'charms', 'hero', 8, 'drawer', l('Wider Drawer', 'Bredere skuff'), l('Choose between four charms instead of three.', 'Velg mellom fire amuletter i stedet for tre.'), { n: 1 }, 'reroll'),
  P('luck', 'charms', 'hero', 6, 'clover', l('Good Contacts', 'Gode kontakter'), l('Rare charms turn up {luck%} more often.', 'Sjeldne amuletter dukker opp {luck%} oftere.'), { luck: 0.6 }, 'reroll'),
];
export const PERKS: Record<string, PerkDef> = Object.fromEntries(LIST.map((p) => [p.id, p]));
export const PERK_IDS = LIST.map((p) => p.id);
/** Unknown ids (perks from an older version) cost nothing: their stars are back in the purse. */
export const perksCost = (owned: readonly string[]): number => owned.reduce((s, id) => s + (PERKS[id]?.cost ?? 0), 0);
export const canBuyPerk = (id: string, owned: readonly string[], totalStars: number): boolean => { const p = PERKS[id]; return !!p && !owned.includes(id) && (!p.requires || owned.includes(p.requires)) && !(p.not && owned.includes(p.not)) && totalStars - perksCost(owned) >= p.cost; };
/** Hand one back for its full price; whatever was built on it goes too. */
export function returnPerk(id: string, owned: readonly string[]): string[] { let out = owned.filter((o) => o !== id); for (;;) { const n = out.filter((o) => { const r = PERKS[o]?.requires; return !r || out.includes(r); }); if (n.length === out.length) return n; out = n; } }
/** What an old save may hold: ids that are gone, both halves of a choice, more than the stars pay for (prices change). Order of purchase decides what stays. */
export function mendPerks(owned: readonly string[], totalStars: number): string[] { const out: string[] = []; for (const id of owned) if (canBuyPerk(id, out, totalStars)) out.push(id); return out; }
