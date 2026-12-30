/** Vows: things one may promise before the night. Each makes it harder in a way one notices, and pays. */
import type { L } from '@/core/i18n';
import { l } from '@/content/text';
import type { NightRules } from './nights';
export interface VowDef { id: string; name: L; desc: L; /** more gold: 0.15 = 15 % */ pay: number; /** never together with */ not?: string[]; rule(r: NightRules): void }
export const VOWS: VowDef[] = [
  { id: 'crowd', name: l('Company', 'Selskap'), desc: l('A quarter more pests.', 'En firedel flere skadedyr.'), pay: 0.15, rule: (r) => { r.heads *= 1.25; r.rate *= 1.25; } },
  { id: 'haste', name: l('No Dawdling', 'Ingen somling'), desc: l('Pests walk 12 % faster.', 'Skadedyr går 12 % raskere.'), pay: 0.2, rule: (r) => { r.speed *= 1.12; } },
  { id: 'glass', name: l('Glass Bones', 'Glassbein'), desc: l('You have half the health.', 'Du har halvparten av helsa.'), pay: 0.3, rule: (r) => { r.health *= 0.5; } },
  { id: 'fasting', name: l('Fasting', 'Faste'), desc: l('No jam anywhere.', 'Ikke syltetøy noe sted.'), pay: 0.15, rule: (r) => { r.jam = 0; } },
  { id: 'dark', name: l('No Moon', 'Uten måne'), desc: l('Only your own light, all night.', 'Bare ditt eget lys, hele natta.'), pay: 0.15, rule: (r) => { r.dark = true; } },
  { id: 'pockets', name: l('Small Pockets', 'Små lommer'), desc: l('Room for four weapons and four keepsakes.', 'Plass til fire våpen og fire slags tilbehør.'), pay: 0.25, rule: (r) => { r.slots = 4; } },
  { id: 'cards', name: l('Two Cards', 'To kort'), desc: l('Two cards in every hand, and none dealt again.', 'To kort i hver hånd, og ingen nye.'), pay: 0.2, rule: (r) => { r.cards = 2; r.rerolls = false; } },
  { id: 'hunted', name: l('Hunted', 'Jaget'), desc: l('Twice as many fine specimens. Their chests come with them.', 'Dobbelt så mange praktfulle eksemplarer. Kistene følger med.'), pay: 0.1, rule: (r) => { r.elites *= 2; } },
  { id: 'stiff', name: l('Stiff Knees', 'Stive knær'), desc: l('Twice as long between dashes.', 'Dobbelt så lang tid mellom hver rulle.'), pay: 0.15, rule: (r) => { r.dash *= 2; } },
  { id: 'once', name: l('Only Once', 'Bare én gang'), desc: l('No second chances of any kind.', 'Ingen nye sjanser av noe slag.'), pay: 0.1, rule: (r) => { r.lives = false; } },
  { id: 'fattened', name: l('Well Fed', 'Godt fôret'), desc: l('Bosses have half as much health again, and come half a minute early.', 'Sjefene har halvannen gang så mye helse og kommer et halvt minutt før tida.'), pay: 0.2, rule: (r) => { r.bossHp *= 1.5; r.bossSoon += 30; } },
];
export const VOWS_BY: Record<string, VowDef> = Object.fromEntries(VOWS.map((v) => [v.id, v]));
export const vowsOk = (ids: readonly unknown[]): string[] => { const out: string[] = []; for (const v of ids) if (typeof v === 'string' && VOWS_BY[v] && !out.includes(v)) out.push(v); return out.slice(0, 4); };
