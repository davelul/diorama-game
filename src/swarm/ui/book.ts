/** What the cards and pages say about a thing: name, words, picture, partners. One place that knows the content tables, so that a card, the pause page, the report and the Chronicle speak alike. */
import type { L } from '@/core/i18n';
import { HEROES, ENEMIES } from '@/content';
import { mmss, t } from '@/ui/dom';
import { EVOLVE } from '../content/nights';
import { WEAPONS, armLine, evolutionOf } from '../content/weapons';
import { PASSIVES } from '../content/passives';
import { RELICS } from '../content/relics';
import { BOONS } from '../content/boons';
import { FIGURES } from '../content/figures';
import type { Choice, EnemyId, HeroId, HeroStats, HurtSrc, PassiveId, StageId, SwarmHero, WeaponId } from '../types';
import { heroPic } from '@/ui/pictures';
import { STAGE_NAMES, stageDef, type GiftKind } from './rules';
import { choiceIcon, dropIcon, moonArt, passiveIcon, placeArt, relicIcon, sign, uiIcon, ultIcon, weaponIcon } from './icons';
import { N } from './strings';

export const MAX_WEAPON = 8, MAX_PASSIVE = 5;
const lost: L = { en: '…', no: '…' };
export const weaponName = (id: WeaponId, evolved = false): L => (evolved ? WEAPONS[id]?.evo.name : WEAPONS[id]?.name) ?? lost;
export const passiveName = (id: PassiveId): L => PASSIVES[id]?.name ?? lost;
export const relicName = (id: string): L => RELICS[id]?.name ?? lost;
export const heroName = (id: HeroId): L => HEROES[id].name;
export const pestName = (id: EnemyId | ''): L => (id && ENEMIES[id]?.name) || lost;
export const playerName = (h: Pick<SwarmHero, 'name' | 'hero'>): string => h.name || t(heroName(h.hero));
/** big numbers shortened: 940 · 12 400 · 1.2 mill. */
export const big = (n: number): string => { n = Math.round(n); return n >= 1e6 ? `${t({ en: (n / 1e6).toFixed(n < 1e7 ? 2 : 1), no: (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace('.', ',') })} ${t({ en: 'm', no: 'mill.' })}` : String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f'); };
/** where the damage came from, for the report */
export const sourceName = (s: HurtSrc): L => (s in WEAPONS ? weaponName(s as WeaponId) : { ult: N.stats.ult, relic: N.hud.relics, burn: N.stats.ails, poison: N.stats.ails, event: N.stats.night_, arena: N.stats.night_ }[s as 'ult']);

/** A partner of a card: the other half of an evolution. */
export interface Pal { id: string; name: L; into: L; icon: string; intoIcon: string; /** the player has it */ have: boolean }
export interface CardText { name: L; kind: L; desc: L; icon: string; /** level pips: how many are filled, which one is new, how many there are; none = 0 */ pips: { have: number; now: number; max: number }; pals: Pal[]; note?: L; tint: string }
/** colour behind the picture on a card, by the family of what it shows */
const TINT: Record<string, string> = { weapon: '#8fd3f2', passive: '#93d99a', evolve: '#ffc93c', relic: '#c7a8f0', boon: '#ffdf7d', gold: '#ffd24d', heal: '#ff9a8c' };
const W_TINT: Record<string, string> = { matches: '#ffb48a', lantern: '#ffd98a', lens: '#ffd98a', leyden: '#a9b8f5', censer: '#a9dcb0', quill: '#cdb4f3', opener: '#a9d8ff', needle: '#ffe08a', musket: '#b6e6fb', iron: '#c3cde0', globe: '#b6e6fb', toybox: '#e9d3a4', musicbox: '#ffe08a', marbles: '#b9c9f7', buttons: '#ffd98a', pins: '#a3cfa6', top: '#a8e3cf', scissors: '#cfd9f0', cuckoo: '#e9c39d', planes: '#9db8f0', mortar: '#ffe9a8', sledge: '#9fd0ff', glo: '#ff9a8c', icespear: '#b6e6fb', ravenknives: '#c7a8f0' };

export const weaponTint = (id: WeaponId): string => W_TINT[id] ?? TINT.weapon;
export const hasWeapon = (h: SwarmHero | undefined, id: WeaponId): boolean => !!h?.weapons.some((w) => w.id === id);
export const hasPassive = (h: SwarmHero | undefined, id: PassiveId): boolean => !!h?.passives.some((w) => w.id === id);
export function cardText(c: Choice, h: SwarmHero | undefined): CardText {
  const K = N.cards.kind, none = { have: 0, now: 0, max: 0 }, icon = choiceIcon(c);
  switch (c.kind) {
    case 'weapon': { const w = c.id as WeaponId, d = WEAPONS[w]; if (!d) break; const p = d.evo.with; return { name: d.name, kind: K.weapon, desc: armLine(w, c.level), icon, tint: W_TINT[w] ?? TINT.weapon, pips: { have: c.level - 1, now: c.level, max: MAX_WEAPON }, pals: [{ id: p, name: passiveName(p), into: d.evo.name, icon: passiveIcon(p, 'sm'), intoIcon: weaponIcon(w, true, 'sm'), have: hasPassive(h, p) }] }; }
    case 'passive': { const p = c.id as PassiveId, d = PASSIVES[p]; if (!d) break; const pals = evolutionOf(p).map((w): Pal => ({ id: w, name: weaponName(w), into: weaponName(w, true), icon: weaponIcon(w, false, 'sm'), intoIcon: weaponIcon(w, true, 'sm'), have: hasWeapon(h, w) })).filter((x) => !h?.weapons.some((w) => w.id === x.id && w.evolved)).sort((a, b) => Number(b.have) - Number(a.have));
      return { name: d.name, kind: K.passive, desc: d.levels[c.level - 1] ?? d.desc, note: c.fresh ? d.desc : undefined, icon, tint: TINT.passive, pips: { have: c.level - 1, now: c.level, max: MAX_PASSIVE }, pals }; }
    case 'evolve': { const w = c.id as WeaponId, d = WEAPONS[w]; if (!d) break; return { name: d.evo.name, kind: K.evolve, desc: d.evo.desc, icon, tint: TINT.evolve, pips: none, pals: [] }; }
    case 'relic': { const d = RELICS[c.id]; if (!d) break; return { name: d.name, kind: K.relic, desc: d.desc, note: d.note, icon, tint: TINT.relic, pips: none, pals: [] }; }
    case 'boon': { const d = BOONS[c.id]; if (!d) break; return { name: d.name, kind: K.boon, desc: d.desc, icon, tint: TINT.boon, pips: none, pals: [] }; }
    case 'gold': return { name: N.cards.goldName, kind: K.gold, desc: fillN(N.cards.goldDesc, c.v ?? 0), icon, tint: TINT.gold, pips: none, pals: [] };
    case 'heal': return { name: N.cards.healName, kind: K.heal, desc: fillN(N.cards.healDesc, c.v ?? 0), icon, tint: TINT.heal, pips: none, pals: [] };
  }
  return { name: lost, kind: K[c.kind], desc: lost, icon, tint: TINT[c.kind], pips: none, pals: [] };
}
export const fillN = (s: L, n: number | string): L => ({ en: s.en.replace('{n}', String(n)), no: s.no.replace('{n}', String(n)) });
/** Rarity is a colour, a shape and a word: circle, diamond, hexagon, star. */
export const RARITY_SHAPE = ['<circle cx="8" cy="8" r="5"/>', '<path d="M8 1.500 14.500 8 8 14.500 1.500 8Z"/>', '<path d="M8 1.200 14 4.600v6.800L8 14.800 2 11.400V4.600Z"/>', '<path d="M8 .8l2.200 4.700 5 .7-3.700 3.600.9 5.100L8 12.400l-4.400 2.500.9-5.100L.8 6.200l5-.7Z"/>'];
export const rarityMark = (r: number): string => `<svg class="n-rar" viewBox="0 0 16 16" aria-hidden="true">${RARITY_SHAPE[r] ?? RARITY_SHAPE[0]}</svg>`;

/** What a Warden's numbers are called and how they are written, in three groups. `plain` = the value that says nothing (shown quietly). */
export interface StatRow { key: string; label: L; value: string; better: -1 | 0 | 1; icon: string }
const pc = (v: number): string => `${Math.round(v * 100)}\u00a0%`, dec = (v: number, d = 1): string => t({ en: v.toFixed(d), no: v.toFixed(d).replace('.', ',') });
export function statGroups(h: SwarmHero): { title: L; rows: StatRow[] }[] {
  const s = h.stats, S = N.stats, mul = (key: keyof HeroStats, label: L, icon: string): StatRow => { const v = s[key] ?? 1; return { key, label, value: pc(v), better: v > 1.004 ? 1 : v < 0.996 ? -1 : 0, icon }; }, add = (key: string, label: L, v: number, icon: string, txt = `+${dec(v, v % 1 ? 1 : 0)}`): StatRow => ({ key, label, value: v ? txt : '0', better: v > 0 ? 1 : v < 0 ? -1 : 0, icon });
  return [
    { title: S.might_, rows: [mul('might', S.might, passiveIcon('whetstone', 'sm')), mul('haste', S.haste, passiveIcon('clockwork', 'sm')), mul('area', S.area, passiveIcon('magnifier', 'sm')), add('amount', S.amount, s.amount, passiveIcon('spool', 'sm')), add('crit', S.crit, s.crit, passiveIcon('mirror', 'sm'), pc(s.crit)), mul('reach', S.reach, passiveIcon('bellows', 'sm')), mul('lasting', S.lasting, passiveIcon('candle', 'sm')), add('pierce', S.pierce, s.pierce ?? 0, weaponIcon('needle', false, 'sm')), mul('knock', S.knock, weaponIcon('iron', false, 'sm')), mul('ails', S.ails, weaponIcon('matches', false, 'sm'))] },
    { title: S.body_, rows: [{ key: 'hp', label: S.hp, value: String(Math.round(h.maxHp)), better: 0, icon: sign('heart', 'sm') }, add('armour', S.armour, s.armour, passiveIcon('thimble', 'sm')), add('regen', S.regen, s.regen, passiveIcon('honey', 'sm'), `+${dec(s.regen, s.regen < 1 ? 2 : 1)}`), mul('speed', S.speed, passiveIcon('slippers', 'sm')), { key: 'dash', label: S.dash, value: `${dec(h.dashCdMax)}\u00a0s`, better: (s.dash ?? 1) < 0.99 ? 1 : (s.dash ?? 1) > 1.01 ? -1 : 0, icon: uiIcon('dash', 'sm') }, mul('ult', S.ult, ultIcon(h.hero, 'sm')), { key: 'revives', label: S.revives, value: String(h.lives), better: h.lives > 0 ? 1 : 0, icon: sign('again', 'sm') }] },
    { title: S.night_, rows: [mul('growth', S.growth, passiveIcon('primer', 'sm')), mul('magnet', S.magnet, dropIcon('magnet', 'sm')), mul('greed', S.greed, sign('gold', 'sm')), mul('luck', S.luck, passiveIcon('clover', 'sm')), { ...mul('curse', S.curse, passiveIcon('coat', 'sm')), better: 0 }] },
  ];
}
/** Which of the weapons in hand can become more, and what is missing for it. */
/** nothing turns into anything before the night is this deep, nor right after the last time; says from when, or nothing once it is */
export const tooEarly = (time: number, h?: SwarmHero): string => { const from = h?.evoFrom ?? EVOLVE.from; return time < from ? mmss(from) : ''; };
export function hopes(h: SwarmHero): { id: WeaponId; level: number; evolved: boolean; into: L; pal: PassiveId; palName: L; have: boolean; ready: boolean }[] {
  return h.weapons.map((w) => { const e = WEAPONS[w.id].evo, have = hasPassive(h, e.with); return { id: w.id, level: w.level, evolved: w.evolved, into: e.name, pal: e.with, palName: passiveName(e.with), have, ready: have && w.level >= MAX_WEAPON && !w.evolved }; });
}
/** Long words that may be broken where they are joined (narrow tiles). */
export const soft = (s: string): string => s.replace(/(?<![a-zæøå])(alve|aske|bauta|bein|blekk|bok|brenn|drage|dverge|edderkopp|evighets|ferdig|fir|frost|full|general|glass|gnist|goblin|hagl|hauke|hekse|helte|heste|himmel|hunge|hviske|inn(?=høst)|jotun|krone|krutt|luft|lykte|lys|magnet|midnatts|mjød|mynt|måne|nordlys|pinn|reserve|ridder|rulle|rune|røyk|sankthans|sjumils|skjold|skjære|slim|snø|sol|speil|sprettert|spyd|stein|stjerne|syns|thunder|time|tjære|torden|torne|troll|tvilling|tønne|vepse|vind|vugge)(?=[a-zæøå]{4})/i, '$1\u00ad');
/** Something one is given: its picture and its name. */
export function gift(kind: GiftKind, id: string, n = 0): { icon: string; name: string } {
  switch (kind) {
    case 'weapon': return { icon: weaponIcon(id as WeaponId), name: t(weaponName(id as WeaponId)) }; case 'passive': return { icon: passiveIcon(id as PassiveId), name: t(passiveName(id as PassiveId)) }; case 'relic': return { icon: relicIcon(id), name: t(relicName(id)) };
    case 'figure': return { icon: heroPic(id as HeroId), name: t(HEROES[id as HeroId]?.name) }; case 'stage': return { icon: `<span class="nd-stamp">${placeArt(id as StageId)}</span>`, name: t(stageDef(id as StageId)?.name ?? STAGE_NAMES[id as StageId]) }; case 'night': return { icon: moonArt(Number(id.replace(/\D+/g, '')) || 1), name: id.replace(/\D+/g, '') };
    case 'trait': for (const f of Object.values(FIGURES)) { const q = f.traits.find((x) => x.id === id); if (q) return { icon: heroPic(f.id), name: t(q.name) }; } return { icon: sign('medal'), name: id }; case 'gold': return { icon: dropIcon('coin'), name: big(n || Number(id) || 0) };
  }
}
