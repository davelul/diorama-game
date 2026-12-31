/** Ten contraptions, three levels and two branches each. All numbers the sim uses, and the words the museum uses. */
import type { L } from '@/core/i18n';
import type { Branch, GameState, Tower, TowerId } from '@/sim/types';
import { clamp01, smooth } from '@/core/math';
import { l, num } from './text';
import { costMul, sellShare } from './rules';

export interface TowerStats {
  range: number;
  /** seconds between shots / pulses / puffs (0 = continuous or passive) */ period: number;
  /** per hit */ dmg: number;
  /** continuous: beams, smoke, cold; per second */ dps: number;
  /** blast / puff radius */ radius: number;
  /** pins, beams, jumps, beads, soldiers, sleepers */ count: number;
  /** speed left while slowed: 0.6 = walks at 60 % */ slow: number;
  /** seconds of stun / freeze / sleep / confusion */ stun: number;
  /** barricade or soldier health */ hp: number;
  /** attack speed bonus given to neighbours */ rate: number;
  /** attack speed bonus given to bows nearby */ bow: number;
  /** coins after each wave */ income: number;
  /** extra coins from pests in range (moneybox b), interest share (moneybox a) */ bonus: number;
  /** extra damage taken by pests */ brittle: number;
  /** armour ignored */ ap: number;
}
export interface TowerLevel extends Partial<TowerStats> { cost: number }
export interface TowerDef {
  id: TowerId; name: L; desc: L;
  /** what it is made of, for the plate */ object: L;
  /** short role label */ role: L;
  /** can it hit things in the air / on the road? */ air: boolean; ground: boolean;
  plot: 'std' | 'path';
  levels: [TowerLevel, TowerLevel, TowerLevel];
  a: TowerLevel & { name: L; desc: L };
  b: TowerLevel & { name: L; desc: L };
  /** may be built after this many dioramas are cleared */ unlock: number;
}

export const TOWERS: Record<TowerId, TowerDef> = {
  watch: {
    id: 'watch', name: l('Watchtower', 'Utkikkstårn'), object: l('Matchsticks, a cotton reel, one patient pin', 'Fyrstikker, en trådsnelle, én tålmodig nål'), role: l('Single target', 'Enkeltmål'),
    desc: l('Quick pins, one pest at a time. The sensible first purchase.', 'Raske nåler, ett skadedyr om gangen. Det fornuftige førstekjøpet.'),
    air: true, ground: true, plot: 'std', unlock: 0,
    levels: [{ cost: 50, range: 10, period: 0.8, dmg: 10 }, { cost: 45, range: 10.5, period: 0.72, dmg: 16 }, { cost: 80, range: 11, period: 0.63, dmg: 25 }],
    a: { cost: 175, range: 13.5, period: 1.9, dmg: 112, ap: 14, name: l("Marksman's Nest", 'Skarpskytterrede'), desc: l('One shot. Very far, very hard. Picks the largest.', 'Ett skudd. Svært langt, svært hardt. Velger den største.') },
    b: { cost: 165, range: 9, period: 0.75, dmg: 15, count: 7, ap: 2, name: l('Pincushion', 'Nålepute'), desc: l('A whole fan of pins at once. Best at close quarters.', 'En hel vifte av nåler på én gang. Best på kloss hold.') },
  },
  thimble: {
    id: 'thimble', name: l('Thimble Mortar', 'Fingerbølmorter'), object: l('A thimble, a spring, an unlimited supply of buttons', 'Et fingerbøl, en fjær, et utømmelig lager av knapper'), role: l('Area damage', 'Områdeskade'),
    desc: l('Lobs buttons in an arc and hits everything where they land. Cannot aim at the sky.', 'Kaster knapper i bue og treffer alt der de lander. Kan ikke sikte mot himmelen.'),
    air: false, ground: true, plot: 'std', unlock: 0,
    levels: [{ cost: 85, range: 10.5, period: 2.3, dmg: 27, radius: 2.1 }, { cost: 75, range: 11, period: 2.15, dmg: 44, radius: 2.3 }, { cost: 120, range: 11.5, period: 2, dmg: 67, radius: 2.5 }],
    a: { cost: 200, range: 12, period: 2, dmg: 66, radius: 2.5, count: 6, name: l('Bead Hail', 'Perlehagl'), desc: l('The button bursts into beads, and then the beads burst too.', 'Knappen sprekker i perler, og så sprekker perlene også.') },
    b: { cost: 210, range: 11.5, period: 4.2, dmg: 260, radius: 3.4, stun: 1.2, ap: 14, name: l('Flatiron', 'Strykejern'), desc: l('A flatiron, dropped from a great height. Creases are removed.', 'Et strykejern, sluppet fra stor høyde. Alle folder forsvinner.') },
  },
  globe: {
    id: 'globe', name: l('Snow Globe', 'Snøkule'), object: l('Souvenir from a town nobody remembers visiting', 'Suvenir fra en by ingen husker å ha besøkt'), role: l('Slows', 'Bremser'),
    desc: l('It is always winter nearby. Pests slow down.', 'I nærheten er det alltid vinter. Skadedyrene sakker farten.'),
    air: true, ground: true, plot: 'std', unlock: 1,
    levels: [{ cost: 75, range: 6.2, slow: 0.65, dps: 8 }, { cost: 65, range: 6.8, slow: 0.56, dps: 14 }, { cost: 100, range: 7.4, slow: 0.48, dps: 22 }],
    a: { cost: 180, range: 7.6, slow: 0.48, dps: 21, period: 4.5, stun: 1.5, dmg: 58, name: l('Blizzard', 'Snøstorm'), desc: l('Shakes itself every few seconds and freezes the lot.', 'Rister på seg med få sekunders mellomrom og fryser hele gjengen.') },
    b: { cost: 170, range: 7.6, slow: 0.47, dps: 21, brittle: 0.33, name: l('Frostglass', 'Frostglass'), desc: l('Cold pests turn brittle and take more damage from everything.', 'Kalde skadedyr blir sprø og tar mer skade av alt.') },
  },
  lens: {
    id: 'lens', name: l('Burning Glass', 'Brennglass'), object: l("A reading glass, borrowed from the conservator's desk", 'Et leseglass, lånt fra konservatorens pult'), role: l('Beam', 'Stråle'),
    desc: l('A beam that grows hotter the longer it holds still. Loves sunshine, sulks at night, unless it stands in the light of an improved Lamp.', 'En stråle som blir varmere jo lenger den holder. Elsker sol, furter om natta, med mindre den står i lyset fra en forbedret Lampe.'),
    air: true, ground: true, plot: 'std', unlock: 4,
    levels: [{ cost: 95, range: 9.5, dps: 21, count: 1 }, { cost: 85, range: 10, dps: 37, count: 1 }, { cost: 135, range: 10.5, dps: 62, count: 1 }],
    a: { cost: 215, range: 11, dps: 51, count: 3, name: l('Prism', 'Prisme'), desc: l('Splits the light. Three beams, three problems fewer.', 'Deler lyset. Tre stråler, tre problemer mindre.') },
    b: { cost: 220, range: 12, dps: 131, count: 1, radius: 1.1, name: l('Sun Mirror', 'Solspeil'), desc: l('One broad beam, swept slowly back and forth along the road.', 'Én bred stråle som sveiper langsomt fram og tilbake over veien.') },
  },
  leyden: {
    id: 'leyden', name: l('Leyden Jar', 'Leidnerflaske'), object: l('Glass, tinfoil, brass, and an unanswered letter to a professor', 'Glass, tinnfolie, messing og et ubesvart brev til en professor'), role: l('Chain lightning', 'Kjedelyn'),
    desc: l('Stores a small thunderstorm. The lightning jumps from pest to pest.', 'Oppbevarer et lite tordenvær. Lynet hopper fra skadedyr til skadedyr.'),
    air: true, ground: true, plot: 'std', unlock: 5,
    levels: [{ cost: 105, range: 8.5, period: 1.7, dmg: 34, count: 4 }, { cost: 90, range: 9, period: 1.6, dmg: 55, count: 5 }, { cost: 140, range: 9.5, period: 1.5, dmg: 82, count: 6 }],
    a: { cost: 220, range: 10.5, period: 1.4, dmg: 100, count: 13, name: l('Storm Jar', 'Stormflaske'), desc: l('The lightning keeps jumping until it runs out of pests.', 'Lynet hopper til det går tomt for skadedyr.') },
    b: { cost: 210, range: 8, period: 2.1, dmg: 140, stun: 0.8, name: l('Static Field', 'Statisk felt'), desc: l('Discharges in every direction and stuns whatever is close.', 'Lader ut i alle retninger og lammer alt som er nær.') },
  },
  lavender: {
    id: 'lavender', name: l('Lavender Censer', 'Lavendelkar'), object: l('A sugar bowl, dried lavender, great determination', 'En sukkerskål, tørket lavendel, stor besluttsomhet'), role: l('Poison, ignores armour', 'Gift, ignorerer panser'),
    desc: l('Slow, fragrant smoke that goes straight through armour.', 'Langsom, velduftende røyk som går rett gjennom panser.'),
    air: true, ground: true, plot: 'std', unlock: 2,
    levels: [{ cost: 85, range: 8.5, period: 2.6, dps: 12.5, radius: 2.4 }, { cost: 75, range: 9, period: 2.4, dps: 20, radius: 2.6 }, { cost: 115, range: 9.5, period: 2.2, dps: 32, radius: 2.8 }],
    a: { cost: 190, range: 12, period: 2.1, dmg: 132, dps: 36, radius: 2.5, bonus: 1.2, name: l('Mothball', 'Møllkule'), desc: l('Heavy mothballs. Anything with wings will mind them more.', 'Tunge møllkuler. Alt med vinger tar det ekstra ille opp.') },
    b: { cost: 190, range: 9.5, period: 2.4, dps: 34, radius: 3, stun: 1.6, name: l('Drowsy Smoke', 'Døsig røyk'), desc: l('Pests forget where they were going and wander back.', 'Skadedyrene glemmer hvor de skulle, og rusler tilbake.') },
  },
  toybox: {
    id: 'toybox', name: l('Toy Box', 'Lekekiste'), object: l('Pine, a brass hinge, and somebody’s childhood', 'Furu, et messinghengsel og noens barndom'), role: l('Holds pests up', 'Holder igjen'),
    desc: l('Tin soldiers climb out and hold one pest each, for a few seconds. The rest squeeze past.', 'Tinnsoldater klatrer ut og holder igjen ett skadedyr hver, noen sekunder. Resten smetter forbi.'),
    air: false, ground: true, plot: 'std', unlock: 1,
    levels: [{ cost: 85, range: 6.8, period: 0.9, count: 3, hp: 130, dmg: 12 }, { cost: 75, range: 7.1, period: 0.9, count: 3, hp: 235, dmg: 20 }, { cost: 115, range: 7.4, period: 0.9, count: 4, hp: 340, dmg: 27 }],
    a: { cost: 200, range: 8, period: 1.1, count: 1, hp: 1900, dmg: 130, radius: 2, ap: 10, name: l('Nutcracker', 'Nøtteknekker'), desc: l('One nutcracker. He has been waiting for this since December.', 'Én nøtteknekker. Han har ventet på dette siden desember.') },
    b: { cost: 200, range: 8, period: 0.85, count: 5, hp: 290, dmg: 27, rate: 0.2, name: l('Drum Corps', 'Trommekorps'), desc: l('A full marching band. Everyone nearby works faster to be done with it.', 'Et helt korps. Alle i nærheten jobber fortere for å bli ferdige.') },
  },
  musicbox: {
    id: 'musicbox', name: l('Music Box', 'Spilledåse'), object: l('Rosewood, a steel comb, a waltz with one note missing', 'Rosentre, en stålkam, en vals der én tone mangler'), role: l('Support', 'Støtte'),
    desc: l('Towers nearby keep better time. So do figures.', 'Tårn i nærheten holder takten bedre. Det gjør figurer også.'),
    air: false, ground: false, plot: 'std', unlock: 6,
    levels: [{ cost: 70, range: 8, rate: 0.3, bow: 0.15 }, { cost: 60, range: 8.8, rate: 0.47, bow: 0.22 }, { cost: 90, range: 9.6, rate: 0.66, bow: 0.3 }],
    a: { cost: 160, range: 11, rate: 1.2, bow: 0.55, name: l('Waltz', 'Vals'), desc: l('Faster still, in three-four time.', 'Enda raskere, i trefjerdedelstakt.') },
    b: { cost: 160, range: 11, rate: 0.66, bow: 0.3, period: 6, count: 9, stun: 2.8, name: l('Lullaby', 'Vuggesang'), desc: l('Every so often a few pests lie down and sleep.', 'Med jevne mellomrom legger noen skadedyr seg ned og sover.') },
  },
  moneybox: {
    id: 'moneybox', name: l('Money Box', 'Sparebøsse'), object: l('Painted tin. The key is lost, which is rather the point', 'Malt blikk. Nøkkelen er borte, og det er vel litt av poenget'), role: l('Income', 'Inntekt'),
    desc: l('Pays out after every wave. Does nothing else, and does it well.', 'Betaler ut etter hver bølge. Gjør ingenting annet, og gjør det godt.'),
    air: false, ground: false, plot: 'std', unlock: 3,
    levels: [{ cost: 80, range: 0, income: 22 }, { cost: 60, range: 0, income: 38 }, { cost: 90, range: 0, income: 58 }],
    a: { cost: 130, range: 0, income: 69, bonus: 0.1, name: l('Interest', 'Rentes rente'), desc: l('Also pays interest on whatever you have not spent.', 'Gir også rente av det du ikke har brukt.') },
    b: { cost: 140, range: 11, income: 58, bonus: 0.4, name: l('Magnet', 'Magnet'), desc: l('Fetches coins by itself. Pests nearby are worth more.', 'Henter mynter på egen hånd. Skadedyr i nærheten er mer verdt.') },
  },
  pins: {
    id: 'pins', name: l('Pin Barricade', 'Knappenålsperre'), object: l('Eighty-four dressmaker’s pins, bent on purpose', 'Åttifire knappenåler, bøyd med vilje'), role: l('Barricade', 'Sperring'),
    desc: l('Goes across the road. Pests must chew their way through. Mended after every wave.', 'Settes tvers over veien. Skadedyrene må gnage seg gjennom. Repareres etter hver bølge.'),
    air: false, ground: true, plot: 'path', unlock: 0,
    levels: [{ cost: 30, range: 1.8, hp: 200, dmg: 6 }, { cost: 40, range: 1.8, hp: 370, dmg: 11 }, { cost: 65, range: 1.8, hp: 620, dmg: 18 }],
    a: { cost: 120, range: 2.6, hp: 700, dmg: 34, period: 0.8, name: l('Thorns', 'Torner'), desc: l('Everything that bites it regrets it.', 'Alt som biter i den, angrer.') },
    b: { cost: 120, range: 3.4, hp: 780, dmg: 12, slow: 0.38, name: l('Flypaper', 'Fluepapir'), desc: l('Sticky on all sides. Nobody leaves in a hurry.', 'Klissete på alle kanter. Ingen har det travelt herfra.') },
  },
};
/** Where shots, sparks and smoke leave a tower: [height above ground, distance along aim] for levels 1, 2, 3, 4a, 4b. Matches the models. */
const MUZZLE: Partial<Record<TowerId, [number, number][]>> = {
  watch: [[2.3, 0.8], [2.95, 0.85], [3.55, 0.9], [4.9, 1.5], [4.1, 0.9]],
  thimble: [[1.9, 0.55], [2.3, 0.6], [2.8, 0.65], [3.6, 0.5], [3.4, 0.9]],
  leyden: [[2.65, 0], [3.2, 0], [4.05, 0], [5, 0], [3.9, 0]],
  lavender: [[1.8, 0], [2.2, 0], [2.6, 0], [3.3, 0.6], [2.8, 0]],
  lens: [[2.4, 0.4], [2.8, 0.4], [3.2, 0.4], [3.6, 0.4], [3.6, 0.4]],
};
export const muzzle = (type: TowerId, level: number, branch: Branch = ''): [number, number] => MUZZLE[type]?.[level >= 4 ? (branch === 'b' ? 4 : 3) : level - 1] ?? [2, 0];
export const LENS_RAMP = { time: 2.6, max: 3, keep: 0.35 };
/** Range bonus of a `high` plot. */
export const HIGH_BONUS = 0.2;
/** Every money box after the first yields this share of the one before. */
export const MONEY_FALLOFF = 0.65;
export const INTEREST_CAP = 70;

const ZERO: TowerStats = { range: 0, period: 0, dmg: 0, dps: 0, radius: 0, count: 0, slow: 1, stun: 0, hp: 0, rate: 0, bow: 0, income: 0, bonus: 0, brittle: 0, ap: 0 };
const cache = new Map<string, TowerStats>();
const lvl = (type: TowerId, level: number, branch: Branch): TowerLevel => { const d = TOWERS[type]; return level >= 4 ? (branch === 'b' ? d.b : d.a) : d.levels[Math.max(0, Math.min(2, level - 1))]; };
/** Full stat block; cached, do not mutate. */
export function towerStats(type: TowerId, level: number, branch: Branch = ''): TowerStats {
  const k = type + level + branch; let s = cache.get(k);
  if (!s) { const q = lvl(type, level, branch); s = { ...ZERO }; for (const key in ZERO) { const v = (q as unknown as Record<string, number | undefined>)[key]; if (v !== undefined) (s as unknown as Record<string, number>)[key] = v; } cache.set(k, s); }
  return s;
}
export const towerName = (type: TowerId, level = 1, branch: Branch = ''): L => (level >= 4 && branch ? TOWERS[type][branch].name : TOWERS[type].name);
export const towerDesc = (type: TowerId, level = 1, branch: Branch = ''): L => (level >= 4 && branch ? TOWERS[type][branch].desc : TOWERS[type].desc);

// ---------- money ----------
/** List price without discounts. */
export const buildCost = (type: TowerId): number => TOWERS[type].levels[0].cost;
/** List price of going from `level` to the next one (3 → branch). 0 when finished. */
export const upgradeListCost = (type: TowerId, level: number, branch: Branch = ''): number => (level >= 4 ? 0 : lvl(type, level + 1, level === 3 ? branch || 'a' : '').cost);
/** The more of a kind, the dearer the next: every tower that stands adds this share to the price of another of the same kind, and every specialist (level 4) to that of another one just like it. A board of many kinds is cheaper than a row of the same. Barricades keep their price. */
export const SAME = { build: 0.3, expert: 0.45 };
export const sameKind = (s: Pick<GameState, 'towers'>, type: TowerId, branch: Branch = ''): number => (type === 'pins' ? 0 : s.towers.reduce((n, t) => n + (t.type === type && (!branch || t.branch === branch) ? 1 : 0), 0));
/** What this team pays right now (perks, charms, mutators, how many there are already). */
export const towerCost = (s: GameState, type: TowerId): number => Math.max(1, Math.round(buildCost(type) * costMul(s, false) * (1 + SAME.build * sameKind(s, type))));
export const upgradeCost = (s: GameState, t: Pick<Tower, 'type' | 'level'>, branch: Branch = ''): number => (t.level >= 4 ? 0 : Math.max(1, Math.round(upgradeListCost(t.type, t.level, branch) * costMul(s, true) * (t.level === 3 ? 1 + SAME.expert * sameKind(s, t.type, branch || 'a') : 1))));
/** Second thoughts: a new tower goes back for its full price this many seconds, as long as nothing has been added to it. */
export const REGRET = 12;
/** Refund for selling. */
export const sellValue = (s: GameState, t: Pick<Tower, 'invested' | 'builtT' | 'level'>): number => (t.level === 1 && s.time - t.builtT < REGRET ? t.invested : Math.round(t.invested * sellShare(s)));
/** Income of all money boxes right now, as paid after the next wave. */
export function incomeAfterWave(s: GameState): number {
  let sum = 0; for (const v of boxIncome(s)) sum += v.value; return sum;
}
export function boxIncome(s: GameState): { tower: Tower; value: number }[] {
  const boxes = s.towers.filter((t) => t.type === 'moneybox').sort((a, b) => b.level - a.level || a.id - b.id);
  return boxes.map((tower, i) => { const st = towerStats('moneybox', tower.level, tower.branch); let v = st.income * Math.pow(MONEY_FALLOFF, i); if (tower.branch === 'a') v += Math.min(INTEREST_CAP, s.gold * st.bonus); return { tower, value: Math.round(v) }; });
}

/** Strength of sunlight for lenses, 0.25 (deep night) … 1.15 (noon). */
export function daylight(day: number): number {
  const d = day - Math.floor(day);
  const up = smooth(-0.02, 0.12, d) * 0.45 + 0.7, night = smooth(0.4, 0.68, d), dawn = smooth(0.93, 1, d);
  return (d < 0.4 ? up : 1.15) * (1 - night * (1 - dawn)) + 0.42 * night * (1 - dawn);
}
export const daylight01 = (day: number): number => clamp01((daylight(day) - 0.42) / 0.73);

// ---------- words ----------
export interface StatRow { key: string; label: L; value: L; /** value after the upgrade being considered */ next?: L; /** 1 better, 0 same, -1 worse */ better?: number }
type Row = { key: string; label: L; v: (s: TowerStats) => number; fmt: (v: number) => L; up?: 1 | -1 };
const unit = (en: string, no = en, d = 1) => (v: number): L => { const n = num(v, d); return l(n.en + en, n.no + no); };
const percent = (v: number): L => l(`${Math.round(v * 100)} %`, `${Math.round(v * 100)} %`);
const plus = (v: number): L => l(`+${Math.round(v * 100)} %`, `+${Math.round(v * 100)} %`);
const whole = unit('', '', 0), sec = unit(' s'), one = unit('');
const R = {
  dmg: { key: 'dmg', label: l('Damage', 'Skade'), v: (s: TowerStats) => s.dmg, fmt: whole },
  every: { key: 'period', label: l('Every', 'Hvert'), v: (s: TowerStats) => s.period, fmt: sec, up: -1 as const },
  range: { key: 'range', label: l('Range', 'Rekkevidde'), v: (s: TowerStats) => s.range, fmt: one },
  area: { key: 'radius', label: l('Blast', 'Treffområde'), v: (s: TowerStats) => s.radius, fmt: one },
  stun: { key: 'stun', label: l('Stun', 'Lammelse'), v: (s: TowerStats) => s.stun, fmt: sec },
  slow: { key: 'slow', label: l('Slows by', 'Bremser'), v: (s: TowerStats) => 1 - s.slow, fmt: percent },
  dps: { key: 'dps', label: l('Damage per second', 'Skade per sekund'), v: (s: TowerStats) => s.dps, fmt: whole },
  hp: { key: 'hp', label: l('Health', 'Helse'), v: (s: TowerStats) => s.hp, fmt: whole },
};
const count = (en: string, no: string): Row => ({ key: 'count', label: l(en, no), v: (s) => s.count, fmt: whole });
const ROWS: Record<TowerId, Row[]> = {
  watch: [R.dmg, R.every, R.range, count('Pins', 'Nåler')],
  thimble: [R.dmg, R.every, R.area, R.range, count('Beads', 'Perler'), R.stun],
  globe: [R.slow, R.dps, R.range, { ...R.stun, label: l('Freeze', 'Frys') }, { key: 'brittle', label: l('Extra damage taken', 'Ekstra skade'), v: (s) => s.brittle, fmt: plus }],
  lens: [{ ...R.dps, label: l('Damage per second, cold', 'Skade per sekund, kald') }, { key: 'hot', label: l('Damage per second, hot', 'Skade per sekund, varm'), v: (s) => s.dps * LENS_RAMP.max, fmt: whole }, R.range, count('Beams', 'Stråler')],
  leyden: [R.dmg, R.every, count('Pests per bolt', 'Skadedyr per lyn'), R.range, R.stun],
  lavender: [{ ...R.dps, label: l('Poison per second', 'Gift per sekund') }, { ...R.dmg, label: l('Impact damage', 'Treffskade') }, R.area, R.range, { ...R.stun, label: l('Confusion', 'Forvirring') }],
  toybox: [count('Soldiers', 'Soldater'), R.hp, R.dmg, { key: 'rate', label: l('Speed for neighbours', 'Fart til naboer'), v: (s) => s.rate, fmt: plus }],
  musicbox: [{ key: 'rate', label: l('Speed for neighbours', 'Fart til naboer'), v: (s) => s.rate, fmt: plus }, { key: 'bow', label: l('Speed for figures', 'Fart til figurer'), v: (s) => s.bow, fmt: plus }, { ...R.range, label: l('Earshot', 'Hørevidde') }, { ...R.stun, label: l('Sleep', 'Søvn') }],
  moneybox: [{ key: 'income', label: l('Coins per wave', 'Mynter per bølge'), v: (s) => s.income, fmt: whole }, { key: 'bonus', label: l('Bonus', 'Bonus'), v: (s) => s.bonus, fmt: plus }, R.range],
  pins: [R.hp, { ...R.dmg, label: l('Prick', 'Stikk') }, R.slow],
};
/** Rows for a tower's plate. With `next`, rows also show the value after that upgrade and whether it is an improvement. */
export function describeTower(type: TowerId, level: number, branch: Branch = '', next?: { level: number; branch: Branch }): StatRow[] {
  const a = towerStats(type, level, branch), b = next ? towerStats(type, next.level, next.branch) : null; const out: StatRow[] = [];
  for (const r of ROWS[type]) {
    const va = r.v(a), vb = b ? r.v(b) : 0; if (va <= 1e-6 && vb <= 1e-6) continue; if (r.key === 'count' && va <= 1 && vb <= 1) continue;
    const row: StatRow = { key: r.key, label: r.label, value: va > 1e-6 ? r.fmt(va) : l('–', '–') };
    if (b) { row.next = vb > 1e-6 ? r.fmt(vb) : l('–', '–'); const d = (vb - va) * (r.up ?? 1); row.better = Math.abs(d) < 1e-6 ? 0 : d > 0 ? 1 : -1; if (r.key === 'period' && va === 0) row.better = 1; }
    out.push(row);
  }
  return out;
}
/** Towers available after clearing `cleared` dioramas (on any difficulty). */
export const towersAfter = (cleared: number): TowerId[] => (Object.keys(TOWERS) as TowerId[]).filter((t) => TOWERS[t].unlock <= cleared);
