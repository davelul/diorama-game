/** After a defeat: what broke through, and what could answer it. Belongs to the rules; the report page prints the lines as they come. */
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { BRANCH_LEVEL, type EnemyId, type GameState, type HeroId, type TowerId } from '@/sim/types';
import { ENEMIES } from './enemies';
import { benchStars, TOWER_AFTER, towersAfter, unlockedTowers, type Profile } from './progress';
import { fill, l } from './text';
import { priceOf, sameKind, TOWERS } from './towers';
import { canBuyPerk, PERKS, perksCost } from './workbench';

/** `tower`, `enemy` or `hero`: the picture beside the line. `plot`: an index into `def.plots`. */
export interface Advice { text: L; tower?: TowerId; enemy?: EnemyId; hero?: HeroId; plot?: number }

/** Six ways to get past a row of towers. */
export type Trouble = 'air' | 'shell' | 'crowd' | 'under' | 'jam' | 'big';
const TROUBLE: Record<EnemyId, Trouble> = { silverfish: 'crowd', beetle: 'crowd', dustbunny: 'crowd', dustling: 'crowd', moth: 'air', pillbug: 'shell', ant: 'crowd', earwig: 'crowd', larva: 'shell', woodworm: 'under', weevil: 'jam', mold: 'big', hornet: 'air', stag: 'shell', spiderling: 'crowd', spider: 'big', centipede: 'big', mouse: 'big', hawkmoth: 'air',
  sapper: 'crowd', knight: 'shell', bats: 'air', balloon: 'air', wyvern: 'air', dragon: 'big', shade: 'under' };
export const troubleOf = (e: EnemyId): Trouble => TROUBLE[e] ?? 'crowd';
/** What there is to know about it. */
const HOW: Record<Trouble, L> = {
  air: l('They never set foot on the road.', 'De er aldri innom veien.'), shell: l('Small hits bounce off a shell.', 'Små treff preller av på et skall.'), crowd: l('One shot at a time is slow work.', 'Ett skudd om gangen tar sin tid.'),
  under: l('They are only there half the time.', 'De er bare til stede halve tiden.'), jam: l('They stop the towers first.', 'De stanser tårnene først.'), big: l('Pinpricks do not impress it.', 'Nålestikk gjør ikke inntrykk.'),
};
/** Those that need a sentence of their own. */
const OWN: Partial<Record<EnemyId, L>> = { hawkmoth: l('Strike when it dives, just after the dust storm.', 'Slå til når det stuper, rett etter støvstormen.'), mold: l('It mends everyone around it.', 'Den lapper sammen alle rundt seg.'), earwig: l('Quick, and after the purse as well.', 'Kjappe, og ute etter pungen også.') };
/** What answers it, best first, and why. */
const ANSWER: Record<Trouble, [TowerId, L][]> = {
  air: [['lavender', l('smoke rises, and wings mind it.', 'røyk stiger, og vinger tåler den dårlig.')], ['leyden', l('lightning does not care who has feet.', 'lynet spør ikke hvem som har bein.')], ['watch', l('it reaches what flies.', 'det når det som flyr.')], ['globe', l('cold wings are slow wings.', 'kalde vinger er trege vinger.')], ['lens', l('a beam follows them all the way.', 'strålen følger dem hele veien.')]],
  shell: [['lavender', l('smoke goes straight through shells.', 'røyk går rett gjennom skall.')], ['lens', l('it burns through anything that stays long enough.', 'det brenner gjennom alt som blir lenge nok.')], ['thimble', l('one heavy button beats ten light pins.', 'én tung knapp slår ti lette nåler.')]],
  crowd: [['thimble', l('one button can hit many pests.', 'én knapp kan treffe mange skadedyr.')], ['toybox', l('somebody has to hold them back.', 'noen må holde dem igjen.')], ['leyden', l('the spark jumps from one to the next.', 'gnisten hopper fra den ene til den neste.')], ['globe', l('slow pests stand under fire for longer.', 'trege skadedyr står lenger under ild.')]],
  under: [['toybox', l('soldiers wait where they come up.', 'soldatene venter der de kommer opp.')], ['globe', l('they surface slower, and later than they planned.', 'de kommer tregere fram enn de hadde tenkt.')], ['lavender', l('the smoke is still there when they come up.', 'røyken henger der ennå når de kommer opp.')]],
  jam: [['lens', l('it finishes them before they have aimed.', 'det gjør dem ferdig før de har siktet.')], ['toybox', l('soldiers hold them where the others can reach.', 'soldatene holder dem der de andre rekker til.')], ['thimble', l('it reaches them where they stand and spit.', 'den når dem der de står og spytter.')]],
  big: [['lens', l('the longer it looks, the hotter it gets.', 'jo lenger det ser, jo varmere blir det.')], ['globe', l('it gives everything else more time.', 'den gir alt det andre bedre tid.')], ['thimble', l('a flatiron makes an impression.', 'et strykejern gjør inntrykk.')], ['musicbox', l('everyone nearby works faster.', 'alle i nærheten jobber fortere.')]],
};
/** Alone at the table, another figure is something new to try: who struggles with what, and who does not. */
const FIGURE: Partial<Record<Trouble, [from: HeroId[], to: HeroId, L]>> = {
  air: [['saga'], 'linnea', l('Saga has to jump for what flies. Linnea does not.', 'Saga må hoppe etter det som flyr. Det slipper Linnea.')],
  shell: [['linnea', 'flint', 'naal', 'saga'], 'rune', l('Rune writes straight through shells. A thought for next time.', 'Rune skriver tvers gjennom skall. En tanke til neste gang.')],
  crowd: [['linnea'], 'saga', l('Saga sweeps a whole crowd at a time. A thought for next time.', 'Saga feier en hel flokk om gangen. En tanke til neste gang.')],
};
/** Said two waves before a boss: what to have ready. True of the fights in sim/bosses.ts, so change them together. */
export const BOSS_TIP: Partial<Record<EnemyId, L>> = {
  spider: l('Ties up two towers at a time; stand by one and it is loose in a couple of seconds. Have something for all her children.', 'Spinner inn to tårn om gangen; stå ved et, så er det løst på et par sekunder. Ha noe klart til alle ungene.'),
  centipede: l('Runs faster the more it hurts. Save something that holds it back, or hits hard, for the end.', 'Løper fortere jo mer det gjør vondt. Spar noe som bremser eller slår hardt, til slutten.'),
  mouse: l('No shell, so every small shot counts. A barricade in the middle of its run knocks it silly.', 'Ikke noe skall, så hvert lille skudd teller. En sperring midt i løpet slår den ør.'),
  hawkmoth: l('Never walks, and dives only now and then. Have towers that reach what flies.', 'Går aldri, og stuper bare nå og da. Ha tårn som når det som flyr.'),
};
/** Which bosses come in this wave, each kind once (bosses by nature; not a pair of stag beetles). */
export const bossesIn = (r: LevelDef['roster'], waves: number, wave: number): EnemyId[] => { const b = wave === waves ? r.boss : wave === r.miniboss?.wave ? r.miniboss : null; return b ? [...new Set([b.enemy, ...(b.with ?? []).map((x) => x.enemy)])].filter((e) => ENEMIES[e].boss) : []; };
/** Bosses come one at a time and by name. */
const BIG: Partial<Record<EnemyId, L>> = { spider: l('The House Spider', 'Husedderkoppen'), centipede: l('The Centipede', 'Skolopenderen'), mouse: l('The Mouse', 'Musa'), hawkmoth: l("The Death's-Head Hawkmoth", 'Dødninghodet') };

/** How much road a plot overlooks, roughly; the same measure the notes on balance use. */
export function plotViews(def: Pick<LevelDef, 'plots' | 'paths'>): number[] {
  return def.plots.map((p) => { if (p.kind !== 'std') return 0; let n = 0; for (const q of def.paths) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], ax = a[0], az = a[a.length - 1], bx = b[0], bz = b[b.length - 1], d = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(d)); for (let j = 0; j < k; j++) { const x = ax + ((bx - ax) * j) / k, z = az + ((bz - az) * j) / k; if ((x - p.x) ** 2 + (z - p.z) ** 2 < 81) n += d / k; } } return (n / def.paths.length) * (p.bonus ? 1.25 : 1); });
}

/** At most three, the most useful first: what broke through, which tower answers it, and one habit or plot worth trying. `profile` already has this run in it. With `def`, plots can be pointed at. */
export function advise(s: GameState, profile: Profile, def?: Pick<LevelDef, 'plots' | 'paths' | 'mechs'>): Advice[] {
  if (s.phase === 'victory') return []; const out: Advice[] = []; const bites = Object.entries(s.stats.lampBy ?? {}) as [EnemyId, number][], total = bites.reduce((n, [, v]) => n + v, 0);
  // ---- what broke through
  const sum = new Map<Trouble, number>(); for (const [e, v] of bites) sum.set(troubleOf(e), (sum.get(troubleOf(e)) ?? 0) + v); const kind = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0]; const worst = bites.filter(([e]) => troubleOf(e) === kind).sort((a, b) => b[1] - a[1])[0];
  if (kind && worst) { const part = Math.round((100 * worst[1]) / total), name = BIG[worst[0]] ?? ENEMIES[worst[0]].plural; out.push({ enemy: worst[0], text: fill(l(`{name} did {part} % of the damage to the Lamp. ${(OWN[worst[0]] ?? HOW[kind]).en}`, `{name} sto for {part} % av skaden på Lampen. ${(OWN[worst[0]] ?? HOW[kind]).no}`), { name, part: String(part) }) }); }
  // ---- which tower answers it
  const have = s.unlocked, now = unlockedTowers(profile).filter((t) => !have.includes(t)); const next = towersAfter(99).filter((t) => !have.includes(t) && !now.includes(t)).sort((a, b) => (TOWER_AFTER[a] ?? 0) - (TOWER_AFTER[b] ?? 0))[0]; const best = (t: TowerId): number => s.towers.reduce((n, q) => (q.type === t ? Math.max(n, q.level) : n), 0);
  if (s.mode === 'campaign' || s.mode === 'endless' || s.mode === 'daily') {
    const list = kind ? ANSWER[kind] : ANSWER.crowd; const pick = (ok: (t: TowerId) => boolean): [TowerId, L] | undefined => list.find(([t]) => ok(t)); const say = (t: TowerId, why: L, en: string, no: string): void => { out.push({ tower: t, text: fill(l(en, no), { t: TOWERS[t].name, why }) }); };
    const fresh = pick((t) => now.includes(t)), unused = pick((t) => have.includes(t) && !best(t)), small = pick((t) => have.includes(t) && best(t) > 0 && best(t) < 3), soon = pick((t) => t === next);
    if (fresh) say(fresh[0], fresh[1], '{t} is out of the drawer now: {why}', '{t} er ute av skuffen nå: {why}');
    else if (unused) say(unused[0], unused[1], 'Not built tonight: {t}. A pity, since {why}', 'Ikke bygget i kveld: {t}. Synd, for {why}');
    else if (small) say(small[0], small[1], '{t} never got past level 2. Give it the coins: {why}', '{t} kom aldri forbi nivå 2. Gi det myntene: {why}');
    else if (now.length) say(now[0], TOWERS[now[0]].desc, 'Something new to try next time: {t}. {why}', 'Noe nytt å prøve neste gang: {t}. {why}');
    else if (soon) say(soon[0], soon[1], 'The next diorama you finish gives you {t}: {why}', 'Neste diorama du klarer, gir deg {t}: {why}');
  }
  // ---- one habit
  const habits: [number, Advice][] = []; const add = (w: number, a: Advice): void => { habits.push([w, a]); }; const share = (s.wave - 1) / Math.max(1, s.waves), std = s.towers.filter((t) => TOWERS[t.type].plot === 'std'), cheapest = Math.min(...have.filter((t) => TOWERS[t].plot === 'std').map((t) => priceOf(s, -1, t, 1, '')), ...s.towers.filter((t) => t.level < 3).map((t) => priceOf(s, -1, t.type, (t.level + 1) as 2 | 3, '')));
  if (s.gold >= Math.max(90, cheapest * 1.5)) add(10, { text: fill(l('You had {n} coins left. They do nothing in the purse.', 'Du hadde {n} mynter igjen. De gjør ingenting i pungen.'), { n: String(Math.floor(s.gold)) }) });
  if (def) { const v = plotViews(def), taken = new Set(s.towers.map((t) => t.plot)), order = v.map((x, i) => [x, i]).filter(([x]) => x > 0).sort((a, b) => b[0] - a[0]); const free = order.find(([, i]) => !taken.has(i)), poor = std.filter((t) => free && v[t.plot] < free[0] * 0.7).length; if (free && poor && order.indexOf(free) < Math.max(3, order.length * 0.4)) add(8, { plot: free[1], text: l('One of the best plots stood empty: it sees more of the road than some you used.', 'En av de beste tomtene sto tom: den ser mer av veien enn flere du brukte.') });
    if (s.stats.mechs === 0 && s.wave > 3 && def.mechs.some((m) => m.kind === 'interact')) add(4.5, { text: l('The mechanism was never pulled. Wait until the road is full, then do.', 'Mekanismen ble aldri brukt. Vent til veien er full, og bruk den da.') }); }
  const crowd = [...new Set(std.map((t) => t.type))].map((t) => [t, sameKind(s, t)] as const).sort((a, b) => b[1] - a[1])[0]; if (crowd && crowd[1] >= 4 && crowd[1] > std.length * 0.6) add(7, { tower: crowd[0], text: fill(l('{n} of the same kind: each one more costs more. Another kind is cheaper, and sees other things.', '{n} av samme slag: hvert nytt blir dyrere. Et annet slag er billigere og ser andre ting.'), { n: String(crowd[1]) }) });
  if (std.length >= 5 && s.wave > 6 && !std.some((t) => t.level >= BRANCH_LEVEL)) add(6.5, { text: l('Many small towers. One at level 4 does the work of several at level 1.', 'Mange små tårn. Ett på nivå 4 gjør jobben til flere på nivå 1.') });
  if (s.lamp.level === 0 && s.wave > 5) add(6, { text: l('The Lamp can be improved as well. Brighter light slows whoever comes close.', 'Lampen kan også bli bedre. Sterkere lys bremser dem som kommer nær.') });
  if (s.stats.stolen >= 60) add(5.5, { enemy: 'earwig', text: fill(l('{n} coins left with a thief. Stop it on the way out, and they are yours again.', '{n} mynter gikk ut døra med en tyv. Ta den på vei ut, så er de dine igjen.'), { n: String(Math.round(s.stats.stolen)) }) });
  if (kind === 'jam' && s.stats.freed < 2) add(6.2, { enemy: 'weevil', text: l('Stand beside a tower that is stuck, and it comes loose much sooner.', 'Stå ved siden av et tårn som sitter fast, så løsner det mye fortere.') });
  const stars = benchStars(profile), free = Object.values(PERKS).filter((p) => p && canBuyPerk(p.id, profile.perks, stars)); if (free.length) { const spare = stars - perksCost(profile.perks); add(spare > 2 ? 8.5 : 5, { text: fill(l('There is something for you at the workbench: {n} to spend.', 'Det ligger noe til deg på arbeidsbenken: {n} å bruke.'), { n: spare === 1 ? l('one star', 'én stjerne') : l(`${spare} stars`, `${spare} stjerner`) }) }); }
  if (share < 0.45 && s.mode === 'campaign' && s.difficulty !== 'calm') add(4, { text: s.difficulty === 'infestation' ? l('Proper is the same evening with fewer guests. No shame in it.', 'Ordentlig er samme kveld med færre gjester. Ingen skam i det.') : l('Calm is the same evening with fewer guests. It still counts.', 'Rolig er samme kveld med færre gjester. Den teller likevel.') });
  const only = s.heroes.length === 1 ? s.heroes[0].hero : '', other = kind && FIGURE[kind]; if (other && only && other[0].includes(only)) add(5.8, { hero: other[1], text: other[2] });
  if (!habits.length) add(1, { text: l('Build where the road bends. A tower there sees the same pests twice.', 'Bygg der veien svinger. Et tårn der ser de samme skadedyrene to ganger.') });
  // of those that matter about as much, not the same one every evening
  habits.sort((a, b) => b[0] - a[0]); const near = habits.filter(([w]) => w > habits[0][0] - 1.2), first = near[Math.abs(s.seed) % near.length]; for (const h of [first, ...habits.filter((x) => x !== first)]) if (out.length < 3) out.push(h[1]); return out;
}
