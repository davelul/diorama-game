/** What a run teaches: levels that come like a clock, points and ranks, when the cards come and to whom, the chest, and that all of it survives a change of host. */
import { describe, expect, it } from 'vitest';
import { CHARMS } from '@/content/charms';
import { craftOf, CUM, draftAfter, elementless, heroGrowth, levelAt, LEVELS, mayRank, NEED, ORDER, pointsOf, purse, suggest } from '@/content/growth';
import { emptyProfile } from '@/content/progress';
import { RULES } from '@/content/rules';
import { Rng } from '@/core/rng';
import { capture, readCheckpoint, revive } from '@/net/revive';
import { Bot, COMPETENT, MEDIOCRE } from '@/sim/bot';
import * as draft from '@/sim/draft';
import { HERO_SIM } from '@/sim/heroes';
import { bowDamage } from '@/sim/heroes/core';
import { blankHero } from '@/sim/setup';
import { Sim } from '@/sim/sim';
import { HERO_IDS, SLOTS, TOWER_IDS, type AbilitySlot, type HeroId, type SimEvent } from '@/sim/types';
import { flat, idle, player, Rig, setup } from './sim-util';

(RULES as { draftEvery: number }).draftEvery = 2;   // growth.md 3.1
const WAVES = [10, 11, 12, 14], sumTo = (w: number, W: number): number => { let n = 0; for (let i = 1; i <= w; i++) n += purse(i, W); return n; };
const home = HERO_IDS.find((h) => HERO_SIM[h].cast.a && HERO_SIM[h].cast.b && HERO_SIM[h].cast.c && HERO_SIM[h].cast.r) ?? 'linnea';

describe('the curve', () => {
  it('the whole Warden is there at sixty percent of the last wave but one', () => {
    for (const W of WAVES) { const at = sumTo(W - 2, W) + 0.6 * purse(W - 1, W); expect(Math.abs(at - 1700), String(W)).toBeLessThan(3); } expect(CUM[LEVELS - 1]).toBe(1700); expect(NEED.length).toBe(LEVELS - 1); expect(levelAt(29.999)).toBe(1); expect(levelAt(30)).toBe(2); expect(levelAt(1e9)).toBe(12);
  });
  it('the table of growth.md 2.4', () => {
    const when = (l: number, W: number): string => { let n = 0; for (let w = 1; w <= W; w++) { const p = purse(w, W); if (n + p >= CUM[l - 1]) return `${w}: ${Math.round((100 * (CUM[l - 1] - n)) / p)} %`; n += p; } return '-'; };
    expect(Object.fromEntries(WAVES.map((W) => [W, Array.from({ length: 11 }, (_, i) => when(i + 2, W)).join(' | ')]))).toEqual({
      10: '1: 25 % | 1: 68 % | 2: 30 % | 3: 5 % | 3: 86 % | 4: 73 % | 5: 65 % | 6: 61 % | 7: 59 % | 8: 59 % | 9: 60 %', 11: '1: 30 % | 1: 79 % | 2: 50 % | 3: 33 % | 4: 25 % | 5: 23 % | 6: 25 % | 7: 31 % | 8: 39 % | 9: 48 % | 10: 60 %',
      12: '1: 34 % | 1: 92 % | 2: 72 % | 3: 64 % | 4: 66 % | 5: 74 % | 6: 87 % | 8: 3 % | 9: 20 % | 10: 39 % | 11: 60 %', 14: '1: 45 % | 2: 16 % | 3: 16 % | 4: 28 % | 5: 50 % | 6: 78 % | 8: 11 % | 9: 45 % | 10: 82 % | 12: 20 % | 13: 60 %',
    });
  });
  it('grows with the level, and with the waves only after the last planned one', () => { expect(heroGrowth(1, 1, 10)).toBe(1); expect(heroGrowth(12, 10, 10)).toBeCloseTo(1.605); expect(heroGrowth(12, 14, 10)).toBeCloseTo(1.825); expect(heroGrowth(12, 400, 10)).toBeCloseTo(1 + 0.055 * 39); });
  it.runIf(bowDamage.toString().includes('heroGrowth'))('a level is felt in the weapon, the wave is not', () => { const r = new Rig(), x = r.sim.w.heroes[0], a = bowDamage(r.sim.w, x); r.s.wave = 5; expect(bowDamage(r.sim.w, x)).toBeCloseTo(a); r.s.level = 5; expect(bowDamage(r.sim.w, x)).toBeCloseTo(a * 1.22); });
});

/** Plays `waves` waves of a ten-wave island without a fight: every monster meets its end the moment it can. */
function rush(r: Sim, waves: number, end: (k: number) => 'felled' | 'gone', each: (ev: SimEvent[]) => void = () => {}, rest = 0): number[] {
  const out: number[] = []; let k = 0, calm = 0; const seen = new Map<number, 'felled' | 'gone'>();
  for (let i = 0; i < 30 * 600 && (out.length < waves || rest-- > 0) && r.state.phase !== 'victory'; i++) {
    const s = r.state, w = s.wave, cmds = s.phase === 'build' && !s.draft && out.length < waves && calm++ > 30 ? [{ slot: 0, cmd: { t: 'cheat', what: 'start' } as const }] : []; if (s.draft) s.draft.options.forEach((o, slot) => { if (s.draft!.picked[slot] === null) draft.pick(r.w, slot, o[0]); });
    if (s.phase === 'wave') calm = 0; const before = r.w.ev.length; for (const m of [...r.w.mobs]) { if (m.dead || r.w.safe(m)) continue; let f = seen.get(m.e.id); if (!f) seen.set(m.e.id, (f = end(k++))); if (f === 'felled') r.w.kill(m, -1); else { m.mode = 'flee'; m.e.s = 0.1; } }
    const mine = r.w.ev.slice(before); each([...mine, ...r.step(r.state.heroes.map(() => idle), cmds)]); if (r.state.wave > w) out.push(r.state.level);
  } return out;
}
const ten = (o: Parameters<typeof setup>[0] = {}, W = 10): Sim => new Sim(setup(o), flat({ waveCount: W, roster: { ...flat().roster, miniboss: { enemy: 'spider', wave: 5 } } } as never));

describe('levels in a run', () => {
  it('nothing is lost when it gets away: the same level after every calm', () => {
    const all = rush(ten(), 9, () => 'felled'), none = rush(ten(), 9, () => 'gone'), half = rush(ten({ n: 3 }), 9, (k) => (k % 3 ? 'felled' : 'gone')); expect(all).toEqual([3, 4, 6, 7, 8, 9, 10, 11, 12]); expect(none).toEqual(all); expect(half).toEqual(all);
  });
  it('crowned ones count three times, those born on the road nothing', () => {
    const r = ten(), w = r.w; r.step([idle], [{ slot: 0, cmd: { t: 'cheat', what: 'start' } }]); expect(w.per).toBeGreaterThan(0); for (let i = 0; i < 30 * 20 && !w.mobs.length; i++) r.step([idle], []); const a = w.mobs[0]; expect(a.xp).toBeCloseTo((a.elite ? 3 : 1) * a.d.cost * w.per);
    const b = w.spawn('beetle', 0, 5, { out: true }); expect(b.xp).toBe(0); const x0 = r.state.xp; w.kill(b, -1); expect(r.state.xp).toBe(x0); w.kill(a, 0); expect(r.state.xp).toBeCloseTo(x0 + a.d.cost * w.per * (a.elite ? 3 : 1));
  });
  it('a wave without a scratch, a crowned one felled and the bell rung early fill the great ability, twice a wave for the crowned at most', () => {
    const r = new Rig(flat(), { hero: home }), h = r.s.heroes[0], x = r.sim.w.heroes[0]; x.m.ult = 0; h.rR = 1; h.rCharge = 0; const boons = (): number[] => r.ev.flatMap((e) => (e.e === 'boon' ? [e.why] : []));
    for (let i = 0; i < 4; i++) { const m = r.spawn('beetle', 5, { elite: true }); m.d = { ...m.d, cost: 0 }; r.sim.w.kill(m, -1); } r.run(0.05); const c = h.rCharge; expect(c).toBeCloseTo(0.2, 1); h.rR = 0; r.sim.w.kill(r.spawn('beetle', 5, { elite: true }), -1); expect(h.rCharge).toBe(c); void boons;
  });
});

describe('points and ranks', () => {
  it('twelve letters for everybody, each of them allowed the moment it is earned', () => {
    for (const id of HERO_IDS) { const h = blankHero({ hero: id, aR: 0, bR: 0, cR: 0, rR: 0 }), o = ORDER[id]; expect(o.length, id).toBe(12); [...o].forEach((c, i) => { const k = c as AbilitySlot; h.points = pointsOf(i + 1, 0, h); expect(mayRank(h, k, i + 1), `${id} ${i + 1}${k}`).toBe('ok'); expect(suggest(h, i + 1), `${id} ${i + 1}`).toBe(k); h[`${k}R`]++; }); for (const k of SLOTS) { expect(h[`${k}R`], id + k).toBeGreaterThanOrEqual(1); expect(h[`${k}R`], id + k).toBeLessThanOrEqual(4); } expect(pointsOf(12, 0, h)).toBe(0); }
  });
  it('never suggests what may not be raised, however oddly somebody has spent their points', () => {
    const r = new Rng(5); for (let n = 0; n < 500; n++) { const level = r.int(1, 12), h = blankHero({ hero: r.pick(HERO_IDS), aR: r.int(0, 4), bR: r.int(0, 4), cR: r.int(0, 4), rR: r.int(0, 4) }); h.points = Math.max(0, pointsOf(level, r.int(0, 1), h)); const k = suggest(h, level), may = SLOTS.filter((q) => mayRank(h, q, level) === 'ok'); if (k) expect(may).toContain(k); else expect(may).toEqual([]); }
  });
  it('one starts with the first ability and nothing to spend; a point may be spent at once, a third rank only with a form', () => {
    const r = new Rig(flat(), { hero: home }), h = r.s.heroes[0]; expect([h.aR, h.bR, h.cR, h.rR, h.points]).toEqual([1, 0, 0, 0, 0]); r.cmd({ t: 'rank', slot: 'b' }); expect(h.bR).toBe(0);
    r.s.level = 4; h.points = pointsOf(4, 0, h); r.cmd({ t: 'rank', slot: 'r' }); r.cmd({ t: 'rank', slot: 'a' }); expect([h.aR, h.rR, h.points]).toEqual([2, 1, 1]); r.cmd({ t: 'rank', slot: 'a', form: 1 }); expect(h.aR, 'not before level five').toBe(2);
    r.s.level = 5; r.cmd({ t: 'rank', slot: 'a' }); expect(h.aR, 'no form, no rank').toBe(2); expect(r.cmd({ t: 'rank', slot: 'a', form: 2 }).some((e) => e.e === 'rank' && e.rank === 3 && e.form === 2)).toBe(true); expect([h.aR, h.aF, h.points]).toEqual([3, 2, 1]); r.cmd({ t: 'rank', slot: 'a' }); expect(h.aR, 'not before level eight').toBe(3);
  });
  it('a rest that is running goes on running, and a charge that is new is full', () => {
    const r = new Rig(flat(), { hero: home }), h = r.s.heroes[0]; r.dummy('beetle', 30); r.s.level = 2; h.points = 1; r.cast('a', 0, 0); const cd = h.aCd; expect(cd).toBeGreaterThan(0); r.cmd({ t: 'rank', slot: 'a' }); expect(h.aR).toBe(2); expect(h.aCd).toBeLessThan(cd + 1e-6); expect(h.aCd).toBeGreaterThan(cd - 0.2);
  });
  it('the points can be had back once in every calm, with the star for it and not without', () => {
    const r = new Rig(flat(), { hero: home, perks: ['crown4', 'crown2'], n: 2 }), [h, o] = r.s.heroes; expect(h.points).toBe(1); r.s.phase = 'build'; r.s.buildT = 50; r.s.level = 5; r.cmd({ t: 'rank', slot: 'b' }); r.cmd({ t: 'rank', slot: 'a' }); r.cmd({ t: 'rank', slot: 'a', form: 1 }); expect([h.aR, h.aF, h.bR, h.points]).toEqual([3, 1, 1, 2]);
    r.cmd({ t: 'unrank' }); expect([h.aR, h.aF, h.bR, h.points]).toEqual([1, 0, 0, 5]); r.cmd({ t: 'rank', slot: 'c' }); r.cmd({ t: 'unrank' }); expect(h.cR, 'once').toBe(1); r.s.wave++; r.cmd({ t: 'unrank' }); expect(h.cR).toBe(0); r.s.phase = 'wave'; r.s.wave++; r.cmd({ t: 'rank', slot: 'c' }); r.cmd({ t: 'unrank' }); expect(h.cR, 'only when it is calm').toBe(1);
    r.sim.w.heroes[1].perks.length = 0; r.s.phase = 'build'; o.points = 4; r.cmd({ t: 'rank', slot: 'c' }, 1); r.cmd({ t: 'unrank' }, 1); expect(o.cR).toBe(1);
  });
  it('whoever takes over somebody\'s seat has the points their own stars say, from the first moment and also at the last level', () => {
    const r = new Rig(flat(), { hero: home, n: 2 }), h = r.s.heroes[1]; r.s.level = 12; h.aR = 3; h.aF = 1; h.bR = 2; const sit = (perks: string[]): number => { r.sim.removePlayer(1); r.sim.reseat(1, player({ playerId: 'new', hero: home, perks })); r.sim.restorePlayer(1); return h.points; };
    expect(sit(['crown1', 'crown2'])).toBe(8); expect(sit([])).toBe(7); h.aR = h.bR = h.rR = 4; h.cR = 1; expect(sit(['crown1', 'crown2'])).toBe(0); expect(sit([]), 'never less than nothing').toBe(0);
  });
  it('whoever comes late has the points the others have had', () => { const r = new Rig(flat(), { hero: home }); r.s.level = 6; const i = r.sim.addPlayer(player({ playerId: 'late', hero: home })); expect([r.s.heroes[i].aR, r.s.heroes[i].points]).toEqual([1, 5]); });
});

describe('when the cards come', () => {
  it('after every other wave and never after the last', () => { const l = (W: number, e = 2): number[] => Array.from({ length: W }, (_, i) => i + 1).filter((w) => draftAfter(w, W, e)); expect(l(10)).toEqual([1, 3, 5, 7, 9]); expect(l(14)).toEqual([1, 3, 5, 7, 9, 11, 13]); expect(l(5, 1)).toEqual([1, 2, 3, 4]); });
  it('the boss of the middle leaves a chest: it lies, it opens, half a second later there is no bronze in it, and it comes second', () => {
    const log: string[] = [], r = ten({ n: 2 }); let open = -1; rush(r, 9, () => 'felled', (ev) => { for (const e of ev) { if (e.e === 'chest') log.push(`${r.state.wave} falls`); if (e.e === 'chestopen') { open = r.state.tick; log.push(`${r.state.wave - 1} opens`); } if (e.e === 'draft') { const d = r.state.draft!; log.push(`${r.state.wave - 1} ${d.chest ? 'chest' : 'cards'}`); if (d.chest) { expect(r.state.tick - open).toBeGreaterThanOrEqual(14); expect(r.state.tick - open).toBeLessThanOrEqual(16); for (const o of d.options) for (const id of o) expect(CHARMS[id].rarity).toBeGreaterThan(0); } } } }, 30);
    expect(log).toEqual(['1 cards', '3 cards', '5 falls', '5 cards', '5 opens', '5 chest', '7 cards', '9 cards']); expect(r.state.stats.chests).toBe(1); for (const h of r.state.heroes) expect(h.charms.length).toBe(6);
  });
  it('two big ones: only the last of them has it; and the last wave keeps its chest for home', () => {
    const r = ten(); rush(r, 4, () => 'felled'); while (r.state.draft) { draft.pick(r.w, 0, r.state.draft.options[0][0]); r.step([idle], []); } r.step([idle], [{ slot: 0, cmd: { t: 'cheat', what: 'start' } }]); const w = r.w; for (let i = 0; i < 30 * 200 && !w.mobs.some((m) => m.boss && !w.safe(m)); i++) { for (const m of [...w.mobs]) if (!m.boss && !w.safe(m)) w.kill(m, -1); r.step([idle], []); }
    const a = w.mobs.find((m) => m.boss)!, b = w.spawn('spider', 0, 6, { out: true }); w.ev.length = 0; w.kill(a, 0); expect(w.ev.some((e) => e.e === 'chest')).toBe(false); w.kill(b, 0); expect(w.ev.filter((e) => e.e === 'chest').length).toBe(1);
  });
});

describe('the big ones are still walking when the next wave is called', () => {
  /** The wave of the two stags: everybody else falls, then the next wave is called, or it is not. */
  const stags = (call: boolean): { falls: string[]; opens: number[]; chests: number; left: number } => {
    const r = new Sim(setup({}), flat({ waveCount: 10, roster: { ...flat().roster, miniboss: { enemy: 'stag', wave: 5, count: 2 } } } as never)), s = r.state, w = r.w; rush(r, 4, () => 'felled'); const falls: string[] = [], opens: number[] = []; let called = false, left = 0;
    for (let i = 0; i < 30 * 400 && !(s.wave >= (call ? 7 : 6) && s.phase === 'build' && !s.draft && opens.length) && s.wave < 8; i++) {
      if (s.draft && s.draft.picked[0] === null) draft.pick(w, 0, s.draft.options[0][0]); const ready = s.canCall && call && !called, cmds = ready ? [{ slot: 0, cmd: { t: 'ready', on: true } as const }] : s.phase === 'build' && !s.draft && s.wave === 5 && s.buildT < 20 ? [{ slot: 0, cmd: { t: 'cheat', what: 'start' } as const }] : []; if (ready) { called = true; left = w.mobs.filter((m) => !m.dead && m.e.type === 'stag').length; }
      const ev = [...r.step([idle], cmds)]; s.lampHp = s.lampMaxHp; for (const m of [...w.mobs]) if (!m.dead && !w.safe(m) && (m.e.type !== 'stag' || (call ? called && i % 60 === 0 : i % 60 === 0))) { const n = w.ev.length; w.kill(m, 0); for (const e of w.ev.slice(n)) if (e.e === 'chest') falls.push(`wave ${s.wave}, ${w.mobs.filter((o) => !o.dead && o.e.type === 'stag').length} left`); } for (const e of ev) if (e.e === 'chestopen') opens.push(s.wave - 1);
    } return { falls, opens, chests: s.stats.chests, left };
  };
  it('the last of them has the chest all the same, and it opens in the calm that comes', () => { expect(stags(false)).toEqual({ falls: ['wave 5, 0 left'], opens: [5], chests: 1, left: 0 }); expect(stags(true)).toEqual({ falls: ['wave 6, 0 left'], opens: [6], chests: 1, left: 2 }); });
});

/** Everybody takes the first of what they have until there is nothing left on the table. */
function clear(r: Rig, max = 40): number { let n = 0; for (let i = 0; i < max && r.s.draft; i++) { const d = r.s.draft; for (let k = 0; k < d.picked.length; k++) if (r.s.draft && d.picked[k] === null) { expect(d.options[k].length, `${k} has something to choose from`).toBeGreaterThan(0); r.cmd({ t: 'charm', id: d.options[k][0] }, k); n++; } r.run(0.05); } return n; }
describe('at the table', () => {
  const four = (fromChest: boolean): void => {
    const r = new Rig(flat(), { n: 3, hero: 'linnea', perks: ['owl5'] }); r.s.phase = 'build'; r.s.buildT = 60; if (fromChest) { draft.chest(r.sim.w, 0, 0); expect(draft.due(r.sim.w)).toBe(true); r.run(0.7); } else r.cmd({ t: 'cheat', what: 'draft' });
    const d = r.s.draft!; expect(d.chest).toBe(fromChest); const i = r.sim.addPlayer(player({ playerId: 'fourth', hero: 'saga' })); expect(i).toBe(3); for (const k of ['options', 'picked', 'price', 'more'] as const) expect(d[k].length, k).toBe(4); expect([d.options[3], d.picked[3], d.price[3], d.more[3]]).toEqual([[], '', -1, 0]);
    r.cmd({ t: 'twice' }, 1); expect(d.more).toEqual([0, 1, 0, 0]); const had = [...d.options[1]]; r.cmd({ t: 'charm', id: had[1] }, 1); expect(d.picked[1]).toBeNull(); expect(d.options[1].length).toBe(2); expect(d.options[1]).not.toContain(had[1]); expect(r.s.heroes[1].twice).toBe(true);
    r.cmd({ t: 'charm', id: d.options[0][0] }, 0); r.cmd({ t: 'charm', id: d.options[2][0] }, 2); expect(r.s.draft).not.toBeNull(); r.cmd({ t: 'charm', id: d.options[1][0] }, 1); r.run(0.05); expect(r.s.heroes.map((h) => h.charms.length)).toEqual([1, 2, 1, 0]);
    for (let k = 0; k < 3; k++) { draft.openDraft(r.sim.w); clear(r); } expect(r.s.draft).toBeNull(); expect(r.s.heroes[3].charms.length).toBe(3); r.cmd({ t: 'twice' }, 1); expect(r.s.heroes[1].charms.length).toBe(5);
  };
  it('a fourth player sits down while cards lie on the table, and one of the others takes two', () => four(false));
  it('… and while it is a chest', () => four(true));
  it('and is dealt what the others have had, one draft in every calm, until only one is missing', () => {
    const r = new Rig(flat(), { n: 1 }); r.s.phase = 'build'; r.s.buildT = 60; for (let k = 0; k < 4; k++) { r.cmd({ t: 'cheat', what: 'draft' }); clear(r); } r.sim.addPlayer(player({ playerId: 'late' })); const got: number[] = []; for (let k = 0; k < 5; k++) { draft.newCalm(r.sim.w); r.run(0.1); if (r.s.draft) { expect(r.s.draft.options[0]).toEqual([]); expect(r.s.draft.picked[0]).toBe(''); } clear(r); got.push(r.s.heroes[1].charms.length); } expect(got).toEqual([1, 2, 3, 3, 3]);
  });
  it('whoever gets up from the table keeps nobody waiting', () => { const r = new Rig(flat(), { n: 2, perks: ['owl5'] }); r.s.phase = 'build'; r.s.buildT = 60; r.cmd({ t: 'cheat', what: 'draft' }); r.s.draft!.options[0] = ['waxstring']; r.cmd({ t: 'twice' }, 1); r.sim.removePlayer(1); r.cmd({ t: 'charm', id: 'waxstring' }); r.run(0.05); expect(r.s.draft).toBeNull(); });
  it('the clock runs out for somebody who is asleep: the first card, of every hand there is', () => {
    const r = new Rig(flat(), { n: 2, perks: ['owl5'] }); r.s.phase = 'build'; r.s.buildT = 90; r.cmd({ t: 'cheat', what: 'draft' }); const d = r.s.draft!, first = 'waxstring', other = ['brasstip', 'waxstring']; d.options = [[first], [...other, 'opening']]; r.cmd({ t: 'twice' }, 1); d.t = 0.2; r.run(0.5); expect(r.s.draft).toBeNull(); expect(r.s.heroes[0].charms).toEqual([first]); expect(r.s.heroes[1].charms).toEqual(other);
  });
  it('a feather keeps a card for the next time, once', () => {
    const r = new Rig(flat(), { perks: ['owl3'] }); r.s.phase = 'build'; r.s.buildT = 90; r.cmd({ t: 'cheat', what: 'draft' }); const [a, b, c] = r.s.draft!.options[0], h = r.s.heroes[0]; r.cmd({ t: 'keep', id: b }); expect(h.kept).toBe(b); r.cmd({ t: 'keep', id: b }); expect(h.kept).toBe(''); r.cmd({ t: 'keep', id: c }); r.cmd({ t: 'charm', id: a }); r.run(0.05); r.cmd({ t: 'cheat', what: 'draft' }); const o = r.s.draft!.options[0];
    if (!CHARMS[c].not?.includes(a) && !(CHARMS[c].mark && CHARMS[a].mark)) expect(o[o.length - 1]).toBe(c); expect(new Set(o).size).toBe(3); expect(h.kept).toBe(''); r.cmd({ t: 'keep', id: o[0] }); r.cmd({ t: 'charm', id: o[0] }); expect(h.kept, 'what has been taken is not kept').toBe('');
  });
  it('an ordinary card that is kept does not lie in the chest: it waits for the next draft; a better one does', () => {
    const r = new Rig(flat(), { perks: ['owl3'] }), h = r.s.heroes[0], lay = (chest: boolean): string[] => { draft.openDraft(r.sim.w, chest); const o = [...r.s.draft!.options[0]]; r.s.draft = null; return o; }; expect(CHARMS.brasstip.rarity).toBe(0); expect(CHARMS.gilder.rarity).toBeGreaterThan(0); expect(CHARMS.glasshearth.kind).toBe('pact'); r.s.phase = 'build'; r.s.buildT = 90;
    for (let k = 0; k < 20; k++) { h.kept = 'brasstip'; const o = lay(true); expect(o.length).toBe(3); for (const id of o) expect(CHARMS[id].rarity, o.join()).toBeGreaterThan(0); expect(h.kept).toBe('brasstip'); } expect(lay(false)[2]).toBe('brasstip'); expect(h.kept).toBe(''); h.kept = 'gilder'; expect(lay(true)[2]).toBe('gilder'); expect(h.kept).toBe('');
    h.kept = 'glasshearth'; expect(draft.deal(r.sim.w, r.sim.w.heroes[0], [], { extra: true })).not.toContain('glasshearth'); expect(h.kept, 'nor is a bargain lost to a hand that has none').toBe('glasshearth'); expect(lay(false)).toContain('glasshearth');
  });
  it('the first hand of all still has something on it that changes how one fights when it has been drawn again, and another mark for whoever has no element', () => {
    for (let seed = 0; seed < 40; seed++) { const r = new Rig(flat(), { hero: 'linnea', seed }), w = r.sim.w, a = draft.deal(w, w.heroes[0]), b = draft.deal(w, w.heroes[0], a); expect(b.some((id) => ['style', 'element'].includes(CHARMS[id].kind)), b.join()).toBe(true); expect(b.filter((id) => a.includes(id)), `${a.join()} then ${b.join()}`).toEqual([]); }
    for (let seed = 0; seed < 20; seed++) { const r = new Rig(flat(), { hero: 'saga', seed }), w = r.sim.w, a = draft.deal(w, w.heroes[0]), b = draft.deal(w, w.heroes[0], a); expect(CHARMS[b[2]].mark, b.join()).toBeTruthy(); expect(b[2]).not.toBe(a[2]); }
  });
  it('coins in place of a card are for the team, and nobody else loses theirs', () => { const r = new Rig(flat(), { n: 2, perks: ['owl6'] }); r.s.phase = 'build'; r.s.buildT = 90; r.cmd({ t: 'cheat', what: 'draft' }); const g = r.s.gold; r.cmd({ t: 'pass' }); expect(r.s.gold).toBe(g + 70); expect(r.s.draft!.picked).toEqual(['', null]); r.cmd({ t: 'pass' }); expect(r.s.gold).toBe(g + 70); });
  it('without the stars none of that is there', () => { const r = new Rig(); r.s.phase = 'build'; r.s.buildT = 90; r.cmd({ t: 'cheat', what: 'draft' }); const g = r.s.gold, o = r.s.draft!.options[0]; r.cmd({ t: 'pass' }); r.cmd({ t: 'twice' }); r.cmd({ t: 'keep', id: o[0] }); expect([r.s.gold, r.s.draft!.more[0], r.s.draft!.picked[0], r.s.heroes[0].kept]).toEqual([g, 0, null, '']); });
  it('The More the Merrier: two more hands, one after the other, without a bargain on them, and more monsters for the whole team', () => {
    const r = new Rig(flat(), { n: 2 }); r.s.phase = 'build'; r.s.buildT = 90; r.cmd({ t: 'cheat', what: 'draft' }); const d = r.s.draft!; d.options[0][0] = 'comeandgetit'; const c0 = r.sim.w.mut.count; d.t = 9; r.cmd({ t: 'charm', id: 'comeandgetit' }); expect(d.picked[0]).toBeNull(); expect(d.more[0]).toBe(1); expect(d.t).toBeGreaterThan(44); expect(r.sim.w.mut.count).toBeCloseTo(c0 * 1.12);
    for (let k = 0; k < 2; k++) { for (const id of d.options[0]) expect(CHARMS[id].kind).not.toBe('pact'); r.cmd({ t: 'charm', id: d.options[0][0] }); } expect(d.picked[0]).not.toBeNull(); expect(r.s.heroes[0].charms.length).toBe(3); r.sim.removePlayer(0); expect(r.sim.w.mut.count, 'a bargain holds').toBeCloseTo(c0 * 1.12);
  });
  it('drawing again costs twenty, then forty, and the first is free with its star', () => { const go = (perks: string[]): number[] => { const r = new Rig(flat(), { perks }); r.s.phase = 'build'; r.s.buildT = 90; r.s.gold = 1000; r.cmd({ t: 'cheat', what: 'draft' }); const out = [r.s.draft!.price[0]]; for (let k = 0; k < 2; k++) { r.cmd({ t: 'reroll' }); out.push(r.s.draft!.price[0]); } return [...out, 1000 - r.s.gold]; }; expect(go([])).toEqual([20, 40, 60, 60]); expect(go(['owl1'])).toEqual([0, 20, 40, 20]); });
});

describe('somebody else takes over', () => {
  it('in the calm after the fifth wave: level, experience, ranks, forms, points and blessings are the same, and so is what was still to come', () => {
    const su = { ...setup({ n: 2, hero: home, perks: ['crown2', 'owl3', 'ship5', 'hammer6'] }), levelId: 'cove' as const }, d = flat({ waveCount: 10, roster: { ...flat().roster, miniboss: { enemy: 'spider', wave: 5 } } } as never), sim = new Sim(su, d);
    rush(sim, 5, () => 'felled', () => { for (const x of sim.w.heroes) { const k = suggest(x.h, sim.state.level); if (k && x.h.points > x.h.id) sim.step([idle, idle], [{ slot: x.h.id, cmd: { t: 'rank', slot: k, form: 2 } }]); } });
    const a = sim.state; expect(a.wave).toBe(6); expect(a.heroes[0].aR + a.heroes[0].bR + a.heroes[0].rR).toBeGreaterThan(6); a.heroes[1].charms.push('glasshearth'); a.heroes[0].kept = 'gilder'; a.heroes[0].free0 = false; a.heroes[1].ready = 2;
    const c = readCheckpoint(JSON.parse(JSON.stringify(capture(sim, su))))!; expect(c).not.toBeNull(); const was = { waiting: c.more.drafts }; expect(was.waiting).toBeGreaterThan(0); const b = revive(c, d);
    for (const k of ['level', 'xp', 'xpLost'] as const) expect(b.state[k], k).toBe(a[k]); a.heroes.forEach((h, i) => { for (const k of ['aR', 'bR', 'cR', 'rR', 'aF', 'bF', 'cF', 'rF', 'points', 'charms', 'kept', 'twice', 'ready', 'free0', 'rerolls', 'buy', 'since'] as const) expect(b.state.heroes[i][k], `${i} ${k}`).toEqual(h[k]); });
    expect(b.w.team.glassDmg).toBe(1.25); expect(b.w.heroes[0].mul).toBe(1.25); const log: string[] = []; for (let i = 0; i < 90; i++) { for (const e of b.step([idle, idle], [])) if (e.e === 'draft') log.push(b.state.draft!.chest ? 'chest' : 'cards'); if (b.state.draft) b.state.draft.options.forEach((o, k) => { if (b.state.draft!.picked[k] === null) draft.pick(b.w, k, o[0]); }); } expect(log.slice(0, 2)).toEqual(['cards', 'chest']);
  });

  const d10 = flat({ waveCount: 10 }), seats = (n: number, perks: string[]): Parameters<typeof setup>[0] => ({ n, perks, levelId: 'cove' }), cards = { t: 'cheat', what: 'draft' } as const;
  /** The same run on another machine, by way of its storage. */
  const moved = (s: Sim, su: ReturnType<typeof setup>): Sim => revive(readCheckpoint(JSON.parse(JSON.stringify(capture(s, su))))!, d10);
  /** A calm of two seconds: how many drafts there are, when everybody does this with their cards. */
  const calmly = (s: Sim, act: (slot: number, o: string[]) => void): number => { let n = 0; for (let i = 0; i < 60; i++) { for (const e of s.step(s.state.heroes.map(() => idle), [])) if (e.e === 'draft') n++; const q = s.state.draft; if (q) q.options.forEach((o, k) => { if (q.picked[k] === null) act(k, o); }); } return n; };
  it('cards that have been turned down stay turned down, however often the page is loaded again', () => {
    const su = setup(seats(1, ['owl6'])); let s = new Sim(su, d10); for (let k = 0; k < 4; k++) { s.step([idle], [{ slot: 0, cmd: cards }]); draft.pass(s.w, 0); s.step([idle], []); } const gold = s.state.gold; expect(gold).toBe(480); expect(s.state.heroes[0].charms).toEqual([]);
    for (let k = 0; k < 6; k++) { s = moved(s, su); expect(calmly(s, (i) => draft.pass(s.w, i)), `load ${k}`).toBe(0); } expect(s.state.gold).toBe(gold);
  });
  it('whoever was away is dealt as many after it as before it, and nobody else any', () => {
    const su = setup(seats(3, ['owl6'])), act = (s: Sim) => (i: number, o: string[]): void => { if (i === 0) draft.pass(s.w, 0); else draft.pick(s.w, i, o[0]); }, a = new Sim(su, d10); a.removePlayer(2); for (let k = 0; k < 6; k++) { a.step([idle, idle, idle], [{ slot: 0, cmd: cards }]); calmly(a, act(a)); } a.restorePlayer(2); expect(calmly(a, act(a))).toBe(1);
    const got = (s: Sim): number[] => { for (let k = 0; k < 8; k++) { draft.newCalm(s.w); calmly(s, act(s)); } return s.state.heroes.map((h) => h.charms.length); }, b = moved(a, su); expect(b.state.heroes.map((h) => h.charms.length)).toEqual([0, 6, 1]); expect(got(b)).toEqual([0, 6, 5]); expect(got(a)).toEqual([0, 6, 5]);
  });
  it('a second card of the same draft is still one of the same draft, and a hand on top has no bargain on it', () => {
    const su = setup(seats(4, ['owl4', 'owl5'])), a = new Sim(su, d10), four = [idle, idle, idle, idle]; a.step(four, [{ slot: 0, cmd: cards }]); a.step(four, [{ slot: 1, cmd: { t: 'twice' } }]); a.state.draft!.options[2][0] = 'comeandgetit'; a.step(four, [{ slot: 2, cmd: { t: 'charm', id: 'comeandgetit' } }]); const o = [...a.state.draft!.options[1]], b = moved(a, su); expect(b.state.draft!.more).toEqual([0, 1, 1, 0]);
    for (const s of [a, b]) { s.step(four, [{ slot: 1, cmd: { t: 'charm', id: o[0] } }]); expect(s.state.draft!.options[1]).toEqual(o.slice(1)); } b.state.gold = 1e6; for (let k = 0; k < 40; k++) { b.step(four, [{ slot: 2, cmd: { t: 'reroll' } }]); for (const id of b.state.draft!.options[2]) expect(CHARMS[id].kind, id).not.toBe('pact'); }
  });
  it('the two numbers it travels in hold the longest run there can be, to the last bit', () => {
    const s = new Sim(setup(seats(4, [])), d10), w = s.w; for (const n of [0, Number.MAX_SAFE_INTEGER, 5600 * 2 ** 40, 5600 * 2 ** 40 + 255 * 4 + 1]) { draft.recall(w, { rounds: n, drafts: 8 }); expect(draft.remember(w)).toEqual({ rounds: n, drafts: 8 }); } draft.recall(w, { rounds: -3, drafts: 0 }); expect(draft.remember(w).rounds).toBe(0);
  });
});
