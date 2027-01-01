/** Which towers somebody takes along: the suggestion, the hand of the day, and the hand one has chosen (docs/round4/towers.md 3). Every tower counts as built here: the rules have to hold on the day the last one is. */
import { beforeAll, describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { bitsOf, checks, dailyHand, handSize, holds, rosterInfo, suggestHand, troublesOf, type RosterInfo } from '@/content/hand';
import { daySeat } from '@/content/mutators';
import { buyTower, CABINET, emptyProfile, handNow, lightStar, setHand, STARTERS, unlockedTowers, type Profile } from '@/content/progress';
import { CAMPAIGN } from '@/content/rosters';
import { elementOf, TOWERS } from '@/content/towers';
import { player } from '@/sim/setup';
import { TOWER_IDS, type EnemyId, type LevelId, type TowerId } from '@/sim/types';

beforeAll(() => { for (const t of TOWER_IDS) delete TOWERS[t].soon; });
const T = (s: string): TowerId[] => s.split(' ') as TowerId[];
/** the twelve islands of monsters.md 9.2, in their own words: kind, first wave, how many. Only until the game has them itself: from then on everything here is about those, and these twelve lines can go. */
const ISLES: Record<string, [waves: number, who: string, suits: string]> = {
  cove: [10, 'beetle 1 1 silverfish 2 1 dustbunny 3 .7 moth 4 .6 ant 6 .6 larva 7 .5 pillbug 8 .5', 'thimble orrery toybox'], mill: [11, 'beetle 1 .9 ant 2 .9 silverfish 3 .5 pillbug 4 .6 dustbunny 5 .6 sapper 7 .6 bats 8 .6', 'wind runes titan'],
  stave: [12, 'beetle 1 .9 silverfish 2 .6 woodworm 3 .7 knight 4 .6 moth 5 .7 mold 7 .5 bats 8 .4', 'hex toybox brazier'], aurora: [12, 'silverfish 1 .8 beetle 1 .8 shade 3 .7 moth 4 .7 earwig 5 .6 hornet 7 .5 larva 8 .5', 'souls roost musicbox'],
  garden: [12, 'moth 1 1 beetle 1 .7 dustbunny 3 .8 earwig 4 .6 mold 5 .5 bats 7 .6 wyvern 8 .35', 'moonwell pixie globe'], temple: [12, 'ant 1 1 bats 2 .6 weevil 3 .7 shade 4 .6 pillbug 5 .5 hornet 7 .6 knight 8 .5', 'portal thimble lavender'],
  oasis: [12, 'ant 1 1 pillbug 2 .7 woodworm 3 .8 balloon 4 .55 earwig 5 .5 sapper 7 .6 stag 8 .35', 'lens titan moneybox'], raincity: [12, 'silverfish 1 1 beetle 1 .6 bats 2 .6 weevil 3 .6 mold 4 .5 shade 5 .6 moth 7 .6 knight 8 .5', 'leyden pylon falcon'],
  forge: [12, 'beetle 1 1 pillbug 2 .9 sapper 3 .6 weevil 4 .6 bats 5 .6 hornet 7 .5 stag 8 .45', 'orrery hex runes'], aquarium: [12, 'dustbunny 1 .8 silverfish 1 .8 larva 2 .7 woodworm 3 .7 moth 4 .7 pillbug 5 .5 mold 7 .5 balloon 8 .5', 'souls toybox leyden'],
  clouds: [12, 'ant 1 .8 moth 1 1 bats 2 .7 dustbunny 3 .7 balloon 4 .5 silverfish 5 .6 hornet 7 .45 wyvern 8 .35 shade 9 .5', 'mortar pixie wind'],
  workshop: [14, 'beetle 1 .7 silverfish 1 .7 ant 2 .6 bats 3 .6 pillbug 3 .5 knight 4 .5 moth 4 .5 sapper 5 .5 dustbunny 5 .5 larva 6 .4 earwig 6 .5 weevil 8 .45 shade 8 .5 hornet 9 .45 mold 9 .4 balloon 10 .45 woodworm 10 .4 wyvern 11 .3 stag 11 .3', 'pylon titan musicbox'],
};
const MOVED = CAMPAIGN.forge.roster.boss.enemy === 'dragon';
const isle = (id: string): RosterInfo => { if (MOVED) return rosterInfo(id as LevelId)!; const [waves, who, suits] = ISLES[id], w = who.split(' '), intro: [EnemyId, number, number][] = []; for (let i = 0; i < w.length; i += 3) intro.push([w[i] as EnemyId, +w[i + 1], +w[i + 2]]); return { waves, intro, suits: T(suits) }; };
const FOUR = T('watch thimble pins globe'), EIGHT = [...FOUR, ...T('falcon brazier toybox lavender')], TWELVE = [...EIGHT, ...T('moneybox wind lens leyden')];
const air = (h: TowerId[]): number => h.filter((t) => TOWERS[t].air).length, helpers = (h: TowerId[]): number => h.filter((t) => ['moneybox', 'musicbox', 'moonwell', 'pylon'].includes(t)).length, kinds = (h: TowerId[]): number => new Set(h.map((t) => elementOf(t)).filter(Boolean)).size;

describe('the suggestion', () => {
  const ROWS: [string, TowerId[], string, string, { fresh?: string; mates?: TowerId[] }?][] = [
    ['with four there is nothing to choose', FOUR, 'cove', 'watch thimble pins globe'], ['nor with eight', EIGHT, 'mill', 'watch thimble pins globe falcon brazier toybox lavender'],
    ['twelve learned', TWELVE, 'stave', 'watch brazier thimble leyden falcon toybox lavender moneybox'], ['twelve learned', TWELVE, 'aurora', 'watch pins thimble brazier wind toybox globe moneybox'], ['twelve learned', TWELVE, 'clouds', 'watch pins lens leyden wind globe brazier moneybox'],
    ['all', TOWER_IDS, 'cove', 'watch pins wind leyden mortar toybox orrery thimble'], ['all', TOWER_IDS, 'mill', 'watch pins titan runes wind toybox roost moneybox'], ['all', TOWER_IDS, 'garden', 'watch pins thimble brazier pixie globe leyden moonwell'],
    ['all', TOWER_IDS, 'oasis', 'watch pins titan brazier mortar hex leyden moneybox'], ['all', TOWER_IDS, 'raincity', 'watch pins lens leyden falcon wind roost pylon'],
    ['all, and one never tried', TOWER_IDS, 'mill', 'watch pins souls runes wind toybox roost titan', { fresh: 'souls' }], ['all, and a friend has the same advice', TOWER_IDS, 'temple', 'watch portal thimble brazier mortar hex leyden roost', { mates: TOWER_IDS }],
  ];
  for (const [who, learned, on, hand, x] of ROWS) it(`${who}: ${on}`, () => { const mates = x?.mates ? suggestHand(TOWER_IDS, isle(on)) : []; expect(suggestHand(learned, isle(on), mates, x?.fresh ? T(x.fresh) : []).join(' ')).toBe(hand); });
  it('any set of towers, any island, with friends and something new: eight different ones that are learned, and sound', () => {
    const r = new Rng(41), ids = Object.keys(ISLES);
    for (let i = 0; i < 5000; i++) {
      const rest = r.shuffle(TOWER_IDS.filter((t) => !STARTERS.includes(t))).slice(0, r.int(0, 20)), learned = [...STARTERS, ...rest], on = ids[i % 12], mates = r.chance(0.3) ? r.shuffle([...TOWER_IDS]).slice(0, 8) : [], fresh = r.chance(0.3) && rest.length ? [rest[0]] : [], n = i % 9 ? 8 : 9;
      const h = suggestHand(learned, i % 7 ? isle(on) : null, mates, fresh, n), say = `${on}: ${learned.join(' ')} → ${h.join(' ')}`; expect(h.length, say).toBe(Math.min(n, learned.length)); expect(new Set(h).size, say).toBe(h.length); for (const t of h) expect(learned, say).toContain(t);
      if (learned.length <= n) continue; const can = learned.filter((t) => TOWERS[t].air).length; expect(air(h), say).toBeGreaterThanOrEqual(Math.min(3, can)); expect(h.some((t) => TOWERS[t].plot !== 'std'), say).toBe(true); expect(helpers(h), say).toBeLessThanOrEqual(Math.max(2, n - (learned.length - helpers(learned)))); expect(h.filter((t) => TOWERS[t].levels[0].cost <= 85).length, say).toBeGreaterThanOrEqual(3); expect(kinds(h), say).toBeGreaterThanOrEqual(Math.min(2, kinds(learned))); if (fresh.length) expect(h, say).toContain(fresh[0]);
    }
  });
  it('no hand is right everywhere: neighbours share at most five, and every tower is somebody’s answer', () => {
    const all = Object.keys(ISLES).map((id) => suggestHand(TOWER_IDS, isle(id))); for (let i = 1; i < all.length; i++) expect(all[i].filter((t) => all[i - 1].includes(t)).length, `${CABINET[i - 1]} and ${CABINET[i]}`).toBeLessThanOrEqual(5); expect(new Set(all.flat()).size).toBe(24);
  });
  it('knows every island there is, and says what comes', () => {
    for (const id of CABINET) { const x = rosterInfo(id)!; expect(x.suits, id).toHaveLength(3); expect(x.suits, id).toEqual(T(ISLES[id][2])); expect(x.waves, id).toBe(ISLES[id][0]); const t = troublesOf(x); expect(t.reduce((n, k) => n + k.part, 0), id).toBeCloseTo(1); expect(t[0].part).toBeGreaterThanOrEqual(t[1].part); }
    expect(rosterInfo('testbed' as LevelId)).toBeNull(); expect(troublesOf(isle('clouds'))[0]).toMatchObject({ kind: 'air', who: ['moth', 'bats', 'balloon', 'hornet', 'wyvern'] });
  });
});

describe('the hand of the day', () => {
  const day = (i: number): string => new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10);
  it('400 days: eight kinds, sound every time, and every tower has its day', () => {
    const seen = new Map<TowerId, number>(); for (let i = 0; i < 400; i++) { const h = dailyHand(day(i)), c = checks(h), say = `${day(i)}: ${h.join(' ')}`; expect(new Set(h).size, say).toBe(8); expect(h[0]).toBe('watch'); expect(c.air, say).toBeGreaterThanOrEqual(2); expect(c, say).toMatchObject({ react: true, road: true, hold: true }); expect(helpers(h), say).toBeLessThanOrEqual(2); for (const t of h) seen.set(t, (seen.get(t) ?? 0) + 1); }
    expect(seen.size).toBe(24); expect(Math.min(...seen.values())).toBeGreaterThan(30); expect(dailyHand(day(3))).toEqual(dailyHand(day(3))); expect(new Set(Array.from({ length: 30 }, (_, i) => dailyHand(day(i)).join())).size).toBeGreaterThan(25);
  });
  it('a seat on that day: the same player, the hand of the day, one step in everything and no ways', () => { const p = player({ name: 'Ada', hero: 'saga', hand: FOUR, craft: '5'.repeat(24), perks: ['bow1'] }), d = daySeat(p, day(9)); expect(d).toEqual({ ...p, hand: dailyHand(day(9)), craft: '1'.repeat(24) }); expect(p.hand).toEqual(FOUR); });
  it('still eight of them while some are not built', () => { const shut = TOWER_IDS.slice(10); for (const t of shut) TOWERS[t].soon = true; try { for (let i = 0; i < 60; i++) { const h = dailyHand(day(i)); expect(new Set(h).size).toBe(8); for (const t of h) expect(shut).not.toContain(t); } } finally { for (const t of shut) delete TOWERS[t].soon; } });
});

describe('the hand one has', () => {
  const learn = (p: Profile, s: string): Profile => T(s).reduce((q, t) => buyTower({ ...q, dust: 500 }, t)!, p), rich = (): Profile => ({ ...emptyProfile(), levels: Object.fromEntries(CABINET.slice(0, 5).map((id) => [id, { stars: { proper: 1 }, endlessWave: 0, endlessScore: 0, best: 0 }])) });
  it('is everything while there is room, and what is learned goes into it by itself', () => { let p = rich(); expect(handNow(p)).toEqual([...STARTERS]); p = learn(p, 'falcon titan'); expect(handNow(p)).toEqual([...STARTERS, 'falcon', 'titan']); p = learn(p, 'wind hex'); expect(p.hands).toHaveLength(8); p = learn(p, 'mortar'); expect(handNow(p)).toEqual([...STARTERS, 'falcon', 'titan', 'wind', 'hex']); expect(unlockedTowers(p)).toContain('mortar'); });
  it('is remembered in its order, and a choice that leaves room is left alone', () => { const p = learn(rich(), 'falcon titan wind hex mortar'), q = setHand(p, T('mortar watch wind'))!; expect(handNow(q)).toEqual(T('mortar watch wind')); const r = learn(q, 'souls'); expect(handNow(r)).toEqual(T('mortar watch wind souls')); });
  it('takes nothing unknown, nothing twice, and no more than it holds', () => {
    const p = learn(rich(), 'falcon titan wind hex mortar souls'); expect(setHand(p, T('watch lens'))).toBeNull(); expect(setHand(p, T('watch watch'))).toBeNull(); expect(setHand(p, [])).toBeNull(); const nine = T('watch thimble pins globe falcon titan wind hex mortar'); expect(setHand(p, nine)).toBeNull(); expect(setHand({ ...p, perks: ['hammer4'] }, nine)?.hands).toEqual(nine); expect(handNow({ ...p, hands: nine })).toHaveLength(8);
    expect([handSize([]), handSize(['hammer4'])]).toEqual([8, 9]); expect(lightStar(p, 'nothing')).toBeNull();
  });
  it('as bits', () => { const h = T('watch mortar hex'); for (const t of TOWER_IDS) expect(holds(bitsOf(h), t)).toBe(h.includes(t)); });
});
