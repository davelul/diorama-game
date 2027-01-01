/** The save: what comes out of storage may be damaged, old, written by hand, or changed by another tab. */
import { setMaxListeners } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const KEY = 'vitrine.save.v1'; const win = new EventTarget(); const box = new Map<string, string>(); let broken = false; setMaxListeners(0, win);
const guard = <T>(f: () => T): T => { if (broken) throw new Error('SecurityError'); return f(); };
vi.stubGlobal('localStorage', { getItem: (k: string) => guard(() => box.get(k) ?? null), setItem: (k: string, v: string) => guard(() => { box.set(k, v); }), removeItem: (k: string) => guard(() => { box.delete(k); }) });
vi.stubGlobal('addEventListener', win.addEventListener.bind(win));
const { Store, migrate, defaultSave } = await import('../src/ui/store'); const { PERKS } = await import('../src/content');
/** a save of today with nothing in it: a beginner's, straight from the shelf */ const blank = (): ReturnType<typeof defaultSave> => migrate(null);
/** stars that hang on no other, cheapest first */ const ROOTS = Object.keys(PERKS).filter((id) => { const d = PERKS[id] as { from?: string; requires?: string }; return !(d.from ?? d.requires); }).sort((a, b) => PERKS[a].cost - PERKS[b].cost);
const fire = (t: string, x: object = {}): void => { win.dispatchEvent(Object.assign(new Event(t), x)); };

describe('save', () => {
  beforeEach(() => { fire('pagehide'); box.clear(); broken = false; vi.useFakeTimers(); });
  it('a damaged save starts afresh, without blaming the browser, and the old text is kept', () => {
    box.set(KEY, '{"v":1,"name":"Ada","prof'); const s = new Store(); expect(s.persistent).toBe(true); expect(s.data).toEqual(blank()); expect(box.get(KEY + '.damaged')).toContain('Ada'); s.update((d) => { d.name = 'Bo'; }); s.flush(); expect(new Store().data.name).toBe('Bo');
  });
  it('works without storage', () => { broken = true; const s = new Store(); expect(s.persistent).toBe(false); s.update((d) => { d.name = 'Ada'; }); vi.runAllTimers(); expect(s.data.name).toBe('Ada'); });
  it('nothing in a save can name what does not exist', () => {
    const d = migrate({ v: 7, name: 'Ada', hero: 'constructor', color: 9, lastLevel: 'atlantis', lastDifficulty: 'impossible', seen: ['a', 4, 'a'], settings: { quality: 'cinema', calm: 'maybe', master: 12, uiScale: 40, shake: -1, binds: 'x' },
      profile: { gen: 4, perks: [ROOTS[0], 'gone', ROOTS[0], 3], learned: ['falcon', 'dragonfly', 'falcon', 7, 'watch'], mastery: { falcon: 9, globe: 2.7, titan: 'x' }, ways: { falcon: 3, globe: 2 }, hands: ['watch', 'hex', 'watch', 'falcon'], goal: 't:dragonfly', dust: -4, heroXp: { saga: 1e12 }, outfit: { saga: 7 }, bought: ['odin', 'naal'], achievements: null, kills: { ant: 'many', moth: 3 }, levels: { cove: { stars: { calm: 90, proper: 'x' } }, mill: 5 }, daily: { '2024-01-01': 7 } } });
    expect(d).toMatchObject({ v: 1, name: 'Ada', hero: 'linnea', color: 0, lastLevel: 'cove', lastDifficulty: 'proper', seen: ['a', 'note:bench'], settings: { quality: 'auto', calm: 'auto', master: 1, uiScale: 1.3, shake: 0, binds: {} }, profile: { perks: [ROOTS[0]], achievements: [], kills: { moth: 3 }, daily: { '2024-01-01': 7 }, mastery: { watch: 1, globe: 2 }, goal: '', dust: 0, heroXp: { saga: 1e7 }, bought: ['naal'] } });
    expect(d.profile.levels).toEqual({ cove: { stars: { calm: 3 }, endlessWave: 0, endlessScore: 0, best: 0 } });
  });
  it('the same goes for what is kept between the nights', () => {
    const w = migrate({ swarm: { gold: 'much', earned: 40, meta: { might: 3, hp: 'x' }, heroes: { linnea: { xp: 120, trait: 'b' }, saga: 7 }, nights: { meadow: 4 }, done: ['a', 2], weapons: null, last: { stage: 'moon', night: 99, hero: 'nobody', vows: ['x', 1] } } }).swarm;
    expect(w).toMatchObject({ v: 1, gold: 0, earned: 40, meta: { might: 3 }, heroes: { linnea: { xp: 120, trait: 0 } }, nights: { meadow: 4 }, done: [], weapons: [], last: { stage: 'meadow', night: 10, hero: 'linnea', vows: ['x'] } });
  });
  it('a full save passes through unchanged', () => { const d = blank(); d.hero = 'linnea'; d.color = 3; d.profile.perks = [ROOTS[0]]; Object.assign(d.profile, { dust: 40, dustAll: 900, learned: ['lens', 'toybox'], mastery: { watch: 3, lens: 1 }, ways: { watch: 2 }, hands: ['lens', 'watch'], goal: 'm:lens', felled: { lens: 7 }, lastForm: { linnea: [1, 2, 0, 0] } }); d.profile.levels = { cove: { stars: { calm: 3, proper: 2 }, endlessWave: 12, endlessScore: 400, best: 900 } }; d.seen = ['hint:move']; expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d); });
  it('stars that no longer add up go out, and that is said once', () => { const d = blank(); d.profile.perks = [ROOTS[0], 'glue']; d.profile.levels = { cove: { stars: { calm: 3, proper: 3 }, endlessWave: 0, endlessScore: 0, best: 0 } }; const m = migrate(JSON.parse(JSON.stringify(d))); expect([m.profile.perks, m.seen]).toEqual([[ROOTS[0]], ['note:bench']]); expect(migrate(m).seen).toEqual(['note:bench']); });
  it('an idle tab follows the one being played, and does not undo it when closed', () => {
    const idle = new Store(); let told = 0; idle.onChange(() => told++); const played = { ...defaultSave(), name: 'Ada' }; box.set(KEY, JSON.stringify(played)); fire('storage', { key: KEY, newValue: JSON.stringify(played) }); expect([idle.data.name, told]).toEqual(['Ada', 1]);
    box.set(KEY, JSON.stringify({ ...played, name: 'Bo' })); fire('pagehide'); expect(JSON.parse(box.get(KEY)!).name).toBe('Bo');
  });
  it('the main text is damaged or gone: its twin is whole, and is not written over by a beginner', () => {
    const a = new Store(); a.setProfile({ ...a.profile, dust: 3860, dustAll: 4060, learned: ['hex'] }); const text = box.get(KEY)!; for (const spoil of [() => box.set(KEY, text.slice(0, -40)), () => box.set(KEY, 'null'), () => box.delete(KEY)]) { box.set(KEY + '.r4', text); spoil(); const b = new Store(); expect([b.profile.dust, b.profile.dustAll, b.profile.learned]).toEqual([3860, 4060, ['hex']]); expect(box.get(KEY)).toBe(text); b.set('music', 0.2); b.flush(); expect(JSON.parse(box.get(KEY + '.r4')!).profile.dust).toBe(3860); b.set('music', a.settings.music); b.flush(); }
    box.set(KEY, text.slice(0, -40)); box.set(KEY + '.r4', text.slice(0, -40)); expect(new Store().data, 'both of them damaged').toEqual(blank()); box.set(KEY + '.r4', JSON.stringify({ v: 1, profile: { runs: 5 } })); expect(new Store().data, 'a twin that is none').toEqual(blank());
  });
  const other = (f: (d: ReturnType<typeof defaultSave>) => void): string => { const d = JSON.parse(box.get(KEY)!) as ReturnType<typeof defaultSave>; f(d); const t = JSON.stringify(d); box.set(KEY, t); return t; };
  for (const told of [true, false]) it(`two tabs in the same quarter of a second: each keeps what it has changed (${told ? 'and we are told' : 'and we only find out when we write'})`, () => {
    const a = new Store(); a.update((d) => { d.name = 'Ada'; }); a.flush(); let heard = 0; a.onChange(() => heard++); a.set('music', 0.3); const t = other((d) => { d.profile.dust = d.profile.dustAll = 35; d.profile.levels.cove = { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 9 }; d.hero = 'saga'; d.name = 'Bo'; }); heard = 0; if (told) { fire('storage', { key: KEY, newValue: t }); expect([a.profile.dust, heard]).toEqual([35, 1]); }
    vi.runAllTimers(); const s = JSON.parse(box.get(KEY)!); expect(s).toMatchObject({ name: 'Bo', hero: 'saga', settings: { music: 0.3 }, profile: { dust: 35, levels: { cove: { stars: { proper: 2 } } } } }); expect(a.data).toEqual(s); expect(box.get(KEY + '.r4')).toBe(box.get(KEY)); a.set('sfx', 0.1); vi.runAllTimers(); expect(JSON.parse(box.get(KEY)!)).toMatchObject({ name: 'Bo', settings: { music: 0.3, sfx: 0.1 } });
  });
  for (const told of [true, false]) it(`… and one of them is still the old game: the island it has saved is not lost (${told ? 'told' : 'not told'})`, () => {
    const a = new Store(); a.setProfile({ ...a.profile, dust: 100, dustAll: 300, learned: ['falcon'] }); a.update((d) => { d.name = 'Bo'; }); const t = JSON.stringify({ v: 1, name: 'Old', hero: 'linnea', settings: {}, seen: [], profile: { levels: { cove: { stars: { proper: 2 }, endlessWave: 0, endlessScore: 0, best: 9 } }, kills: {}, perks: [], achievements: [], runs: 4, wins: 1 } }); box.set(KEY, t); if (told) fire('storage', { key: KEY, newValue: t });
    vi.runAllTimers(); const s = JSON.parse(box.get(KEY)!); expect(s).toMatchObject({ name: 'Bo', profile: { gen: 4, dust: 190, dustAll: 390, learned: ['falcon', 'toybox'], levels: { cove: { stars: { proper: 2 } } } } }); expect(new Store().data).toEqual(s);
  });
  it('what is brought in, and starting over, take the place of everything, whoever has written meanwhile', () => { const a = new Store(); a.update((d) => { d.name = 'Ada'; }); a.flush(); const x = a.export(); other((d) => { d.name = 'Bo'; d.hero = 'rune'; d.profile.dust = 9; }); expect(a.import(x)).toBe(true); expect(JSON.parse(box.get(KEY)!)).toMatchObject({ name: 'Ada', hero: 'linnea', profile: { dust: 0 } }); other((d) => { d.profile.dust = 9; }); a.reset(); expect(JSON.parse(box.get(KEY)!)).toMatchObject({ name: '', profile: { dust: 0 } }); });
  it('a name that every object knows is no setting', () => { const d = migrate({ settings: { toString: 'x', master: 0.3 } }); expect(Object.hasOwn(d.settings, 'toString')).toBe(false); expect(d.settings.master).toBe(0.3); });
  it('what was changed just before closing is written', () => { const s = new Store(); s.set('music', 0.1); fire('pagehide'); expect(JSON.parse(box.get(KEY)!).settings.music).toBe(0.1); });
  it('export and import', () => { const a = new Store(); a.update((d) => { d.name = 'Åse'; d.profile.runs = 4; }); const x = a.export(); a.reset(); expect(a.data.name).toBe(''); expect(a.import(x.slice(0, -1))).toBe(false); expect(a.import(x.replace('.', '.\n '))).toBe(true); expect([a.data.name, a.profile.runs]).toEqual(['Åse', 4]); });
});
