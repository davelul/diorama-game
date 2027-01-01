import { describe, expect, it } from 'vitest';
import { EVOLVE } from '@/swarm/content/nights';
import { PESTS } from '@/swarm/content/pests';
import { WEAPONS } from '@/swarm/content/weapons';
import { SwarmSim, type SlotCommand, type SwarmSave } from '@/swarm/sim';
import { swarmBot } from '@/swarm/sim/bot';
import type { Mob } from '@/swarm/sim/world';
import { stageLand, type StageDef } from '@/swarm/stages/types';
import { FF, PASSIVE_IDS, WEAPON_IDS, type EnemyId, type HeroId, type SwarmEvent, type SwarmKit, type SwarmSetup } from '@/swarm/types';

/** a plain field with a wall, a column and one of every place */
const stage: StageDef = {
  id: 'meadow', index: 1, name: { en: '', no: '' }, place: { en: '', no: '' }, blurb: { en: '', no: '' }, land: stageLand('meadow', { bounds: { type: 'rect', hx: 50, hz: 50, r: 6 }, height: () => 0, waterY: -5, colliders: [{ c: [0, -9], h: [6, 0.8], rot: 0 }, { c: [20, 0], r: 3 }] }), spawn: { x: 0, z: 0 },
  shrines: [{ kind: 'lamp', x: 0, z: 14 }, { kind: 'cursed', x: 14, z: 14 }, { kind: 'scales', x: -14, z: 0 }, { kind: 'fountain', x: -14, z: 14 }, { kind: 'stall', x: 14, z: -20 }, { kind: 'secret', x: -30, z: -30 }], crates: { kind: 'jar', spots: Array.from({ length: 40 }, (_, i): [number, number] => [-40 + (i % 8) * 11, -38 + Math.floor(i / 8) * 18]) },
  trick: { id: 'hay', name: { en: '', no: '' }, desc: { en: '', no: '' }, every: 60, warn: 2, dur: 4, effect: { kind: 'lane', r: 2, len: 40, n: 2, dmg: 50, push: 6, dir: 0 } },
};
const kit = (more: Partial<SwarmKit> = {}): SwarmKit => ({ meta: {}, mastery: 1, trait: 0, weapons: [...WEAPON_IDS], passives: [...PASSIVE_IDS], relics: [], ...more });
const setup = (heroes: HeroId[] = ['linnea'], more: Partial<SwarmSetup> = {}, k = kit()): SwarmSetup => ({ game: 'swarm', stage: 'meadow', night: 1, mode: 'night', seed: 11, vows: [], players: heroes.map((hero, i) => ({ playerId: `p${i}`, name: `P${i}`, hero, color: i, kit: k })), ...more });
const still = [{ mx: 0, mz: 0 }, { mx: 0, mz: 0 }, { mx: 0, mz: 0 }, { mx: 0, mz: 0 }], bosses = ['spider', 'mouse', 'centipede', 'hawkmoth'];
/** the first card of everything, chests and stalls closed */
function answer(sim: SwarmSim): SlotCommand[] { const s = sim.state, c: SlotCommand[] = []; if (s.draft) s.draft.picked.forEach((p, slot) => { if (p === null) c.push({ slot, c: { t: 'pick', seq: s.draft!.seq, i: 0 } }); }); if (s.chest) c.push({ slot: s.chest.by, c: { t: 'close', seq: s.chest.seq } }); if (s.shop) c.push({ slot: s.shop.by, c: { t: 'close', seq: s.shop.seq } }); return c; }
function run(sim: SwarmSim, seconds: number, until?: () => boolean): SwarmEvent[] { const ev: SwarmEvent[] = [], end = sim.state.time + seconds; for (let i = 0; i < seconds * 300 && sim.state.time < end && !until?.(); i++) { ev.push(...sim.step(still, answer(sim))); if (sim.state.phase === 'defeat' || sim.state.phase === 'victory') break; } return ev; }
/** nobody comes by themselves, nothing happens, no weapons */
function quiet(heroes?: HeroId[], more?: Partial<SwarmSetup>, k?: SwarmKit): SwarmSim { const sim = new SwarmSim(setup(heroes, more, k), stage), off = { step(): void {} }; Object.assign(sim.director, off); Object.assign(sim.tricks, off); sim.state.drops.length = 0; sim.world.dropsX.length = 0; for (const h of sim.world.heroes) { h.h.weapons.length = 0; h.refresh(1); } return sim; }
const put = (sim: SwarmSim, t: EnemyId, x: number, z: number, o = {}): Mob => sim.world.spawn(t, x, z, o);
const sum = (sim: SwarmSim): number => { const s = JSON.stringify(sim.state); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** a night with bots */
function night(sim: SwarmSim, until: number, each?: () => void): SwarmEvent[] { const n = sim.setup.players.length, bots = Array.from({ length: n }, (_, i) => swarmBot(i, 3 + i, 'good')), input = still.slice(0, n).map((q) => ({ ...q })), all: SwarmEvent[] = []; for (let i = 0; i < 60000 && sim.state.time < until && sim.state.phase !== 'defeat' && sim.state.phase !== 'victory'; i++) { const c: SlotCommand[] = []; for (const b of bots) { const t = b.think(sim.state, stage); input[b.slot] = { ...t.move }; for (const q of t.commands) c.push({ slot: b.slot, c: q }); } all.push(...sim.step(input, c)); each?.(); } return all; }

describe('the night', () => {
  it('is the same for the same input, and plain data', () => {
    const a = new SwarmSim(setup(['linnea', 'saga']), stage), b = new SwarmSim(setup(['linnea', 'saga']), stage), c = new SwarmSim(setup(['linnea', 'saga'], { seed: 12 }), stage); night(a, 45); night(b, 45); night(c, 45);
    expect(a.state.kills).toBeGreaterThan(30); expect(sum(a)).toBe(sum(b)); expect(sum(a)).not.toBe(sum(c)); expect(structuredClone(a.state)).toEqual(a.state);
  }, 20000);
  it('gives several levels in the first minute', () => { const ev = night(new SwarmSim(setup(), stage), 60); expect(ev.filter((e) => e.e === 'level').length).toBeGreaterThanOrEqual(3); });
  it('keeps numbers that are numbers, in bounds, and ids that never come twice', () => {
    const sim = new SwarmSim(setup(['rune', 'tinn']), stage), ids = new Set<number>(); sim.cheat(0, 'god'); sim.cheat(0, 'time', 700); WEAPON_IDS.forEach((w, i) => sim.cheat(i % 2, 'evolve', 8, w)); let last = new Set<number>(), bad = 0;
    night(sim, 712, () => { const now = new Set<number>(); for (const f of sim.state.foes) { if (!Number.isFinite(f.x + f.z + f.hp + f.dir + f.alt) || Math.abs(f.x) > 56 || (!last.has(f.id) && ids.has(f.id))) bad++; ids.add(f.id); now.add(f.id); } last = now; for (const h of sim.state.heroes) if (!Number.isFinite(h.x + h.z + h.hp + h.damage)) bad++; }); expect(bad).toBe(0); expect(ids.size).toBeGreaterThan(100);
  }, 20000);
  it('ends at dawn when the great one has fallen, and goes on for those who stay out', () => { const sim = new SwarmSim(setup(), stage); sim.cheat(0, 'god'); sim.cheat(0, 'dawn'); run(sim, 1); expect(sim.state.phase).toBe('victory'); expect(sim.state.foes.length).toBe(0); sim.step(still, [{ slot: 0, c: { t: 'stay' } }]); expect(sim.state.phase).toBe('play'); expect(sim.state.mode).toBe('endless'); run(sim, 20); expect(sim.state.foes.length).toBeGreaterThan(5); });
  it('sends bosses, announced, and waits for the last one', () => { const sim = new SwarmSim(setup(), stage); sim.cheat(0, 'god'); sim.state.time = 295; const ev = run(sim, 8); expect(ev.some((e) => e.e === 'warn' && e.what === 'boss')).toBe(true); expect(ev.filter((e) => e.e === 'boss').length).toBe(1); sim.cheat(0, 'kill', 1); sim.director.bossN = 2; sim.state.time = 895; run(sim, 8); expect(sim.state.bosses.length).toBe(1); expect(sim.state.phase).not.toBe('victory'); for (let i = 0; i < 90 && sim.state.phase !== 'victory'; i++) { sim.cheat(0, 'kill', 1); run(sim, 0.2); } expect(sim.state.phase).toBe('victory'); });
});

describe('pests', () => {
  it('walk to the light, round what stands in the way', () => { const sim = quiet(); sim.cheat(0, 'god'); const m = put(sim, 'beetle', 0, -16); run(sim, 10); expect(Math.hypot(m.f.x, m.f.z)).toBeLessThan(2.5); });
  it('do not stand inside each other', () => { const sim = quiet(); sim.cheat(0, 'god'); for (let i = 0; i < 40; i++) put(sim, 'beetle', 12 + (i % 7) * 0.1, i * 0.05); run(sim, 5); const l = sim.state.foes; let tight = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z) < 0.45) tight++; expect(tight).toBeLessThan(12); });
  it('hurt on touch, with a pause between blows, and never while they rise', () => { const sim = quiet(), h = sim.state.heroes[0]; put(sim, 'beetle', 0.3, 0, { rising: true }); run(sim, 0.3); expect(h.hp).toBe(h.maxHp); const n = run(sim, 2.5).filter((e) => e.e === 'hurt').length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(6); });
  it('freeze, burn, stagger', () => {
    const sim = quiet(), w = sim.world, a = put(sim, 'pillbug', 10, 0), b = put(sim, 'pillbug', 10, 4), c = put(sim, 'pillbug', 10, -4); w.ail(a, 'freeze', 2); w.ail(b, 'burn', 3, 5); w.ail(c, 'stun', 1); const x = a.f.x, hp = b.f.hp; run(sim, 0.8); expect(a.f.flags & FF.FROZEN).toBeTruthy(); expect(Math.abs(a.f.x - x)).toBeLessThan(0.3); expect(b.f.flags & FF.BURNING).toBeTruthy(); expect(b.f.hp).toBeLessThan(hp); expect(c.f.flags & FF.STUNNED).toBeTruthy(); run(sim, 3); expect(a.f.flags & (FF.FROZEN | FF.BURNING)).toBe(0);
  });
  it('announce every heavy move at least 0.7 s ahead', () => { for (const k of ['stag', 'hornet', 'woodworm', ...bosses] as EnemyId[]) { const sim = quiet(); sim.cheat(0, 'god'); put(sim, k, 9, 0, bosses.includes(k) ? { boss: true } : {}); let n = 0; for (const e of run(sim, 14)) if (e.e === 'tell') { n++; expect(e.dur, k).toBeGreaterThanOrEqual(0.7); } expect(n, k).toBeGreaterThan(0); } });
  it('leave glimmers and, when fine, a chest', () => { const sim = quiet(); sim.world.hurt(put(sim, 'beetle', 15, 0), 1e6, { by: 0, src: 'longbow' }); sim.world.hurt(put(sim, 'beetle', 15, 8, { elite: true }), 1e6, { by: 0, src: 'longbow' }); sim.step(still, []); const k = sim.state.drops.map((d) => d.kind); expect(k.some((q) => q.startsWith('glim'))).toBe(true); expect(k).toContain('chest'); expect(sim.state.stats.elites).toBe(1); });
});

describe('cards', () => {
  const dealt = (heroes: HeroId[] = ['linnea'], k = kit()): SwarmSim => { const sim = quiet(heroes, {}, k); run(sim, 0.1); sim.table.ask('level'); sim.table.next(); return sim; };
  it('stop the world, one hand each, and it goes on when all have chosen', () => { const sim = dealt(['linnea', 'saga']), s = sim.state; expect(s.phase).toBe('draft'); expect(s.draft!.options.map((o) => o.length)).toEqual([3, 3]); const t = s.time, seq = s.draft!.seq; sim.step(still, [{ slot: 0, c: { t: 'pick', seq, i: 1 } }]); expect(s.phase).toBe('draft'); expect(s.time).toBe(t); sim.step(still, [{ slot: 0, c: { t: 'pick', seq, i: 0 } }]); expect(s.draft!.picked[0]).toBe(1); sim.step(still, [{ slot: 1, c: { t: 'pick', seq, i: 0 } }]); expect(s.phase).toBe('play'); });
  it('choose for whoever lets the clock run out, in company only', () => { const two = dealt(['linnea', 'saga']); for (let i = 0; i < 30 * 16; i++) two.step(still, []); expect(two.state.phase).toBe('play'); expect(two.state.heroes.every((h) => h.weapons.length + h.passives.length > 0)).toBe(true); const one = dealt(); for (let i = 0; i < 30 * 40; i++) one.step(still, []); expect(one.state.phase).toBe('draft'); });
  it('only show what is open, not what is struck out, and nothing twice', () => { const sim = dealt(['linnea'], kit({ weapons: [], passives: [] })), s = sim.state, me = sim.world.heroes[0]; for (let i = 0; i < 40; i++) { const o = sim.table.cards(me); expect(new Set(o.map((c) => c.kind + c.id)).size).toBe(o.length); for (const c of o) if (c.kind === 'weapon') expect(me.kit.weapons).toContain(c.id); } const d = s.draft!, id = d.options[0][0].id, n = me.h.banishes; sim.step(still, [{ slot: 0, c: { t: 'banish', seq: d.seq, i: 0 } }]); expect(me.h.banishes).toBe(n - 1); expect(s.draft!.options[0].some((c) => c.id === id)).toBe(false); for (let i = 0; i < 30; i++) expect(sim.table.cards(me).some((c) => c.id === id)).toBe(false); });
  it('ignore an answer to an old hand', () => { const sim = dealt(), s = sim.state, seq = s.draft!.seq; sim.step(still, [{ slot: 0, c: { t: 'reroll', seq } }]); expect(s.draft!.seq).toBe(seq + 1); sim.step(still, [{ slot: 0, c: { t: 'pick', seq, i: 0 } }]); expect(s.draft!.picked[0]).toBeNull(); });
  it('evolve a weapon at level 8 with its partner once the night is deep, one at a time, from cards and first of all from chests', () => { const sim = quiet(), me = sim.world.heroes[0]; sim.cheat(0, 'give', 8, 'longbow'); expect(sim.table.pool(me).some((c) => c.kind === 'evolve')).toBe(false); sim.cheat(0, 'give', 1, WEAPONS.longbow.evo.with); expect(sim.table.pool(me).some((c) => c.kind === 'evolve')).toBe(false); sim.state.time = EVOLVE.from; expect(sim.table.pool(me).some((c) => c.kind === 'evolve' && c.id === 'longbow')).toBe(true); sim.cheat(0, 'chest'); expect(sim.state.phase).toBe('chest'); expect(sim.state.chest!.prizes[0].kind).toBe('evolve'); expect(me.h.weapons[0].evolved).toBe(true); expect(sim.table.ripe(me)).toBe(false); expect(me.h.evoFrom).toBe(EVOLVE.from + EVOLVE.gap); for (let i = 0; i < 90; i++) sim.step(still, answer(sim)); expect(sim.state.phase).toBe('play'); });
  it('come one after another when several levels come at once', () => { const sim = quiet(), s = sim.state; s.xp = 120; let n = 0; for (let i = 0; i < 200; i++) { if (s.draft) n = Math.max(n, s.draft.more); sim.step(still, i % 3 ? [] : answer(sim)); } expect(s.level).toBeGreaterThan(3); expect(n).toBeGreaterThan(0); expect(s.phase).toBe('play'); });
});

describe('a stampede', () => {
  it('runs straight through and then goes on at a walk: nobody can be hunted by something faster than they are', () => { const sim = quiet(), w = sim.world; sim.cheat(0, 'god'); sim.cheat(0, 'time', 200); const m = put(sim, 'earwig', 0, -20, { dir: 0, form: 2, ev: true, speed: 3 }); expect(m.pace).toBeGreaterThan(8); run(sim, 1); expect(m.f.z).toBeGreaterThan(-13); run(sim, 1.5); expect(m.pace).toBeLessThan(sim.state.heroes[0].speed); w.speedK = 2; for (const t of Object.keys(PESTS) as EnemyId[]) if (!bosses.includes(t)) expect(put(sim, t, 30, 30).pace, t).toBeLessThanOrEqual(5.52); });
});

describe('what is announced can be answered', () => {
  it('deals out turns: three at a figure, four late in the night, a breath between two, and quiet while something bigger is coming', () => {
    const sim = quiet(), w = sim.world; let t = 100; const ask = (dt: number): boolean => { t += dt; sim.state.time = t; return w.mayAim(0, 10); }; expect([ask(0), ask(0.1), ask(0.3), ask(0.4), ask(0.4)]).toEqual([true, false, true, true, false]); t = 800; expect([ask(0), ask(0.4), ask(0.4), ask(0.4), ask(0.4)]).toEqual([true, true, true, true, false]);
    t = sim.state.time = 900; w.hold(sim.state.heroes[0].x, sim.state.heroes[0].z, 1); expect([ask(0), ask(0.5), ask(0.6)]).toEqual([false, false, true]);
  });
  it('holds with forty hornets, stags and woodworms about', () => {
    const sim = quiet(), l: [from: number, to: number][] = []; sim.cheat(0, 'god'); for (let i = 0; i < 42; i++) put(sim, (['hornet', 'stag', 'woodworm'] as EnemyId[])[i % 3], Math.sin(i) * 8, Math.cos(i) * 8);
    for (let i = 0; i < 30 * 20; i++) for (const e of sim.step(still.slice(0, 1), answer(sim))) if (e.e === 'tell') { const t = sim.state.time; expect(l.filter((q) => q[1] > t + 0.05).length).toBeLessThan(3); if (l.length) expect(t - l[l.length - 1][0]).toBeGreaterThan(0.33); l.push([t, t + e.dur]); } expect(l.length).toBeGreaterThan(12);
  });
});

describe('the first great pest', () => {
  it('comes with helpers, calls more at half its health, and leaves everybody a curiosity of their choice; afterwards there is an errand', () => {
    const sim = new SwarmSim(setup(['linnea', 'saga']), stage), s = sim.state; sim.cheat(0, 'god'); s.time = 297; for (const h of sim.world.heroes) h.h.weapons.length = 0; const m = (): typeof sim.world.mobs[number] | undefined => sim.world.mobs.find((q) => q.boss && !q.dead); for (let i = 0; i < 30 * 6 && !m(); i++) { sim.step(still, answer(sim)); }
    const b = m()!; expect(b.phase).toBe(8); let fine = false; const roars = (sec: number): number => { let n = 0; for (let i = 0; i < 30 * sec; i++, fine ||= sim.world.mobs.some((q) => q.elite && !q.dead)) for (const e of sim.step(still, answer(sim))) if (e.e === 'act' && e.id === b.f.id && e.act === 'roar') n++; return n; }; expect(roars(5)).toBe(1); b.f.hp = b.f.maxHp * 0.45; expect(roars(14)).toBe(1); expect(fine).toBe(true);
    sim.world.hurt(b, 1e9, { by: 0, src: 'longbow' }); let dealt = 0, errand = ''; for (let i = 0; i < 30 * 70; i++) { if (s.draft?.why === 'boss') { dealt = s.draft.options.length; expect(s.draft.options.every((o) => o.length === 3 && o.every((c) => c.kind === 'relic'))).toBe(true); } for (const e of sim.step(still, answer(sim))) if (e.e === 'event' && s.time > 330 && !errand) errand = e.id; } expect(dealt).toBe(2); expect(['siege', 'hunt', 'thief']).toContain(errand);
  }, 20000);
});

describe('the morning', () => {
  it('comes in the end to whoever lives through the night: daylight wears at the great one', () => { const sim = new SwarmSim(setup(['saga']), stage), h = sim.world.heroes[0]; sim.cheat(0, 'god'); sim.cheat(0, 'time', 839); for (let t = 0; t < 30 * 300 && sim.state.phase !== 'victory'; t++) { h.h.weapons.length = 0; sim.step(still.slice(0, 1), answer(sim)); } expect(sim.state.phase).toBe('victory'); expect(sim.state.time).toBeGreaterThan(900); expect(sim.state.time).toBeLessThan(1080); }, 20000);
});

describe('places and company', () => {
  const stand = (sim: SwarmSim, kind: string): void => { const q = sim.state.shrines.find((p) => p.kind === kind)!, h = sim.state.heroes[0]; h.x = h.px = q.x; h.z = h.pz = q.z; };
  it('a lamp burns when one stands there long enough, and deals a boon', () => { const sim = quiet(); sim.cheat(0, 'god'); stand(sim, 'lamp'); let why = ''; run(sim, 20, () => { if (sim.state.draft) why = sim.state.draft.why; return why === 'lamp'; }); expect(why).toBe('lamp'); expect(sim.state.draft!.options[0].every((c) => c.kind === 'boon')).toBe(true); });
  it('vows keep their word: no jam anywhere, no second chances of any kind', () => {
    const jam = (vows: string[]): string => { const sim = quiet(undefined, { vows }); put(sim, 'spider', 6, 0, { boss: true }); const m = sim.world.mobs[sim.world.mobs.length - 1]; sim.drops.fell(m, 0); sim.cheat(0, 'stall'); return [sim.state.drops.some((d) => d.kind === 'jam'), sim.state.shop!.offers.some((o) => o.kind === 'heal')].join(); };
    expect(jam([])).toBe('true,true'); expect(jam(['fasting'])).toBe('false,false');
    const thread = (vows: string[]): boolean => { const sim = new SwarmSim(setup(undefined, { vows }, kit({ relics: ['loosethread'] })), stage); return sim.table.relics(sim.world.heroes[0], 99).some((c) => c.id === 'loosethread'); }; expect(thread([])).toBe(true); expect(thread(['once'])).toBe(false);
  });
  it('the scales, the stall, the fountain and the secret do what they say', () => {
    const sim = quiet(), h = sim.state.heroes[0]; run(sim, 0.1); stand(sim, 'scales'); sim.step(still, []); sim.step(still, [{ slot: 0, c: { t: 'use' } }]); expect(sim.state.draft!.why).toBe('scales'); expect(sim.state.draft!.options[0].every((c) => c.take)).toBe(true); run(sim, 0.2);
    sim.cheat(0, 'gold', 500); stand(sim, 'stall'); sim.step(still, []); sim.step(still, [{ slot: 0, c: { t: 'use' } }]); const shop = sim.state.shop!, g = h.gold; expect(shop.offers.length).toBeGreaterThan(1); sim.step(still, [{ slot: 0, c: { t: 'buy', seq: shop.seq, i: 0 } }, { slot: 0, c: { t: 'buy', seq: shop.seq, i: 0 } }]); expect(shop.offers[0].price).toBe(-1); expect(h.gold).toBeLessThan(g); run(sim, 0.2); expect(sim.state.shop).toBeNull();
    h.hp = 20; stand(sim, 'fountain'); run(sim, 0.2); expect(h.hp).toBeGreaterThan(50); stand(sim, 'secret'); run(sim, 4); expect(sim.state.stats.secret).toBe(true);
  });
  it('friends help each other up; when all lie down the night is over', () => { const sim = quiet(['linnea', 'saga']), [a, b] = sim.state.heroes; run(sim, 0.1); sim.cheat(0, 'down'); sim.step(still, []); expect(a.state).toBe('down'); expect(sim.state.phase).toBe('play'); b.x = b.px = a.x + 1; b.z = b.pz = a.z; run(sim, 4); expect(a.state).toBe('alive'); expect(b.revived).toBe(1); run(sim, 4); sim.cheat(0, 'down'); sim.cheat(1, 'down'); sim.step(still, []); expect(sim.state.phase).toBe('defeat'); });
  it('lets people come late, leave, and come back', () => { const sim = new SwarmSim(setup(['linnea']), stage); sim.cheat(0, 'god'); night(sim, 40); const lv = sim.state.level, late = { playerId: 'late', name: 'L', hero: 'rune' as HeroId, color: 1, kit: kit() }; expect(sim.addPlayer(late)).toBe(1); const h = sim.state.heroes[1]; expect(Math.hypot(h.x - sim.state.heroes[0].x, h.z - sim.state.heroes[0].z)).toBeLessThan(6); run(sim, 2); expect([...h.weapons, ...h.passives].reduce((n, w) => n + w.level, 0)).toBeGreaterThanOrEqual(Math.min(lv - 1, 4)); sim.removePlayer(1); run(sim, 1); expect(h.state).toBe('gone'); expect(sim.addPlayer(late)).toBe(1); expect(sim.state.heroes[1].state).toBe('alive'); expect(sim.state.heroes.length).toBe(2); });
  it('fits into a small box and goes on elsewhere', () => {
    const sim = new SwarmSim(setup(['linnea', 'saga']), stage); sim.cheat(0, 'god'); night(sim, 60); sim.cheat(0, 'evolve', 8, 'globe'); sim.cheat(0, 'boss', 1); run(sim, 1); const box = JSON.stringify(sim.save()); expect(box.length).toBeLessThan(30000); const q = SwarmSim.load(JSON.parse(box) as SwarmSave, stage), a = sim.state, b = q.state, bag = (s: typeof a): string[][] => s.heroes.map((h) => h.weapons.map((w) => w.id + w.level + w.evolved));
    expect(b.time).toBe(a.time); expect(b.level).toBe(a.level); expect(bag(b)).toEqual(bag(a)); expect(b.heroes[0].maxHp).toBe(a.heroes[0].maxHp); expect(b.bosses.length).toBe(1); q.cheat(0, 'god'); night(q, a.time + 12); expect(b.phase).not.toBe('defeat'); expect(b.kills).toBeGreaterThan(a.kills);
  }, 20000);
});
