/** Awakened towers (towers.md 2.2, 4, 10.2): who may wake which, what it costs whom, and the clock of the great moment. */
import { describe, expect, it } from 'vitest';
import { holds } from '@/content/hand';
import { priceOf, TOWERS, towersBuilt, towerStats, wakeOf } from '@/content/towers';
import { cleanCommand } from '@/net/protocol';
import { capture, readCheckpoint, revive } from '@/net/revive';
import { mayWake } from '@/sim/plots';
import { player } from '@/sim/setup';
import { jamTower } from '@/sim/towers/core';
import { TOWER_IDS, TOP_LEVEL, type SimEvent, type TowerId } from '@/sim/types';
import type { Mob, TowerX } from '@/sim/world';
import { finite, flat, Rig, setup } from './sim-util';

const all = '1'.repeat(24), lost = (m: Mob): number => m.e.maxHp - m.e.hp;
/** `n` players who know how to wake everything, or what `craft` says they know */
const crew = (n = 1, craft = all): Rig => { const r = new Rig(flat(), { players: Array.from({ length: n }, (_, i) => player({ playerId: `p${i}`, name: `P${i}`, color: i, craft })) }); r.s.gold = 1e6; for (const h of r.s.heroes) { h.x = h.px = -20; h.z = h.pz = 20; } return r; };
/** by whom, from nothing to awake. Returns the tower, whatever it got to */
const wake = (r: Rig, plot: number, type: TowerId = 'watch', slot = 0, branch: 'a' | 'b' = 'a', top = TOP_LEVEL): TowerX => { r.cmd({ t: 'build', plot, tower: type }, slot); for (let l = 2; l <= top; l++) r.cmd({ t: 'upgrade', plot, branch: l === 4 ? branch : undefined }, slot); return r.sim.towerAt(plot)!; };
const wakes = (ev: SimEvent[]): (SimEvent & { e: 'wake' })[] => ev.filter((e): e is SimEvent & { e: 'wake' } => e.e === 'wake');
/** everybody out of the way, so that only the tower does anything */
const alone = (r: Rig): Rig => { for (const h of r.s.heroes) { h.x = -28; h.z = 24; } return r; };

describe('who may wake a tower', () => {
  it('whoever has learned how, one each, and a friend’s does not count', () => {
    const r = crew(2), a = wake(r, 0); expect(a.t.level).toBe(5); expect(a.t.by).toBe(0); expect(r.s.heroes[0].woke).toBe('watch'); const b = wake(r, 1, 'thimble'); expect(b.t.level).toBe(4); expect(mayWake(r.s, 0, b.t)).toBe('taken'); expect(mayWake(r.s, 1, b.t)).toBe('ok'); r.cmd({ t: 'upgrade', plot: 1 }, 1); expect(b.t.level).toBe(5); expect(b.t.by).toBe(1); expect(r.s.heroes.map((h) => h.woke)).toEqual(['watch', 'thimble']);
    const q = crew(1, '1' + '0'.repeat(22) + 'w'); expect(wake(q, 0, 'thimble').t.level).toBe(4); expect(mayWake(q.s, 0, q.s.towers[0])).toBe('asleep'); q.run(1); const gold = q.s.gold; expect(q.cmd({ t: 'upgrade', plot: 0 }).some((e) => e.e === 'denied')).toBe(true); expect(q.s.gold).toBe(gold); expect(mayWake(q.s, 0, { ...q.s.towers[0], type: 'mortar' })).toBe('ok');   // w: the first time is free
  });
  it('with the star for it two, and the second one costs half as much again', () => { const r = crew(); r.s.heroes[0].buy |= 4; const one = (wake(r, 0), wake(r, 1, 'thimble', 0, 'a', 4)); const full = wakeOf('thimble', 'a').cost; expect(priceOf(r.s, 0, 'thimble', 5, 'a')).toBe(Math.round(full * 1.5)); r.cmd({ t: 'upgrade', plot: 1 }); expect(one.t.level).toBe(5); expect(wake(r, 2, 'lens').t.level).toBe(4); });
  it('sold, the place is free again, and so is the right to wake the same one once more', () => { const r = crew(); wake(r, 0); r.cmd({ t: 'sell', plot: 0 }); const b = wake(r, 1); expect(b.t.level).toBe(5); expect(r.s.heroes[0].woke).toBe('watch'); });
  it('whoever leaves leaves it awake, and takes up nobody’s place', () => { const r = crew(2), a = wake(r, 0, 'watch', 1); r.sim.removePlayer(1); r.run(0.1); expect(a.t.level).toBe(5); expect(a.t.by).toBe(-1); expect(wake(r, 1).t.level).toBe(5); const m = r.dummy('beetle', 20); alone(r); expect(wakes(r.run(14)).some((e) => e.id === a.t.id)).toBe(true); expect(lost(m)).toBeGreaterThan(300); });
  it('a line that goes down for a moment gives nobody a second place: whoever comes back has what they had', () => {
    const r = crew(2); for (const [plot, type] of [[0, 'watch'], [1, 'thimble'], [2, 'lens']] as const) { wake(r, plot, type, 1); r.sim.removePlayer(1); r.run(0.2); expect(r.s.towers[0].by).toBe(-1); expect(r.s.towers.some((t) => t.by === 1 && t.level === 5)).toBe(false); r.sim.restorePlayer(1); expect(r.s.towers[0].by).toBe(1); } expect(r.s.towers.map((t) => t.level)).toEqual([5, 4, 4]); expect(mayWake(r.s, 1, r.s.towers[1])).toBe('taken'); expect(mayWake(r.s, 0, r.s.towers[1])).toBe('ok');
    r.sim.removePlayer(1); r.cmd({ t: 'sell', plot: 0 }, 0); r.sim.restorePlayer(1); expect(mayWake(r.s, 1, r.s.towers[0])).toBe('ok');   // sold meanwhile: the place is free
  });
  it('but somebody new in the same seat starts with a free place', () => { const r = crew(2), a = wake(r, 0, 'watch', 1); r.sim.removePlayer(1); r.s.heroes[1].playerId = 'new'; r.sim.restorePlayer(1); r.sim.reseat(1, player({ playerId: 'new', craft: all })); r.run(1); expect(a.t.by).toBe(-1); expect(wake(r, 1, 'thimble', 1).t.level).toBe(5); r.sim.removePlayer(1); r.sim.restorePlayer(1); expect(r.s.towers.map((t) => t.by)).toEqual([-1, 1]); });
  it('two who pour at the same time cannot both have the one place of one of them', () => { const r = crew(2), a = wake(r, 0, 'watch', 0, 'a', 4), b = wake(r, 1, 'watch', 0, 'b', 4); r.s.plots[0].by = 0; r.s.plots[0].poured = 50; expect(mayWake(r.s, 0, b.t)).toBe('taken'); expect(mayWake(r.s, 0, a.t)).toBe('ok'); expect(mayWake(r.s, 1, b.t)).toBe('ok'); });
  it('chosen on two towers, it is the one with the first coin in it', () => { const r = crew(2), a = wake(r, 0, 'watch', 0, 'a', 4), b = wake(r, 5, 'watch', 0, 'b', 4); for (const plot of [0, 5]) { r.cmd({ t: 'select', plot, tower: 'watch' }, 0); expect(r.s.plots[plot]).toMatchObject({ by: 0, want: 'watch', poured: 0 }); expect(r.s.plots[plot].cost).toBeGreaterThan(100); } const at = [0, 5]; r.s.heroes.forEach((h, i) => { const p = r.sim.def.plots[at[i]]; h.x = h.px = p.x; h.z = h.pz = p.z + 1.5; r.input[i].pour = true; }); r.run(12); expect([a.t.level, b.t.level].sort()).toEqual([4, 5]); expect([a, b].find((t) => t.t.level === 5)!.t.by).toBe(0); expect(r.s.plots.reduce((n, p) => n + p.poured, 0)).toBe(0); });
});

describe('whose order it is', () => {
  const pour = (r: Rig, slot: number, sec: number): void => { const h = r.s.heroes[slot], p = r.sim.def.plots[0]; h.x = h.px = p.x; h.z = h.pz = p.z + 1.5; r.input[slot].pour = true; r.run(sec); r.input[slot].pour = false; h.x = -20; h.z = 20; };
  it('whoever chooses it has ordered it, and keeps it while a friend pours along', () => {
    const r = crew(2); r.cmd({ t: 'select', plot: 0, tower: 'lens' }, 0); const q = r.s.plots[0]; expect(q.by).toBe(0); pour(r, 1, 0.4); expect(q.by).toBe(0); expect(q.poured).toBeGreaterThan(0); const n = q.poured; r.cmd({ t: 'select', plot: 0, tower: 'watch' }, 1); expect(q.by).toBe(1); expect(q.poured).toBe(Math.min(n, q.cost)); pour(r, 0, 3); const t = r.sim.towerAt(0)!; expect(t.t.type).toBe('watch'); expect(t.t.by).toBe(1); expect(q.by).toBe(-1);
  });
  it('a friend for whom it is cheaper gets the rest back into the chest, and not a coin is lost', () => {
    const r = crew(2); r.cmd({ t: 'select', plot: 0, tower: 'lens' }, 0); const q = r.s.plots[0], before = r.s.gold + q.poured, spent = r.s.stats.spent - q.poured; r.s.gold -= q.cost - 1; q.poured = q.cost - 1; r.s.stats.spent += q.poured; r.s.heroes[1].buy |= 1; r.s.heroes[1].free0 = true; r.cmd({ t: 'select', plot: 0, tower: 'lens' }, 1); expect(q.cost).toBeLessThan(10); expect(q.poured).toBe(q.cost); expect(r.s.gold + q.poured).toBe(before); expect(r.s.stats.spent - q.poured).toBe(spent);
  });
  it('whoever thinks of something cheaper loses nothing either, bought at once or not', () => {
    const sum = (r: Rig): number => r.s.gold + r.s.plots.reduce((a, q) => a + q.poured, 0) + r.s.towers.reduce((a, t) => a + t.invested, 0), put = (r: Rig, tower: TowerId, n: number, branch?: 'a' | 'b'): void => { r.cmd({ t: 'select', plot: 0, tower, branch }, 0); const q = r.s.plots[0]; expect(q.cost).toBeGreaterThan(n); q.poured = n; r.s.gold -= n; r.s.stats.spent += n; };
    for (const first of ['select', 'build'] as const) { const r = crew(); put(r, 'leyden', 78); const all = sum(r); if (first === 'select') { r.cmd({ t: 'select', plot: 0, tower: 'watch' }, 0); expect(r.s.plots[0].poured).toBe(r.s.plots[0].cost); expect(sum(r)).toBe(all); } r.cmd({ t: 'build', plot: 0, tower: 'watch' }, 0); expect(r.sim.towerAt(0)?.t.type).toBe('watch'); expect(sum(r), first).toBe(all); expect(r.s.stats.spent).toBe(r.s.towers[0].invested + r.s.plots[0].poured); }
    const f = crew(); put(f, 'lens', 57); f.s.heroes[0].free0 = true; const before = sum(f); f.cmd({ t: 'build', plot: 0, tower: 'lens' }, 0); expect(f.sim.towerAt(0)?.t.type).toBe('lens'); expect(sum(f)).toBe(before); expect(f.s.heroes[0].free0).toBe(false);   // it has become free meanwhile
    const b = crew(); wake(b, 0, 'lens', 0, 'a', 3); const dear = priceOf(b.s, 0, 'lens', 4, 'b') > priceOf(b.s, 0, 'lens', 4, 'a') ? 'b' : 'a'; put(b, 'lens', priceOf(b.s, 0, 'lens', 4, dear) - 1, dear); const had = sum(b); b.cmd({ t: 'upgrade', plot: 0, branch: dear === 'a' ? 'b' : 'a' }, 0); expect(b.s.towers[0].level).toBe(4); expect(sum(b)).toBe(had);
  });
  it('coins left on something one does not have in hand do not build it, but they are good for something else', () => {
    const r = new Rig(flat(), { players: [player({ hand: ['watch', 'lens'] }), player({ playerId: 'p1', hand: ['watch', 'thimble'] })] }); r.s.gold = 1000; r.cmd({ t: 'select', plot: 0, tower: 'lens' }, 0); pour(r, 0, 0.5); const q = r.s.plots[0], n = q.poured; expect(n).toBeGreaterThan(0); pour(r, 1, 0.2); expect(q.poured).toBeGreaterThan(n); const m = q.poured;   // as long as it is somebody's order, a friend may help
    r.sim.removePlayer(0); r.cmd({ t: 'build', plot: 0, tower: 'lens' }, 1); const h = r.s.heroes[1], p = r.sim.def.plots[0]; h.x = h.px = p.x; h.z = h.pz = p.z + 1.5; r.run(1); r.input[1].pour = true; const ev = r.run(4); expect(r.s.towers).toHaveLength(0); expect(q).toMatchObject({ by: -1, want: 'lens', poured: m }); expect(ev.some((e) => e.e === 'denied' && e.why === 'hand' && e.by === 1)).toBe(true);
    r.input[1].pour = false; r.run(0.1); const gold = r.s.gold + q.poured; r.cmd({ t: 'build', plot: 0, tower: 'watch' }, 1); expect(r.sim.towerAt(0)?.t).toMatchObject({ type: 'watch', by: 1 }); expect(r.s.gold + q.poured + r.s.towers[0].invested).toBe(gold);
  });
  it('whatever four people order, take back, sell and walk away from: no coin comes or goes, nobody has more awake than their due, nobody builds what they do not carry', () => {
    let seed = 7; const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x80000000) * n); }; const kinds = towersBuilt(), due = [1, 1, 2, 0];
    for (let g = 0; g < 14; g++) {
      const r = new Rig(flat(), { players: [0, 1, 2, 3].map((i) => player({ playerId: `p${i}`, color: i, craft: ['1', '2', 'c', '0'][i].repeat(24), perks: i === 1 ? ['hammer5'] : i === 2 ? ['hammer6'] : [], hand: kinds.filter((_, k) => (k + i) % 3) })) }); r.s.gold = 9000; const sum = (): number => r.s.gold + r.s.plots.reduce((n, q) => n + q.poured, 0) + r.s.towers.reduce((n, t) => n + t.invested, 0), log: string[] = [];
      for (let k = 0; k < 260; k++) {
        const slot = rnd(5) < 3 ? 0 : rnd(4), plot = rnd(2) ? 1 : rnd(r.s.plots.length), what = rnd(9), h = r.s.heroes[slot], before = sum(), had = r.s.towers.length, ev: SimEvent[] = [], tower = kinds[rnd(kinds.length)], branch = rnd(3) ? (['a', 'b'] as const)[rnd(2)] : undefined;
        if (what === 0) ev.push(...r.cmd({ t: 'build', plot, tower }, slot)); else if (what < 3) ev.push(...r.cmd({ t: 'upgrade', plot, branch }, slot)); else if (what === 3) ev.push(...r.cmd({ t: 'select', plot, tower, branch }, slot)); else if (what === 4 && !rnd(5)) ev.push(...r.cmd({ t: 'sell', plot }, slot)); else if (what === 5) { if (h.state === 'gone') r.sim.restorePlayer(slot); else if (!rnd(2)) r.sim.removePlayer(slot); }
        else if (h.state === 'alive') { const p = r.sim.def.plots[plot]; h.x = h.px = p.x; h.z = h.pz = p.z + 1; r.input[slot].pour = true; ev.push(...r.run((4 + rnd(40)) / 30)); r.input[slot].pour = false; } log.push(`${slot} ${what} ${plot} ${tower} ${branch ?? ''}`);
        const now = `game ${g}: ${log.slice(-6).join(' | ')}`; if (ev.some((e) => e.e === 'sell')) expect(sum(), now).toBeLessThanOrEqual(before); else expect(sum(), now).toBe(before); expect(r.s.gold, now).toBeGreaterThanOrEqual(0);
        for (const o of r.s.heroes) { let n = 0; for (const t of r.s.towers) if (t.by === o.id && t.level === 5) n++; for (const [i, q] of r.s.plots.entries()) if (q.by === o.id && q.poured > 0 && r.sim.towerAt(i)?.t.level === 4) n++; expect(n, now).toBeLessThanOrEqual(due[o.id]); } if (r.s.towers.length > had) { const t = r.s.towers[r.s.towers.length - 1]; expect(holds(r.s.heroes[t.by].hand, t.type), `${now}: ${t.type}`).toBe(true); }
      } finite(r.s);
    }
  }, 30000);
  it('whoever leaves leaves the coins, and the next to pour takes it over', () => { const r = crew(2); r.cmd({ t: 'select', plot: 0, tower: 'lens' }, 1); pour(r, 1, 0.3); const q = r.s.plots[0], n = q.poured; r.sim.removePlayer(1); expect(q.by).toBe(-1); expect(q.poured).toBe(n); pour(r, 0, 0.2); expect(q.by).toBe(0); expect(q.poured).toBeGreaterThan(n); });
  it('what somebody does not have in hand they cannot order, and what nobody has built they cannot either', () => { const r = new Rig(flat(), { players: [player({ hand: ['watch', 'lens'] }), player({ playerId: 'p1', hand: ['thimble'] })] }); r.s.gold = 999; const no = r.cmd({ t: 'build', plot: 0, tower: 'thimble' }, 0); expect(no.find((e) => e.e === 'denied')).toMatchObject({ why: 'hand', by: 0 }); r.cmd({ t: 'build', plot: 0, tower: 'thimble' }, 1); expect(r.sim.towerAt(0)?.t.type).toBe('thimble'); });
});

describe('the great moment', () => {
  it('comes as often as it says, and the first one soon', () => {
    for (const [branch, every] of [['a', wakeOf('watch', 'a').every], ['b', wakeOf('watch', 'b').every]] as const) { const r = crew(); wake(r, 1, 'watch', 0, branch); alone(r).dummy('beetle', 30); const at: number[] = []; for (let i = 0; i < 30 * (every * 2 + 6); i++) for (const e of wakes(r.sim.step(r.input, []))) { at.push(r.s.time); expect(e.t).toBeLessThan(2); } expect(at.length).toBe(3); expect(at[0]).toBeLessThan(5); expect(at[1] - at[0]).toBeCloseTo(every, 0); expect(at[2] - at[1]).toBeCloseTo(every, 0); }
  });
  it('says how often in its own words', () => { for (const id of TOWER_IDS) for (const b of ['a', 'b'] as const) { const W = TOWERS[id].wake[b]; expect(W.desc.en, id).toContain('{n}'); expect(W.desc.no, id).toContain('{n}'); } });
  it('waits, ready, until there is somebody, and then does not wait a moment longer', () => {
    const r = crew(), t = wake(r, 1); alone(r); expect(wakes(r.run(30))).toHaveLength(0); expect(t.t.act).toBe(1); const m = r.dummy('beetle', 30), ev = r.run(0.2); expect(wakes(ev)).toHaveLength(1); expect(wakes(ev)[0]).toMatchObject({ id: t.t.id, x: t.t.x, z: t.t.z }); const h = lost(m); r.run(0.6); expect(lost(m) - h).toBeLessThan(300); r.run(0.3); expect(lost(m) - h).toBeGreaterThan(500);   // and the blow falls when it has been told
  });
  it('its clock stands still between waves and while it is stuck, and a jam lasts half as long on it', () => {
    const clock = (f: (r: Rig, t: TowerX) => void): number => { const r = crew(), t = wake(r, 1); alone(r).dummy('beetle', 30); r.run(5); const a = t.actCd; f(r, t); return a - t.actCd; };
    expect(clock((r) => r.run(3))).toBeCloseTo(3, 1); expect(clock((r, t) => { t.t.disabledT = 5; t.t.jam = 'web'; r.run(3, () => { t.t.disabledT = 5; }); })).toBeCloseTo(0, 5); expect(clock((r) => { r.s.phase = 'build'; r.s.buildT = 60; r.run(3); })).toBeCloseTo(0, 1);
    const r = crew(), t = wake(r, 1), u = wake(r, 2, 'watch', 0, 'b', 4); jamTower(r.sim.w, t, 6, 'web'); jamTower(r.sim.w, u, 6, 'web'); expect(t.t.disabledT).toBeCloseTo(u.t.disabledT / 2, 5);
  });
  it('a card of its owner brings it sooner, but never in less than half the time', () => { for (const [act, want] of [[1, 12], [0.75, 9], [0.1, 6]] as const) { const r = crew(); wake(r, 1); r.sim.w.heroes[0].m.act = act; alone(r).dummy('beetle', 30); const at: number[] = []; for (let i = 0; i < 30 * 30; i++) { r.sim.w.heroes[0].m.act = act; if (wakes(r.sim.step(r.input, [])).length) at.push(r.s.time); } expect(at[1] - at[0]).toBeCloseTo(want, 0); } });
  it('sold in the middle of drawing its bow, nothing more comes of it', () => { const r = crew(); wake(r, 1); const m = alone(r).dummy('beetle', 30); let n = 0; while (!wakes(r.sim.step(r.input, [])).length && n++ < 300); r.cmd({ t: 'sell', plot: 1 }); const h = lost(m); r.run(3); expect(lost(m) - h).toBeLessThan(200); });
  it('the lance goes through everybody in its way, whoever they are, to the edge of the island, and with the signature once more', () => {
    for (const [craft, more] of [[all, 0], ['4'.repeat(24), 1]] as const) {
      const r = crew(1, craft), t = wake(r, 1, 'watch', 0, 'a'), quiet = (): void => { t.cd = 1e9; }; alone(r); t.t.aim = 0; const big = r.dummy('mouse', 42), behind = r.dummy('pillbug', 47), fly = r.dummy('moth', 45), beside = r.dummy('pillbug', 24); r.sim.w.rebuild(); quiet(); let n = 0, ev: SimEvent[] = []; while (!wakes(ev).length && n++ < 300) { ev = r.sim.step(r.input, []); quiet(); }
      const e = wakes(ev)[0]; expect(Math.max(Math.abs(e.x2) / 30, Math.abs(e.z2) / 26)).toBeCloseTo(1, 3); r.run(1, quiet); const one = [big, behind, fly].map(lost); expect(one[0]).toBeCloseTo(520, 0); expect(one.filter((d) => d > 300).length, 'in its way').toBeGreaterThanOrEqual(2); expect(lost(beside)).toBe(0); r.run(1.2, quiet); expect([big, behind, fly].map(lost).map((d, i) => Math.round((d / (one[i] || 1)) * 10) / 10)[0]).toBe(1 + more * 0.5);
    }
  });
  it('goes on after a change of host where it was', () => {
    const r = crew(), t = wake(r, 1); alone(r).dummy('beetle', 30); r.run(9); const left = t.actCd, act = t.t.act; expect(act).toBeGreaterThan(0.1); expect(act).toBeLessThan(0.9); for (const m of r.sim.w.mobs) m.dead = true; r.s.phase = 'build'; r.s.buildT = 30; r.run(0.5); const set = setup({ players: r.sim.setup.players }), c = readCheckpoint(JSON.parse(JSON.stringify(capture(r.sim, set))))!, b = revive(c, flat()), u = b.towerAt(1)!; expect(u.t.level).toBe(5); expect(u.t.by).toBe(0); expect(u.t.act).toBeCloseTo(t.t.act, 1); expect(Math.abs(u.actCd - left)).toBeLessThan(0.6);
  });
});

describe('every tower there is', () => {
  it('goes the whole way in both branches, costs what it says, and works there without harm', () => {
    for (const id of towersBuilt()) for (const branch of ['a', 'b'] as const) {
      const r = crew(), D = TOWERS[id], plot = D.plot === 'path' ? 3 : 1, g = r.s.gold; r.tower(5, id === 'watch' ? 'thimble' : 'watch'); const was = r.s.gold, t = wake(r, plot, id, 0, branch), L = D.levels; expect([t.t.level, t.t.branch], id).toEqual([5, branch]); expect(t.t.craft).toBe(1); expect(was).toBe(g); const paid = was - r.s.gold; expect(paid, id).toBe(t.t.invested); expect(Math.abs(paid - (L[0].cost + L[1].cost + L[2].cost + D[branch].cost + D.wake[branch].cost)), id).toBeLessThanOrEqual(L[0].cost * 0.1);
      for (const s of [20, 24, 28, 32]) { r.spawn('beetle', s, { hp: 50 }); r.spawn('moth', s, { hp: 50 }); r.spawn('stag', s, { hp: 5 }); } r.run(16); finite(r.s);
    }
  }, 60000);
  it('is better awake than before, and its ways change something, each something else', () => {
    for (const id of towersBuilt()) { const D = TOWERS[id]; for (const b of ['a', 'b'] as const) { const x = towerStats(id, 4, b), y = towerStats(id, 5, b); for (const k of ['dmg', 'dps', 'hp', 'income', 'rate'] as const) expect(y[k], `${id}.${b} ${k}`).toBeGreaterThanOrEqual(x[k]); }
      const [p, q] = D.ways, both = JSON.stringify([p.v, q.v]); if (both === '[{},{}]') continue;   // not written yet
      expect(JSON.stringify(p.v)).not.toBe(JSON.stringify(q.v)); for (const b of ['a', 'b'] as const) { const s = (craft: number): Record<string, number> => towerStats(id, 4, b, craft) as unknown as Record<string, number>, plain = s(1), full = s(5); D.ways.forEach((way, i) => { const one = s(i ? 12 : 2); for (const k in way.less ?? {}) if (k.replace('+', '') in plain) expect(full[k.replace('+', '')], `${id} ${k}`).not.toBe(one[k.replace('+', '')]); }); } }
  });
});

describe('what it aims at', () => {
  it('is taken from nobody who does not say it properly', () => { const D = flat(); expect(cleanCommand({ t: 'mode', plot: 3, mode: 2 }, D)).toEqual({ t: 'mode', plot: 3, mode: 2 }); for (const bad of [{ t: 'mode', plot: 3 }, { t: 'mode', plot: 3, mode: 7 }, { t: 'mode', plot: -1, mode: 1 }, { t: 'mode', plot: 'x', mode: 1 }, { t: 'mode', plot: 3, mode: NaN }]) expect(cleanCommand(bad, D)).toBeNull(); });
  it('a tower that cannot choose keeps to its own, and says no', () => { const r = crew(); wake(r, 1, 'thimble', 0, 'a', 1); const ev = r.cmd({ t: 'mode', plot: 1, mode: 1 }); expect(ev.some((e) => e.e === 'denied')).toBe(!TOWERS.thimble.modes?.includes(1)); });
});
