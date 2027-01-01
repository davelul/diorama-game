/** The books of sounds (src/audio/dsp/books) and who has to wait: what every new row can count on. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Bank } from '@/audio/bank';
import { FREE, type SfxSpec } from '@/audio/dsp/books/kit';
import { limitOf, SFX } from '@/audio/dsp/sfx';
import { baked, BOSS_SFX, DEATH, Effects, EVO, GATE, keys, KEYED, REACT } from '@/audio/effects';
import { Mix } from '@/audio/mix';
import type { Music } from '@/audio/music';
import { Night, NIGHT_VOICES } from '@/audio/swarm';
import { abilityOf, heroesBuilt } from '@/content/heroes';
import { Bot, COMPETENT } from '@/sim/bot';
import { REACTIONS } from '@/sim/elements';
import { player } from '@/sim/setup';
import { Sim } from '@/sim/sim';
import { HERO_IDS, SLOTS, TOWER_IDS, type EnemyId, type GameState, type HeroId, type SimEvent, type TowerId } from '@/sim/types';
import { loadDef } from '@/levels';
import { WEAPON_IDS, type StageId, type SwarmEvent, type SwarmState } from '@/swarm/types';
import { skyUi } from '@/view/boards';

const BOOKS = Object.entries(import.meta.glob('../src/audio/dsp/books/*.ts', { eager: true }) as Record<string, { book?: Record<string, SfxSpec> }>).flatMap(([f, m]) => (m.book ? [{ name: f.replace(/.*\/|\.ts/g, ''), book: m.book }] : []));
/** a sound card that plays nothing, its clock in our hands */
function desk(): { fx: Effects; clock: { currentTime: number }; started: number[] } {
  const clock = { currentTime: 1 }, started: number[] = [], none = (): void => undefined, param = (): object => ({ value: 1, setValueAtTime: none, linearRampToValueAtTime: none, setTargetAtTime: none, cancelScheduledValues: none });
  const node = (): object => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (n: unknown) => n, disconnect: none, start: (t: number) => { started.push(t); }, stop: none });
  const ctx = new Proxy(clock, { get: (t, k) => (k === 'currentTime' ? t.currentTime : k === 'sampleRate' ? 48000 : k === 'destination' ? node() : () => node()) }) as unknown as BaseAudioContext;
  const bank = { get: () => ({ buf: { duration: 10, sampleRate: 48000 } }), want: none, cancel: none, prune: none, note: () => ({ b: { buf: { duration: 1, sampleRate: 48000 } }, rate: 1 }) } as unknown as Bank; return { fx: new Effects(new Mix(ctx, bank), bank, {} as Music), clock, started };
}
/** a row of our own, for as long as the test lasts */
const row = (id: string, r: Partial<SfxSpec>): void => { (SFX as Record<string, SfxSpec>)[id] = { make: () => [new Float32Array(1)], n: 1, lufs: -20, ...r }; };

describe('books of sounds', () => {
  it('five of them, and no sound stands in two', () => { expect(BOOKS.map((b) => b.name).sort()).toEqual(['monsters', 'screen', 'things', 'towers', 'wardens']); const all = BOOKS.flatMap((b) => Object.keys(b.book)); expect(all.filter((k, i) => all.indexOf(k) !== i)).toEqual([]); expect(Object.keys(SFX).sort()).toEqual(all.sort()); });
  it('every row makes sense', () => { for (const [id, s] of Object.entries(SFX)) { expect(s.n, id).toBeGreaterThanOrEqual(1); expect(s.lufs, id).toBeLessThan(0); expect(keys(id), id).toHaveLength(s.n); const [gap, most] = limitOf(id); expect(Number.isNaN(gap), id).toBe(false); expect(most, id).toBeGreaterThanOrEqual(1); } });
});

describe('who has to wait', () => {
  afterEach(() => { delete (SFX as Record<string, SfxSpec>).test_row; vi.restoreAllMocks(); });
  it('a name nobody has recorded is silence and one warning', () => { const w = vi.spyOn(console, 'warn').mockImplementation(() => undefined), d = desk(); for (let i = 0; i < 5; i++) expect(d.fx.play('no_such_thing')).toBe(false); expect(d.started).toEqual([]); expect(keys('no_such_thing')).toEqual([]); expect(w).toHaveBeenCalledTimes(1); });
  it('a row without a limit: .08 s between two, three at once', () => { row('test_row', {}); expect(limitOf('test_row')).toEqual([0.08, 3]); const d = desk(), at = (t: number): boolean => { d.clock.currentTime = t; return d.fx.play('test_row'); }; expect([1, 1.05, 1.09, 1.2, 1.4].map(at)).toEqual([true, false, true, true, false]); });
  it('a limit of its own counts, and FREE is no limit', () => { row('test_row', { limit: [0.5, 1] }); const d = desk(); expect(d.fx.play('test_row')).toBe(true); d.clock.currentTime = 1.4; expect(d.fx.play('test_row')).toBe(false); row('test_row', { limit: FREE }); const e = desk(); for (let i = 0; i < 9; i++) expect(e.fx.play('test_row')).toBe(true); });
});

/** a band that is always in D and plays nothing, and a list of everything the effects asked for: what was heard, what had to wait, what nobody had ordered */
function stage(): ReturnType<typeof desk> & { heard: string[]; asked: Set<string>; early: Set<string>; notes: string[]; most: () => number } {
  const d = desk(), heard: string[] = [], asked = new Set<string>(), early = new Set<string>(), notes: string[] = [], ordered = new Set<string>(); const fx = d.fx as unknown as { music: unknown; bank: { want: (k: readonly string[]) => void }; voices: { end: number }[] };
  const row = (lo: number, n: number): number[] => Array.from({ length: n }, (_, i) => lo + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5));
  fx.music = new Proxy({}, { get: (_, k) => (k === 'tonic' ? (lo: number) => lo + ((2 - lo) % 12 + 12) % 12 : k === 'safe' ? row : k === 'chordTones' ? (_t: number, lo: number, n: number) => row(lo, n) : (...a: unknown[]) => { notes.push(String(k)); for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)}: not a number`); }) });
  fx.bank.want = (ks): void => { for (const k of ks) ordered.add(k.split(':')[1]); }; const play = d.fx.play.bind(d.fx), loop = d.fx.loop.bind(d.fx), look = (id: string): void => { asked.add(id); if (!ordered.has(id)) early.add(id); };
  d.fx.play = (id, o) => { if (o) for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${id}: ${k} is not a number`); look(id); const ok = play(id, o); if (ok) heard.push(id); return ok; }; d.fx.loop = (id, g, x, z, r, tau) => { if (!Number.isFinite(g + x + z + (r ?? 1))) throw new Error(`${id}: not a number`); if (g > 0.01) { look(id.split('#')[0]); heard.push(id.split('#')[0]); } loop(id, g, x, z, r, tau); };
  return { ...d, heard, asked, early, notes, most: () => fx.voices.filter((v) => v.end >= d.clock.currentTime).length };
}
const world = (over: object = {}): GameState => ({ levelId: 'cove', towers: [], enemies: [], heroes: [], soldiers: [], zones: [], projectiles: [], plots: [], gates: [], mechs: [], speed: 1, lampHp: 50, lampMaxHp: 100, wave: 2, waves: 12, phase: 'wave', time: 10, stats: {}, nextWave: [], ...over }) as unknown as GameState;
const warden = (hero: HeroId, over: object = {}): object => ({ id: 0, hero, x: 0, z: 0, charms: [], aF: 0, bF: 0, cF: 0, rF: 0, aR: 1, bR: 1, cR: 1, rR: 1, aCd: 0, bCd: 0, cCd: 0, aCdMax: 9, bCdMax: 9, cCdMax: 9, aN: 0, bN: 0, cN: 0, rCharge: 0, flags: 0, dashT: 0, state: 'alive', petX: 0, petZ: 0, petS: 0, ...over });
const silent = (): { said: string[] } => { const said: string[] = []; vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { said.push(String(a[0])); }); return { said }; };

describe('who says what', () => {
  afterEach(() => { vi.restoreAllMocks(); skyUi.routes = []; });
  it('the reactions stand in the order of the rules', () => { expect(REACT.map((k) => k.slice(6))).toEqual(REACTIONS.map((r) => (r.id === 'wildfire' ? 'fire' : r.id === 'iceroots' ? 'roots' : r.id))); });
  it('every row of every table has a recording', () => {
    for (const [what, l] of [['death', Object.values(DEATH).map((s) => s[0])], ['boss', Object.values(BOSS_SFX)], ['gate', Object.values(GATE).map((g) => g[0])], ['form', Object.values(EVO).flatMap((c) => c.map((q) => q[0]))], ['in D', [...KEYED]], ['a tower wakes', TOWER_IDS.map((t) => `wake_${t}`)], ['an ability', HERO_IDS.flatMap((h) => SLOTS.map((k) => `cast_${h}_${k}`))]] as const) expect([...l].filter((k) => !SFX[k]), what).toEqual([]);
    for (const h of HERO_IDS) for (const k of SLOTS) for (const f of abilityOf(h, k).forms) for (const q of EVO[f.id] ?? []) expect(SFX[q[0]], f.id).toBeDefined();
  });
  it('no recording is forgotten: each is ordered by somebody', () => { const all = baked(); for (const s of ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'] as StageId[]) for (const k of Night.needs(s)) all.add(k); expect(Object.keys(SFX).filter((k) => !all.has(k))).toEqual([]); });
  it('ten Wardens, four abilities each: all of them are heard, loudest the great one', () => {
    const w = silent(); for (const hero of HERO_IDS) { const d = stage(); d.fx.prepare('cove'); const s = world({ heroes: [warden(hero)] }); for (const slot of SLOTS) { d.clock.currentTime += 4; d.fx.onEvents([{ e: 'cast', by: 0, hero, slot, x: 0, z: 0, dir: 0, tx: 5, tz: 0, form: 0, rank: 1 } as unknown as SimEvent], s, [0]); expect(d.heard, `${hero} ${slot}`).toContain(`cast_${hero}_${slot}`); } expect(d.heard).toContain('cutin'); expect(d.notes, hero).toContain('play'); } expect(w.said).toEqual([]);
  });
  it('a tower that wakes says its own word, and two at once are enough', () => {
    const d = stage(); d.fx.prepare('cove'); const s = world({ towers: TOWER_IDS.map((type, i) => ({ id: 100 + i, plot: i, type, x: 0, z: 0, level: 5, branch: 'a', jam: '', beams: [] })) }); TOWER_IDS.forEach((t, i) => { d.clock.currentTime += 11; d.fx.onEvents([{ e: 'wake', id: 100 + i, t: 0, x: 0, z: 0, x2: 0, z2: 0, r: 5 } as unknown as SimEvent], s, [0]); expect(d.heard, t).toContain(`wake_${t}`); });
    const n = d.heard.length; d.clock.currentTime += 20; d.fx.onEvents(TOWER_IDS.slice(0, 8).map((_, i) => ({ e: 'wake', id: 100 + i, t: 0, x: 0, z: 0, x2: 0, z2: 0, r: 5 }) as unknown as SimEvent), s, [0]); expect(d.heard.length).toBeGreaterThan(n); expect(d.most()).toBe(2);
  });
  it('however many elements meet, three are heard, and two at night', () => { for (const [cap, most] of [[36, 3], [NIGHT_VOICES, 2]] as const) { const d = stage(); d.fx.cap = cap; d.fx.onEvents(Array.from({ length: 18 }, (_, i) => ({ e: 'react', k: i % 6, id: i, x: 0, z: 0, by: 0, dmg: 9 }) as unknown as SimEvent), world(), [0]); expect(d.heard.filter((k) => k.startsWith('react_'))).toHaveLength(most); } });
  it('the interface: every name the pages send is known here', () => {
    const src = Object.values(import.meta.glob(['../src/ui/**/*.ts', '../src/game/*.ts', '../src/swarm/ui/**/*.ts'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>).join('\n'), ids = new Set([...src.matchAll(/\bsound(?:\?\.)?\((?:[^()']*\? )?'([a-z_0-9:]+)'(?: : '([a-z_0-9:]+)')?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean)); expect(ids.size).toBeGreaterThan(12);
    const w = silent(), d = stage(); for (const id of [...ids, 'rank_open', 'rank_up', 'form_take', 'learn', 'master_1', 'master_5', 'star_lit:0', 'star_lit:37', 'star_out:2', 'star_end', 'ab_ready', 'ab_last', 'ab_great', 'auto_on', 'auto_off', 'dust_tick', 'dust_sum', 'map_wake', 'horn_air', 'horn_air_low']) { const n = d.heard.length; d.clock.currentTime += 3; d.fx.ui(id); expect(d.heard.length, id).toBeGreaterThan(n); } expect(w.said).toEqual([]);
  });
  it('the sky horn comes from where the wings come from, and after it one hears them', () => {
    const d = stage(); d.fx.prepare('cove'); skyUi.routes = [{ k: 0, gate: 0, kinds: [{ enemy: 'bats', n: 4 }], n: 4, boss: '', eta: 8, out: 0, lead: 8, state: 'soon', full: 0 } as never]; (d.fx as unknown as { doors: object[] }).doors = [{ id: 'gate_stone', rate: 1, x: -20, z: 0 }]; d.fx.ui('horn_air'); expect(d.heard).toContain('horn_air');
    d.clock.currentTime += 1.2; d.fx.update(world(), 0.1); expect(d.heard).toContain('loop_bats'); const n = d.heard.length; d.clock.currentTime += 6; d.fx.update(world(), 0.1); expect(d.heard.slice(n)).not.toContain('loop_bats'); d.fx.ui('horn_air'); d.fx.ui('horn_air'); d.fx.ui('horn_air'); expect(d.most()).toBeLessThanOrEqual(2);
  });
  it('an ability says when it is back, three in three pitches; not while there are cards, and nothing for the others\' ', () => {
    const d = stage(), at = (over: object, more: object = {}): string[] => { const n = d.heard.length; d.clock.currentTime += 1; d.fx.onEvents([], world({ heroes: [warden('tora', over)], ...more }), [0]); d.fx.update(world({ heroes: [warden('tora', over)], ...more }), 0.1); return d.heard.slice(n).filter((k) => k.startsWith('ab_')); };
    at({ aCd: 3 }); expect(at({ aCd: 1 })).toEqual([]); expect(at({})).toEqual(['ab_ready']); expect(at({})).toEqual([]); at({ bCd: 3 }); expect(at({}, { draft: { options: [['x']] } })).toEqual([]); expect(at({ rCharge: 0.9 })).toEqual([]); expect(at({ rCharge: 1 })).toEqual(['ab_great']);
  });
  it('whoever comes into a running game hears nothing of what was there before, and then what changes', () => {
    const d = stage(), T = { id: 7, plot: 0, type: 'runes', x: 0, z: 0, jam: '', beams: [], ramp: 0, shotT: 0, mode: 0, level: 3, branch: '' }, z = (id: number): object => ({ id, kind: 'rune', x: 1, z: 1, r: 1, t: 1, dur: 9, owner: 107, p: 0 }), see = (...l: object[]): string[] => { const n = d.heard.length; d.clock.currentTime += 0.5; d.fx.update(world({ towers: [T], zones: l }), 0.1); return d.heard.slice(n); };
    expect(see(z(1), z(2))).toEqual([]); expect(see(z(1), z(2), z(3))).toEqual(['rune_lay']); expect(see(z(2), z(3))).toEqual(['rune_go']); expect(see(z(2), z(3))).toEqual([]);
  });
});

describe('whole runs', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const GROUPS: [HeroId[], TowerId[], EnemyId[]][] = [[HERO_IDS.slice(0, 4), TOWER_IDS.slice(0, 8), ['silverfish', 'beetle', 'dustbunny', 'moth', 'pillbug', 'ant', 'earwig', 'larva', 'spider']], [HERO_IDS.slice(4, 8), TOWER_IDS.slice(8, 16), ['woodworm', 'weevil', 'mold', 'hornet', 'stag', 'spiderling', 'centipede', 'bats', 'mouse']], [HERO_IDS.slice(8), TOWER_IDS.slice(16), ['balloon', 'wyvern', 'knight', 'shade', 'sapper', 'hawkmoth', 'dragon', 'ant', 'dustbunny']]];
  it.each(GROUPS)('%s', async (heroes, towers, pests) => {
    const w = silent(), def = await loadDef('cove'), built = heroes.filter((h) => heroesBuilt().includes(h)), sim = new Sim({ levelId: 'cove', mode: 'campaign', difficulty: 'proper', seed: 3, mutators: [], players: built.map((hero, i) => player({ playerId: `p${i}`, hero, color: i })) }, def), bots = built.map((_, i) => new Bot(def, i, COMPETENT, 3 + i)), d = stage(); d.fx.prepare('cove'); const S = sim.state; let most = 0;
    const step = (cmds: { slot: number; cmd: object }[] = []): void => { const ev = sim.step(bots.map((b) => b.input), [...bots.flatMap((b, slot) => b.think(S).map((cmd) => ({ slot, cmd }))), ...(cmds as never[])]) as SimEvent[]; d.clock.currentTime += 1 / 30; d.fx.listener = { x: S.heroes[0].x, z: S.heroes[0].z, dist: 46, yaw: 0 }; d.fx.onEvents(ev, S, [0]); d.fx.update(S, 1 / 30); most = Math.max(most, d.most()); }, cheat = (what: string, v?: number): void => { step([{ slot: 0, cmd: { t: 'cheat', what, v } }]); };
    cheat('gold', 1e6); cheat('lamp', 5); towers.forEach((tower, plot) => { step([{ slot: 0, cmd: { t: 'build', plot, tower } }]); for (let k = 0; k < 6; k++) step([{ slot: 0, cmd: { t: 'upgrade', plot, branch: plot % 2 ? 'b' : 'a' } }]); }); cheat('wave', 9); cheat('start');
    for (let k = 0; k < 9; k++) { cheat(`spawn:${pests[k]}`, k > 7 ? 1 : 6); cheat('ult'); for (let i = 0; i < 150; i++) step(); S.lampHp = Math.max(S.lampHp, S.lampMaxHp * 0.5); } for (const slot of SLOTS) built.forEach((_, i) => { step([{ slot: i, cmd: { t: 'cast', slot } }]); }); for (let i = 0; i < 90; i++) step(); cheat('killall');
    expect(w.said).toEqual([]); expect(most).toBeLessThanOrEqual(36); for (const h of built) expect([...d.asked].filter((k) => k.startsWith(`cast_${h}`)).length, h).toBeGreaterThan(1); for (const k of pests) expect(d.asked, k).toContain(DEATH[k][0]); expect([...d.early], 'asked for before anybody had ordered it').toEqual([]); expect(new Set(d.heard).size).toBeGreaterThan(40);
  }, 120000);
  it('a night with everything there is stays within what was ordered for it', () => {
    const w = silent(), d = stage(), night = new Night(d.fx['mix' as never], { want: () => undefined } as unknown as Bank, (d.fx as unknown as { music: Music }).music, d.fx), at = { x: 0, z: 0 }; d.fx.cap = NIGHT_VOICES; let id = 1; const needs = new Set<string>();
    for (const stageId of ['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'] as StageId[]) {
      night.prepare(stageId); for (const k of Night.needs(stageId)) needs.add(k); HERO_IDS.forEach((hero, n) => {
        const foes = (Object.keys(DEATH) as EnemyId[]).map((type, i) => ({ id: 1000 + i, type, x: i % 7, z: i % 5, dir: 0, scale: 1, flags: 0, act: '', speed: 2, hp: 1, maxHp: 2 })), s = { time: 100 + n, dawn: 900, day: 0.5, phase: 'play', mode: 'night', stage: stageId, event: '', eventT: 0, bosses: [], foes, shots: [{ id: id++, kind: 'top', owner: 0, ...at, dir: n * 2 }, { id: 5, kind: 'top', owner: 0, ...at, dir: n * 2 }, { id: id++, kind: 'crane', owner: 0, ...at, dir: 0 }, { id: id++, kind: 'sledge', owner: 0, ...at, dir: 0 }], areas: [{ kind: 'fire', ...at }, { kind: 'lens', ...at }], helpers: (['tin', 'nutcracker', 'drummer', 'guard', 'stag', 'glo', 'grim', 'copy'] as const).map((kind, i) => ({ id: i + (n < 5 ? 0 : 100), kind, owner: 0, ...at, shotT: n })), chest: { dur: 2 }, heroes: [{ id: 0, hero, ...at, hp: 9, maxHp: 100, state: 'alive', dashT: 0, ult: n % 2, aAt: n % 2 ? 0 : 1e9, aMax: 8 }] } as unknown as SwarmState, ev: object[] = [];
        for (const weapon of WEAPON_IDS) for (const step of [0, 1, 2, 3, 9]) ev.push({ e: 'fire', by: 0, weapon, evolved: n % 2 > 0, ...at, dir: 0, r: 5, arc: 1, step }); for (const src of [...WEAPON_IDS, 'ult', 'cast', 'event', 'relic', 'react'] as const) ev.push({ e: 'boom', by: 0, src, evolved: n % 2 > 0, ...at, r: 2 }, { e: 'hit', id: 1000 + n, ...at, dmg: 1, crit: true, src, n: 3 }); for (const f of foes) ev.push({ e: 'die', id: f.id, type: f.type, x: f.x, z: f.z, dir: 0, scale: 1, flags: 0, by: 0, src: 'longbow' });
        for (const slot of ['a', 'r']) ev.push({ e: 'cast', by: 0, hero, slot, ...at, tx: 4, tz: 0, dir: 0 }); for (let k = 0; k < 6; k++) ev.push({ e: 'react', k, ...at, by: 0 }); ev.push({ e: 'slip', by: 0 }, { e: 'denied', by: 0, why: 'cooldown', slot: 'a' }, { e: 'shrine', id: 1, kind: 'cursed', what: 'lit' }); for (const what of ['hay', 'bell', 'gust', 'sandwall', 'geyser', 'train']) if (({ meadow: 'hay', pines: 'bell', fells: 'gust', dunes: 'sandwall', cinders: 'geyser', attic: 'train' })[stageId] === what) ev.push({ e: 'arena', what, ...at, r: 3, dur: 3 }); for (const act of ['windup', 'charge', 'spit', 'summon', 'sweep', 'gust', 'dive', 'roar', 'burst', 'burrow']) for (const f of foes.slice(-10)) ev.push({ e: 'act', id: f.id, act, ...at, dur: 1 });
        for (const e of ev) { d.clock.currentTime += 0.4; night.events([e as SwarmEvent], s, 0); night.update(s, 0.4, 0); expect(d.fx.busy).toBeLessThanOrEqual(NIGHT_VOICES); }
      });
    }
    expect(w.said).toEqual([]); expect([...d.asked].filter((k) => !needs.has(k))).toEqual([]); for (const h of HERO_IDS) for (const k of ['a', 'r']) expect(d.heard).toContain(`cast_${h}_${k}`); for (const k of ['sw_crane', 'sw_top', 'spear_thrust', 'glo_bite', 'glo_spit', 'grim_bite', 'hammer_catch', 'hammer_home', 'knife_back', 'knight_call', 'ab_wait', 'ui_dial']) expect(d.heard, k).toContain(k);
  }, 60000);
  it('while time stands still the bell has the floor, and only as long as it says', () => {
    const d = stage(), night = new Night(d.fx['mix' as never], { want: () => undefined } as unknown as Bank, (d.fx as unknown as { music: Music }).music, d.fx); night.prepare('meadow'); const s = { foes: [], heroes: [{ id: 0, hero: 'linnea', x: 0, z: 0, state: 'alive' }] } as unknown as SwarmState, toll = (step: number): void => { night.events([{ e: 'fire', by: 0, weapon: 'cuckoo', evolved: true, x: 0, z: 0, dir: 0, r: 26, arc: 0, step } as SwarmEvent], s, 0); }; toll(1); expect(d.fx.under?.g).toBeCloseTo(10 ** (-8 / 20), 1); toll(9); expect(d.fx.under).toBeNull();
  });
});
