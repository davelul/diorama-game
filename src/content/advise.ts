/** After a defeat: what broke through, and what could answer it (docs/round4/monsters.md 11). Belongs to the rules; the report page prints the lines as they come. */
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { BRANCH_LEVEL, type ElementId, type EnemyId, type GameState, type HeroId, type TowerId } from '@/sim/types';
import { ENEMIES, isFlyer, type KinId } from './enemies';
import { ABILITIES, HEROES } from './heroes';
import { benchStars, heroOpen, towerOpen, unlockedTowers, type Profile } from './progress';
import { fill, l } from './text';
import { elementOf, priceOf, reachesAir, sameKind, TOWERS, towersBuilt } from './towers';
import { canBuyPerk, PERKS, perksCost } from './workbench';

/** `tower`, `enemy` or `hero`: the picture beside the line. `plot`: an index into `def.plots`. */
export interface Advice { text: L; tower?: TowerId; enemy?: EnemyId; hero?: HeroId; plot?: number }

/** Eight ways to get past a row of towers. */
export type Trouble = 'air' | 'shell' | 'crowd' | 'under' | 'jam' | 'big' | 'front' | 'hidden';
const TROUBLE: Record<EnemyId, Trouble> = {
  silverfish: 'crowd', beetle: 'crowd', dustbunny: 'crowd', dustling: 'crowd', ant: 'crowd', earwig: 'crowd', spiderling: 'crowd', sapper: 'crowd',
  moth: 'air', bats: 'air', hornet: 'air', balloon: 'air', wyvern: 'air', hawkmoth: 'air', pillbug: 'shell', larva: 'shell', stag: 'shell', woodworm: 'under', weevil: 'jam',
  mold: 'big', spider: 'big', centipede: 'big', mouse: 'big', dragon: 'big', knight: 'front', shade: 'hidden',
};
export const troubleOf = (e: EnemyId): Trouble => TROUBLE[e] ?? 'crowd';
/** What there is to know about somebody who has no sentence of their own yet. */
const HOW: Record<Trouble, L> = {
  air: l('They never set foot on the road.', 'De er aldri innom veien.'),
  shell: l('Small hits bounce off a shell.', 'Små treff preller av på et skall.'),
  crowd: l('One shot at a time is slow work.', 'Ett skudd om gangen tar sin tid.'),
  under: l('They are only there half the time.', 'De er bare til stede halve tiden.'),
  jam: l('They stop the towers first.', 'De stanser tårnene først.'),
  big: l('Pinpricks do not impress it.', 'Nålestikk gjør ikke inntrykk.'),
  front: l('From the front there is only a door.', 'Forfra er det bare ei dør.'),
  hidden: l('The towers never saw them.', 'Tårnene så dem aldri.'),
};
/** What to do about each of them. True of the rules in sim/enemies.ts, sim/monsters and sim/bosses.ts, so change them together. */
const OWN: Partial<Record<EnemyId, L>> = {
  silverfish: l('Fast and many: slow them down, or hit them all at once.', 'Raske og mange: brems dem, eller ta alle på én gang.'),
  beetle: l('There is nothing wrong with them except the number.', 'Det er ikke noe galt med dem, bortsett fra antallet.'),
  dustbunny: l('Each one is three more. Have something behind the first tower.', 'Hver av dem er tre til. Ha noe bak det første tårnet.'),
  dustling: l('The small ones got past what stopped the large.', 'De små slapp forbi det som stanset de store.'),
  moth: l('They fly over everything you have built on the road.', 'De flyr over alt du har bygget på veien.'),
  pillbug: l('A wall stops them in the middle of a roll.', 'En mur stopper dem midt i rullingen.'),
  ant: l('They come in one line. Aim along it.', 'De kommer på én rekke. Sikt langs den.'),
  earwig: l('Quick, and after the purse as well.', 'Kjappe, og ute etter pungen også.'),
  larva: l('Break the barrel early, while there is road left.', 'Knus tønna tidlig, mens det er vei igjen.'),
  woodworm: l('Walls do not stop them. Hit them where they come up.', 'Murer stopper dem ikke. Slå til der de kommer opp.'),
  weevil: l('Stand beside a tower with tar on it, and it comes loose.', 'Stå ved et tårn med tjære på, så løsner det.'),
  mold: l('It mends everyone around it. Take it first.', 'Den lapper sammen alle rundt seg. Ta den først.'),
  hornet: l('It goes for the dearest tower. Be there first.', 'Den går for det dyreste tårnet. Kom den i forkjøpet.'),
  stag: l('Small hits do nothing. Save something heavy.', 'Små treff hjelper ikke. Spar noe tungt.'),
  spiderling: l('They never stop coming while she stands.', 'De slutter ikke å komme så lenge hun står.'),
  bats: l('One arrow for each is too few arrows. Use something that bursts.', 'Én pil til hver er for få piler. Bruk noe som sprenger.'),
  balloon: l('Shoot it down before it lets them out, and they land half beaten.', 'Skyt den ned før den slipper dem ut, så lander de halvt slått.'),
  wyvern: l('It comes down to eat soldiers. That is when it is soft.', 'Den kommer ned for å spise soldater. Da er den myk.'),
  knight: l('Walk round it, or build where the road turns its back to you.', 'Gå rundt den, eller bygg der veien snur ryggen til.'),
  shade: l('Walk beside it, and every tower can see it.', 'Gå ved siden av den, så ser alle tårnene den.'),
  sapper: l('Wait until it is among the others, and then shoot.', 'Vent til den er midt blant de andre, og skyt så.'),
  spider: l('Stay near the towers she spins in.', 'Hold deg nær tårnene hun spinner inn.'),
  centipede: l('It runs faster toward the end. Save something for that.', 'Den løper fortere mot slutten. Spar noe til da.'),
  mouse: l('Put a wall in the middle of his run.', 'Sett en mur midt i løpet hans.'),
  hawkmoth: l('Strike when she dives, just after the storm of feathers.', 'Slå til når hun stuper, rett etter fjærstormen.'),
  dragon: l('Strike after she has breathed. Then she sits quite still.', 'Slå til etter at hun har blåst. Da sitter hun helt stille.'),
};
/** What answers it, best first, and why. Only what is in the hand or in the Armoury is named, so every list ends with one that everybody has. */
const ANSWER: Record<Trouble, [TowerId, L][]> = {
  air: [
    ['falcon', l('wings are all it hunts.', 'vinger er det eneste den jakter på.')],
    ['mortar', l('one burst takes the whole flock.', 'ett smell tar hele flokken.')],
    ['wind', l('brings them down to where the others can reach.', 'tar dem ned dit de andre rekker.')],
    ['pixie', l('the lights find them by themselves.', 'lysene finner dem av seg selv.')],
    ['leyden', l('lightning does not ask who has feet.', 'lynet spør ikke hvem som har bein.')],
    ['lavender', l('smoke rises, and wings mind it.', 'røyk stiger, og vinger tåler den dårlig.')],
    ['roost', l('send one with wings after the others.', 'send en med vinger etter de andre.')],
    ['globe', l('cold wings are slow wings.', 'kalde vinger er trege vinger.')],
    ['lens', l('the beam follows them all the way.', 'strålen følger dem hele veien.')],
    ['watch', l('arrows reach what flies.', 'piler når det som flyr.')],
  ],
  shell: [
    ['titan', l('a fist does not ask about armour.', 'en neve spør ikke om panser.')],
    ['lavender', l('smoke goes straight through a shell.', 'røyk går rett gjennom et skall.')],
    ['lens', l('burns through anything that stays long enough.', 'brenner gjennom alt som blir lenge nok.')],
    ['hex', l('a toad has no armour.', 'en padde har ikke panser.')],
    ['thimble', l('one heavy stone beats ten light arrows.', 'én tung stein slår ti lette piler.')],
  ],
  crowd: [
    ['brazier', l('the whole row walks through the same fire.', 'hele rekka går gjennom den samme ilden.')],
    ['orrery', l('whoever passes is hit, and everybody passes.', 'den som går forbi, blir truffet, og alle går forbi.')],
    ['runes', l('the road does the work.', 'veien gjør jobben.')],
    ['leyden', l('the spark jumps from one to the next.', 'gnisten hopper fra den ene til den neste.')],
    ['toybox', l('somebody has to hold them back.', 'noen må holde dem igjen.')],
    ['globe', l('slow monsters stand under fire for longer.', 'trege monstre står lenger under ild.')],
    ['thimble', l('one stone can hit many.', 'én stein kan treffe mange.')],
  ],
  under: [
    ['toybox', l('the soldiers wait where they come up.', 'soldatene venter der de kommer opp.')],
    ['titan', l('the blow goes down into the ground as well.', 'slaget går ned i jorda også.')],
    ['globe', l('they come up slower, and later than they planned.', 'de kommer tregere opp, og senere enn de hadde tenkt.')],
    ['lavender', l('the smoke is still there when they come up.', 'røyken henger der ennå når de kommer opp.')],
    ['thimble', l('a stone is on its way down when they come up.', 'en stein er på vei ned når de kommer opp.')],
  ],
  jam: [
    ['lens', l('finishes them before they have aimed.', 'gjør dem ferdig før de har siktet.')],
    ['toybox', l('soldiers hold them where the others can reach.', 'soldatene holder dem der de andre rekker til.')],
    ['moonwell', l('what stands near it comes loose sooner.', 'det som står i nærheten, løsner fortere.')],
    ['thimble', l('reaches them where they stand and throw.', 'når dem der de står og kaster.')],
  ],
  big: [
    ['titan', l('makes an impression.', 'gjør inntrykk.')],
    ['hex', l('the curse goes to the largest first.', 'forbannelsen går til den største først.')],
    ['lens', l('the longer the beam holds, the hotter it gets.', 'jo lenger strålen holder, jo varmere blir den.')],
    ['roost', l('a dragon does not get tired of large things.', 'en drage går ikke lei av store ting.')],
    ['globe', l('gives everything else more time.', 'gir alt det andre bedre tid.')],
    ['musicbox', l('everybody nearby works faster.', 'alle i nærheten jobber fortere.')],
    ['thimble', l('a stone in the head is noticed by anyone.', 'en stein i hodet merker alle.')],
  ],
  front: [
    ['lavender', l('smoke goes round a door.', 'røyk går rundt ei dør.')],
    ['portal', l('sends them back, and then you see their backs.', 'sender dem tilbake, og da ser du ryggen.')],
    ['titan', l('the ground has no front.', 'bakken har ingen forside.')],
    ['runes', l('nobody holds a door under their feet.', 'ingen holder ei dør under føttene.')],
    ['pins', l('thorns bite from below.', 'torner biter nedenfra.')],
    ['thimble', l('a stone that lands behind the door does not knock.', 'en stein som lander bak døra, banker ikke på.')],
  ],
  hidden: [
    ['lens', l('light makes them visible.', 'lys gjør dem synlige.')],
    ['souls', l('no one hides from a lantern.', 'ingen gjemmer seg for ei lykt.')],
    ['brazier', l('fire hits whoever is there, seen or not.', 'ild treffer den som er der, sett eller ikke.')],
    ['titan', l('shakes the ground under all of them.', 'rister bakken under alle sammen.')],
    ['globe', l('the cold finds them in the dark.', 'kulda finner dem i mørket.')],
    ['thimble', l('a stone that hits the crowd hits them as well.', 'en stein som treffer flokken, treffer dem også.')],
  ],
};
/** The towers that answer a trouble, the best first. */
export const answers = (k: Trouble): TowerId[] => ANSWER[k].map(([t]) => t);
/** Alone on the island, another Warden is something new to try: who struggles with what, and who does not. Only one who is open. */
const FIGURE: Partial<Record<Trouble, [from: HeroId[], to: HeroId, L][]>> = {
  air: [[['saga', 'tora', 'naal'], 'ylva', l('Ylva jumps at what flies, and brings it down with her.', 'Ylva hopper på det som flyr, og tar det med seg ned.')], [['rune', 'flint'], 'tinn', l('Tinn can pull wings down to the ground. A thought for next time.', 'Tinn kan dra vinger ned på bakken. En tanke til neste gang.')]],
  shell: [[['linnea', 'flint', 'naal', 'saga'], 'rune', l('Ink runs in under armour. Rune has plenty.', 'Blekk renner inn under panser. Rune har nok av det.')]],
  crowd: [[['linnea'], 'saga', l('Saga sweeps a whole crowd at a time. A thought for next time.', 'Saga feier en hel flokk om gangen. En tanke til neste gang.')]],
  front: [[['linnea', 'tinn', 'flint'], 'ravn', l('Ravn starts behind them. Doors do not help.', 'Ravn begynner bak dem. Da hjelper det ikke med dør.')]],
};
/** Said two waves before a boss: what to have ready. True of the fights in sim/bosses.ts, so change them together. */
export const BOSS_TIP: Partial<Record<EnemyId, L>> = {
  spider: l('Ties up two towers at a time; stand by one and it is loose in a couple of seconds. Have something for all her children.', 'Spinner inn to tårn om gangen; stå ved et, så er det løst på et par sekunder. Ha noe klart til alle ungene.'),
  centipede: l('Runs faster the more it hurts. Save something that holds it back, or hits hard, for the end.', 'Løper fortere jo mer det gjør vondt. Spar noe som bremser eller slår hardt, til slutten.'),
  mouse: l('No armour, so every small shot counts. A wall in the middle of his run knocks him silly.', 'Ikke noe panser, så hvert lille skudd teller. En mur midt i løpet slår ham ør.'),
  hawkmoth: l('Never walks, and dives only now and then. Have towers that reach the air.', 'Går aldri, og stuper bare nå og da. Ha tårn som når opp i lufta.'),
  dragon: l('Flies half the time and sits on the road the other half. When she has breathed, she needs a moment. That moment is yours. Fire bites.', 'Flyr halve tiden og sitter på veien den andre halvparten. Når hun har blåst, trenger hun et øyeblikk. Det øyeblikket er ditt. Ild biter.'),
};
/** Which bosses come in this wave, each kind once (bosses by nature; not a pair of trolls). */
export const bossesIn = (r: LevelDef['roster'], waves: number, wave: number): EnemyId[] => { const b = wave === waves ? r.boss : wave === r.miniboss?.wave ? r.miniboss : null; return b ? [...new Set([b.enemy, ...(b.with ?? []).map((x) => x.enemy)])].filter((e) => ENEMIES[e].boss) : []; };
/** Bosses come one at a time and by name. */
const BIG: Partial<Record<EnemyId, L>> = { spider: l('The Spider Queen', 'Edderkoppdronninga'), centipede: l('The Lindworm', 'Lindormen'), mouse: l('The Troll King', 'Trollkongen'), hawkmoth: l('The Night Owl', 'Nattugla'), dragon: l('The Ash Dragon', 'Askedragen') };
/** What a whole family is afraid of: said when nobody had any of it along. Finished sentences, so that no grammar is made up here. */
const FEAR: Record<KinId, [ElementId, L]> = {
  goblin: ['fire', l('The goblins fear fire, and nobody brought any.', 'Goblinene er redde for ild, og ingen hadde med noe.')], stone: ['wild', l('The stone folk fear the wild, and nobody brought any.', 'Steinfolket er redd for villskap, og ingen hadde med noe.')],
  gloom: ['storm', l('The gloom fears thunder, and nobody brought any.', 'Mørket er redd for torden, og ingen hadde med noe.')], wing: ['frost', l('The wings fear frost, and nobody brought any.', 'Vingene er redde for frost, og ingen hadde med noe.')], slime: ['storm', l('The slimes fear thunder, and nobody brought any.', 'Slimet er redd for torden, og ingen hadde med noe.')],
};

/** How much road a site overlooks, roughly; the same measure the notes on balance use. */
export function plotViews(def: Pick<LevelDef, 'plots' | 'paths'>): number[] {
  return def.plots.map((p) => { if (p.kind !== 'std') return 0; let n = 0; for (const q of def.paths) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], ax = a[0], az = a[a.length - 1], bx = b[0], bz = b[b.length - 1], d = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(d)); for (let j = 0; j < k; j++) { const x = ax + ((bx - ax) * j) / k, z = az + ((bz - az) * j) / k; if ((x - p.x) ** 2 + (z - p.z) ** 2 < 81) n += d / k; } } return (n / def.paths.length) * (p.bonus ? 1.25 : 1); });
}

/** Does this site stand beyond the last real bend of the road it is nearest to? There a door that is carried in front shows its back. */
function pastBend(def: Pick<LevelDef, 'plots' | 'paths'>, plot: number): boolean {
  const o = def.plots[plot]; if (!o) return true; let best = Infinity, past = true;
  for (const p of def.paths) {
    // one point for each step of road; it bends where the way out of a point and the way into it, three steps each, are more than 45 degrees apart
    const q: [number, number][] = []; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], ax = a[0], az = a[a.length - 1], dx = b[0] - ax, dz = b[b.length - 1] - az, n = Math.max(1, Math.round(Math.hypot(dx, dz))); for (let j = 0; j < n; j++) q.push([ax + (dx * j) / n, az + (dz * j) / n]); }
    let bend = 0, at = 0, d0 = Infinity; q.forEach(([x, z], i) => { const d = Math.hypot(x - o.x, z - o.z); if (d < d0) { d0 = d; at = i; } const u = q[i - 3], v = q[i + 3]; if (u && v) { const ux = x - u[0], uz = z - u[1], vx = v[0] - x, vz = v[1] - z; if (ux * vx + uz * vz < 0.707 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) bend = i; } }); if (d0 < best) { best = d0; past = at >= bend; }
  }
  return past;
}

/** At most three, the most useful first: what broke through, which tower answers it, and one habit or site worth trying. `profile` already has this run in it. With `def`, sites can be pointed at. */
export function advise(s: GameState, profile: Profile, def?: Pick<LevelDef, 'plots' | 'paths' | 'mechs'>): Advice[] {
  if (s.phase === 'victory') return []; const out: Advice[] = []; const bites = Object.entries(s.stats.lampBy ?? {}) as [EnemyId, number][], total = bites.reduce((n, [, v]) => n + v, 0);
  // ---- what broke through
  const sum = new Map<Trouble, number>(); for (const [e, v] of bites) sum.set(troubleOf(e), (sum.get(troubleOf(e)) ?? 0) + v); const kind = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0]; const worst = bites.filter(([e]) => troubleOf(e) === kind).sort((a, b) => b[1] - a[1])[0];
  if (kind && worst) { const part = Math.round((100 * worst[1]) / total), name = BIG[worst[0]] ?? ENEMIES[worst[0]].plural, why = OWN[worst[0]] ?? HOW[kind]; out.push({ enemy: worst[0], text: fill(l(`{name} did {part} % of the damage to the Hearth. ${why.en}`, `{name} sto for {part} % av skaden på Stjerneilden. ${why.no}`), { name, part: String(part) }) }); }
  // ---- which tower answers it: first what was in the hand and never built, then what was left at home, then what stands on an open shelf in the Armoury
  const have = s.unlocked, mine = unlockedTowers(profile), home = mine.filter((t) => !have.includes(t)), shelf = towersBuilt().filter((t) => !have.includes(t) && !mine.includes(t) && towerOpen(profile, t)); const best = (t: TowerId): number => s.towers.reduce((n, q) => (q.type === t ? Math.max(n, q.level) : n), 0);
  if (s.mode === 'campaign' || s.mode === 'endless' || s.mode === 'daily') {
    const list = kind ? ANSWER[kind] : ANSWER.crowd; const pick = (ok: (t: TowerId) => boolean): [TowerId, L] | undefined => list.find(([t]) => ok(t)); const say = ([t, why]: [TowerId, L], en: string, no: string): void => { out.push({ tower: t, text: fill(l(en, no), { t: TOWERS[t].name, why: l(why.en[0].toUpperCase() + why.en.slice(1), why.no[0].toUpperCase() + why.no.slice(1)) }) }); };
    const unused = pick((t) => have.includes(t) && !best(t)), left = pick((t) => home.includes(t)), small = pick((t) => have.includes(t) && best(t) > 0 && best(t) < 3), sold = pick((t) => shelf.includes(t)), rank = (x: [TowerId, L] | undefined): number => (x ? list.indexOf(x) : 99);
    // a much better answer at home goes before a middling one in the hand
    if (left && rank(left) + 1 < rank(unused)) say(left, '{t} stayed at home this time. {why}', '{t} ble igjen hjemme denne gangen. {why}');
    else if (unused) say(unused, '{t} was never built this time. {why}', '{t} ble aldri bygget denne gangen. {why}');
    else if (small) say(small, '{t} never got past level 2. Give it the coins. {why}', '{t} kom aldri forbi nivå 2. Gi det myntene. {why}');
    else if (left) say(left, '{t} stayed at home this time. {why}', '{t} ble igjen hjemme denne gangen. {why}');
    else if (sold) say(sold, '{t} waits in the Armoury. {why}', '{t} venter i Våpenkammeret. {why}');
  }
  // ---- one habit
  const habits: [number, Advice][] = []; const add = (w: number, a: Advice): void => { habits.push([w, a]); }; const share = (s.wave - 1) / Math.max(1, s.waves), std = s.towers.filter((t) => TOWERS[t.type].plot === 'std'), cheapest = Math.min(...have.filter((t) => TOWERS[t].plot === 'std').map((t) => priceOf(s, -1, t, 1, '')), ...s.towers.filter((t) => t.level < 3).map((t) => priceOf(s, -1, t.type, (t.level + 1) as 2 | 3, '')));
  const winged = bites.reduce((n, [e, v]) => n + (isFlyer(e) ? v : 0), 0); if (s.towers.length && winged > total * 0.1 && !s.towers.some(reachesAir)) add(11, { text: l('Nothing you built could reach the air. One tower is enough to begin with.', 'Ingenting du bygget, nådde opp i lufta. Ett tårn holder til å begynne med.') });
  if (s.gold >= Math.max(90, cheapest * 1.5)) add(10, { text: fill(l('You had {n} coins left. They do nothing in the purse.', 'Du hadde {n} mynter igjen. De gjør ingenting i pungen.'), { n: String(Math.floor(s.gold)) }) });
  if (def) { const v = plotViews(def), taken = new Set(s.towers.map((t) => t.plot)), order = v.map((x, i) => [x, i]).filter(([x]) => x > 0).sort((a, b) => b[0] - a[0]); const free = order.find(([, i]) => !taken.has(i)), poor = std.filter((t) => free && v[t.plot] < free[0] * 0.7).length; if (free && poor && order.indexOf(free) < Math.max(3, order.length * 0.4)) add(8, { plot: free[1], text: l('One of the best sites stood empty: it sees more of the road than some you used.', 'En av de beste tomtene sto tom: den ser mer av veien enn flere du brukte.') });
    if (Math.round((s.stats.lampBy?.knight ?? 0) / ENEMIES.knight.lamp) >= 4 && std.length && !std.some((t) => pastBend(def, t.plot))) add(9, { enemy: 'knight', text: l('The Shield-Bearers never showed you their backs. Build further along.', 'Skjoldbærerne viste deg aldri ryggen. Bygg lenger framme.') });
    if (s.stats.mechs === 0 && s.wave > 3 && def.mechs.some((m) => m.kind === 'interact')) add(4.5, { text: l('The wonder was never used. Wait until the road is full, and then do.', 'Underverket ble aldri brukt. Vent til veien er full, og bruk det da.') }); }
  const crowd = [...new Set(std.map((t) => t.type))].map((t) => [t, sameKind(s, t)] as const).sort((a, b) => b[1] - a[1])[0]; if (crowd && crowd[1] >= 4 && crowd[1] > std.length * 0.6) add(7, { tower: crowd[0], text: fill(l('{n} of the same kind: each one more costs more. Another kind is cheaper, and sees other things.', '{n} av samme slag: hvert nytt blir dyrere. Et annet slag er billigere og ser andre ting.'), { n: String(crowd[1]) }) });
  // what a whole family is afraid of, and nobody had: said of the one that did the damage, and only if it is like the rest of its own
  const fear = worst ? FEAR[ENEMIES[worst[0]].kin] : null; if (worst && fear && worst[1] > 2 * ENEMIES[worst[0]].lamp && ENEMIES[worst[0]].weak === fear[0] && s.towers.length && !s.towers.some((t) => elementOf(t) === fear[0]) && !s.heroes.some((h) => HEROES[h.hero].element === fear[0] || HEROES[h.hero].abilities.some((a) => ABILITIES[a].element === fear[0]))) add(7.6, { enemy: worst[0], text: fear[1] });
  if (std.length >= 5 && s.wave > 6 && !std.some((t) => t.level >= BRANCH_LEVEL)) add(6.5, { text: l('Many small towers. One at level 4 does the work of several at level 1.', 'Mange små tårn. Ett på nivå 4 gjør jobben til flere på nivå 1.') });
  if (s.lamp.level === 0 && s.wave > 5) add(6, { text: l('The Hearth can be improved as well. Brighter light slows whoever comes close.', 'Stjerneilden kan også bli bedre. Sterkere lys bremser dem som kommer nær.') });
  if (s.stats.stolen >= 60) add(5.5, { enemy: 'earwig', text: fill(l('{n} coins left with a thief. Stop it on the way out, and they are yours again.', '{n} mynter forsvant med en tyv. Ta den på vei ut, så er de dine igjen.'), { n: String(Math.round(s.stats.stolen)) }) });
  if (kind === 'jam' && s.stats.freed < 2) add(6.2, { enemy: 'weevil', text: l('Stand beside a tower that is stuck, and it comes loose much sooner.', 'Stå ved siden av et tårn som sitter fast, så løsner det mye fortere.') });
  const stars = benchStars(profile), free = Object.values(PERKS).filter((p) => p && canBuyPerk(p.id, profile.perks, stars)); if (free.length) { const spare = stars - perksCost(profile.perks); add(spare > 2 ? 8.5 : 5, { text: fill(l('The Constellations have something for you: {n} to light.', 'Stjernebildene har noe til deg: {n} å tenne.'), { n: spare === 1 ? l('one star', 'én stjerne') : l(`${spare} stars`, `${spare} stjerner`) }) }); }
  if (share < 0.45 && s.mode === 'campaign' && s.difficulty !== 'calm') add(4, { text: s.difficulty === 'infestation' ? l('Proper is the same night with fewer of them. No shame in it.', 'Ordentlig er samme natt med færre av dem. Ingen skam i det.') : l('Calm is the same night with fewer of them. It still counts.', 'Rolig er samme natt med færre av dem. Den teller likevel.') });
  const only = s.heroes.length === 1 ? s.heroes[0].hero : '', other = kind && only ? FIGURE[kind]?.find(([from, to]) => from.includes(only) && heroOpen(profile, to)) : undefined; if (other) add(5.8, { hero: other[1], text: other[2] });
  if (!habits.length) add(1, { text: l('Build where the road bends. A tower there sees the same monsters twice.', 'Bygg der veien svinger. Et tårn der ser de samme monstrene to ganger.') });
  // of those that matter about as much, not the same one every time
  habits.sort((a, b) => b[0] - a[0]); const near = habits.filter(([w]) => w > habits[0][0] - 1.2), first = near[Math.abs(s.seed) % near.length]; for (const h of [first, ...habits.filter((x) => x !== first)]) if (out.length < 3) out.push(h[1]); return out;
}
