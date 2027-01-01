/**
 * The way a save takes into round four (docs/round4/growth.md 13.2): the steps around the move, seen with a move that does a little of everything.
 * What the real one does to stars, badges and stardust belongs here too, below, as soon as `migrateProfile` does it.
 */
import { setMaxListeners } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, CABINET, ENEMIES, isPinned, PERKS, totalStars } from '@/content';
import type { EnemyId } from '@/sim/types';
import fresh from './golden/saves/fresh.json'; import full from './golden/saves/full.json'; import middling from './golden/saves/middling.json';

const KEY = 'vitrine.save.v1', R3 = KEY + '.r3', R4 = KEY + '.r4'; const win = new EventTarget(), box = new Map<string, string>(); setMaxListeners(60, win);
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
});
