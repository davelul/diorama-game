/** The composer and the rosters (docs/round4/monsters.md 9): what every island promises, for every seed. */
import { describe, expect, it } from 'vitest';
import { ENEMIES, isBoss, isFlyer } from '@/content/enemies';
import { NO_MODS } from '@/content/mutators';
import { ENEMY_IDS } from '@/sim/types';
import { LEVEL_ORDER, loadDef } from '@/levels';
import { CAMPAIGN } from '@/content/rosters';
import { TOWERS } from '@/content/towers';
import type { Roster } from '@/levels/types';
import type { EnemyId, LevelId, WaveTheme } from '@/sim/types';
import { composeWave, composeWaves, FLOCK, previewOf, SKY_FIRST, skyWaves, themeFor, type WavePlan } from '@/sim/waves';

type Id = Exclude<LevelId, 'testbed'>;
const IDS = Object.keys(CAMPAIGN) as Id[], GATES: Partial<Record<Id, { paths: number; airPaths: number }>> = { cove: { paths: 1, airPaths: 2 }, oasis: { paths: 3, airPaths: 2 }, workshop: { paths: 3, airPaths: 3 } };
const gates = (id: Id): { paths: number; airPaths: number } => GATES[id] ?? { paths: 2, airPaths: 2 };
const plan = (id: Id, w: number, seed: number, players = 1, mods = NO_MODS): WavePlan => composeWave(CAMPAIGN[id].roster, w, CAMPAIGN[id].waveCount, 'proper', players, seed, { ...gates(id), tune: CAMPAIGN[id].tune, mods });
const count = (p: WavePlan, f: (e: EnemyId) => boolean): number => p.groups.reduce((n, g) => n + (f(g.enemy) ? g.count : 0), 0), might = (p: WavePlan, f: (e: EnemyId) => boolean): number => p.groups.reduce((n, g) => n + (f(g.enemy) ? g.count * (g.hp ?? 1) : 0), 0);

describe('the table of rosters', () => {
  it('is what the islands play', async () => {
    /* two islands still carry the roster of round three in their own def.ts; this list goes when they spread CAMPAIGN as the others do */ const OLD: string[] = ['stave', 'garden'];
    for (const id of LEVEL_ORDER) { const d = await loadDef(id), c = CAMPAIGN[id as Id]; expect({ paths: d.paths.length, airPaths: d.airPaths.length }, id).toEqual(gates(id as Id)); if (OLD.includes(id)) continue; expect(d.roster, id).toBe(c.roster); expect([d.waveCount, d.startGold], id).toEqual([c.waveCount, c.startGold]); }
  });
});

describe('the rosters of the twelve islands', () => {
  it('never teach two new kinds the same wave, nor anybody at half-time, and at most three the campaign has not shown', () => {
    const met = new Set<EnemyId>();
    for (const id of IDS) {
      const r = CAMPAIGN[id].roster, fresh = [...new Set([...r.intro.map((i) => i.enemy), r.miniboss!.enemy, r.boss.enemy, ...(r.boss.with ?? []).map((x) => x.enemy)])].filter((e) => !met.has(e));
      // the three that come as a boss before they come as a crowd are met as that, and the first island teaches everything it has
      if (id !== 'cove') expect(r.intro.filter((i) => fresh.includes(i.enemy)).length, `${id}: ${fresh}`).toBeLessThanOrEqual(3);
      for (let w = 1; w < CAMPAIGN[id].waveCount; w++) { const at = r.intro.filter((i) => i.wave === w), what = `${id} ${w}`;
        if (w > 1 && id !== 'workshop') expect(at.length, what).toBeLessThanOrEqual(1); expect(at.filter((i) => fresh.includes(i.enemy)).length, what).toBeLessThanOrEqual(id === 'cove' || w > 1 ? 1 : 2);
        expect(at.filter((i) => isFlyer(i.enemy)).length, `${what}: two flyers`).toBeLessThanOrEqual(1); expect(at.some((i) => i.enemy === 'knight') && at.some((i) => i.enemy === 'shade'), what).toBe(false); }
      expect(r.intro.some((i) => i.wave === r.miniboss!.wave), id).toBe(false); fresh.forEach((e) => met.add(e));
    }
    for (const e of ENEMY_IDS) if (!ENEMIES[e].tags.includes('minion')) expect(met.has(e), `${e} is met somewhere`).toBe(true);
  });
  it('have somebody who flies, and three towers the island is kind to', () => {
    for (const id of IDS) { expect(CAMPAIGN[id].roster.intro.some((i) => isFlyer(i.enemy)), id).toBe(true); expect(CAMPAIGN[id].roster.suits, id).toHaveLength(3); for (const t of CAMPAIGN[id].roster.suits!) expect(TOWERS[t], t).toBeTruthy(); }
  });
});

describe('the promise of the sky', () => {
  it('one of the last waves comes from the air, on every island, for 200 seeds', () => {
    for (const id of IDS) for (let seed = 1; seed <= 200; seed++) {
      const { roster, waveCount } = CAMPAIGN[id], sky = skyWaves(roster, waveCount, seed), first = Math.min(...roster.intro.filter((i) => isFlyer(i.enemy)).map((i) => i.wave)); expect(sky.length, id).toBeGreaterThan(0);
      for (const w of sky) { expect(w > first && w < waveCount && w !== roster.miniboss!.wave && !roster.intro.some((i) => i.wave === w), `${id} ${w}`).toBe(true); expect(themeFor(roster, w, waveCount, seed)).toBe('air'); }
      const free = []; for (let w = first + 1; w < waveCount; w++) if (w !== roster.miniboss!.wave && !roster.intro.some((i) => i.wave === w)) free.push(w); expect(free.slice(-3)).toContain(sky[sky.length - 1]); if (free.length >= 6) expect(sky[0]).toBe(free[0]);
    }
  });
  it('the promise is half a wave with wings or more, except where a roster holds them back', () => {
    for (const id of IDS) for (let seed = 1; seed <= 20; seed++) { const w = skyWaves(CAMPAIGN[id].roster, CAMPAIGN[id].waveCount, seed).at(-1)!, p = plan(id, w, seed), cost = (f: (e: EnemyId) => boolean): number => p.groups.reduce((n, g) => n + (f(g.enemy) ? g.count * ENEMIES[g.enemy].cost * (g.hp ?? 1) : 0), 0); expect(p.groups.some((g) => isFlyer(g.enemy)), `${id} ${w}`).toBe(true); if (!CAMPAIGN[id].roster.most) expect(cost(isFlyer) / cost(() => true), `${id} ${w}`).toBeGreaterThan(0.45); }
  });
  it('holds in the later laps of endless as well, and no theme comes twice running', () => {
    const own = new Set<WaveTheme>(['debut', 'miniboss', 'boss']);
    for (const id of IDS) for (let seed = 1; seed <= 12; seed++) { const { roster, waveCount: n } = CAMPAIGN[id]; let last: WaveTheme = 'boss'; const air = [0, 0, 0]; for (let w = 1; w <= n * 3; w++) { const th = plan(id, w, seed).theme; if (!own.has(th)) expect(th === last, `${id} ${w} ${th}`).toBe(false); if (th === 'air') air[Math.floor((w - 1) / n)]++; last = th; } for (const a of air) expect(a, id).toBeGreaterThan(0); }
  });
});

describe('those with wings', () => {
  it('never leave their gate in the first two and a half seconds, and come in their own numbers', () => {
    const wrong: string[] = []; for (const id of IDS) for (const players of [1, 2, 4]) for (let seed = 1; seed <= 24; seed++) for (let w = 1; w <= CAMPAIGN[id].waveCount + 3; w++) {
      const p = plan(id, w, seed, players), no = (ok: boolean, what: string): void => { if (!ok) wrong.push(`${id} wave ${w} seed ${seed} team ${players}: ${what}`); }; let bats = 0;
      for (const g of p.groups) {
        no(g.count > 0 && Number.isInteger(g.count) && g.every > 0, `${g.count} ${g.enemy}`); if (!isFlyer(g.enemy) || isBoss(g.enemy)) continue; no(g.at >= SKY_FIRST, `${g.enemy} at ${g.at}`);
        if (g.enemy === 'bats') { bats += g.count; no(g.count >= FLOCK.least && g.count <= FLOCK.group && (g.hp ?? 1) <= FLOCK.tough, `a flock of ${g.count}, ${g.hp}`); } if (g.count > 1) no(g.every >= (g.enemy === 'balloon' ? 2.6 : g.enemy === 'wyvern' ? 3 : 0.16), `${g.enemy} every ${g.every}`);
      }
      no(bats <= FLOCK.wave && bats <= (CAMPAIGN[id].roster.most?.bats ?? 48), `${bats} bats`);
    }
    expect(wrong).toEqual([]);
  });
  it('are alone in the air the first time one of them shows itself', () => {
    for (const id of IDS) for (let seed = 1; seed <= 40; seed++) for (const i of CAMPAIGN[id].roster.intro) if (isFlyer(i.enemy) && i.wave > 1) { const p = plan(id, i.wave, seed), ours = p.groups.filter((g) => g.enemy === i.enemy); expect(p.groups.filter((g) => isFlyer(g.enemy) && g.enemy !== i.enemy), `${id} ${i.wave}`).toEqual([]); if (!CAMPAIGN[id].roster.most?.[i.enemy] && CAMPAIGN[id].roster.intro.filter((x) => x.wave === i.wave).length < 2) expect(ours.length, `${i.enemy} opens, and comes again`).toBeGreaterThanOrEqual(2); if (ENEMIES[i.enemy].cost >= 8) for (const g of ours) expect(g.count).toBe(1); }
  });
  it('an open window lets in the flyers of the island in turn, never one it has not shown', () => {
    for (const id of IDS) for (let w = 1; w <= CAMPAIGN[id].waveCount; w++) { const a = plan(id, w, 7), b = plan(id, w, 7, 1, { ...NO_MODS, moths: 0.15 }), extra = b.groups.slice(0).filter((g) => isFlyer(g.enemy)); if (!CAMPAIGN[id].roster.most) expect(might(b, isFlyer), `${id} ${w}`).toBeGreaterThan(might(a, isFlyer)); const own = CAMPAIGN[id].roster.intro.filter((i) => isFlyer(i.enemy)).map((i) => i.enemy); for (const g of extra) expect(own.includes(g.enemy) || g.enemy === 'bats' || g.enemy === CAMPAIGN[id].roster.visit?.enemy || isBoss(g.enemy) || g.enemy === CAMPAIGN[id].roster.miniboss!.enemy, `${id} ${w} ${g.enemy}`).toBe(true); }
  });
});

describe('two new characters of a wave, a visit, and a team', () => {
  const only = (enemy: EnemyId, wave = 1): Roster => ({ threat: 6, intro: [{ enemy: 'ant', wave: 1, weight: 1 }, { enemy, wave, weight: 1 }, { enemy: enemy === 'knight' ? 'mold' : 'sapper', wave: 1, weight: 0.6 }], miniboss: { enemy: 'stag', wave: 3 }, boss: { enemy: 'mouse' } });
  const find = (r: Roster, theme: WaveTheme): WavePlan => { for (let seed = 1; seed < 400; seed++) for (let w = 4; w < 12; w++) if (themeFor(r, w, 12, seed) === theme) return composeWave(r, w, 12, 'proper', 1, seed, { paths: 2, airPaths: 2 }); throw new Error(`no ${theme}`); };
  it('the shield wall: doors three abreast first, somebody in their lee, and a second row later', () => {
    const p = find(only('knight'), 'wall'), doors = p.groups.filter((g) => g.enemy === 'knight' && g.lane !== undefined), front = doors.filter((g) => g.at < 1); expect(front.map((g) => g.lane).sort()).toEqual([-1, 0, 1]); expect(new Set(front.map((g) => g.path)).size).toBe(1); expect(doors.length).toBeGreaterThan(3); const lee = p.groups.filter((g) => g.enemy === 'mold' && g.at === 2.5); expect(lee.length).toBeGreaterThan(0); expect(lee[0].path).toBe(front[0].path);
  });
  it('the airlift: two beats of balloons, and runners when the first of them land', () => {
    const p = find(only('balloon'), 'drop'), loads = p.groups.filter((g) => g.enemy === 'balloon'), run = p.groups.filter((g) => g.enemy === 'sapper' || g.enemy === 'ant'); expect(loads.length).toBeGreaterThanOrEqual(2); expect(run.some((g) => Math.abs(g.at - 4) < 0.01)).toBe(true); expect(loads[loads.length - 1].at).toBeGreaterThan(8);
  });
  it('nobody is a wall or an airlift where nobody carries a door or flies a balloon', () => {
    for (const id of IDS) for (let seed = 1; seed < 40; seed++) for (let w = 1; w <= CAMPAIGN[id].waveCount; w++) { const th = themeFor(CAMPAIGN[id].roster, w, CAMPAIGN[id].waveCount, seed); if (th === 'wall') expect(CAMPAIGN[id].roster.intro.some((i) => i.enemy === 'knight' && i.wave <= w)).toBe(true); if (th === 'drop') expect(CAMPAIGN[id].roster.intro.some((i) => i.enemy === 'balloon' && i.wave <= w)).toBe(true); }
  });
  it('half-time in the temple is a shield wall of four', () => { const p = plan('temple', 6, 3), d = p.groups.filter((g) => g.enemy === 'knight'); expect(d.reduce((n, g) => n + g.count, 0)).toBe(4); expect(new Set(d.map((g) => g.lane)).size).toBe(3); expect(p.theme).toBe('miniboss'); });
  it('two moths visit the mill in wave 4, on top of everything, and only the first time round', () => {
    for (let seed = 1; seed < 30; seed++) { const p = plan('mill', 4, seed); expect(count(p, (e) => e === 'moth')).toBe(2); expect(count(plan('mill', 4, seed, 4), (e) => e === 'moth')).toBe(4); expect(count(plan('mill', 15, seed), (e) => e === 'moth')).toBe(0); expect(count(plan('mill', 5, seed), (e) => e === 'moth')).toBe(0); }
  });
  it('the same seed is the same waves, whoever works them out', () => {
    for (const id of IDS) { const { roster, waveCount } = CAMPAIGN[id], a = composeWaves(roster, waveCount, 'infestation', 3, 4242, gates(id)), b = composeWaves(roster, waveCount, 'infestation', 3, 4242, gates(id)); expect(a).toEqual(b); }
  });
  it('the card shows every kind of the wave, with its number', () => { const p = plan('workshop', 12, 5), v = previewOf(p.groups); expect(v.reduce((n, x) => n + x.count, 0)).toBe(count(p, () => true)); expect(new Set(v.map((x) => x.enemy + x.path)).size).toBe(v.length); });
});
