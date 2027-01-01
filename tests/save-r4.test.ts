/**
 * The way a save takes into round four (docs/round4/growth.md 13): first the steps around the move, seen with a stand-in for it that does a little of everything,
 * then the move itself: the three saves of release 3.2, an old tab, every way in, and two hundred saves that somebody has damaged.
 */
import { setMaxListeners } from 'node:events';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, buyStep, buyTower, CABINET, ENEMIES, goalOf, handNow, HEROES, isPinned, masteryLevel, opens, PERKS, risenNote, setHand, starsLeft, totalStars, TOWERS, towerOpen, towerPrice, unlockedHeroes, unlockedTowers } from '@/content';
import { Rng } from '@/core/rng';
import { HERO_IDS, TOWER_IDS, type EnemyId } from '@/sim/types';
import fresh from './golden/saves/fresh.json'; import full from './golden/saves/full.json'; import middling from './golden/saves/middling.json';

const KEY = 'vitrine.save.v1', R3 = KEY + '.r3', R4 = KEY + '.r4'; const win = new EventTarget(), box = new Map<string, string>(); setMaxListeners(0, win);
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } }); vi.stubGlobal('addEventListener', win.addEventListener.bind(win));
/** the stand-in for the move: 100 stardust for every island, and a card that says so */
const move = vi.hoisted(() => ({ on: true, was: [] as number[], keys: [] as number[] }));
vi.mock('@/content/progress', async (original) => {
  const o = await original<typeof import('@/content/progress')>(); type P = ReturnType<typeof o.emptyProfile>;
  return { ...o, emptyProfile: () => (move.on ? { ...o.emptyProfile(), gen: 0, dust: 0 } : o.emptyProfile()),
    migrateProfile: (x: P & { dust: number }, was = 0) => { if (!move.on) return o.migrateProfile(x as never, was); move.was.push(was); const n = was >= 4 ? 0 : Object.keys(x.levels).length; return { profile: { ...x, gen: 4, dust: x.dust + 100 * n }, refunded: [], notes: n ? ['note:moved'] : [], moved: n > 0 }; },
    mergeMax: (a: P, b: P) => (move.on ? { ...a, runs: Math.max(a.runs, b.runs), levels: { ...b.levels, ...a.levels } } : o.mergeMax(a, b)) };
});
vi.mock('@/ui/settings-save', () => ({ mendSettings: (s: unknown, was: number) => { move.keys.push(was); return s; } }));
const { Store, migrate } = await import('@/ui/store');
type Any = { gen: number; dust: number; runs: number; levels: Record<string, unknown> }; const P = (d: { profile: unknown }): Any => d.profile as Any; const at = (k: string): { profile: Any; seen: string[]; name: string } => JSON.parse(box.get(k)!);
const fire = (t: string, x: object = {}): void => { win.dispatchEvent(Object.assign(new Event(t), x)); };
const OLD = JSON.stringify(middling), ISLANDS = Object.keys(middling.profile.levels).length;

describe('the steps around the move', () => {
  beforeEach(() => { fire('pagehide'); box.clear(); Object.assign(move, { on: true, was: [], keys: [] }); vi.useFakeTimers(); });
  it('an old save is moved once, and the text of before is kept for good', () => {
    box.set(KEY, OLD); const a = new Store(); expect(P(a.data)).toMatchObject({ gen: 4, dust: 100 * ISLANDS }); expect(a.seen('note:moved')).toBe(true); expect(box.get(R3)).toBe(OLD);
    a.update((d) => { d.name = 'Bo'; }); a.flush(); const b = new Store(); expect(P(b.data).dust).toBe(100 * ISLANDS); expect(b.data).toEqual(a.data); expect(box.get(R3)).toBe(OLD);
  });
  it('closed before anything was written, it is moved again and comes out the same', () => { box.set(KEY, OLD); const a = new Store(), b = new Store(); expect(b.data).toEqual(a.data); expect(box.get(R3)).toBe(OLD); });
  it('nothing to bring along: nothing is kept', () => { new Store().flush(); box.set(KEY, JSON.stringify(fresh)); new Store(); expect(box.has(R3)).toBe(false); });
  it('what the text said about its age counts, not what was filled in', () => { box.set(KEY, OLD); new Store(); expect([move.was, move.keys]).toEqual([[0], [0]]); migrate({ settings: { bindsV: 2 }, profile: { gen: 4 } }); expect([move.was[1], move.keys[1]]).toEqual([4, 2]); });
  it('every save is written twice', () => { const a = new Store(); a.update((d) => { d.name = 'Ada'; }); a.flush(); expect(box.get(R4)).toBe(box.get(KEY)); expect(at(R4).name).toBe('Ada'); });
  /** the game of before is still open somewhere and writes what it knows */
  const oldTab = (): string => JSON.stringify({ ...middling, name: 'Old', profile: { ...middling.profile, runs: 99, levels: { ...middling.profile.levels, raincity: { stars: { proper: 1 }, endlessWave: 0, endlessScore: 0, best: 5 } } }, seen: [...middling.seen, 'enemy:mouse', 'note:bench'], swarm: { ...middling.swarm, gold: 1, earned: 9999, last: { ...middling.swarm.last, night: 7 } } });
  const healed = (s: InstanceType<typeof Store>): void => { expect(s.data.name).toBe('Bo'); expect(P(s.data)).toMatchObject({ gen: 4, dust: 100 * ISLANDS, runs: 99 }); expect(P(s.data).levels).toHaveProperty('raincity'); expect(s.data.swarm).toMatchObject({ gold: middling.swarm.gold, earned: 9999, last: middling.swarm.last }); expect(s.seen('enemy:mouse')).toBe(true); expect(s.seen('note:bench')).toBe(false); expect(at(KEY)).toEqual(s.data); expect(box.get(R4)).toBe(box.get(KEY)); };
  const moved = (): InstanceType<typeof Store> => { box.set(KEY, OLD); const s = new Store(); s.update((d) => { d.name = 'Bo'; }); s.flush(); return s; };
  it('an old tab that wrote over us: ours stands, what was won there is added, nothing is paid twice', () => { moved(); box.set(KEY, oldTab()); move.was = []; healed(new Store()); expect(move.was, 'the old tab was moved a second time').toEqual([4, 4]); healed(new Store()); expect(box.get(R3)).toBe(OLD); });
  it('the same while we are open', () => { const s = moved(), t = oldTab(); box.set(KEY, t); fire('storage', { key: KEY, newValue: t }); healed(s); });
  it('an export from before is moved, whatever the other key says', () => {
    box.set(KEY, OLD); const a = new Store(), text = a.exportOld()!; expect(text).toMatch(/^VITRINE1\./); a.update((d) => { d.name = 'Bo'; P(d).dust = 5000; }); a.flush(); expect(a.import(text)).toBe(true); expect(a.data.name).toBe(middling.name); expect(P(a.data).dust).toBe(100 * ISLANDS); expect(P(at(R4)).dust).toBe(100 * ISLANDS);
    const other = new Store(); other.update((d) => { d.name = 'Else'; P(d).gen = 0; }); expect(other.import(other.export())).toBe(true); expect(P(other.data).dust).toBe(200 * ISLANDS); expect(box.get(R3), 'the first one is the one that is kept').toBe(OLD);
  });
  it('starting over is the same as never having played', () => { const a = new Store(), b = new Store(); a.update((d) => { d.name = 'Ada'; P(d).dust = 9; }); a.reset(); expect({ ...a.data, settings: 0 }).toEqual({ ...b.data, settings: 0 }); });
});

describe('the three saves of release 3.2', () => {
  beforeEach(() => { move.on = false; });
  const saves = { fresh, middling, full };
  it('are what growth.md 13.3 says they are', () => {
    const sum = (d: { profile: unknown }): [number, number] => { const p = d.profile as Parameters<typeof totalStars>[0]; return [totalStars(p), (Object.keys(ENEMIES) as EnemyId[]).filter((e) => isPinned(p, e)).length]; };
    expect(sum(fresh)).toEqual([0, 0]); expect(sum(middling)).toEqual([12, 7]); expect(sum(full)).toEqual([108, 19]); expect(fresh.profile.runs).toBe(0);
    expect(middling.profile).toMatchObject({ perks: ['yew1', 'purse1', 'soles', 'receipts'], heroWins: { linnea: 9, saga: 4, tinn: 1 } }); expect(middling.profile.achievements).toHaveLength(11); expect(middling.profile.levels.oasis.far).toBeCloseTo(2 / 3);
    expect(full.profile.heroWins).toEqual({ linnea: 40, saga: 25, rune: 22, tinn: 20, flint: 18, naal: 30 }); expect(full.profile.achievements).toHaveLength(31); expect(Object.keys(full.profile.levels)).toEqual(CABINET); for (const id of full.profile.achievements) expect(ACHIEVEMENTS.map((a) => a.id)).toContain(id);
  });
  it('lose nothing that was won, and come out the same the second time', () => {
    for (const [name, d] of Object.entries(saves)) {
      const was = structuredClone(d) as unknown as { profile: Record<string, unknown>; swarm: Record<string, unknown>; seen: string[]; settings: object; name: string; hero: string }, m = migrate(d), { levels, kills, wins, time, coins, built, wavesCleared, earlyCalls, freed, oil, daily, heroWins, achievements } = was.profile;
      expect(m, name).toMatchObject({ name: was.name, hero: was.hero, settings: was.settings, profile: { levels, kills, wins, time, coins, built, wavesCleared, earlyCalls, freed, oil, daily, heroWins, achievements } });
      const { gold, earned, nights, done } = was.swarm; expect(m.swarm, name).toMatchObject({ gold, earned, nights, done }); expect(m.seen, name).toEqual(expect.arrayContaining(was.seen)); expect(d, 'the text itself was touched').toEqual(was);
      expect(migrate(JSON.parse(JSON.stringify(m))), name).toEqual(m);
    }
  });
  /** everything there is to have counts as built: the numbers are those of the whole round */
  beforeAll(() => { for (const t of TOWER_IDS) delete TOWERS[t].soon; for (const h of HERO_IDS) delete HEROES[h].soon; });
  const TEN = ['watch', 'thimble', 'pins', 'globe', 'toybox', 'lavender', 'moneybox', 'lens', 'leyden', 'musicbox'];
  it('fresh: no card, no stardust, four towers and three Wardens', () => { const m = migrate(fresh), p = m.profile; expect([p.gen, p.dust, p.dustAll, p.runs]).toEqual([4, 0, 0, 0]); expect(m.seen).toEqual(fresh.seen); expect(risenNote(m.seen)).toBeNull(); expect(unlockedTowers(p)).toEqual(TEN.slice(0, 4)); expect(unlockedHeroes(p)).toEqual(['linnea', 'saga', 'rune']); expect(migrate(null).profile).toEqual(p); expect(Object.values(opens(p)).some(Boolean)).toBe(false); });
  it('middling: 1050 stardust, thirteen stars to place, all ten towers', () => {
    const m = migrate(middling), p = m.profile; expect([p.dust, p.dustAll]).toEqual([1050, 1050]); expect([...unlockedTowers(p)].sort()).toEqual([...TEN].sort()); expect(p.perks).toEqual([]); expect(starsLeft(p)).toBe(13); expect(TOWER_IDS.every((t) => towerOpen(p, t))).toBe(true);
    expect(p.heroXp).toEqual({ linnea: 1260, saga: 560, tinn: 140 }); expect(['linnea', 'saga', 'tinn'].map((h) => masteryLevel(p.heroXp[h as 'saga']!))).toEqual([7, 4, 2]); expect(unlockedHeroes(p)).toEqual(expect.arrayContaining(['linnea', 'saga', 'rune', 'tinn', 'flint', 'tora'])); expect(unlockedHeroes(p)).not.toContain('naal'); expect(unlockedHeroes(p)).not.toContain('embla'); expect(p.bought).toEqual(['tinn', 'flint']);
    expect(p.hands).toHaveLength(8); expect(handNow(p).slice(0, 4)).toEqual(TEN.slice(0, 4)); expect(goalOf(p)).toBe('t:falcon'); expect(opens(p)).toEqual({ armoury: true, feats: true, sky: true, daily: true, hand: true, weekly: false }); expect(risenNote(m.seen)).toMatchObject({ stars: 13, dust: 1050 }); expect(p.levels.oasis!.far).toBeCloseTo(2 / 3); expect(p.mastery).toEqual({ watch: 1 });
  });
  it('full: 4060 stardust, 108 stars to place, every page', () => {
    const m = migrate(full), p = m.profile; expect([p.dust, p.dustAll]).toEqual([4060, 4060]); expect([...unlockedTowers(p)].sort()).toEqual([...TEN].sort()); expect(starsLeft(p)).toBe(108); expect(p.perks).toEqual([]); for (const h of ['linnea', 'saga', 'rune', 'tinn', 'flint', 'naal'] as const) expect(p.heroXp[h], h).toBe(1400); expect(unlockedHeroes(p)).toEqual(expect.arrayContaining(['tinn', 'flint', 'naal', 'tora'])); expect(Object.values(opens(p)).every(Boolean)).toBe(true); expect(risenNote(m.seen)).toMatchObject({ stars: 108, dust: 4060 });
    let q = p; for (const t of TOWER_IDS) q = buyTower(q, t) ?? q; expect(unlockedTowers(q)).toHaveLength(24); expect(q.dust, 'all fourteen of them, and 1900 left for Embla and for steps').toBe(4060 - 2160); });
  it('the other game is not touched: byte for byte', () => { const text = (x: unknown): string => JSON.stringify(x); for (const d of [fresh, middling, full]) { const a = migrate({ ...structuredClone(d), profile: {} }).swarm, b = migrate(d).swarm; expect(text(b)).toBe(text(a)); expect(text(migrate(migrate(d)).swarm)).toBe(text(b)); } });
});

describe('the move itself, in every way in', () => {
  beforeEach(() => { fire('pagehide'); box.clear(); move.on = false; vi.useFakeTimers(); });
  type Save = InstanceType<typeof Store>['data']; const json = (x: unknown): string => JSON.stringify(x), dust = (s: InstanceType<typeof Store>): [number, number] => [s.profile.dust, s.profile.dustAll];
  it('the moved save, closed and opened ten times, is the same save', () => { box.set(KEY, OLD); const first = new Store().data; for (let i = 0; i < 10; i++) { const s = new Store(); s.update((d) => { d.lastGame = 'guard'; }); s.flush(); expect(s.data).toEqual(first); } expect(box.get(R3)).toBe(OLD); });
  it('an old tab wrote over us, with one island more: nothing bought is lost, and the island is paid once', () => {
    box.set(KEY, OLD); const s = new Store(); let p = buyTower(s.profile, 'falcon')!; p = buyStep(p, 'globe')!; p = setHand(p, ['falcon', 'watch', 'globe'])!; s.setProfile(p); const left = p.dust; expect(p.perks).toEqual([]);
    const old = structuredClone(middling) as unknown as Save & { profile: { levels: Record<string, unknown>; kills: Record<string, number>; runs: number; achievements: string[] } }; old.profile.levels.oasis = { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 12000 }; old.profile.runs += 1; old.profile.achievements.push('closecall'); const text = json(old);
    const check = (x: InstanceType<typeof Store>): void => { const q = x.profile; expect(q.dust).toBe(left + 90 + ACHIEVEMENTS.find((a) => a.id === 'closecall')!.dust); expect(q.learned).toContain('falcon'); expect(q.mastery.globe).toBe(1); expect(handNow(q)).toEqual(['falcon', 'watch', 'globe']); expect(q.levels.oasis).toMatchObject({ stars: { proper: 2 }, best: 12000 }); expect(q.perks).toEqual([]); expect(q.runs).toBe(middling.profile.runs + 1); expect(q.achievements).toContain('closecall'); };
    box.set(KEY, text); check(new Store()); check(new Store()); box.set(KEY, text); check(new Store()); box.set(KEY, text); fire('storage', { key: KEY, newValue: text }); check(s);
  });
  it('a new island in the old tab opens what it opened there', () => { const one = structuredClone(middling) as unknown as { profile: { levels: Record<string, unknown>; achievements: string[] } }; one.profile.levels = { cove: middling.profile.levels.cove }; box.set(KEY, json(one)); const s = new Store(); s.update(() => undefined); s.flush(); expect(unlockedTowers(s.profile)).not.toContain('leyden'); box.set(KEY, OLD); const t = new Store(); expect([...unlockedTowers(t.profile)].sort()).toEqual([...TOWER_OLD].sort()); expect(unlockedHeroes(t.profile)).toEqual(expect.arrayContaining(['tinn', 'flint'])); });
  it('… but only what was won in that tab: what the new game had won before has to be learned like anywhere else', () => {
    const a = new Store(), level = { stars: { proper: 3 }, endlessWave: 0, endlessScore: 0, best: 1 }; a.setProfile({ ...a.profile, runs: 12, levels: Object.fromEntries(CABINET.slice(0, 2).map((id) => [id, level])) }); const tab = (ids: readonly string[], stars: object = level.stars): string => json({ v: 1, name: '', hero: 'linnea', seen: [], profile: { levels: Object.fromEntries(ids.map((id) => [id, { ...level, stars }])), kills: {}, perks: [], achievements: [], runs: 13, wins: 7 } });
    const after = (text: string): Save['profile'] => { box.set(KEY, text); return new Store().profile; }; let p = after(tab(CABINET.slice(0, 2))); expect([p.learned, p.bought, p.dust]).toEqual([[], [], 0]); p = after(tab(CABINET.slice(0, 2), { calm: 1 })); expect(p.learned, 'saved there on Calm and here on Proper is one island').toEqual([]);
    p = after(tab(CABINET.slice(0, 3))); expect(p.learned, 'the third island').toEqual(['moneybox']); expect(p.bought, 'six stars had been there; Flint came with the tenth').toEqual([]); p = after(tab(CABINET.slice(0, 4))); expect(p.learned).toEqual(['moneybox', 'lens']); expect(p.bought).toEqual(['flint']);
  });
  const TOWER_OLD = ['watch', 'thimble', 'pins', 'globe', 'toybox', 'lavender', 'moneybox', 'lens', 'leyden', 'musicbox'];
  it('an export from before, brought in on top of anything, pays like the table and only for itself', () => {
    box.set(KEY, OLD); const a = new Store(), old = a.exportOld()!; a.setProfile(buyTower(a.profile, 'falcon')!); expect(a.import(old)).toBe(true); expect(dust(a)).toEqual([1050, 1050]); expect(a.profile.learned).not.toContain('falcon'); expect(a.import(old)).toBe(true); expect(dust(a)).toEqual([1050, 1050]); expect(new Store().data).toEqual(a.data);
    const b = new Store(); b.reset(); expect(b.import(pack(json(full)))).toBe(true); expect(dust(b)).toEqual([4060, 4060]);
  });
  it('an export of ours comes in as it went out', () => { box.set(KEY, OLD); const a = new Store(); a.setProfile(buyTower(a.profile, 'titan')!); const text = a.export(), was = json(a.data); a.reset(); expect(a.profile.dust).toBe(0); expect(a.import(text)).toBe(true); expect(JSON.parse(json(a.data))).toEqual(JSON.parse(was)); expect(a.profile.dust).toBe(1050 - towerPrice('titan')); });
  it('a text with a hole in it changes nothing', () => { box.set(KEY, OLD); const a = new Store(), text = a.export(), was = json(a.data); for (const bad of ['', 'VITRINE1', 'VITRINE1.', text.slice(0, -2), text.slice(0, 400), text.replace('VITRINE1', 'VITRINE2'), text.replace(/^(.{200})./, '$1_'), pack('null'), pack('[]'), pack('{"profile":7}'), 'hello']) expect(a.import(bad), bad.slice(0, 30)).toBe(false); expect(json(a.data)).toBe(was); });
  it('starting over leaves the text from before where it is, and no stardust', () => { box.set(KEY, OLD); const a = new Store(); a.reset(); expect(dust(a)).toEqual([0, 0]); expect(a.profile.levels).toEqual({}); expect(box.get(R3)).toBe(OLD); expect(new Store().data).toEqual(a.data); expect(a.import(a.exportOld()!)).toBe(true); expect(dust(a)).toEqual([1050, 1050]); });
  it('a profile that has been through the move, and then lost its age, is not robbed of what it bought', () => { const m = migrate(full), p = buyStep(buyTower(m.profile, 'hex')!, 'hex')!, { gen: _, ...without } = p, q = migrate({ ...m, profile: without }).profile; expect(q.learned).toEqual(expect.arrayContaining(['hex'])); expect(q.mastery.hex).toBe(1); expect(q.dust).toBeGreaterThanOrEqual(p.dust); });
  it('two hundred damaged ones: no exception, no number that is none, no name that does not exist, and the second time changes nothing', () => {
    const r = new Rng(777), JUNK: unknown[] = [null, '1e999', -5, 1e300, 2.5, 'x', '', '__proto__', 'constructor', true, [], {}, [null, 3, 'watch', 'watch'], { watch: 'many', toString: 4, globe: -1 }, [[['deep']]], { a: { b: 1 } }];
    /** one place anywhere in the tree */ const spoil = (o: unknown, depth = 0): void => { if (!o || typeof o !== 'object') return; const keys = Object.keys(o), q = o as Record<string, unknown>; if (!keys.length) { if (r.chance(0.5)) q[r.pick(['watch', 'cove', 'linnea', 'x', '0'])] = r.pick(JUNK); return; } const k = r.pick(keys); if (depth > 3 || r.chance(0.3) || !q[k] || typeof q[k] !== 'object') { if (r.chance(0.25)) delete q[k]; else q[k] = structuredClone(r.pick(JUNK)); } else spoil(q[k], depth + 1); };
    const newer = (): unknown => { const m = migrate(full); let p = m.profile; for (const t of TOWER_IDS) p = buyTower(p, t) ?? p; p = buyStep(p, 'falcon') ?? p; return { ...m, profile: { ...p, ways: { falcon: 2 }, talents: { linnea: ['dash12a'] }, outfit: { saga: 1 }, goal: 'm:hex', felled: { watch: 40 }, lastForm: { saga: [1, 2, 0, 1] }, borrowed: ['tora'], tasted: ['lens'], woken: ['watch'] } }; };
    const sound = (x: unknown, at: string): void => { if (typeof x === 'number') expect(Number.isFinite(x), at).toBe(true); else if (x && typeof x === 'object') for (const k in x) sound((x as Record<string, unknown>)[k], `${at}.${k}`); };
    for (let i = 0; i < 200; i++) {
      const d = structuredClone([middling, full, newer(), fresh][i % 4]) as { profile: Record<string, unknown> }; for (let k = r.int(1, 12); k > 0; k--) spoil(r.chance(0.6) ? d.profile : d); const text = json(d).replaceAll('"1e999"', '1e999'), why = `${i}: ${text.slice(0, 200)}`; const m = migrate(JSON.parse(text)), p = m.profile; sound(m, String(i));
      expect(p.gen, why).toBe(4); expect(p.dustAll, why).toBeGreaterThanOrEqual(p.dust); expect(Number.isInteger(p.dust) && p.dust >= 0, why).toBe(true); for (const t of [...p.learned, ...p.hands, ...p.woken, ...p.tasted, ...Object.keys(p.mastery), ...Object.keys(p.ways), ...Object.keys(p.felled)]) expect(TOWER_IDS, why).toContain(t); for (const h of [...p.bought, ...p.borrowed, ...Object.keys(p.heroXp), ...Object.keys(p.outfit), ...Object.keys(p.talents), ...Object.keys(p.lastForm)]) expect(HERO_IDS, why).toContain(h); expect(starsLeft(p), why).toBeGreaterThanOrEqual(0); expect(new Set(p.learned).size).toBe(p.learned.length); expect(p.hands.length).toBeLessThanOrEqual(9); for (const v of Object.values(p.mastery)) expect(v! >= 0 && v! <= 5).toBe(true);
      expect(unlockedTowers(p).length, why).toBeGreaterThanOrEqual(4); expect(handNow(p).length, why).toBeGreaterThan(0); opens(p); goalOf(p); const again = json(migrate(JSON.parse(json(m)))); expect(JSON.parse(again), why).toEqual(JSON.parse(json(m)));
      fire('pagehide'); box.clear(); box.set(KEY, text); const s = new Store(); s.update(() => undefined); s.flush(); expect(new Store().data.profile, why).toEqual(s.profile);
    }
  });
  it('one thing that is damaged costs that thing, and nothing beside it', () => { for (const k of Object.keys(full.profile) as (keyof typeof full.profile)[]) { const d = structuredClone(full) as unknown as { profile: Record<string, unknown> }; d.profile[k] = 'broken'; const p = migrate(d).profile as unknown as Record<string, unknown>, w = migrate(full).profile as unknown as Record<string, unknown>; for (const o of ['levels', 'kills', 'heroWins', 'achievements', 'daily', 'wins', 'time', 'coins']) if (o !== k) expect(p[o], `${k} → ${o}`).toEqual(w[o]); } });
});
/** the export, by hand: what the page of settings of release 3.2 wrote */
function pack(j: string): string { let h = 2166136261; for (let i = 0; i < j.length; i++) { h ^= j.charCodeAt(i); h = Math.imul(h, 16777619); } return `VITRINE1.${btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/=+$/, '')}.${(h >>> 0).toString(36)}`; }
