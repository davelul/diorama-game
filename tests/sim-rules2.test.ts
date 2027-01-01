/** Rules of the second wave: gates, the Lamp as something to improve, oil, stragglers, waiting mechanisms. docs/RULES2.md. */
import { describe, expect, it } from 'vitest';
import { EMBER, JAWS, LAMP_FLARE, LAMP_STEPS } from '@/content/lamp';
import { enemiesBuilt } from '@/content/enemies';
import { dailyHand, suggestHand } from '@/content/hand';
import { heroesBuilt } from '@/content/heroes';
import { emptyProfile, unlockedTowers } from '@/content/progress';
import { RULES } from '@/content/rules';
import { towersBuilt } from '@/content/towers';
import { HURRY } from '@/sim/enemies';
import { hurtLamp } from '@/sim/lamp';
import { gateS, GATE_GRACE } from '@/sim/path';
import { EF, ENEMY_IDS, HERO_IDS, TOWER_IDS, type SimEvent } from '@/sim/types';
import { daily } from '@/swarm/content/daily';
import { flat, mech, Rig } from './sim-util';

const rig = (): Rig => new Rig().noHero();
const lost = (m: { e: { hp: number; maxHp: number } }): number => m.e.maxHp - m.e.hp;

describe('gates', { timeout: 60000 }, () => {
  it('knows where the opening is', () => { expect(gateS({})).toBe(3); expect(gateS({ gate: { s: 4.5 } })).toBe(4.5); });
  it('nothing touches a pest in the dark or on the doorstep, and everything does afterwards: every pest, on foot and in the air', () => {
    for (const id of ENEMY_IDS) {
      const r = rig(), w = r.sim.w; const m = r.spawn(id, 0, { hp: 100, out: false }); expect(m.inside, id).toBe(true); expect(m.e.flags & EF.INSIDE, id).toBeTruthy(); let spawned = 0;
      for (let i = 0; i < 1500 && w.safe(m); i++) {
        const ev = r.run(1 / 30); spawned += ev.filter((e) => e.e === 'spawn' && e.id === m.e.id).length; if (!w.safe(m)) break; const s0 = m.e.s;
        w.damage(m, 1e6, 'arrow', 0); w.damage(m, 1e6, 'mech', -1); w.blast(m.e.x, m.e.z, 5, 1e6, 'blast', 0, { knock: 9, stun: 3 }); w.burn(m, 1e5, 3, 0); w.poison(m, 1e5, 3, 0); expect(w.stun(m, 3, 'stun')).toBe(0); w.query(m.e.x, m.e.z, 4).forEach((q) => expect(q).not.toBe(m)); expect(m.e.hp, id).toBe(m.e.maxHp); expect(m.e.s).toBeGreaterThanOrEqual(s0); if (m.inside) expect(m.e.s).toBeLessThanOrEqual(m.path.gate + m.r + 0.2);
      }
      expect(w.safe(m), id).toBe(false); expect(spawned, id).toBe(1); expect(m.e.s, id).toBeGreaterThan(m.path.gate + m.r); expect(w.damage(m, 60, 'mech', -1), id).toBeGreaterThan(0);
    }
  });
  it('heroes and towers hold their fire until the grace is over', () => {
    const r = new Rig(flat({ paths: [{ pts: [[-30, 0], [-10, 0], [10, 0], [30, 0]], width: 3, gate: { s: 24, w: 3, h: 2.6, style: 'test' } }] })); const h = r.s.heroes[0]; h.x = h.px = -2; h.z = h.pz = 5; r.tower(1, 'watch', 3); const m = r.spawn('beetle', 18, { hp: 1e4, out: false }); let first = -1; r.run(12, () => { if (first < 0 && lost(m) > 0) first = m.e.s; }); expect(first).toBeGreaterThan(24 + m.r + GATE_GRACE - 0.01); expect(first).toBeLessThan(24 + m.r + GATE_GRACE + 4);
  });
  it('no push carries anyone back through the opening', () => { const r = rig(); const m = r.spawn('silverfish', 9, { hp: 1e4 }); for (let i = 0; i < 60; i++) { m.push = 30; r.run(1 / 30); } expect(m.e.s).toBeGreaterThanOrEqual(m.path.gate + m.r); expect(m.inside).toBe(false); });
  it('says who is coming, from where, and when', () => {
    const r = new Rig(flat(), {}, false); r.run(0.5); const g = r.s.gates; expect(g.length).toBe(2); expect(g[0].left).toBeGreaterThan(0); expect(g[0].next).toBe('beetle'); expect(g[0].eta).toBeGreaterThan(RULES.firstBuild - 2); r.cmd({ t: 'ready', on: true }); const cue = r.has('gate') ? [] : r.sim.w.ev; void cue; const n = r.s.waveSize; let out = 0, told = 0; const ev: SimEvent[] = []; r.noHero(); for (let i = 0; i < 30 * 25; i++) { const e = r.run(1 / 30); ev.push(...e); out += e.filter((q) => q.e === 'spawn').length; if (i % 6 === 0) told = Math.max(told, Math.abs(g[0].left + g[1].left + out - n)); }
    expect(ev.some((e) => e.e === 'spawn')).toBe(true); expect(told).toBeLessThanOrEqual(3); expect(g[0].left).toBe(0); expect(g[0].eta).toBe(-1);
  });
  it('a boss makes an entrance: announced, through the gate on time, a bow, and only then in danger', () => {
    const r = rig(); (r.sim as unknown as { queue: unknown[] }).queue = [{ t: 0, enemy: 'mouse', path: 0, hp: 1, elite: false }]; (r.sim as unknown as { waveT: number }).waveT = 0; let t = 0, ent = -1, boss = -1, dur = 0, roar = -1; r.run(12, () => { t += 1 / 30; for (const e of r.sim.w.ev) { if (e.e === 'entrance') { ent = t; dur = e.dur; expect(Math.hypot(e.x + 27, e.z)).toBeLessThan(0.1); } if (e.e === 'boss') boss = t; if (e.e === 'act' && e.act === 'roar') roar = t; } }); expect(ent).toBeGreaterThan(0); expect(dur).toBeGreaterThan(2); expect(boss - ent).toBeGreaterThan(dur - 0.5); expect(boss - ent).toBeLessThan(dur + 0.6); expect(roar).toBeCloseTo(boss, 1); expect(r.s.bossId).toBeGreaterThan(0);
  });
});
describe('the Lamp', () => {
  const beside = (): Rig => { const r = new Rig(); const h = r.s.heroes[0]; h.x = h.px = 27.5; h.z = h.pz = 1.5; return r; };
  it('is improved by standing at it and pouring, one step per press', () => {
    const r = beside(); r.s.gold = 1000; r.run(0.1); expect(r.s.heroes[0].nearLamp).toBe(true); expect(r.s.lamp.cost).toBe(LAMP_STEPS[0].cost); r.input[0].pour = true; const ev = r.run(4); expect(ev.some((e) => e.e === 'lampup' && e.level === 1)).toBe(true); expect(ev.some((e) => e.e === 'pour' && e.plot === -1)).toBe(true); expect(r.s.lamp.level).toBe(1); expect(r.s.gold).toBe(1000 - LAMP_STEPS[0].cost); expect(r.s.lampMaxHp).toBe(100 + LAMP_STEPS[0].hp); expect(r.s.lampHp).toBe(r.s.lampMaxHp); r.input[0].pour = false; r.run(0.1); r.cmd({ t: 'lamp' }); r.cmd({ t: 'lamp' }); expect(r.s.lamp.level).toBe(3); expect(r.s.lamp.cost).toBe(0); expect(r.s.lamp.spare).toBe(true);
  });
  it('not from afar, not on credit', () => { const r = new Rig(); r.s.gold = 1000; r.cmd({ t: 'lamp' }); expect(r.s.lamp.level).toBe(0); const q = beside(); q.s.gold = 50; q.cmd({ t: 'lamp' }); expect(q.s.lamp.level).toBe(0); expect(q.s.gold).toBe(50); });
  it('dazzles, then burns, whoever is in its light', () => {
    const v = [0, 1, 2].map((lvl) => { const r = new Rig(); if (lvl) r.cmd({ t: 'cheat', what: 'lamp', v: lvl }); r.noHero(); expect(r.s.lamp.level).toBe(lvl); const m = r.spawn('beetle', 53, { hp: 50 }); r.run(2); return { s: m.e.s, lost: lost(m), f: m.e.flags & EF.DAZZLED }; }); expect(v[1].s).toBeLessThan(v[0].s - 0.5); expect(v[1].f).toBeTruthy(); expect(v[1].lost).toBe(0); expect(v[2].lost).toBeGreaterThan(5);
  });
  it('a boss at the Lamp: gapes where all can see it, takes at most a third, turns back and comes again', () => {
    for (const id of ['spider', 'centipede', 'mouse', 'hawkmoth'] as const) {
      const r = new Rig(); r.noHero(); const m = r.spawn(id, 0, { hp: 1e4 }); m.e.s = m.path.length - 3; m.ab = m.ab2 = 99; const full = r.s.lampMaxHp, seen: { t: number; hp: number }[] = []; let gape = 0, far = 0; const at: number[] = [];
      for (let i = 0; i < 60 * 30; i++) { for (const e of r.run(1 / 30)) { if (e.e === 'jaws') { gape++; at.push(r.s.time); } if (e.e === 'lamp') seen.push({ t: r.s.time, hp: e.dmg }); } if (m.fed) far = Math.max(far, m.path.length - m.e.s); }
      expect(seen.length, id).toBeGreaterThan(1); expect(gape, id).toBeGreaterThanOrEqual(seen.length); expect(Math.max(...seen.map((q) => q.hp)), id).toBeLessThanOrEqual(full / 3 + 0.1); expect(seen[0].t - at[0], id).toBeGreaterThan(JAWS.warn - 0.1); expect(seen[1].t - seen[0].t, id).toBeGreaterThan(7); expect(far, id).toBeGreaterThan(JAWS.back * 0.8); expect(r.s.stats.leaked, id).toBe(1);
    }
  });
  it('no defeat out of the blue: in good health at the start of an ordinary wave, it comes down to an ember and glows for a while', () => {
    const go = (hp: number, wave = 1): Rig => { const r = new Rig(flat(), {}, false); if (wave > 1) r.cmd({ t: 'cheat', what: 'wave', v: wave }); r.s.lampHp = r.s.lampMaxHp * hp; r.cmd({ t: 'cheat', what: 'start' }); r.run(0.1); expect(r.s.phase).toBe('wave'); return r; };
    const well = go(1); expect(well.s.lamp.holds).toBe(true); well.s.lampHp = 3; const l = [0, 1, 2, 3, 4, 5].map((i) => well.spawn('beetle', 50 + i, { hp: 1e4 })), gold = well.s.goldEarned; const ev = well.run(14); expect(well.s.phase).toBe('wave'); expect(well.s.lampHp).toBe(EMBER.hp); expect(ev.filter((e) => e.e === 'ember')).toHaveLength(1); expect(l.filter((m) => m.dead).length).toBeGreaterThan(3); expect(well.s.goldEarned - gold).toBeLessThan(1);
    well.cmd({ t: 'cheat', what: 'killall' }); for (let i = 0; i < 40 && well.s.phase === 'wave'; i++) { well.run(1); well.cmd({ t: 'cheat', what: 'killall' }); } expect(well.s.phase).toBe('build'); expect(well.s.lampHp / well.s.lampMaxHp).toBeGreaterThanOrEqual(EMBER.back - 0.01);
    const ill = go(0.5); expect(ill.s.lamp.holds).toBe(false); hurtLamp(ill.sim.w, 1e4, 0, 0); ill.run(0.1); expect(ill.s.phase).toBe('defeat');
    const big = go(1, 6); expect(big.s.lamp.holds).toBe(false);
  });
  it('the great lens flares up once instead of going out', () => {
    const r = new Rig(); r.cmd({ t: 'cheat', what: 'lamp', v: 3 }); r.noHero(); const m = r.dummy('beetle', 55); r.s.lampHp = 0; const ev = r.run(0.2); expect(ev.some((e) => e.e === 'flare')).toBe(true); expect(r.s.phase).toBe('wave'); expect(r.s.lampHp).toBeCloseTo(r.s.lampMaxHp * LAMP_FLARE.hp, 0); expect(m.stunT).toBeGreaterThan(r.sim.w.time + 1); r.run(1); expect(m.e.s).toBeLessThan(53); r.s.lampHp = 0; r.run(0.2); expect(r.s.phase).toBe('defeat');
  });
  it('oil falls only while it is hurt, mends it, and dries up', () => {
    const r = new Rig(); const h = r.s.heroes[0]; h.x = h.px = 0; h.z = h.pz = 12; r.sim.w.kill(r.spawn('beetle', 30, { elite: true }), 0); r.run(0.1); expect(r.s.pickups.some((p) => p.kind === 'oil')).toBe(false); r.s.lampHp = 50; r.sim.w.kill(r.spawn('beetle', 30, { elite: true }), 0); r.run(0.6); expect(r.s.pickups.some((p) => p.kind === 'oil')).toBe(true); h.z = 1; const ev = r.run(2); expect(r.s.lampHp).toBe(50 + RULES.oil * 2); expect(h.oil).toBe(RULES.oil * 2); expect(ev.some((e) => e.e === 'pickup' && e.kind === 'oil')).toBe(true); h.z = 20; r.sim.w.kill(r.spawn('beetle', 30, { elite: true }), 0); r.run(RULES.oilT + 1); expect(r.s.pickups.some((p) => p.kind === 'oil')).toBe(false); expect(r.s.lampHp).toBe(50 + RULES.oil * 2);
  });
});
describe('a brisk gate', () => {
  it('pests hurry through the first stretch and ease off; bosses do not', () => {
    const d = flat(); const brisk = { to: 20, mul: 1.75 }; const r = new Rig({ ...d, paths: [{ ...d.paths[0], gate: { s: 3, style: 'tunnel', w: 3, h: 2.4, brisk } }] }).noHero(); const m = r.spawn('beetle', 9), late = r.spawn('beetle', 30), boss = r.spawn('spider', 9); r.run(0.3); expect(m.e.speed / m.base).toBeCloseTo(1.75, 2); expect(late.e.speed / late.base).toBeCloseTo(1, 2); expect(boss.e.speed / boss.base).toBeLessThan(1.1); r.run(4.5); expect(m.e.s).toBeGreaterThan(20); expect(m.e.speed / m.base).toBeCloseTo(1, 2);
  });
});
describe('no long tails', () => {
  const tail = (): Rig => { const r = new Rig(flat(), {}, false); r.cmd({ t: 'ready', on: true }); (r.sim as unknown as { queue: unknown[] }).queue = []; for (const m of r.sim.w.mobs) m.dead = true; r.s.waveSize = 20; return r; };
  it('the last few hurry, unless somebody is hitting them', () => { const r = tail(); r.s.heroes[0].z = 24; const m = r.spawn('beetle', 10, { hp: 100 }); r.run(4); expect(m.e.flags & EF.HURRY).toBeTruthy(); expect(m.e.speed).toBeGreaterThan(m.base * 2); r.run(2, () => { m.e.hitT = r.s.time; }); expect(m.hurry).toBeCloseTo(HURRY.hit, 5); r.spawn('beetle', 8, { hp: 100 }); r.spawn('beetle', 6, { hp: 100 }); r.run(1, () => { m.e.hitT = r.s.time; }); expect(m.hurry).toBeCloseTo(1.2, 5); });
  it('the next wave can be called on top of them, bonus and all; drafts wait for the next calm', () => {
    const r = tail(); r.s.heroes[0].z = 24; const m = r.spawn('beetle', 10, { hp: 1e4 }); r.run(0.2); expect(r.s.canCall).toBe(true); expect(r.s.wave).toBe(1); const g = r.s.gold; const ev = r.cmd({ t: 'ready', on: true }); expect(ev.some((e) => e.e === 'waveclear')).toBe(true); expect(ev.some((e) => e.e === 'wave' && e.wave === 2)).toBe(true); expect(r.s.phase).toBe('wave'); expect(r.s.wave).toBe(2); expect(r.s.gold).toBeGreaterThan(g + 20); expect(m.dead).toBe(false); expect(r.s.draft).toBeNull(); (r.sim as unknown as { queue: unknown[] }).queue = []; for (const q of [...r.sim.w.mobs]) r.sim.w.kill(q, -1); r.run(0.3); expect(r.s.phase).toBe('build'); expect(r.s.draft).not.toBeNull();
  });
  it('while the next wave may be called, the preview shows that one', () => { const r = tail(); r.s.heroes[0].z = 24; r.spawn('beetle', 10, { hp: 1e4 }); const was = r.s.nextWave; r.run(0.2); expect(r.s.canCall).toBe(true); const seen = r.s.nextWave; expect(seen).not.toEqual(was); r.cmd({ t: 'ready', on: true }); expect(r.s.wave).toBe(2); expect(r.s.nextWave).toEqual(seen); });
  it('not while a boss lives, and not after the last wave', () => { const r = tail(); r.spawn('mouse', 20, { hp: 100 }); r.run(0.3); expect(r.s.canCall).toBe(false); const q = tail(); q.s.wave = q.s.waves; q.spawn('beetle', 10, { hp: 100 }); q.run(0.3); expect(q.s.canCall).toBe(false); });
});
describe('periodic mechanisms', () => {
  it('one that announces itself for long is not spent on a single straggler', () => {
    const go = (warn: number, n: number): boolean => { const r = new Rig(flat({ mechs: [mech({ kind: 'periodic', cd: 2, warn, dur: 1, shapes: [{ path: 0, from: 8, to: 60 }], effect: { burst: 5 } })] })).noHero(); for (let i = 0; i < n; i++) r.spawn('beetle', 6 + i, { hp: 100 }); return r.run(22).some((e) => e.e === 'mechwarn'); };
    expect(go(1, 1)).toBe(true); expect(go(4, 1)).toBe(false); expect(go(4, 2)).toBe(true);
  });
  it('wait until somebody will be there', () => {
    const r = new Rig(flat({ mechs: [mech({ kind: 'periodic', cd: 2, warn: 1, dur: 1, shapes: [{ path: 0, from: 26, to: 32 }], effect: { burst: 40 } })] })).noHero(); let ev = r.run(12); expect(ev.some((e) => e.e === 'mechwarn')).toBe(false); expect(r.s.mechs[0].waiting).toBe(true); const l = [0, 1, 2, 3].map((i) => r.spawn('beetle', 14 + i, { hp: 100 })); ev = r.run(14); expect(ev.some((e) => e.e === 'mech')).toBe(true); expect(l.filter((m) => lost(m) > 0).length).toBeGreaterThanOrEqual(2);
  });
  it('those that share a name go together', () => { const at = (id: string, from: number): ReturnType<typeof mech> => mech({ id, kind: 'periodic', cd: 2, warn: 0.5, dur: 0.5, shapes: [{ path: 0, from, to: from + 4 }], effect: { burst: 5 } }); const r = new Rig(flat({ mechs: [at('tram', 20), at('tram2', 40)] })).noHero(); r.run(5); for (let i = 0; i < 5; i++) r.dummy('beetle', 41 + i * 0.5); const ev = r.run(1); expect(ev.filter((e) => e.e === 'mechwarn').length).toBe(2); });
});
describe('the plan of a wave', () => {
  it('says what kind of wave comes next: in the calm, and again when it may be rung in', () => {
    const r = new Rig(flat({ waves: undefined }), {}, false), s = r.s, themes = new Map<number, string>(); const plan = (n: number): { theme: string } => (r.sim as unknown as { planFor(n: number): { theme: string } }).planFor(n);
    for (let n = 1; n <= 6; n++) { r.cmd({ t: 'cheat', what: 'wave', v: n }); themes.set(n, s.nextTheme); expect(s.nextTheme, `wave ${n}`).toBe(plan(n).theme); } expect(themes.get(3)).toBe('miniboss'); expect(themes.get(6)).toBe('boss');
    r.cmd({ t: 'cheat', what: 'wave', v: 2 }); r.hold(); (r.sim as unknown as { queue: unknown[] }).queue = []; s.waveSize = 20; r.spawn('beetle', 20).e.hp = 1e6; r.run(0.1); expect(s.canCall).toBe(true); expect(s.nextTheme).toBe('miniboss');
  });
  it('takes a whole group down the same side of the road when it is told to, and leaves the others to themselves', () => {
    const at = (lane?: number): number[] => { const r = new Rig(flat({ waves: [[{ enemy: 'beetle', count: 6, every: 1, at: 0, path: 0, lane }]] }), {}, false), born = new Map<number, number>(); r.cmd({ t: 'cheat', what: 'start' }); r.run(6, () => { for (const m of r.sim.w.mobs) if (!born.has(m.e.id)) born.set(m.e.id, m.laneT); }); return [...born.values()]; };
    for (const lane of [-1, 0, 1]) { const l = at(lane); expect(l.length).toBeGreaterThan(3); expect(l.every((x) => x === lane)).toBe(true); } expect(new Set(at()).size).toBeGreaterThan(3);
  });
});

describe('what is not built yet', () => {
  it('is offered to nobody: not in a hand, not in a run, not in the zoo, not by lot', () => {
    const H = heroesBuilt(), T = towersBuilt(), E = enemiesBuilt(), day = (i: number): string => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); for (const [all, some] of [[HERO_IDS, H], [TOWER_IDS, T], [ENEMY_IDS, E]] as [readonly string[], readonly string[]][]) expect(some).toEqual(all.filter((id) => some.includes(id)));
    const r = new Rig(flat()); expect(r.s.unlocked).toEqual(T); expect(TOWER_IDS.filter((_, i) => r.s.heroes[0].hand >> i & 1)).toEqual(T); for (const t of TOWER_IDS.filter((t) => !T.includes(t))) { r.s.gold = 9999; for (const plot of [0, 3]) r.cmd({ t: 'build', plot, tower: t }); expect(r.s.towers.length, t).toBe(0); expect(r.s.plots.some((p) => p.want === t), t).toBe(false); }
    for (let i = 0; i < 400; i++) { for (const t of dailyHand(day(i))) expect(T).toContain(t); expect(H).toContain(daily(day(i)).hero); } for (const t of [...suggestHand(TOWER_IDS, null, []), ...unlockedTowers(emptyProfile())]) expect(T).toContain(t);
    const z = new Rig(flat()); z.cmd({ t: 'cheat', what: 'zoo', v: 1 }); const seen = new Set<string>(); z.run(60, () => { for (const e of z.s.enemies) seen.add(e.type); }); expect([...seen].filter((e) => !(E as readonly string[]).includes(e))).toEqual([]); expect(seen.size).toBeGreaterThan(10);
  });
});
