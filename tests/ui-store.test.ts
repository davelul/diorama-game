/** The save: what comes out of storage may be damaged, old, written by hand, or changed by another tab. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
const KEY = 'vitrine.save.v1'; const win = new EventTarget(); const box = new Map<string, string>(); let broken = false;
const guard = <T>(f: () => T): T => { if (broken) throw new Error('SecurityError'); return f(); };
vi.stubGlobal('localStorage', { getItem: (k: string) => guard(() => box.get(k) ?? null), setItem: (k: string, v: string) => guard(() => { box.set(k, v); }), removeItem: (k: string) => guard(() => { box.delete(k); }) });
vi.stubGlobal('addEventListener', win.addEventListener.bind(win));
const { Store, migrate, defaultSave } = await import('../src/ui/store');
const fire = (t: string, x: object = {}): void => { win.dispatchEvent(Object.assign(new Event(t), x)); };

describe('save', () => {
  beforeEach(() => { fire('pagehide'); box.clear(); broken = false; vi.useFakeTimers(); });
  it('a damaged save starts afresh, without blaming the browser, and the old text is kept', () => {
    box.set(KEY, '{"v":1,"name":"Ada","prof'); const s = new Store(); expect(s.persistent).toBe(true); expect(s.data).toEqual(defaultSave()); expect(box.get(KEY + '.damaged')).toContain('Ada'); s.update((d) => { d.name = 'Bo'; }); s.flush(); expect(new Store().data.name).toBe('Bo');
  });
  it('works without storage', () => { broken = true; const s = new Store(); expect(s.persistent).toBe(false); s.update((d) => { d.name = 'Ada'; }); vi.runAllTimers(); expect(s.data.name).toBe('Ada'); });
  it('nothing in a save can name what does not exist', () => {
    const d = migrate({ v: 7, name: 'Ada', hero: 'constructor', color: 9, lastLevel: 'atlantis', lastDifficulty: 'impossible', seen: ['a', 4, 'a'], settings: { quality: 'cinema', calm: 'maybe', master: 12, uiScale: 40, shake: -1, binds: 'x' },
      profile: { perks: ['yew1', 'gone', 'yew1', 3], achievements: null, kills: { ant: 'many', moth: 3 }, levels: { cove: { stars: { calm: 90, proper: 'x' } }, mill: 5 }, daily: { '2024-01-01': 7 } } });
    expect(d).toMatchObject({ v: 1, name: 'Ada', hero: 'linnea', color: 0, lastLevel: 'cove', lastDifficulty: 'proper', seen: ['a', 'note:bench'], settings: { quality: 'auto', calm: 'auto', master: 1, uiScale: 1.3, shake: 0, binds: {} }, profile: { perks: ['yew1'], achievements: [], kills: { moth: 3 }, daily: { '2024-01-01': 7 } } });
    expect(d.profile.levels).toEqual({ cove: { stars: { calm: 3 }, endlessWave: 0, endlessScore: 0, best: 0 } });
  });
  it('the same goes for what is kept between the nights', () => {
    const w = migrate({ swarm: { gold: 'much', earned: 40, meta: { might: 3, hp: 'x' }, heroes: { linnea: { xp: 120, trait: 'b' }, saga: 7 }, nights: { meadow: 4 }, done: ['a', 2], weapons: null, last: { stage: 'moon', night: 99, hero: 'nobody', vows: ['x', 1] } } }).swarm;
    expect(w).toMatchObject({ v: 1, gold: 0, earned: 40, meta: { might: 3 }, heroes: { linnea: { xp: 120, trait: 0 } }, nights: { meadow: 4 }, done: ['a'], weapons: [], last: { stage: 'meadow', night: 10, hero: 'linnea', vows: ['x'] } });
  });
  it('a full save passes through unchanged', () => { const d = defaultSave(); d.hero = 'linnea'; d.color = 3; d.profile.perks = ['yew1']; d.profile.levels = { cove: { stars: { calm: 3, proper: 2 }, endlessWave: 12, endlessScore: 400, best: 900 } }; d.seen = ['hint:move']; expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d); });
  it('improvements that no longer add up come down, and that is said once', () => { const d = defaultSave(); d.profile.perks = ['yew1', 'glue']; d.profile.levels = { cove: { stars: { calm: 3, proper: 3 }, endlessWave: 0, endlessScore: 0, best: 0 } }; const m = migrate(JSON.parse(JSON.stringify(d))); expect([m.profile.perks, m.seen]).toEqual([['yew1'], ['note:bench']]); expect(migrate(m).seen).toEqual(['note:bench']); });
  it('an idle tab follows the one being played, and does not undo it when closed', () => {
    const idle = new Store(); let told = 0; idle.onChange(() => told++); const played = { ...defaultSave(), name: 'Ada' }; box.set(KEY, JSON.stringify(played)); fire('storage', { key: KEY, newValue: JSON.stringify(played) }); expect([idle.data.name, told]).toEqual(['Ada', 1]);
    box.set(KEY, JSON.stringify({ ...played, name: 'Bo' })); fire('pagehide'); expect(JSON.parse(box.get(KEY)!).name).toBe('Bo');
  });
  it('what was changed just before closing is written', () => { const s = new Store(); s.set('music', 0.1); fire('pagehide'); expect(JSON.parse(box.get(KEY)!).settings.music).toBe(0.1); });
  it('export and import', () => { const a = new Store(); a.update((d) => { d.name = 'Åse'; d.profile.runs = 4; }); const x = a.export(); a.reset(); expect(a.data.name).toBe(''); expect(a.import(x.slice(0, -1))).toBe(false); expect(a.import(x.replace('.', '.\n '))).toBe(true); expect([a.data.name, a.profile.runs]).toEqual(['Åse', 4]); });
});
