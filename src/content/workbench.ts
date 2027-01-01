/** The constellations: 45 stars in seven figures round the Pole Star, lit with the stars won on the islands. A PlayerSetup carries the ids of those that are lit. All of them can be put out again at any time (`returnPerk`). The reasons are in docs/round4/growth.md 8. */
import type { L } from '@/core/i18n';
import { l } from './text';

export type FigureId = 'bow' | 'wolf' | 'crown' | 'hammer' | 'ship' | 'flame' | 'owl';
export const FIGURE_IDS: readonly FigureId[] = ['bow', 'wolf', 'crown', 'hammer', 'ship', 'flame', 'owl'];
/** What a figure is called, what it is about, and its light. */
export const FIGURE: Record<FigureId, { name: L; about: L; colour: string }> = {
  bow: { name: l('The Bow', 'Buen'), about: l('how you strike', 'slik du slår til'), colour: '#ffb45c' }, wolf: { name: l('The Wolf', 'Ulven'), about: l('how you move', 'slik du beveger deg'), colour: '#9fd0e8' },
  crown: { name: l('The Crown', 'Kronen'), about: l('your abilities', 'evnene dine'), colour: '#c9a4ff' }, hammer: { name: l('The Hammer', 'Hammeren'), about: l('towers', 'tårn'), colour: '#ff8a6a' },
  ship: { name: l('The Ship', 'Skipet'), about: l('gold', 'gull'), colour: '#ffd35c' }, flame: { name: l('The Flame', 'Flammen'), about: l('the Hearth', 'Stjerneilden'), colour: '#7fdcff' }, owl: { name: l('The Owl', 'Ugla'), about: l('blessings', 'velsignelser'), colour: '#9be6a8' },
};
/** From the beginning, and it costs nothing. */
export const POLE = { x: 0.5, y: 0.5 };
export interface PerkDef {
  id: string; figure: FigureId; name: L; desc: L; /** in stars */ cost: number;
  /** the star that has to be lit first; none = it hangs on the Pole Star */ from?: string;
  /** the other end of the figure: one or the other */ not?: string;
  /** 'team' counts once for everybody, no matter how many bring it */ scope: 'hero' | 'team';
  /** where it stands in the sky, 0..1 */ x: number; y: number;
  v: Record<string, number>;
  /** how much it is worth, in percent: what the bots and the balance go by */ worth: number;
  /** the same as `from`, and a place on the old board, for the page that is still there */ requires?: string; group: 'bow' | 'body' | 'purse' | 'lamp' | 'tools' | 'charms'; icon: string;
}
const BOARD: Record<FigureId, PerkDef['group']> = { bow: 'bow', wolf: 'body', crown: 'charms', hammer: 'tools', ship: 'purse', flame: 'lamp', owl: 'charms' };
const P = (id: string, from: string, not: string, who: 'each' | 'team', cost: number, x: number, y: number, name: L, desc: L, v: Record<string, number>, worth: number): PerkDef => {
  const figure = id.replace(/\d/, '') as FigureId; return { id, figure, name, desc, cost, from: from || undefined, not: not || undefined, scope: who === 'team' ? 'team' : 'hero', x, y, v, worth, requires: from || undefined, group: BOARD[figure], icon: id };
};
const LIST: PerkDef[] = [
  // ---- bow ----
  P('bow1', '', '', 'each', 1, 0.365, 0.365, l('Firm Grip', 'Fast grep'), l('Your weapon does 6 % more damage.', 'Våpenet ditt gjør 6 % mer skade.'), { dmg: 0.06 }, 1.5),
  P('bow2', 'bow1', '', 'each', 2, 0.235, 0.385, l('Far Reach', 'Lang rekkevidde'), l('You reach 10 % further.', 'Du når 10 % lenger.'), { range: 0.1 }, 1),
  P('bow3', 'bow1', '', 'each', 2, 0.35, 0.225, l('Lucky Strike', 'Heldig treff'), l('6 % better odds of a critical hit.', '6 % større sjanse for et kritisk treff.'), { crit: 0.06 }, 1.5),
  P('bow4', 'bow2', '', 'each', 3, 0.105, 0.335, l('Calm Breath', 'Rolig pust'), l('Stand still, and your aim steadies in 0.2 seconds instead of 0.4. Saga, Embla, Ylva and Ravn hit 30 % harder with every third blow instead.', 'Står du stille, blir siktet støtt på 0,2 sekunder i stedet for 0,4. Saga, Embla, Ylva og Ravn slår i stedet 30 % hardere med hvert tredje slag.'), { t: 0.2, chop: 0.3 }, 2),
  P('bow5', 'bow3', '', 'each', 3, 0.3, 0.115, l('Open Wound', 'Åpent sår'), l('Your critical hits make the mark on a monster last anew, and the next reaction there hits 25 % harder.', 'De kritiske treffene dine fornyer merket på et monster, og neste reaksjon der slår 25 % hardere.'), { react: 0.25 }, 2),
  P('bow6', 'bow5', 'bow7', 'each', 6, 0.165, 0.085, l('Borrowed Rune', 'Lånt rune'), l('Your weapon takes the element of the nearest tower within 8 steps. Every third hit leaves its mark.', 'Våpenet ditt låner elementet til det nærmeste tårnet innen 8 skritt. Hvert tredje treff setter merket.'), { r: 8, every: 3, dmg: 0.1 }, 4),
  P('bow7', 'bow4', 'bow6', 'each', 6, 0.065, 0.215, l('Persistence', 'Stahet'), l('Every hit on the same monster does 4 % more than the one before, up to 40 %. Change target, and it starts over.', 'Hvert treff på det samme monsteret gjør 4 % mer enn det forrige, opptil 40 %. Bytter du mål, begynner det på nytt.'), { step: 0.04, cap: 0.4 }, 4),
  // ---- wolf ----
  P('wolf1', '', '', 'each', 1, 0.355, 0.505, l('Light Paws', 'Lette poter'), l('Walk 6 % faster.', 'Du går 6 % raskere.'), { speed: 0.06 }, 0.5),
  P('wolf2', 'wolf1', '', 'each', 2, 0.25, 0.475, l('Quick to Turn', 'Kjapp i vendingen'), l('Dash again 20 % sooner.', 'Du kan bykse igjen 20 % tidligere.'), { dash: 0.2 }, 1),
  P('wolf3', 'wolf1', '', 'each', 2, 0.265, 0.58, l('A Good Nose', 'God nese'), l('Coins and drops of light come to you from 50 % further away.', 'Mynter og lysdråper kommer til deg fra 50 % lenger unna.'), { pickup: 0.5 }, 1),
  P('wolf4', 'wolf3', '', 'each', 2, 0.16, 0.61, l('Warm Hands', 'Varme hender'), l('Jammed towers beside you come loose 70 % faster, and cannot be jammed again for 8 seconds.', 'Tårn som har satt seg fast, løsner 70 % raskere når du står ved dem, og kan ikke sette seg fast igjen på 8 sekunder.'), { free: 0.7, safe: 8 }, 1.5),
  P('wolf5', 'wolf2', 'wolf6', 'each', 6, 0.125, 0.445, l('Close Shave', 'På nære nippet'), l('Every monster you dash past makes your three quick abilities ready 0.4 seconds sooner, 4 monsters at most.', 'Hvert monster du bykser forbi, gjør de tre raske evnene dine klare 0,4 sekunder tidligere, høyst 4 monstre.'), { s: 0.4, n: 4, r: 1.8 }, 4),
  P('wolf6', 'wolf4', 'wolf5', 'each', 6, 0.05, 0.56, l('Pack Leader', 'Flokkleder'), l('Towers and soldiers within 8 steps of you work 12 % faster.', 'Tårn og soldater innen 8 skritt fra deg jobber 12 % raskere.'), { rate: 0.12, r: 8 }, 3.5),
  // ---- crown ----
  P('crown1', '', '', 'each', 1, 0.5, 0.34, l('Rising Light', 'Stigende lys'), l('Every new level charges your great ability by 15 %.', 'Hvert nytt nivå lader den store evnen med 15 %.'), { charge: 0.15 }, 1.5),
  P('crown2', 'crown1', '', 'each', 3, 0.55, 0.24, l('Quick Study', 'Lærenem'), l('You begin with one more point for your abilities.', 'Du begynner med ett poeng ekstra til evnene.'), { points: 1 }, 2.5),
  P('crown3', 'crown1', '', 'each', 2, 0.45, 0.24, l('Swift Hand', 'Rask hånd'), l('Your first ability is ready 12 % sooner.', 'Den første evnen din er klar 12 % tidligere.'), { a: 0.12 }, 1.5),
  P('crown4', 'crown2', '', 'each', 4, 0.585, 0.145, l('Change of Heart', 'Ombestemt'), l('Between waves you may take back all your points and place them anew.', 'Mellom bølgene kan du ta tilbake alle poengene og sette dem på nytt.'), {}, 1),
  P('crown5', 'crown3', '', 'each', 2, 0.415, 0.145, l('No Harm Done', 'Like klar'), l('An ability that hits nobody is ready again in half the time.', 'En evne som ikke treffer noen, er klar igjen på halve tida.'), { miss: 0.5 }, 1),
  P('crown6', 'crown5', 'crown7', 'each', 6, 0.44, 0.045, l('Double Edge', 'Tveegget'), l('Your first ability can be used twice before it has to rest.', 'Den første evnen din kan brukes to ganger før den må hvile.'), { charges: 1 }, 4),
  P('crown7', 'crown4', 'crown6', 'each', 6, 0.56, 0.045, l('Two Stars', 'To stjerner'), l('Your great ability can be charged twice over, so that you have one to save.', 'Den store evnen kan lades dobbelt, så du har én å spare på.'), { max: 2 }, 3.5),
  // ---- hammer ----
  P('hammer1', '', '', 'team', 1, 0.635, 0.365, l('Good Ground', 'God grunn'), l('A tower you take down gives back all that it cost.', 'Et tårn du river, gir tilbake alt det kostet.'), { sell: 1 }, 1),
  P('hammer2', 'hammer1', '', 'team', 3, 0.725, 0.285, l('Stonecutters', 'Steinhoggere'), l('Improving towers costs 7 % less.', 'Å forbedre tårn koster 7 % mindre.'), { cost: 0.07 }, 2),
  P('hammer3', 'hammer1', '', 'team', 2, 0.755, 0.39, l('Oak Beams', 'Eikebjelker'), l('Barricades and soldiers have 20 % more health.', 'Sperringer og soldater har 20 % mer helse.'), { hp: 0.2 }, 1.5),
  P('hammer4', 'hammer2', '', 'each', 4, 0.81, 0.205, l('The Ninth', 'Den niende'), l('Your hand holds nine kinds of tower.', 'Hånda di har plass til ni tårntyper.'), { hand: 9 }, 1),
  P('hammer5', 'hammer3', '', 'each', 2, 0.87, 0.335, l('Old Words', 'Gamle ord'), l('Awakening a tower costs 15 % less.', 'Å vekke et tårn koster 15 % mindre.'), { cost: 0.15 }, 1.5),
  P('hammer6', 'hammer5', 'hammer7', 'each', 5, 0.945, 0.245, l('Two Thrones', 'To troner'), l('You may have two awakened towers. The second costs half as much again.', 'Du kan ha to våkne tårn. Det andre koster halvannen gang så mye.'), { n: 2, mul: 1.5 }, 5),
  P('hammer7', 'hammer4', 'hammer6', 'each', 5, 0.77, 0.095, l('Old Friends', 'Gamle venner'), l('The second tower you build of a kind costs no more than the first.', 'Det andre tårnet du bygger av samme slag, koster ikke mer enn det første.'), { same: 2 }, 4.5),
  // ---- ship ----
  P('ship1', '', '', 'team', 1, 0.645, 0.505, l('A Small Chest', 'Et lite skrin'), l('25 more coins to begin with.', '25 flere mynter fra start.'), { gold: 25 }, 1),
  P('ship2', 'ship1', '', 'team', 3, 0.755, 0.49, l('Full Hold', 'Full last'), l('Another 50 coins to begin with.', '50 mynter til fra start.'), { gold: 50 }, 2.5),
  P('ship3', 'ship1', '', 'team', 2, 0.735, 0.59, l('Fair Wind', 'God bør'), l('A wave called early pays 60 % more.', 'En bølge du kaller inn før tida, betaler 60 % mer.'), { early: 0.6 }, 1),
  P('ship4', 'ship3', '', 'team', 2, 0.84, 0.615, l('Finders Keepers', 'Finnerlønn'), l('A thief you catch drops 8 coins more than it took.', 'En tyv dere tar, slipper 8 mynter mer enn den stjal.'), { gold: 8 }, 0.5),
  P('ship5', 'ship2', 'ship6', 'each', 5, 0.875, 0.47, l('The First Stone', 'Første stein'), l('The first tower you build on an island is free, up to a price of 100.', 'Det første tårnet du bygger på en øy, er gratis, opptil en pris på 100.'), { gold: 100 }, 4.5),
  P('ship6', 'ship4', 'ship5', 'team', 5, 0.945, 0.555, l('Interest', 'Renter'), l('After every wave the team earns 6 % of what it has not spent, 20 coins at most.', 'Etter hver bølge tjener laget 6 % av det dere ikke har brukt, høyst 20 mynter.'), { share: 0.06, cap: 20 }, 4),
  // ---- flame ----
  P('flame1', '', '', 'team', 1, 0.5, 0.655, l('Thick Crystal', 'Tykk krystall'), l('The Hearth has 10 more health.', 'Stjerneilden har 10 mer helse.'), { hp: 10 }, 1.5),
  P('flame2', 'flame1', '', 'team', 2, 0.445, 0.745, l('Careful Hands', 'Varsomme hender'), l('Improving the Hearth costs 20 % less.', 'Å forbedre Stjerneilden koster 20 % mindre.'), { cost: 0.2 }, 1),
  P('flame3', 'flame2', '', 'team', 4, 0.425, 0.85, l('It Heals', 'Den gror'), l('The Hearth mends by 3 after every wave.', 'Stjerneilden leges med 3 etter hver bølge.'), { heal: 3 }, 2.5),
  P('flame4', 'flame1', '', 'team', 2, 0.56, 0.745, l('Long Light', 'Langt lys'), l('The Hearth gives light from the start, 5 steps around. Monsters in it cannot hide, and walk 15 % slower.', 'Stjerneilden lyser fra start, 5 skritt rundt. Monstre i lyset kan ikke skjule seg, og de går 15 % saktere.'), { r: 5, slow: 0.15 }, 2),
  P('flame5', 'flame4', 'flame6', 'team', 6, 0.575, 0.86, l('Wrath', 'Vrede'), l('Whoever bites the Hearth is struck by lightning from it, at most once every 4 seconds.', 'Den som biter Stjerneilden, får et lyn tilbake, høyst hvert 4. sekund.'), { dmg: 40, icd: 4 }, 3.5),
  P('flame6', 'flame3', 'flame5', 'team', 6, 0.475, 0.945, l('Feed the Flame', 'Mate ilden'), l('Between waves you may give the Hearth coins: 50 coins mend 10 health, and 15 more each time.', 'Mellom bølgene kan du gi mynter til Stjerneilden: 50 mynter leger 10 helse, og prisen øker med 15 for hver gang.'), { gold: 50, more: 15, hp: 10 }, 3.5),
  // ---- owl ----
  P('owl1', '', '', 'each', 1, 0.365, 0.64, l('A Second Look', 'Et blikk til'), l('Your first new draw in every run is free.', 'Den første nye trekningen på hver øy er gratis.'), { free: 1 }, 0.5),
  P('owl2', 'owl1', '', 'each', 3, 0.27, 0.715, l('Golden Feather', 'Gullfjær'), l('Gold blessings come 50 % more often.', 'Gullvelsignelser kommer 50 % oftere.'), { luck: 0.5 }, 2),
  P('owl3', 'owl1', '', 'each', 2, 0.345, 0.765, l('Good Memory', 'God hukommelse'), l('You may keep one card you did not take. It is there again next time.', 'Du kan ta vare på ett kort du ikke valgte. Det ligger der igjen neste gang.'), { keep: 1 }, 1),
  P('owl4', 'owl2', '', 'each', 5, 0.175, 0.79, l('Wide Wings', 'Brede vinger'), l('Choose between four blessings instead of three.', 'Velg mellom fire velsignelser i stedet for tre.'), { n: 1 }, 3.5),
  P('owl5', 'owl4', 'owl6', 'each', 4, 0.195, 0.91, l('Greedy Owl', 'Grådig ugle'), l('Once in every run you may take two cards at the same draft.', 'Én gang på hver øy kan du ta to kort i samme trekning.'), { n: 1 }, 4),
  P('owl6', 'owl3', 'owl5', 'each', 4, 0.32, 0.885, l('Proud Owl', 'Stolt ugle'), l('You may turn the cards down and take 70 coins instead.', 'Du kan takke nei til kortene og ta 70 mynter i stedet.'), { gold: 70 }, 3),
];
export const PERKS: Record<string, PerkDef> = Object.fromEntries(LIST.map((p) => [p.id, p]));
export const PERK_IDS = LIST.map((p) => p.id);
/** Unknown ids (from an older version) cost nothing: their stars are back in the purse. */
export const perksCost = (owned: readonly string[]): number => owned.reduce((s, id) => s + (PERKS[id]?.cost ?? 0), 0);
export const canBuyPerk = (id: string, owned: readonly string[], totalStars: number): boolean => { const p = PERKS[id]; return !!p && !owned.includes(id) && (!p.from || owned.includes(p.from)) && !(p.not && owned.includes(p.not)) && totalStars - perksCost(owned) >= p.cost; };
/** Put one out for its full price; whatever hangs on it goes too. */
export function returnPerk(id: string, owned: readonly string[]): string[] { let out = owned.filter((o) => o !== id); for (;;) { const n = out.filter((o) => { const r = PERKS[o]?.from; return !r || out.includes(r); }); if (n.length === out.length) return n; out = n; } }
/** What an old save may hold: ids that are gone, both ends of a figure, more than the stars pay for (prices change). The order in which they were lit decides what stays. */
export function mendPerks(owned: readonly string[], totalStars: number): string[] { const out: string[] = []; for (const id of owned) if (canBuyPerk(id, out, totalStars)) out.push(id); return out; }
