import { describe, expect, it } from 'vitest';
import { emptySwarm, type SwarmProfile } from '@/swarm/content/profile';
import { nextNight } from '@/swarm/ui/rules';
import { wrapAngle } from '@/core/math';
import { HERO_IDS } from '@/sim/types';
import { groundOfStage, nightWorld } from '@/swarm/aim-night';
import { MARKS } from '@/swarm/content/elements';
import { DOOR, KEG, PESTS } from '@/swarm/content/pests';
import { WEAPONS } from '@/swarm/content/weapons';
import { SwarmSim, type SlotCommand } from '@/swarm/sim';
import { beetle } from '@/swarm/sim/arms/common';
import { swarmBot } from '@/swarm/sim/bot';
import { aimFoes, groundOf, nightAuto } from '@/swarm/sim/lands';
import type { Mob } from '@/swarm/sim/world';
import { stageLand, type StageDef } from '@/swarm/stages/types';
import { FF, PASSIVE_IDS, WEAPON_IDS, type EnemyId, type HeroId, type MoveInput, type SwarmEvent, type SwarmKit, type SwarmSession, type SwarmSetup } from '@/swarm/types';

const had = (nights: SwarmProfile['nights']): SwarmProfile => ({ ...emptySwarm(), nights });
describe('where to after a won night', () => {
  it('is the next night in the same arena', () => { expect(nextNight(had({ meadow: 3 }), { stage: 'meadow', night: 3, unlocked: [] })).toEqual({ stage: 'meadow', night: 4 }); expect(nextNight(had({ meadow: 10 }), { stage: 'meadow', night: 2, unlocked: [] })).toEqual({ stage: 'meadow', night: 3 }); });
  it('stays there although an arena opened', () => { expect(nextNight(had({ meadow: 1 }), { stage: 'meadow', night: 1, unlocked: [{ kind: 'stage', id: 'pines' }] })).toEqual({ stage: 'meadow', night: 2 }); });
  it('is the arena that opened after the last night, or the nearest with nights left', () => {
    expect(nextNight(had({ meadow: 10 }), { stage: 'meadow', night: 10, unlocked: [{ kind: 'stage', id: 'pines' }] })).toEqual({ stage: 'pines', night: 1 });
    expect(nextNight(had({ meadow: 10, pines: 4 }), { stage: 'meadow', night: 10, unlocked: [] })).toEqual({ stage: 'pines', night: 5 }); expect(nextNight(had({ meadow: 4, pines: 10, fells: 10, dunes: 10, cinders: 10, attic: 10 }), { stage: 'attic', night: 10, unlocked: [] })).toEqual({ stage: 'meadow', night: 5 });
  });
  it('is nowhere when everything is won', () => { expect(nextNight(had({ meadow: 10, pines: 10, fells: 10, dunes: 10, cinders: 10, attic: 10 }), { stage: 'attic', night: 10, unlocked: [] })).toBeNull(); });
});

// ------------------------------------------------------------------------------------------------ the rules of round four
/** a plain field */
const field: StageDef = { id: 'meadow', index: 1, name: { en: '', no: '' }, place: { en: '', no: '' }, blurb: { en: '', no: '' }, land: stageLand('meadow', { bounds: { type: 'rect', hx: 50, hz: 50, r: 6 }, height: () => 0, waterY: -5, colliders: [] }), spawn: { x: 0, z: 0 }, shrines: [], crates: { kind: 'jar', spots: Array.from({ length: 24 }, (_, i): [number, number] => [-44 + i * 3.8, -46]) }, trick: { id: 'hay', name: { en: '', no: '' }, desc: { en: '', no: '' }, every: 1e6, warn: 2, dur: 4, effect: { kind: 'lane', r: 2, len: 40, n: 0, dmg: 0, push: 0, dir: 0 } } };
const kit = (trait = 0): SwarmKit => ({ meta: {}, mastery: 20, trait, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics: [] });
const setup = (heroes: HeroId[], seed = 11, trait = 0): SwarmSetup => ({ game: 'swarm', stage: 'meadow', night: 1, mode: 'night', seed, vows: [], players: heroes.map((hero, i) => ({ playerId: `p${i}`, name: `P${i}`, hero, color: i, kit: kit(trait) })) });
/** nobody comes by themselves; `arms`: with their own weapon or without any */
function quiet(heroes: HeroId[], arms = false, trait = 0): SwarmSim { const sim = new SwarmSim(setup(heroes, 11, trait), field), off = { step(): void {} }; Object.assign(sim.director, off); Object.assign(sim.tricks, off); const s = sim.state; s.draft = null; s.phase = 'play'; s.drops.length = 0; s.foes.length = 0; sim.world.mobs.length = 0; if (!arms) for (const h of sim.world.heroes) { h.h.weapons.length = 0; h.refresh(1); } sim.step(s.heroes.map(() => ({ mx: 0, mz: 0 })), []); s.draft = null; s.phase = 'play'; return sim; }
const still = (n: number): MoveInput[] => Array.from({ length: n }, () => ({ mx: 0, mz: 0 }));
function go(sim: SwarmSim, seconds: number, input: MoveInput[] = still(sim.state.heroes.length), first: SlotCommand[] = [], each?: (ev: readonly SwarmEvent[]) => void): SwarmEvent[] { const all: SwarmEvent[] = []; for (let i = 0; i < Math.round(seconds * 30); i++) { sim.state.xp = 0; const ev = sim.step(input, i ? [] : first); all.push(...ev); each?.(ev); } return all; }
/** somebody who stands there and does not fall */
const dummy = (sim: SwarmSim, x: number, z: number, type: EnemyId = 'beetle', o = {}): Mob => { const m = sim.world.spawn(type, x, z, { hp: 1, ...o }); m.f.hp = m.f.maxHp = 1e7; m.armour = 0; m.pace = 0; m.cool = 1e9; return m; };
const cast = (x?: number, z?: number, slot = 0): SlotCommand => ({ slot, c: { t: 'cast', slot: 'a', x, z } });
const lost = (m: Mob): number => 1e7 - m.f.hp;

describe('the hand on the own weapon', () => {
  it('sends the arrow where it points, a quarter faster, and never the other weapons', () => {
    const shots = (input: MoveInput): { n: number; dirs: number[] } => { const sim = quiet(['linnea'], true); sim.cheat(0, 'god'); dummy(sim, 0, 9); const dirs: number[] = []; let n = 0; go(sim, 30, [input], [], (ev) => { for (const e of ev) if (e.e === 'fire' && e.weapon === 'longbow') { n++; dirs.push(e.dir); } }); return { n, dirs }; };
    const own = shots({ mx: 0, mz: 0 }), hand = shots({ mx: 0, mz: 0, atk: 2, aim: Math.PI / 2, dist: 9 }); expect(own.dirs.every((d) => Math.abs(d) < 0.1)).toBe(true); expect(hand.dirs.every((d) => Math.abs(d - Math.PI / 2) < 0.01)).toBe(true); expect(hand.n / own.n).toBeGreaterThan(1.18); expect(hand.n / own.n).toBeLessThan(1.33);
    const sim = quiet(['linnea']); sim.cheat(0, 'god'); sim.cheat(0, 'give', 1, 'mortar'); dummy(sim, 0, 7); let aside = 0; go(sim, 8, [{ mx: 0, mz: 0, atk: 2, aim: Math.PI / 2, dist: 9 }], [], (ev) => { for (const e of ev) if (e.e === 'boom' && Math.abs(e.x) > 3) aside++; }); expect(aside).toBe(0);
  });
  it('counts double against a crowned one, once in six seconds', () => {
    const sim = quiet(['linnea'], true); sim.cheat(0, 'god'); sim.state.heroes[0].stats.crit = 0; const m = dummy(sim, 0, 6, 'pillbug', { elite: true }), hits: [number, number][] = []; go(sim, 9, [{ mx: 0, mz: 0, atk: 2, aim: 0, dist: 6 }], [], (ev) => { for (const e of ev) if (e.e === 'hit' && e.id === m.f.id) hits.push([sim.state.time, e.crit ? e.dmg / 2 : e.dmg]); });
    const plain = Math.min(...hits.map((h) => h[1])), big = hits.filter((h) => h[1] > plain * 1.7); expect(hits.length).toBeGreaterThan(6); expect(big.length).toBe(2); expect(big[1][0] - big[0][0]).toBeGreaterThan(5.9);
  });
});

describe('the four who came last', { timeout: 60000 }, () => {
  it('sledge: whoever stands in its way is hit going out and coming home, no more; and it always comes home', () => {
    const sim = quiet(['tora'], true); sim.cheat(0, 'god'); const l = [3, 5, 7].map((z) => dummy(sim, 0, z)), hits = new Map<number, number>(); let back = -1, t0 = 0; sim.world.hurt(l[0], 1, { by: -1, src: 'event' });
    go(sim, 4, [{ mx: 0, mz: 0, atk: 2, aim: 0, dist: 8 }], [], (ev) => { const n = sim.state.shots.filter((q) => q.kind === 'sledge').length; if (n && !t0) t0 = sim.state.time; if (t0 && !n && back < 0) back = sim.state.time - t0; if (back < 0) for (const e of ev) if (e.e === 'hit' && e.src === 'sledge') hits.set(e.id, (hits.get(e.id) ?? 0) + 1); });
    expect([...hits.values()]).toEqual([2, 2, 2]); expect(back).toBeGreaterThan(0.4); expect(back).toBeLessThan(3);
  });
  it.each(['falls', 'leaves', 'is carried off'])('sledge: its owner %s, and no hammer stays in the air', (what) => {
    const sim = quiet(['tora', 'linnea'], true); dummy(sim, 0, 7); sim.state.heroes[0].x = 0; const h = sim.state.heroes[0]; for (let i = 0; i < 90 && !sim.state.shots.some((q) => q.kind === 'sledge' && q.owner === 0); i++) sim.step(still(2), []); expect(sim.state.shots.some((q) => q.kind === 'sledge')).toBe(true); if (what === 'falls') sim.cheat(0, 'down'); else if (what === 'leaves') sim.removePlayer(0); else { h.x = h.px = h.x + 10; h.stats.dash = 1; }
    const ids = new Set(sim.state.shots.filter((q) => q.kind === 'sledge').map((q) => q.id)); if (what === 'falls') { /* it lies there until she is up */ go(sim, 1); for (const q of sim.state.shots) if (ids.has(q.id)) expect([q.speed, q.h]).toEqual([0, 0]); h.state = 'alive'; h.hp = h.maxHp; sim.cheat(0, 'god'); } go(sim, 3.2); expect(sim.state.shots.some((q) => ids.has(q.id))).toBe(false); if (what === 'leaves') expect(sim.state.shots.some((q) => q.kind === 'sledge')).toBe(false);
  });
  it('Glo is there once, whatever happens to her, and again after a change of host', () => {
    const count = (sim: SwarmSim, kind: string): number => sim.state.helpers.filter((q) => q.kind === kind).length, sim = quiet(['embla', 'ylva'], true); go(sim, 1); expect(count(sim, 'glo')).toBe(1); sim.cheat(0, 'evolve', 8, 'icespear'); sim.cheat(1, 'evolve', 8, 'icespear'); go(sim, 1); const wolves = count(sim, 'grim'); expect(wolves).toBeLessThanOrEqual(2);
    sim.cheat(0, 'down'); go(sim, 1); expect(count(sim, 'glo')).toBeLessThanOrEqual(1); const other = new SwarmSim(sim.setup, field, undefined), box = sim.save(); void other; const q = SwarmSim.load(JSON.parse(JSON.stringify(box)), field); Object.assign(q.director, { step(): void {} }); for (const h of q.state.heroes) if (h.state !== 'gone') { h.state = 'alive'; h.hp = h.maxHp; } q.cheat(0, 'god'); go(q, 2); expect(count(q, 'glo')).toBe(1); expect(count(q, 'grim')).toBe(wolves);
  });
  it('a Warden who comes late brings her own, and takes it along when she goes', () => {
    const sim = quiet(['linnea'], true), all = (kind: string): number[] => sim.state.helpers.filter((q) => q.kind === kind).map((q) => q.owner), come = (id: string, hero: HeroId): void => { expect(sim.addPlayer({ playerId: id, name: id, hero, color: 2, kit: kit() })).not.toBeNull(); sim.state.draft = null; sim.state.phase = 'play'; go(sim, 1); }; sim.cheat(0, 'god'); come('q1', 'embla'); come('q2', 'ylva'); expect([all('glo'), all('grim')]).toEqual([[1], [2]]); sim.removePlayer(1); go(sim, 1); expect([all('glo'), all('grim')]).toEqual([[], [2]]); come('q1', 'embla'); expect([all('glo'), all('grim')]).toEqual([[1], [2]]);
  });
  it('raven knives count double against a back, and against whoever cannot look', () => {
    const one = (turned: number, stunned = false): number => { const sim = quiet(['ravn']), w = sim.world; sim.cheat(0, 'god'); w.heroes[0].h.stats.crit = 0; const m = dummy(sim, 0, 5), dmg: number[] = []; sim.cheat(0, 'give', 1, 'ravenknives'); w.heroes[0].h.stats.crit = 0; go(sim, 1.2, still(1), [], (ev) => { m.f.dir = turned; if (stunned) w.ail(m, 'stun', 1); for (const e of ev) if (e.e === 'hit' && e.src === 'ravenknives' && !e.crit) dmg.push(e.dmg / e.n); }); expect(dmg.length).toBeGreaterThan(0); return dmg[0]; };
    const front = one(Math.PI); expect(one(0) / front).toBeCloseTo(WEAPONS.ravenknives.base.v!.back, 1); expect(one(Math.PI, true) / front).toBeCloseTo(WEAPONS.ravenknives.base.v!.back, 1);
  });
  it('a blow goes through Ravn now and then, and through nobody else', () => { const slips = (hero: HeroId): number => { const sim = quiet([hero]), h = sim.state.heroes[0]; let n = 0; for (let i = 0; i < 400; i++) { sim.state.level = 40; h.hp = h.maxHp; h.hurtT = -9; sim.world.heroes[0].safe = 0; sim.world.spawn('beetle', h.x + 0.3, h.z); n += go(sim, 1 / 30).filter((e) => e.e === 'slip').length; for (const m of sim.world.mobs) sim.world.remove(m); } return n; }; const n = slips('ravn'); expect(n).toBeGreaterThan(400 * 0.28 - 35); expect(n).toBeLessThan(400 * 0.28 + 35); expect(slips('linnea')).toBe(0); });
});

describe('the one ability', { timeout: 60000 }, () => {
  const AT: Partial<Record<HeroId, [number, number]>> = { rune: [0, 3] };
  it.each(HERO_IDS)('%s: goes off where the hand points, hurts, says so, and has to rest', (hero) => {
    const sim = quiet([hero]), s = sim.state, h = s.heroes[0]; sim.cheat(0, 'god'); const l = [-1, 0, 1].flatMap((x) => [3, 4, 5].map((z) => dummy(sim, x * 0.8, z))), [x, z] = AT[hero] ?? [0, 4]; if (hero === 'flint') for (const m of l) sim.world.ail(m, 'burn', 5, 0.001, 0); const ev = go(sim, 0.1, still(1), [cast(x, z)]); const c = ev.find((e) => e.e === 'cast'); expect(c).toMatchObject({ by: 0, hero, slot: 'a' }); expect(h.aMax).toBeGreaterThan(4); expect(h.aAt).toBeGreaterThan(s.time + 3); ev.push(...go(sim, 5.5));
    const dealt = ev.reduce((a, e) => a + (e.e === 'hit' && e.src === 'cast' ? e.dmg : 0), 0); expect(dealt, hero).toBeGreaterThan(beetle(sim.world) * 2); if (hero !== 'tora' && hero !== 'ravn') { const again = go(sim, 0.1, still(1), [cast(x, z)]); expect(again.some((e) => e.e === 'denied' && e.slot === 'a')).toBe(h.aAt > s.time + 0.2); }
    for (const [k, v] of Object.entries(h)) if (typeof v === 'number') expect(Number.isFinite(v), k).toBe(true); go(sim, 12); expect(h.aAt).toBeLessThan(s.time); expect(go(sim, 0.1, still(1), [cast(x, z)]).some((e) => e.e === 'cast')).toBe(true);
  });
  it('is half as strong again from the twentieth level on', () => { const at = (level: number): number => { const sim = quiet(['tinn']); sim.state.level = level; sim.world.heroes[0].refresh(level); sim.state.heroes[0].stats.crit = 0; sim.state.heroes[0].stats.might = 1; const m = dummy(sim, 0, 5); go(sim, 1, still(1), [cast(0, 9)]); return lost(m); }; expect(at(20) / at(19)).toBeCloseTo(1.5, 1); });
  it('rootarrow: they stay where they are, and walk on afterwards; a great one for a fifth of the time', () => { const sim = quiet(['linnea']), m = dummy(sim, 0, 8), b = dummy(sim, 5, 8, 'spider', { boss: true }); sim.cheat(0, 'god'); m.pace = 2; go(sim, 0.3, still(1), [cast(0, 8)]); const z = m.f.z; go(sim, 1); expect(Math.abs(m.f.z - z)).toBeLessThan(0.15); go(sim, 1.2); expect(z - m.f.z).toBeGreaterThan(0.5); sim.world.ail(b, 'root', 1.5); expect(b.rootT).toBeCloseTo(0.3, 5); });
  it('inkline: nobody on foot crosses, whoever flies does', () => { const sim = quiet(['rune']); sim.cheat(0, 'god'); const a = dummy(sim, 0.5, 5), b = dummy(sim, -0.5, 5, 'moth'); a.pace = b.pace = 3; let least = 9; go(sim, 2, still(1), [cast(0, 3)], () => { least = Math.min(least, a.f.z); }); expect(least).toBeGreaterThan(2.9); expect(b.f.z).toBeLessThan(2.5); });
  it('haulin: six at the most, laid down in front of her', () => { const sim = quiet(['naal']), l = Array.from({ length: 9 }, (_, i) => dummy(sim, 0.1 * (i % 3), 3.5 + i * 0.8)); sim.cheat(0, 'god'); go(sim, 0.75, still(1), [cast(0, 9)]); expect(l.filter((m) => Math.hypot(m.f.x, m.f.z - 2.2) < 2.4).length).toBe(6); });
  it('calledhome: a second press brings it home through whoever is in between, and the rest begins when it is caught', () => {
    const sim = quiet(['tora']), h = sim.state.heroes[0], m = dummy(sim, 0, 3); sim.cheat(0, 'god'); go(sim, 0.7, still(1), [cast(0, 7)]); const lies = sim.state.shots.find((q) => q.kind === 'sledge')!; expect([lies.speed, lies.h]).toEqual([0, 0]); expect(Math.hypot(lies.x, lies.z - 7)).toBeLessThan(0.3); expect(lost(m)).toBe(0); expect(h.againAt).toBeGreaterThan(sim.state.time + 2);
    go(sim, 0.7, still(1), [cast()]); expect(lost(m)).toBeGreaterThan(0); expect(sim.state.shots.some((q) => q.kind === 'sledge')).toBe(false); expect(h.againAt).toBe(0); expect(h.aAt - sim.state.time).toBeGreaterThan(h.aMax - 0.7); expect(h.aAt - sim.state.time).toBeLessThanOrEqual(h.aMax);
  });
  it('fetch: the biggest of them comes down on the rest, and a crowned one stays where it is', () => { const sim = quiet(['embla']), big = dummy(sim, 6, 0, 'pillbug'); sim.cheat(0, 'god'); big.f.maxHp = 2e7; for (let i = 0; i < 6; i++) dummy(sim, Math.sin(i) * 0.6, -6 + Math.cos(i) * 0.6); go(sim, 1.3, still(1), [cast(6, 0)]); expect(Math.hypot(big.f.x, big.f.z + 6)).toBeLessThan(1.5); const s2 = quiet(['embla']), c = dummy(s2, 6, 0, 'pillbug', { elite: true }); go(s2, 1.3, still(1), [cast(6, 0)]); expect(Math.hypot(c.f.x - 6, c.f.z)).toBeLessThan(1.2); expect(lost(c)).toBeGreaterThan(0); });
  it('leap: over their heads, nobody can touch her on the way, and what flies sits down for two seconds', () => { const sim = quiet(['ylva']), h = sim.state.heroes[0], fly = dummy(sim, 0.8, 6, 'moth'); const ring = Array.from({ length: 6 }, (_, i) => sim.world.spawn('beetle', Math.sin(i) * 0.7, 2.5 + Math.cos(i) * 0.7, {})); go(sim, 0.45, still(1), [cast(0, 6)]); expect(h.hp).toBe(h.maxHp); /* the ground under a flyer is easy to miss: she lands on it */ expect(Math.hypot(h.x - 0.8, h.z - 6)).toBeLessThan(0.3); go(sim, 0.5); expect(fly.flying).toBe(false); expect(fly.f.alt).toBeLessThan(0.1); expect(ring.length).toBe(6); sim.cheat(0, 'god'); go(sim, 3); expect(fly.flying).toBe(true); expect(fly.f.alt).toBeGreaterThan(PESTS.moth.alt - 0.5); });
  it('shadowstep: they go for the copy, and a second press trades back', () => { const sim = quiet(['ravn']), h = sim.state.heroes[0]; sim.cheat(0, 'god'); const m = dummy(sim, 2, 0); m.pace = 1.5; go(sim, 1, still(1), [cast(0, 7)]); expect(h.z).toBeGreaterThan(5.5); expect(sim.state.helpers.filter((q) => q.kind === 'copy').length).toBe(1); expect(Math.hypot(m.f.x, m.f.z)).toBeLessThan(1.6); go(sim, 0.1, still(1), [cast()]); expect(Math.hypot(h.x, h.z)).toBeLessThan(1.5); expect(h.againAt).toBe(0); go(sim, 0.2); expect(sim.state.helpers.some((q) => q.kind === 'copy')).toBe(false); });
  it.each(['linnea', 'saga', 'tinn', 'flint', 'naal', 'tora', 'embla', 'ylva'] as HeroId[])('%s: with nobody pointing it goes where most of them are, and as many are hit as the bots were promised', (hero) => {
    const sim = quiet([hero]), h = sim.state.heroes[0]; sim.cheat(0, 'god'); const few = [0, 1].map((i) => dummy(sim, -4 - i * 0.7, 0)), many = Array.from({ length: 14 }, (_, i) => dummy(sim, 4 + Math.sin(i * 2.4) * Math.sqrt(i) * 0.4, 3 + Math.cos(i * 2.4) * Math.sqrt(i) * 0.4)); go(sim, 0.1); const a = nightAuto(groundOf(sim.world.grid), h, aimFoes(sim.state.foes, sim.state.heroes, sim.state.time, 0, h), 'a'); expect(Math.hypot(a.x - 4, a.z - 3)).toBeLessThan(2.5); expect(a.value).toBeGreaterThan(4);
    go(sim, 2, still(1), [cast()]); const struck = many.filter((m) => lost(m) > 0).length; expect(few.some((m) => lost(m) > 0)).toBe(false); expect(struck, `promised ${a.value}`).toBeGreaterThanOrEqual(Math.min(a.value, 14) * 0.7 - 1); expect(struck).toBeGreaterThanOrEqual(4);
  });
  it('the great one counts as `cast r` too', () => { const sim = quiet(['linnea']), h = sim.state.heroes[0]; sim.cheat(0, 'god'); h.ult = 1; const ev = go(sim, 0.1, still(1), [{ slot: 0, c: { t: 'cast', slot: 'r', x: 9, z: 0 } }]); expect(ev.find((e) => e.e === 'ult')).toBeTruthy(); expect(ev.find((e) => e.e === 'cast')).toMatchObject({ slot: 'r' }); expect(h.ult).toBe(0); expect(go(sim, 0.1, still(1), [{ slot: 0, c: { t: 'cast', slot: 'r' } }]).find((e) => e.e === 'denied')).toMatchObject({ slot: 'r' }); });
});

describe('those who climb on board in round four', { timeout: 60000 }, () => {
  it('knight: the door takes two thirds of what comes along the ground, nothing of what falls from the sky, and it turns slowly', () => {
    const sim = quiet(['linnea']), w = sim.world, m = dummy(sim, 0, 8, 'knight'); m.f.dir = Math.PI; const hit = (from: { x: number; z: number } | undefined, way = false): number => { const was = m.f.hp; w.hurt(m, 1000, { by: 0, src: 'longbow', from, way }); return was - m.f.hp; }, all = hit({ x: 0, z: 20 }, true); expect(hit({ x: 0, z: 0 }, true) / all).toBeCloseTo(DOOR.mul, 2); expect(hit(undefined) / all).toBeCloseTo(1, 2); w.ail(m, 'stun', 2); expect(hit({ x: 0, z: 0 }, true) / all).toBeCloseTo(1, 2);
    const s2 = quiet(['linnea']), k = s2.world.spawn('knight', 0, 6, { dir: 0 }); s2.cheat(0, 'god'); k.f.dir = 0; k.pace = 0.01; go(s2, 1); expect(Math.abs(wrapAngle(k.f.dir))).toBeLessThan(DOOR.turn + 0.1);
  });
  it('shade: nobody can choose it, everything that lands on it hurts it', () => { const sim = quiet(['linnea'], true), w = sim.world, m = dummy(sim, 0, 9, 'shade'); sim.cheat(0, 'god'); w.rehash(); expect(w.nearest(0, 0, 20)).toBeNull(); expect(aimFoes(sim.state.foes, sim.state.heroes, sim.state.time, 0, { x: 0, z: 0 })[0].hidden).toBe(true); const fires = go(sim, 2).filter((e) => e.e === 'fire').length; expect(fires).toBe(0); w.hurt(m, 5, { by: 0, src: 'iron' }); expect(lost(m)).toBeGreaterThan(0); go(sim, 0.1); expect(w.nearest(0, 0, 20)).toBe(m); });
  it('bats come as a flock and never stop on top of anybody', () => { const sim = quiet(['linnea']), l = Array.from({ length: 8 }, (_, i) => sim.world.spawn('bats', i - 4, 12, {})); sim.cheat(0, 'god'); let near = 0, past = 0; go(sim, 12, still(1), [], () => { for (const m of l) { const d = Math.hypot(m.f.x, m.f.z); if (d < 1.2) near++; if (m.f.z < -3) past++; } }); expect(near).toBeGreaterThan(5); expect(past).toBeGreaterThan(30); });
  it('balloon: three loads of four, each told beforehand, and then home; shot down with a load left, three climb out of the basket', () => {
    const sim = quiet(['linnea']), m = sim.world.spawn('balloon', 0, 14, {}); m.f.hp = m.f.maxHp = 1e7; sim.cheat(0, 'god'); let tells = 0; go(sim, 45, still(1), [], (ev) => { for (const e of ev) if (e.e === 'tell') { tells++; expect(e.dur).toBeGreaterThanOrEqual(0.9); } }); expect(tells).toBe(3); expect(sim.state.stats.kills + sim.world.mobs.filter((q) => q.type === 'beetle').length).toBe(12); expect(m.dead).toBe(true); expect(sim.state.stats.byType.balloon).toBeUndefined();
    const s2 = quiet(['linnea']), b = s2.world.spawn('balloon', 0, 14, {}); go(s2, 0.1); s2.world.hurt(b, 1e9, { by: 0, src: 'longbow' }); go(s2, 1); expect(s2.world.mobs.filter((q) => q.type === 'beetle').length).toBe(3);
  });
  it('powder goblins: a chain goes off in pieces, never all at once, and a frozen one not at all', () => {
    const sim = quiet(['linnea']), w = sim.world; sim.cheat(0, 'god'); for (let i = 0; i < 40; i++) { const m = w.spawn('sapper', 9 + (i % 8) * 0.5, (i >> 3) * 0.5, {}); m.pace = 0; m.f.hp = 1; } go(sim, 0.1); w.hurt(w.mobs[0], 1e9, { by: 0, src: 'longbow' }); let most = 0, all = 0; go(sim, 6, still(1), [], (ev) => { const n = ev.filter((e) => e.e === 'boom').length; most = Math.max(most, n); all += n; }); expect(all).toBe(40); expect(most).toBeLessThanOrEqual(KEG.most); expect(sim.state.heroes[0].kills).toBe(40);
    const s2 = quiet(['linnea']), f = s2.world.spawn('sapper', 5, 0, {}); go(s2, 0.1); s2.world.ail(f, 'freeze', 3); s2.world.hurt(f, 1e9, { by: 0, src: 'globe' }); expect(go(s2, 1).some((e) => e.e === 'boom')).toBe(false);
  });
  it('wyvern: dives where it said it would, and sits down afterwards without its armour', () => {
    const sim = quiet(['linnea']), w = sim.world, m = w.spawn('wyvern', 0, 9, {}); m.f.hp = m.f.maxHp = 1e7; sim.cheat(0, 'god'); m.cool = 0; let told: { x: number; z: number; dir: number } | null = null, off = 0, sat = 0, low = 9; go(sim, 9, still(1), [], (ev) => { for (const e of ev) if (e.e === 'tell') told = { x: e.x, z: e.z, dir: e.dir }; if (told && m.f.act === 'charge') { low = Math.min(low, m.f.alt); off = Math.max(off, Math.abs((m.f.x - told.x) * Math.cos(told.dir) - (m.f.z - told.z) * Math.sin(told.dir))); } if (m.downT > 0) { sat++; expect(m.bareT).toBeGreaterThan(w.now - 0.05); } }); expect(told).toBeTruthy(); expect(off).toBeLessThan(0.6); expect(low).toBeLessThan(1); expect(sat).toBeGreaterThan(35); expect(m.downT > 0 || m.flying).toBe(true);
  });
  it('dragon: everything she does is told at least .9 s ahead, and between her lanes there is room to stand', () => {
    const sim = quiet(['linnea']), w = sim.world; sim.cheat(0, 'god'); const m = w.spawn('dragon', 0, 12, { boss: true }); m.f.hp = m.f.maxHp = 1e8; let lanes = 0, circles = 0, flock = 0; const ids = new Set<number>(); go(sim, 60, still(1), [], (ev) => { for (const e of ev) if (e.e === 'tell') { expect(e.dur).toBeGreaterThanOrEqual(0.9); if (e.len) lanes++; else circles++; } for (const q of w.mobs) if (q.type === 'bats') ids.add(q.f.id); }); flock = ids.size; expect(lanes).toBeGreaterThanOrEqual(5); expect(lanes % 5).toBe(0); expect(circles).toBeGreaterThan(0); expect(flock).toBeGreaterThanOrEqual(14); expect(m.f.alt).toBeGreaterThanOrEqual(0);
  });
});

describe('elements', { timeout: 60000 }, () => {
  it('only mark those with a name; two of them use each other up, and then there is a rest', () => {
    const sim = quiet(['flint']), w = sim.world, a = dummy(sim, 6, 0), b = dummy(sim, -6, 0, 'beetle', { elite: true }), c = dummy(sim, 0, 8, 'spider', { boss: true }); sim.cheat(0, 'god'); const hit = (m: Mob, src: 'matches' | 'globe'): void => { w.hurt(m, 1, { by: 0, src }); };
    for (const m of [a, b, c]) hit(m, 'matches'); expect([a.f.mark ?? 0, b.f.mark, c.f.mark]).toEqual([0, 1, 1]); for (const m of [a, b, c]) hit(m, 'globe'); expect([a.f.mark ?? 0, b.f.mark, c.f.mark]).toEqual([0, 5, 5]); const ev = go(sim, 0.2); expect(ev.filter((e) => e.e === 'react').length).toBe(2);
    let first = [0, 0]; go(sim, 7, still(1), [], () => { hit(b, 'matches'); hit(c, 'matches'); first = [b, c].map((m, i) => first[i] || (m.f.mark === 1 ? sim.state.time : 0)); }); expect(first[0]).toBeGreaterThan(2.9); expect(first[1] - first[0]).toBeGreaterThan(1.8);
  });
  it('three reactions a step at the most; the others wait their turn', () => { const sim = quiet(['flint']), w = sim.world, l = Array.from({ length: 9 }, (_, i) => dummy(sim, 6 + i * 3, 0, 'beetle', { elite: true })); sim.cheat(0, 'god'); for (const m of l) { w.hurt(m, 1, { by: 0, src: 'matches' }); w.hurt(m, 1, { by: 0, src: 'globe' }); } const n: number[] = []; go(sim, 0.3, still(1), [], (ev) => n.push(ev.filter((e) => e.e === 'react').length)); expect(Math.max(...n)).toBe(MARKS.most); expect(n.reduce((x, y) => x + y)).toBe(9); });
  it('none on ordinary ones in a whole evening', () => { const sim = new SwarmSim(setup(['ylva', 'flint']), field), bots = [swarmBot(0, 1, 'good'), swarmBot(1, 2, 'good')]; sim.cheat(0, 'god'); sim.cheat(0, 'time', 300); sim.cheat(0, 'evolve', 8, 'globe'); let bad = 0, some = 0; for (let i = 0; i < 3000; i++) { const r = bots.map((b) => b.think(sim.state, field)); sim.step(r.map((q) => q.move), r.flatMap((q, slot) => q.commands.map((c) => ({ slot, c })))); for (const f of sim.state.foes) if (f.mark) { if (f.flags & (FF.ELITE | FF.BOSS | FF.THIEF)) some++; else bad++; } } expect(bad).toBe(0); expect(some).toBeGreaterThan(0); });
});

describe('what the hand is told', () => {
  it('rest, second press and reach come from the rules; what nobody can see is not offered', () => {
    const sim = quiet(['tora']), h = sim.state.heroes[0], sent: unknown[] = [], session = { slot: 0, state: sim.state, send: (c: unknown) => sent.push(c) } as unknown as SwarmSession, A = nightWorld({ session: () => session, stage: field, point: () => null, ray: () => null, blocked: () => false }); sim.cheat(0, 'god'); expect(A.left('a')).toBe(0); expect(A.left('r')).toBeGreaterThan(50); expect(A.left('b')).toBeGreaterThan(50); expect(A.range()).toBe(0); sim.cheat(0, 'give', 1, 'sledge'); expect(A.range()).toBeCloseTo(WEAPONS.sledge.base.area * Math.sqrt(h.stats.area), 0); h.weapons.length = 0;
    A.send({ slot: 'a', x: 0, z: 6 }); A.send({ slot: 'b', x: 0, z: 6 }); A.send({ slot: 'r', x: 1, z: 2, id: 9 }); expect(sent).toEqual([{ t: 'cast', slot: 'a', x: 0, z: 6 }, { t: 'cast', slot: 'r', x: 1, z: 2, id: 9 }]); go(sim, 0.8, still(1), [cast(0, 6)]); const q = A.hero()!; expect(q.again).toBe(1); expect(Math.hypot(q.againX!, q.againZ! - 6)).toBeLessThan(0.3); go(sim, 1, still(1), [cast()]); expect(A.hero()!.again).toBe(0); expect(A.left('a')).toBeGreaterThan(6); expect(A.ready('a')).toBeLessThan(0.2);
    dummy(sim, 3, 0, 'shade'); dummy(sim, 0, 9, 'shade'); dummy(sim, 4, 4); go(sim, 0.1); expect(A.foes(0).filter((f) => !f.hidden).length).toBe(2); h.state = 'down'; expect(A.hero()).toBeNull(); expect(A.left('a')).toBeGreaterThan(50);
  });
  it('the ground is the same the rules walk on: nobody is offered a place inside a wall or past the edge', () => { const walled: StageDef = { ...field, land: stageLand('meadow', { ...field.land, colliders: [{ c: [5, 0], r: 1.5 }] }) }, g = groundOfStage(walled); expect(g.inside(0, 0)).toBe(true); expect(g.inside(60, 0)).toBe(false); expect(g.stand!(5, 0)).toBe(false); const q = g.near!(5, 0, 3)!; expect(Math.hypot(q.x - 5, q.z)).toBeGreaterThan(1.5); });
});

describe('two, three and four', () => {
  it('the more stand there, the tougher they are and the harder they bite; whoever leaves takes it along at once', () => {
    const at = (n: number): { sim: SwarmSim; k: number } => { const sim = new SwarmSim(setup((['linnea', 'saga', 'rune', 'flint'] as HeroId[]).slice(0, n)), field); sim.state.draft = null; sim.state.phase = 'play'; sim.step(still(n), []); sim.state.draft = null; sim.state.phase = 'play'; sim.step(still(n), []); return { sim, k: sim.world.dmgK }; }, l = [1, 2, 3, 4].map(at); for (let i = 1; i < 4; i++) { expect(l[i].k).toBeGreaterThan(l[i - 1].k * 1.03); const hp = (s: SwarmSim): number => s.world.spawn('beetle', 9, 9, {}).f.maxHp; expect(hp(l[i].sim)).toBeGreaterThan(hp(l[i - 1].sim) * 1.3); }
    const { sim, k } = l[3]; sim.removePlayer(3); sim.removePlayer(2); sim.step(still(4), []); expect(sim.world.dmgK).toBeLessThan(k * 0.95); expect(sim.world.dmgK).toBeCloseTo(l[1].k, 3);
  });
  it('whoever has been helped up before takes a second longer every time, six at the most, and a change of host does not forget it', () => {
    let sim = quiet(['linnea', 'saga']); const took = (): number => { const [a, b] = sim.state.heroes; sim.world.heroes[0].safe = 0; sim.cheat(0, 'god', 0); sim.cheat(0, 'down'); b.x = b.px = a.x + 1; b.z = b.pz = a.z; let n = 0; for (; a.state !== 'down' && n < 9; n++) go(sim, 1 / 30); for (n = 0; a.state === 'down' && n < 400; n++) go(sim, 1 / 30); return n / 30; }; const l = [took(), took()]; sim = SwarmSim.load(JSON.parse(JSON.stringify(sim.save())), field); Object.assign(sim.director, { step(): void {} }); Object.assign(sim.tricks, { step(): void {} }); go(sim, 4); l.push(took(), took(), took()); [3, 4, 5, 6, 6].forEach((t, i) => expect(l[i], `${i}`).toBeCloseTo(t, 0));
  });
});

describe('the same seed, the same hands, the same night', () => {
  it('with all ten Wardens, their traits, their abilities and the hand on the weapon', () => {
    const night = (heroes: HeroId[], trait: number): string => { const sim = new SwarmSim(setup(heroes, 5, trait), field), n = heroes.length, bots = heroes.map((_, i) => swarmBot(i, 3 + i, 'good')); sim.cheat(0, 'god'); sim.cheat(0, 'time', 420); for (let i = 0; i < 1100; i++) { const r = bots.map((b) => b.think(sim.state, field)); sim.step(r.map((q) => ({ ...q.move })), r.flatMap((q, slot) => q.commands.map((c) => ({ slot, c })))); } expect(sim.state.heroes.length).toBe(n); return JSON.stringify(sim.state); };
    for (const [l, trait] of [[['tora', 'embla', 'ylva', 'ravn'], 1], [['tora', 'embla', 'ylva', 'ravn'], 2], [['linnea', 'saga', 'rune'], 1], [['tinn', 'flint', 'naal'], 2]] as [HeroId[], number][]) { const a = night(l, trait); expect(a === night(l, trait), l.join()).toBe(true); expect(structuredClone(JSON.parse(a))).toEqual(JSON.parse(a)); }
  }, 120000);
});
