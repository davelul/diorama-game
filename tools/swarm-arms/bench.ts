/** See ../swarm-arms.mjs. Runs the real world (sim/world.ts, sim/foes.ts, sim/heroes.ts) on a bare field, without a director. */
import { Rng } from '../../src/core/rng';
import { stageLand, type StageDef } from '../../src/swarm/stages/types';
import { World } from '../../src/swarm/sim/world';
import { Hand } from '../../src/swarm/sim/hand';
import { Heroes } from '../../src/swarm/sim/heroes';
import { Drops } from '../../src/swarm/sim/drops';
import { stepFoes } from '../../src/swarm/sim/foes';
import { newSwarmState } from '../../src/swarm/sim';
import { WEAPONS } from '../../src/swarm/content/weapons';
import { bite, curve, HEADS, toughness } from '../../src/swarm/content/nights';
import { alone, BUILDS, night, type Kit } from './nights';
import { PASSIVE_IDS, TICK, WEAPON_IDS, type EnemyId, type MoveInput, type PassiveId, type SwarmEvent, type WeaponId } from '../../src/swarm/types';
import type { HeroId } from '../../src/sim/types';

export const FIELD: StageDef = { id: 'meadow', index: 1, name: { en: '', no: '' }, place: { en: '', no: '' }, blurb: { en: '', no: '' }, land: stageLand('meadow', { bounds: { type: 'rect', hx: 55, hz: 55, r: 4 }, height: () => 0, waterY: -9, colliders: [] }), spawn: { x: 0, z: 0 }, shrines: [], crates: { kind: 'jar', spots: [] }, trick: { id: 'none', name: { en: '', no: '' }, desc: { en: '', no: '' }, every: 1e9, warn: 1, dur: 1, effect: { kind: 'zone', r: 1, n: 0 } } } as unknown as StageDef;
export interface Hour { t: number; heads: number; hp: number; level: number; dmg: number }
/** what it is like when a weapon has usually come this far: minutes 1, 4, 8 and 12, with half as many heads again as one figure meets, for the crowd is densest around whoever fights */
const hour = (t: number, level: number): Hour => ({ t: t * 60, heads: Math.round(curve(HEADS, t) * 1.3), hp: toughness(t), level, dmg: bite(t) });
export const HOURS: Record<string, Hour> = { 1: hour(1.2, 3), 4: hour(4, 13), 8: hour(8, 26), E: hour(8, 26), e: hour(12, 36) };
const MIX: EnemyId[] = ['beetle', 'beetle', 'beetle', 'ant', 'ant', 'silverfish', 'dustbunny', 'moth', 'larva', 'beetle', 'pillbug', 'earwig'];
/** near: right at the edge of the crowd. mid: a few steps away. far: as far as possible. still: stands until it gets too close */
export type Stance = 'near' | 'mid' | 'far' | 'still';
const REACH: Record<Stance, number> = { near: 1.2, mid: 2.8, far: 5.5, still: 1.6 }, TAU = Math.PI * 2;
export interface Loadout { hero?: HeroId; weapons: [WeaponId, number, boolean?][]; passives?: [PassiveId, number][]; relics?: string[]; boons?: Record<string, number>; gold?: number }
export class Bench {
  readonly w: World; readonly heroes: Heroes; readonly drops: Drops; ev: SwarmEvent[] = []; armMs = 0; steps = 0; seen = new Set<number>(); hits = new Set<number>(); private readonly input: MoveInput[]; counts = { shots: 0, areas: 0, booms: 0, fires: 0, chains: 0 };
  constructor(readonly hour: Hour, loads: Loadout[], seed = 5, readonly tough = false) {
    const state = newSwarmState({ game: 'swarm', stage: 'meadow', night: 1, mode: 'night', seed, vows: [], players: loads.map((l, i) => ({ playerId: `${i}`, name: '', hero: l.hero ?? 'naal', color: i, kit: { meta: {}, mastery: 1, trait: 0, weapons: [], passives: [], relics: [] } })) }, FIELD);
    state.time = hour.t; state.level = hour.level; state.foes.length = 0; const w = this.w = new World(state, FIELD, new Rng(seed)); w.hpK = hour.hp; w.dmgK = hour.dmg; w.armourK = 1 + hour.t / 60 * 0.42; this.heroes = new Heroes(w); this.drops = new Drops(w, this.heroes); this.input = loads.map(() => ({ mx: 0, mz: 0 })); w.onKill = (m, by) => this.drops.fell(m, by);
    loads.forEach((l, i) => { const h = state.heroes[i]; h.weapons.length = 0; for (const [id, level, evolved] of l.weapons) h.weapons.push({ id, level, evolved: !!evolved, cd: 0, cdMax: 1, damage: 0, kills: 0, a: 0, b: 0 }); h.passives = (l.passives ?? []).map(([id, level]) => ({ id, level })); h.relics = l.relics ?? []; h.gold = l.gold ?? 150; const me = new Hand(h, { meta: {}, mastery: 1, trait: 0, weapons: [], passives: [], relics: [] }); me.boons = l.boons ?? {}; w.heroes.push(me); me.refresh(state.level); h.hp = h.maxHp; });
    if (tough) { const m = w.spawn('stag', 0, 6, { hp: 1e6 }); m.armour = 0; } else for (let i = 0; i < hour.heads; i++) this.arrive(true); w.rehash();
  }
  private arrive(first = false): void { const w = this.w, h = w.heroes[w.rng.int(0, w.heroes.length - 1)].h, a = w.rng.range(0, 6.283), r = first ? w.rng.range(5, 24) : w.rng.range(20, 25); w.spawn(w.rng.pick(MIX), h.x + Math.sin(a) * r, h.z + Math.cos(a) * r); }
  /** Walks like somebody who can play: keeps the pests about as far away as the stance says, looks for gaps, never stands in the pile. */
  private steer(i: number, how: Stance): void {
    const w = this.w, h = w.heroes[i].h, m = this.input[i]; if ((w.state.tick + i) % 4) return; const D = REACH[how]; if (this.tough) { const q = w.mobs[0]?.f; if (!q) return; const dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz) || 1, r = Math.max(-1, Math.min(1, (d - D - 1.5) * 0.8)); m.mx = dx / d * r + dz / d * 0.8; m.mz = dz / d * r - dx / d * 0.8; const L = Math.hypot(m.mx, m.mz) || 1; m.mx /= L; m.mz /= L; return; } const l = w.query(h.x, h.z, D + 7), n = l.length, was = Math.atan2(m.mx, m.mz); let best = 1e9, bx = 0, bz = 0;
    for (let k = 0; k <= 12; k++) { const a = k * TAU / 12, go = k < 12 ? 2 : 0, x = h.x + Math.sin(a) * go, z = h.z + Math.cos(a) * go; let c = (x * x + z * z) * 0.002 + (k < 12 ? (1 - Math.cos(a - was)) * 0.25 : how === 'still' ? 0 : 0.6);
      for (let j = 0; j < n; j++) { const f = l[j], d = Math.hypot(f.f.x - x, f.f.z - z) - f.r - 0.45; if (d < 0.7) c += 3 + (0.7 - d) * 4; else if (d < D) c += (D - d) / D * 0.8; else if (d < D + 4) c -= 0.045; }
      if (c < best) { best = c; bx = Math.sin(a) * (go ? 1 : 0); bz = Math.cos(a) * (go ? 1 : 0); } } m.mx = bx; m.mz = bz;
  }
  step(how: Stance, refill = true): void {
    const w = this.w, dt = TICK, s = w.state; s.tick++; s.time += dt; w.rehash(); w.begin(dt); if (refill && !this.tough) for (let k = 0; k < 4 && w.mobs.length < this.hour.heads; k++) this.arrive();
    w.rehash(); for (let i = 0; i < w.heroes.length; i++) this.steer(i, how); this.heroes.step(this.input, dt); const t0 = performance.now(); this.heroes.work(dt); w.stepShots(dt); w.stepAreas(dt); w.stepHelpers(dt); this.armMs += performance.now() - t0; this.steps++;
    this.counts.shots = Math.max(this.counts.shots, s.shots.length); this.counts.areas = Math.max(this.counts.areas, s.areas.length); if (this.tough) for (const m of w.mobs) { m.stunT = Math.max(m.stunT, 0); } stepFoes(w, dt, () => {}); this.drops.step(dt);
    for (const e of w.ev) { if (e.e === 'hit') this.hits.add(e.id); else if (e.e === 'boom') this.counts.booms++; else if (e.e === 'fire') this.counts.fires++; else if (e.e === 'chain') this.counts.chains++; } w.tidy();
    // those left behind come round again
    if (!this.tough) for (const m of w.mobs) { const i = w.closest(m.f.x, m.f.z, true); if (i < 0) continue; const h = w.heroes[i].h; if ((m.f.x - h.x) ** 2 + (m.f.z - h.z) ** 2 > 30 * 30) { const a = w.rng.range(0, 6.283); w.moveTo(m, h.x + Math.sin(a) * 22, h.z + Math.cos(a) * 22); } }
  }
}
const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const levelOf = (l: string): [number, boolean] => (l === 'e' || l === 'E' ? [8, true] : [Number(l), false]);
const STANCES: Stance[] = ['near', 'mid', 'far', 'still'];
/** real damage per second in a crowd of the hour; nobody can be hurt */
export function crowd(load: Loadout, hour: Hour, how: Stance, sec: number, seed = 5): { dps: number; kills: number; touched: number; contact: number; b: Bench } {
  const b = new Bench(hour, [load], seed); b.w.god = true; const warm = 3; for (let i = 0; i < warm * 30; i++) b.step(how); const h = b.w.heroes[0].h, d0 = h.damage, k0 = h.kills; b.hits.clear(); let contact = 0; const alive = new Set<number>(); for (let i = 0; i < sec * 30; i++) { if (i % 15 === 0) for (const m of b.w.mobs) if (Math.abs(m.f.x - h.x) < 21 && Math.abs(m.f.z - h.z) < 14) alive.add(m.f.id); b.step(how); if (b.w.heroes[0].touchN > 0) contact++; }
  let n = 0; for (const id of alive) if (b.hits.has(id)) n++; return { dps: (h.damage - d0) / sec, kills: (h.kills - k0) / sec, touched: n / Math.max(1, alive.size), contact: contact / (sec * 30), b };
}
export function single(load: Loadout, hour: Hour, sec: number): number { const b = new Bench(hour, [load], 5, true); b.w.god = true; let best = 0; for (const how of ['mid', 'near'] as Stance[]) { const c = new Bench(hour, [load], 5, true); c.w.god = true; for (let i = 0; i < 60; i++) c.step(how); const d0 = c.w.heroes[0].h.damage; for (let i = 0; i < sec * 30; i++) c.step(how); best = Math.max(best, (c.w.heroes[0].h.damage - d0) / sec); } void b; return best; }

/** what a weapon is for: only weapons of the same kind are compared */
export const ROLE: Record<WeaponId, string> = { longbow: 'aimed', buttons: 'aimed', planes: 'aimed', needle: 'aimed', musket: 'close', opener: 'close', lantern: 'close', pins: 'close', quill: 'crowd', mortar: 'crowd', leyden: 'crowd', top: 'crowd', scissors: 'crowd', marbles: 'crowd', matches: 'ground', censer: 'ground', lens: 'ground', globe: 'control', musicbox: 'control', cuckoo: 'control', iron: 'heavy', toybox: 'aimed', sledge: 'aimed', glo: 'crowd', icespear: 'close', ravenknives: 'aimed' };
/** damage per second each kind is meant to do in the crowd of its hour, and to one tough pest: those who aim are for the large ones, those who hold the crowd back need not kill it */
type Goal = Record<'1' | '4' | '8' | 'E' | 'e', number>; const goal = (g: number, k: [number, number, number, number, number]): Goal => ({ 1: g * k[0], 4: g * k[1], 8: g, E: g * k[3], e: g * k[4] }), IN_CROWD: [number, number, number, number, number] = [0.06, 0.24, 1, 2.2, 3.2], ALONE: [number, number, number, number, number] = [0.11, 0.32, 1, 2.2, 2.2];
const AIM: Record<string, [Goal, Goal]> = { aimed: [goal(450, IN_CROWD), goal(125, ALONE)], close: [goal(750, IN_CROWD), goal(80, ALONE)], crowd: [goal(700, IN_CROWD), goal(50, ALONE)], ground: [goal(650, IN_CROWD), goal(40, ALONE)], control: [goal(420, IN_CROWD), goal(22, ALONE)], heavy: [goal(550, IN_CROWD), goal(95, ALONE)] };
const f = (v: number, n = 7): string => (v >= 1000 ? v.toFixed(0) : v >= 100 ? v.toFixed(0) : v.toFixed(1)).padStart(n);
const mode = process.argv[2]?.startsWith('--') || !process.argv[2] ? 'table' : process.argv[2], sec = Number(arg('sec', '14')), want = arg('w', '') ? arg('w', '').split(',') as WeaponId[] : WEAPON_IDS;
const LEAN: Partial<Record<WeaponId, [PassiveId, number][]>> = {};
function table(): void {
  const levels = arg('l', '1,4,8,E,e').split(','); console.log('weapon      role    ' + levels.map((l) => `|  L${l}: crowd stance fell/s reach hurt  one `).join('')); const rows: { id: WeaponId; v: Record<string, number> }[] = [];
  for (const id of want) { let line = id.padEnd(12) + ROLE[id].padEnd(8); const v: Record<string, number> = {}; for (const l of levels) { const [lv, ev] = levelOf(l), load: Loadout = { weapons: [[id, lv, ev]], passives: LEAN[id] }; let best = { dps: 0, how: 'mid' as Stance, kills: 0, touched: 0, contact: 0 }; for (const how of STANCES) { const r = crowd(load, HOURS[l], how, sec), v = r.dps * (1 - 0.6 * r.contact); if (v > best.dps * (1 - 0.6 * best.contact)) best = { dps: r.dps, how, kills: r.kills, touched: r.touched, contact: r.contact }; } for (const seed of [11, 23]) { const q = crowd(load, HOURS[l], best.how, sec, seed); best.dps += q.dps; best.contact += q.contact; best.kills += q.kills; best.touched += q.touched; } best.dps /= 3; best.contact /= 3; best.kills /= 3; best.touched /= 3; const one = single(load, HOURS[l], sec); v[l] = best.dps * (1 - 0.6 * best.contact); v[l + '1'] = one; line += `| ${f(best.dps)} ${best.how.padEnd(5)} ${f(best.kills, 5)} ${(best.touched * 100).toFixed(0).padStart(3)}% ${(best.contact * 100).toFixed(0).padStart(3)}% ${f(one, 5)} `; } rows.push({ id, v }); console.log(line); }
  const at = (r: string, l: string, k: 0 | 1): number => AIM[r][k][l as '1'], half = (l: string, k: 0 | 1): number => { const q = rows.map((r) => r.v[k ? l + '1' : l] / at(ROLE[r.id], l, k)).sort((a, b) => a - b); return q.length < 8 ? 1 : q[q.length >> 1]; };
  console.log('\nagainst what its kind is meant to do, the middle of all being 1: crowd/one pest; and how much the evolution adds in the same hour'); for (const r of rows) { const E = r.v.E && r.v['8'] ? `  evolved ${(r.v.E / r.v['8']).toFixed(2)}x, one ${(r.v.E1 / r.v['81']).toFixed(2)}x` : ''; console.log(r.id.padEnd(12) + ROLE[r.id].padEnd(8) + levels.map((l) => `L${l} ${(r.v[l] / at(ROLE[r.id], l, 0) / half(l, 0)).toFixed(2)}/${(r.v[l + '1'] / at(ROLE[r.id], l, 1) / half(l, 1)).toFixed(2)}`.padEnd(15)).join('') + E); }
}
/** the passive things that say something about damage */ const SHARP: PassiveId[] = PASSIVE_IDS.filter((p) => !['patch', 'honey', 'thimble', 'horseshoe', 'ledger', 'primer'].includes(p));
function passives(): void { const H = { ...HOURS.e, hp: HOURS.e.hp * 3 }; console.log('evolved weapon among pests that do not fall at once: damage with one passive at 5 / without'); console.log(''.padEnd(10) + SHARP.map((p) => p.slice(0, 6).padStart(7)).join('')); const sum = SHARP.map(() => 0); for (const id of want) { const run = (with_: [PassiveId, number][]): number => (['near', 'mid'] as Stance[]).reduce((a, how) => a + crowd({ weapons: [[id, 8, true]], passives: with_ }, H, how, sec).dps, 0), base = run([]); console.log(id.padEnd(10) + SHARP.map((p, i) => { const v = run([[p, 5]]) / base; sum[i] += v; return v.toFixed(2).padStart(7); }).join('')); } console.log('mean'.padEnd(10) + sum.map((v) => (v / want.length).toFixed(2).padStart(7)).join('')); }
function cost(): void {
  for (const n of [1, 4]) for (const set of [0, 1, 2]) { const ids = [...WEAPON_IDS], pick = Array.from({ length: n }, (_, i): Loadout => ({ hero: (['naal', 'tinn', 'rune', 'saga'] as HeroId[])[i], weapons: Array.from({ length: 6 }, (_q, k) => [ids[(set * 7 + i * 6 + k) % 22], 8, true] as [WeaponId, number, boolean]), passives: [['spool', 5], ['magnifier', 5], ['clockwork', 5], ['candle', 5], ['bellows', 5], ['whetstone', 5]] })), b = new Bench({ ...HOURS.e, heads: n > 1 ? 450 : 300, hp: 30 }, pick); b.w.god = true; for (let i = 0; i < 150; i++) b.step('mid'); b.armMs = 0; b.steps = 0; const t: number[] = []; for (let i = 0; i < 450; i++) { const a = b.armMs; b.step('mid'); t.push(b.armMs - a); } t.sort((x, y) => x - y); console.log(`${n} figures, set ${set}: arms ${t[225].toFixed(2)} ms a step in the middle, ${t[337].toFixed(2)} for three quarters of them; most shots ${b.counts.shots}, areas ${b.counts.areas}; per second booms ${(b.counts.booms / 20).toFixed(0)} fires ${(b.counts.fires / 20).toFixed(0)} chains ${(b.counts.chains / 20).toFixed(0)}`); }
}
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), seeds = arg('seeds', '1,2,3').split(',').map(Number);
function aloneAll(): void {
  const N = Number(arg('night', '1')), friend = (arg('with', '') || undefined) as WeaponId | undefined, T = Number(arg('until', '720')); console.log(`night ${N}, one weapon that grows by the clock${friend ? `, with ${friend} beside it` : ''} (no cards, no curiosities, cannot fall): harm a minute in the first and the second half of ${T / 60} minutes, pests felled, heads about, damage a second and its share`);
  const rows = want.map((id) => { const r = seeds.map((seed) => night(alone(id, friend), { night: N, from: 0, until: T, seed, safe: true })); const q = { id, a: mean(r.map((v) => v.half / T * 120)), b: mean(r.map((v) => (v.taken - v.half) / T * 120)), kills: mean(r.map((v) => v.kills)), crowd: mean(r.map((v) => v.crowd)), dps: mean(r.map((v) => v.damage / v.alive)), share: mean(r.map((v) => v.share[id] / v.damage)) }; console.log(`${id.padEnd(10)} harm ${f(q.a, 5)} ${f(q.b, 6)}  felled ${f(q.kills, 6)}  about ${f(q.crowd, 5)}  dps ${f(q.dps, 6)}  share ${(q.share * 100).toFixed(0).padStart(3)} %`); return q; });
  const mid = (k: 'a' | 'b' | 'kills'): number => { const l = rows.map((r) => r[k]).sort((x, y) => x - y); return l[l.length >> 1]; }; console.log(`median harm ${f(mid('a'))} ${f(mid('b'))}, felled ${f(mid('kills'))}`);
}
function builds(): void { const N = Number(arg('night', '4')); console.log(`night ${N} from minute 9 to 13, three weapons each, nobody falls: with everything, without curiosities and boons, and with nothing but the weapons`); for (const [name, k] of Object.entries(BUILDS)) { const run = (kit: Kit): string => { const r = seeds.map((seed) => night(() => kit, { night: N, from: 540, until: 780, seed, safe: true })); return `${f(mean(r.map((q) => q.damage / q.alive)), 6)} dps ${f(mean(r.map((q) => q.taken / q.alive * 60)), 5)} harm ${f(mean(r.map((q) => q.crowd)), 4)} about (${(mean(r.map((q) => q.rest / q.damage)) * 100).toFixed(0).padStart(2)} % by others)`; }; console.log(`${name.padEnd(20)} ${run(k)}  |  ${run({ ...k, relics: [], boons: [] })}  |  ${run({ ...k, relics: [], boons: [], passives: [] })}`); } }
if (!process.argv[1]?.endsWith('swarm-arms.mjs')) void 0; else if (mode === 'table') table(); else if (mode === 'passives') passives(); else if (mode === 'cost') cost(); else if (mode === 'alone') aloneAll(); else if (mode === 'builds') builds();
void WEAPONS;
