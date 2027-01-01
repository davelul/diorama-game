/** The small notes of a run (docs/round4/controls.md 15.3): one list, one at a time, one new one a wave, and never one that is too early for who plays. */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadDef } from '@/levels';
import type { LevelDef } from '@/levels/types';
import { Bot, COMPETENT, MEDIOCRE, type BotSkill } from '@/sim/bot';
import { Sim } from '@/sim/sim';
import type { HeroId } from '@/sim/types';
import { bitsOf } from '@/content/hand';
import { FIRST_MOST, Notebook, SLIPS, type Facts, type Shelf, type SlipId } from '@/ui/hud/slips';
import { Raise, dealt } from '@/ui/hud/cluster';
import { S } from '@/ui/strings';
import { setup } from './sim-util';

/** what has been seen, for as long as the test lasts */
class Memory implements Shelf { readonly ids = new Set<string>(); seen(id: string): boolean { return this.ids.has(id); } once(id: string): boolean { if (this.ids.has(id)) return false; this.ids.add(id); return true; } }
const row = (id: string): (typeof SLIPS)[number] => SLIPS.find((r) => r.id === id)!;
interface Told { /** every note as it came up, with the wave and how long it stood */ up: { id: SlipId; wave: number; secs: number }[]; log: readonly { id: SlipId; wave: number }[]; end: string; wave: number }
let isle: LevelDef; beforeAll(async () => { isle = await loadDef('cove'); });
/** One run of a bot, with the notebook beside it. Like the real screen: quiet while cards lie on the table; the hand holds an ability now and then. */
function play(skill: BotSkill, shelf: Shelf, o: { runs: number; isles: number; seed?: number; hero?: HeroId; waves?: number }): Told {
  const s0 = setup({ hero: o.hero ?? 'linnea', seed: o.seed ?? 7 }); s0.levelId = 'cove'; s0.difficulty = 'calm'; const sim = new Sim(s0, isle), s = sim.state, bot = new Bot(isle, 0, skill, 3), book = new Notebook({ shelf, runs: o.runs, isles: o.isles, def: isle, slot: 0 }), raise = new Raise(() => {}), up: Told['up'] = []; if (o.runs === 0) s.heroes[0].hand = bitsOf(['watch', 'thimble', 'globe', 'toybox']);
  for (let i = 0; i < 30 * 60 * 30 && s.phase !== 'victory' && s.phase !== 'defeat' && s.wave <= (o.waves ?? 99); i++) {
    const ev = sim.step([bot.input], bot.think(s).map((cmd) => ({ slot: 0, cmd }))); for (const e of ev) book.event(e); const h = s.heroes[0], m = { h, level: s.level, calm: s.phase === 'build', first: o.runs === 0, wave: s.wave, dealt: dealt(s, h), ring: false };
    const f: Facts = { quiet: !!s.draft, held: s.phase === 'wave' && s.tick % 300 < 75 ? (s.tick % 300) / 30 : 0, offers: raise.plates(m).length > 0, choosing: false, waits: false, touch: false }, was = book.cur; book.update(s, h, f, 1 / 30);
    if (book.cur && book.cur !== was) up.push({ id: book.cur, wave: book.log.length ? s.phase === 'build' ? s.wave + 1 : s.wave : 1, secs: 0 }); if (book.cur && up.length) up[up.length - 1].secs += 1 / 30;
  }
  return { up, log: book.log, end: s.phase, wave: s.wave };
}
const fresh = (T: Told): Map<number, Set<SlipId>> => { const m = new Map<number, Set<SlipId>>(); for (const x of T.log) m.set(x.wave, (m.get(x.wave) ?? new Set()).add(x.id)); return m; };

describe('the list', () => {
  it('every note has one row and words in both languages, and nothing else in the interface writes one', () => {
    const ids = SLIPS.map((r) => r.id); expect(new Set(ids).size).toBe(ids.length); const code = import.meta.glob('../src/{ui,game}/**/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>, keys = new Set<string>();
    for (const [file, text] of Object.entries(code)) for (const m of text.matchAll(/['"`]hint:([A-Za-z]\w*)['"`]/g)) { if (!/hud\/slips\.ts$/.test(file) && !['move', 'ability', 'ult'].includes(m[1])) expect(ids, `${file} ${m[1]}`).toContain(m[1]); keys.add(m[1]); }
    const H = S.hints as unknown as Record<string, unknown>; for (const id of ids) if (id !== 'taste') expect(Object.keys(H).some((k) => k.startsWith(id)), id).toBe(true);
  });
  it('the chain of the first minutes needs nothing behind it', () => { for (const r of SLIPS) { if (r.group === 'first') expect(r.runs + r.isles, r.id).toBe(0); expect(r.isles).toBeLessThanOrEqual(r.runs); } expect(SLIPS.filter((r) => r.group === 'first').map((r) => r.id)).toEqual(['move2', 'grip', 'aim', 'plot', 'build', 'pour', 'ready']); });
});
describe.each([['the good one', COMPETENT], ['the middling one', MEDIOCRE]] as const)('the first run on Beacon Isle, by %s', (_n, skill) => {
  let T: Told, M: Memory; beforeAll(() => { M = new Memory(); T = play(skill, M, { runs: 0, isles: 0 }); }, 90000);
  it('at most one new note a wave, at most eight beside the chain', () => { expect(T.wave).toBeGreaterThan(3); for (const [w, x] of fresh(T)) expect(x.size, `wave ${w}: ${[...x]}`).toBeLessThanOrEqual(1); expect(new Set(T.log.map((x) => x.id)).size).toBeLessThanOrEqual(FIRST_MOST); expect(T.log.length).toBeGreaterThan(1); });
  it('none of those for later', () => { for (const x of T.up) expect(row(x.id).runs + row(x.id).isles, x.id).toBe(0); });
  it('begins with the chain, in its order, and nothing stands for ever', () => { const order = SLIPS.map((r) => r.id), chain = T.up.filter((x) => row(x.id).group === 'first' && x.id !== 'aim' /* gives way at a free site and comes when there is time for it */).map((x) => order.indexOf(x.id)); expect(row(T.up[0].id).group).toBe('first'); expect([...new Set(chain)]).toEqual([...new Set(chain)].sort((a, b) => a - b)); for (const x of T.up) if (row(x.id).group === 'wave') expect(x.secs, x.id).toBeLessThan(40); });
});
it('three runs on: still one new one a wave, never one that has been read, and no more than are useful', () => {
  const M = new Memory(), read = new Set<SlipId>(); let n = 0; for (let k = 0; k < 4; k++) { const T = play(COMPETENT, M, { runs: k, isles: k, seed: 7 + k, hero: (['linnea', 'flint', 'saga', 'tinn'] as const)[k], waves: 6 }); for (const [w, x] of fresh(T)) expect(x.size, `run ${k} wave ${w}: ${[...x]}`).toBeLessThanOrEqual(1); for (const x of T.up) { expect(read.has(x.id) && row(x.id).group !== 'first', `run ${k} ${x.id}`).toBe(false); expect(row(x.id).runs).toBeLessThanOrEqual(k); } for (const r of SLIPS) if (M.seen('hint:' + r.id)) read.add(r.id); n += T.log.length; } expect(n).toBeGreaterThan(5);
}, 120000);
it('words of an older game: who knew E as the key for building is told once', () => {
  const M = new Memory(); M.once('hint:move'); const sim = new Sim({ ...setup(), levelId: 'cove' }, isle), book = new Notebook({ shelf: M, runs: 4, isles: 2, def: isle, slot: 0 }), up: string[] = []; for (let i = 0; i < 30 * 30; i++) { sim.step([{ mx: i < 60 ? 1 : 0, mz: 0, pour: false, focus: 0 }], []); if (i === 600) book.tell('oldE'); const was = book.cur; book.update(sim.state, sim.state.heroes[0], { quiet: false, held: 0, offers: false, choosing: false, waits: false, touch: false }, 1 / 30); if (book.cur && book.cur !== was) up.push(book.cur); }
  expect(up).toContain('grip'); expect(up).not.toContain('aim'); book.finish(); for (let i = 0; i < 120; i++) book.update(sim.state, sim.state.heroes[0], { quiet: false, held: 0, offers: false, choosing: false, waits: false, touch: false }, 1 / 30); expect(M.seen('hint:oldE')).toBe(true);
});
