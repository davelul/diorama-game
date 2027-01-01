/** What is there on a given day: which page somebody has (docs/round4/growth.md 10.1), and what the day and the week bring (12.2, 12.3). */
import { beforeAll, describe, expect, it } from 'vitest';
import { LAMP_STEPS } from '@/content/lamp';
import { HEROES } from '@/content/heroes';
import { dailySpecimen, heroOfDay, MUTATORS, mutatorMods, weekLeft, weekOf, weekSpecimen } from '@/content/mutators';
import { opened, opens, PAGES_IN_ORDER, talentsOpen, type Page } from '@/content/opens';
import { applyRun, buyTower, CABINET, emptyProfile, migrateProfile, putAllOut, summarise, type Profile } from '@/content/progress';
import { TOWERS } from '@/content/towers';
import { HERO_IDS, TOWER_IDS, type TowerId } from '@/sim/types';
import { fakeState } from '@/ui/fake';
import { Rng } from '@/core/rng';
import { flat } from './sim-util';

beforeAll(() => { for (const t of TOWER_IDS) delete TOWERS[t].soon; });
const saved = (n: number, x: Partial<Profile> = {}): Profile => ({ ...emptyProfile(), gen: 4, levels: Object.fromEntries(CABINET.slice(0, n).map((id) => [id, { stars: { proper: 1 }, endlessWave: 0, endlessScore: 0, best: 0 }])), ...x }), on = (p: Profile): string => { const o = opens(p); return PAGES_IN_ORDER.filter((k) => o[k]).join(' '); };
const five = ['falcon', 'wind', 'titan', 'hex', 'mortar'] as TowerId[];

describe('a page opens when there is something on it', () => {
  const ROWS: [string, Profile, string][] = [
    ['nothing yet', saved(0), ''], ['one run, lost', saved(0, { runs: 1 }), 'armoury feats'], ['two runs, one island', saved(1, { runs: 2 }), 'armoury feats'], ['three runs, one island', saved(1, { runs: 3 }), 'armoury daily feats'], ['two islands', saved(2, { runs: 2 }), 'armoury sky feats'],
    ['eight towers fit in the hand', saved(2, { runs: 5, learned: five.slice(0, 4) }), 'armoury sky daily feats'], ['nine do not', saved(2, { runs: 5, learned: five }), 'armoury hand sky daily feats'], ['eleven islands', saved(11, { runs: 30, learned: five }), 'armoury hand sky daily feats'], ['all twelve', saved(12, { runs: 30, learned: five }), PAGES_IN_ORDER.join(' ')],
  ];
  for (const [who, p, pages] of ROWS) it(who, () => expect(on(p)).toBe(pages));
  it('and is never taken back, whatever is played, bought or put out', () => {
    const r = new Rng(12); for (let k = 0; k < 12; k++) {
      let p = emptyProfile(), had = opens(p); for (let i = 0; i < 40; i++) {
        const s = fakeState(flat({ id: r.pick(CABINET) })); s.difficulty = r.pick(['calm', 'proper', 'infestation'] as const); s.wave = r.int(1, s.waves); s.phase = r.chance(0.6) ? 'victory' : 'defeat'; if (r.chance(0.3)) { s.mode = 'daily'; } const before = p; p = applyRun(p, summarise(s, 0, '2027-01-0' + (1 + (i % 9)))).profile; const t = r.pick(TOWER_IDS); p = buyTower(p, t) ?? p; p = putAllOut(p) ?? p;
        const now = opens(p); for (const page of PAGES_IN_ORDER) if (had[page]) expect(now[page], page).toBe(true); expect(opened(before, p)).toEqual(PAGES_IN_ORDER.filter((x) => now[x] && !had[x])); had = now; }
    }
  });
  it('who had the workbench before the islands rose keeps its page', () => { const old = { ...saved(1), gen: 0, runs: 2 }, p = migrateProfile(old as never, 0).profile; expect(on(p)).toBe('armoury sky daily feats'); const q = migrateProfile({ ...saved(0), gen: 0, runs: 0 } as never, 0).profile; expect(on(q)).toBe(''); expect(p.kept satisfies Page[]).toContain('sky'); });
  it('talents from the fourth level on', () => { expect([389, 390].map((n) => talentsOpen(saved(0, { heroXp: { saga: n } }), 'saga'))).toEqual([false, true]); expect(talentsOpen(saved(0), 'saga')).toBe(false); });
});

describe('the day and the week', () => {
  const day = (i: number): string => new Date(Date.UTC(2026, 11, 20) + i * 864e5).toISOString().slice(0, 10), week = (i: number): string => weekOf(day(7 * i));
  it('a week has the number the calendar gives it, and ends on Sunday', () => {
    /** ISO 8601, the years where it is awkward */ const KNOWN: [string, string, number][] = [['2026-12-28', '2026-W53', 7], ['2027-01-03', '2026-W53', 1], ['2027-01-04', '2027-W01', 7], ['2024-12-29', '2024-W52', 1], ['2024-12-30', '2025-W01', 7], ['2021-01-01', '2020-W53', 3], ['2023-01-01', '2022-W52', 1], ['2028-02-29', '2028-W09', 6], ['2028-12-31', '2028-W52', 1], ['2029-01-01', '2029-W01', 7], ['2100-03-01', '2100-W09', 7]];
    for (const [d, w, left] of KNOWN) expect([weekOf(d), weekLeft(d)], d).toEqual([w, left]);
    for (let i = 0; i < 4000; i++) { const a = day(i), b = day(i + 1), d = new Date(a + 'T00:00:00Z'); expect(weekLeft(a), a).toBe(7 - ((d.getUTCDay() + 6) % 7)); expect(weekOf(a) === weekOf(b), a).toBe(weekLeft(a) > 1); if (weekOf(a) !== weekOf(b)) expect(weekOf(b) > weekOf(a), b).toBe(true); }
  });
  it('200 weeks: never the same island twice running, never two rules that cannot be together, everything has its turn', () => {
    const never = [['dampstrings', 'solo'], ['haste', 'waxedfloor'], ['cheapbrass', 'inflation'], ['magnifier', 'fullhouse'], ['magnifier', 'fineyear'], ['thinglass', 'nobreaks']], isles = new Map<string, number>(), rules = new Set<string>(); let last = '';
    for (let i = 0; i < 200; i++) { const w = weekSpecimen(week(i), CABINET), [a, b] = w.mutators; expect(w.levelId, week(i)).not.toBe(last); last = w.levelId; expect(a).not.toBe(b); for (const n of never) expect(n.includes(a) && n.includes(b), `${a} ${b}`).toBe(false); isles.set(w.levelId, (isles.get(w.levelId) ?? 0) + 1); rules.add(a).add(b); expect(weekSpecimen(week(i), CABINET)).toEqual(w); }
    expect(isles.size).toBe(12); expect(Math.min(...isles.values())).toBeGreaterThan(5); expect([...rules].sort()).toEqual(Object.keys(MUTATORS).sort());
  });
  it('also with three islands, and with one there is no choice', () => { for (let i = 0; i < 60; i++) { expect(weekSpecimen(week(i), CABINET.slice(0, 3)).levelId).not.toBe(weekSpecimen(week(i + 1), CABINET.slice(0, 3)).levelId); expect(weekSpecimen(week(i), ['cove']).levelId).toBe('cove'); } });
  it('the day: two rules that allow each other, every one of the eighteen some time', () => { const seen = new Set<string>(); for (let i = 0; i < 400; i++) { const [a, b] = dailySpecimen(day(i), CABINET).mutators; expect(a).not.toBe(b); expect(MUTATORS[a].not?.includes(b) ?? false).toBe(false); seen.add(a).add(b); } expect(seen.size).toBe(18); });
  it('the Warden of the day: each in turn, and nobody who is not there yet', () => { const ten = (i: number): string[] => Array.from({ length: 10 }, (_, k) => heroOfDay(day(i + k))), was = HERO_IDS.filter((h) => HEROES[h].soon); for (let i = 0; i < 60; i++) for (const h of ten(i)) expect(was).not.toContain(h); for (const h of was) delete HEROES[h].soon; try { expect(ten(5)).toEqual(ten(15)); expect(new Set(ten(5)).size).toBe(10); } finally { for (const h of was) HEROES[h].soon = true; } });
  it('the new rules in numbers, and nothing else changes by them', () => { const none = mutatorMods([]); expect(mutatorMods(['chargedair'])).toEqual({ ...none, react: 2, markT: 2 }); expect(mutatorMods(['quickwits'])).toEqual({ ...none, cd: 0.5, hp: 1.18 }); expect(mutatorMods(['generous']).draftEvery).toBe(1); expect(none).toMatchObject({ react: 1, markT: 1, cd: 1 }); });
});
it('the three steps of the Hearth say what they do, in both languages', () => { const text = (n: number, g: 'en' | 'no'): string => LAMP_STEPS[n].desc[g]; expect(text(1, 'en')).toBe('15 more health. The light reaches 8.5 steps and burns. Everything in it takes 6 % more damage.'); expect(text(1, 'no')).toContain('8,5 skritt'); expect(text(0, 'no')).toBe('10 mer helse. Monstre innen 7 skritt går 25 % saktere, og ingen av dem kan gjemme seg.'); for (const s of LAMP_STEPS) expect(s.desc.en + s.desc.no).not.toMatch(/[{}]/); });
