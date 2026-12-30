/** The Workbench: permanent improvements, paid for in stars. A PlayerSetup carries the ids of what is owned. */
import type { L } from '@/core/i18n';
import { fill, l } from './text';

export interface PerkDef {
  id: string; name: L; desc: L; cost: number;
  /** must own this first */ requires?: string;
  /** 'team' perks count once per team, no matter how many bring them */ scope: 'hero' | 'team';
  /** column on the bench */ group: 'bow' | 'body' | 'purse' | 'lamp' | 'tools' | 'charms';
  icon: string; v: Record<string, number>;
}
const P = (id: string, group: PerkDef['group'], scope: PerkDef['scope'], cost: number, icon: string, name: L, desc: L, v: Record<string, number>, requires?: string): PerkDef => {
  const p = (s: string): string => s.replace(/\{(\w+)%\}/g, (_, k: string) => `${Math.round(Math.abs(v[k]) * 100)} %`);
  return { id, group, scope, cost, icon, name, v, requires, desc: fill({ en: p(desc.en), no: p(desc.no) }, v) };
};
const LIST: PerkDef[] = [
  P('yew1', 'bow', 'hero', 2, 'bow', l('Better Yew', 'Bedre barlind'), l('Bows do {dmg%} more damage.', 'Buer gjør {dmg%} mer skade.'), { dmg: 0.1 }),
  P('yew2', 'bow', 'hero', 5, 'bow', l('Best Yew', 'Den beste barlinda'), l('Another {dmg%} on top.', '{dmg%} til på toppen.'), { dmg: 0.12 }, 'yew1'),
  P('metronome', 'bow', 'hero', 6, 'metronome', l('Metronome', 'Metronom'), l('Steady aim comes sooner and helps more.', 'Stø sikting kommer raskere og hjelper mer.'), { t: 0.15, rate: 0.15 }, 'yew1'),
  P('warmup', 'bow', 'hero', 4, 'curtain', l('Dress Rehearsal', 'Generalprøve'), l('Begin with half the great ability charged.', 'Begynn med den store evnen halvt ladet.'), { charge: 0.5 }),
  P('varnish1', 'body', 'hero', 2, 'log', l('Coat of Varnish', 'Et strøk lakk'), l('{hp} more health.', '{hp} mer helse.'), { hp: 25 }),
  P('soles', 'body', 'hero', 3, 'shoe', l('New Soles', 'Nye såler'), l('Walk {speed%} faster.', 'Går {speed%} raskere.'), { speed: 0.07 }, 'varnish1'),
  P('tumble', 'body', 'hero', 4, 'spring', l('Tumbling Lessons', 'Turntimer'), l('Dash again {dash%} sooner.', 'Kan rulle igjen {dash%} raskere.'), { dash: 0.18 }, 'soles'),
  P('glue', 'body', 'hero', 3, 'glue', l('Quick Glue', 'Hurtiglim'), l('Back on your feet in half the time. Others too, if you help them.', 'På beina igjen på halve tida. Andre også, hvis du hjelper dem.'), { mul: 0.5 }, 'varnish1'),
  P('purse1', 'purse', 'team', 2, 'purse', l('Small Change', 'Småpenger'), l('{gold} more coins to begin with.', '{gold} flere mynter til å begynne med.'), { gold: 40 }),
  P('purse2', 'purse', 'team', 6, 'purse', l('Emergency Fund', 'Nødfond'), l('Another {gold} coins to begin with.', '{gold} mynter til fra start.'), { gold: 70 }, 'purse1'),
  P('magnet', 'purse', 'hero', 2, 'magnet', l('Horseshoe Magnet', 'Hesteskomagnet'), l('Coins come from {pickup%} further away.', 'Mynter kommer fra {pickup%} lenger unna.'), { pickup: 0.4 }),
  P('discount', 'tools', 'team', 5, 'screwdriver', l('Proper Tools', 'Skikkelig verktøy'), l('Improving a tower costs {cost%} less.', 'Å forbedre et tårn koster {cost%} mindre.'), { cost: 0.08 }),
  P('receipts', 'tools', 'team', 3, 'receipt', l('Kept the Receipts', 'Tok vare på kvitteringene'), l('Taking a tower down returns every coin.', 'Når du river et tårn, får du igjen hver krone.'), { sell: 1 }),
  P('longerpins', 'tools', 'team', 5, 'pin', l('Longer Pins', 'Lengre nåler'), l('Barricades and soldiers have {hp%} more health.', 'Sperringer og soldater har {hp%} mer helse.'), { hp: 0.25 }, 'discount'),
  P('wick1', 'lamp', 'team', 3, 'lamp', l('Thicker Glass', 'Tykkere glass'), l('The Lamp has {hp} more health.', 'Lampen har {hp} mer helse.'), { hp: 20 }),
  P('wick2', 'lamp', 'team', 7, 'lamp', l('Fresh Wick', 'Ny veke'), l('The Lamp mends by {heal} after every wave.', 'Lampen lappes med {heal} etter hver bølge.'), { heal: 5 }, 'wick1'),
  P('reroll', 'charms', 'hero', 4, 'dice', l('Second Opinion', 'Ny vurdering'), l('The first two rerolls are free.', 'De to første omtrekkene er gratis.'), { n: 2 }),
  P('fourth', 'charms', 'hero', 8, 'drawer', l('Wider Drawer', 'Bredere skuff'), l('Choose between four charms instead of three.', 'Velg mellom fire amuletter i stedet for tre.'), { n: 1 }, 'reroll'),
  P('luck', 'charms', 'hero', 7, 'clover', l('Good Contacts', 'Gode kontakter'), l('Better charms turn up more often.', 'Bedre amuletter dukker opp oftere.'), { luck: 0.5 }, 'reroll'),
];
export const PERKS: Record<string, PerkDef> = Object.fromEntries(LIST.map((p) => [p.id, p]));
export const PERK_IDS = LIST.map((p) => p.id);
export const perksCost = (owned: readonly string[]): number => owned.reduce((s, id) => s + (PERKS[id]?.cost ?? 0), 0);
export const canBuyPerk = (id: string, owned: readonly string[], totalStars: number): boolean => { const p = PERKS[id]; return !!p && !owned.includes(id) && (!p.requires || owned.includes(p.requires)) && totalStars - perksCost(owned) >= p.cost; };
