/**
 * Everything about a night that is not a crowd of things: how the figures are, what they carry, the cards on the table, the sums. Three papers that are written anew now and then;
 * guests get the difference to the last one they are known to have. Numbers are made whole where a glance cannot tell the difference, and clocks are given as the tick they run out at, so that standing still costs nothing.
 */
import type { Json } from '@/net/value';
import { canon, equal } from '@/net/value';
import { HERO_IDS } from '@/sim/types';
import { PASSIVE_IDS, TICK, WEAPON_IDS, type Buff, type Choice, type HeroStats, type OwnedPassive, type OwnedWeapon, type SwarmHero, type SwarmState } from '../types';
import { newSwarmHero } from '../sim';
import { HERO_STATES } from './names';

type Row = Json[]; type Obj = Record<string, unknown>;
/** a clock that is read a hair too early or late is still the same clock */
class Clocks { private m = new Map<string, number>(); at(key: string, v: number): number { const w = this.m.get(key); if (w !== undefined && Math.abs(w - v) <= 2) return w; this.m.set(key, v); return v; } }

/** field, parts of one. Clock times (hurtT, shotT, aAt, againAt) are ticks of play. */
const VITAL: [keyof SwarmHero, number][] = [['hp', 4], ['maxHp', 4], ['shield', 4], ['ult', 200], ['ultT', 30], ['reviveP', 100], ['downT', 10], ['lives', 1], ['combo', 1], ['near', 1], ['flags', 1], ['shotPeriod', 100], ['hurtT', 30], ['shotT', 30], ['dashCdMax', 128], ['gold', 1], ['aAt', 30], ['aMax', 30], ['againAt', 30]];
const HERO_KNOWN = new Set<string>([...VITAL.map((v) => v[0]), 'id', 'playerId', 'name', 'hero', 'color', 'x', 'z', 'px', 'pz', 'dir', 'pdir', 'aim', 'moving', 'state', 'dashT', 'dashCd', 'dashDir', 'dashV', 'speed', 'stillT', 'weapons', 'passives', 'relics', 'buffs', 'stats', 'kills', 'damage', 'taken', 'healed', 'revived', 'rerolls', 'banishes', 'skips']);
const STATE_KNOWN = new Set<string>(['tick', 'time', 'stage', 'night', 'mode', 'seed', 'vows', 'phase', 'dawn', 'day', 'level', 'xp', 'xpNext', 'speed', 'heroes', 'foes', 'shots', 'areas', 'helpers', 'drops', 'crates', 'shrines', 'draft', 'chest', 'shop', 'event', 'eventT', 'bosses', 'kills', 'score', 'stats']);
/** fields nobody has told the wire about travel as they are, so that none can vanish without a word */
const others = (o: object, known: Set<string>): Json => { const r: Obj = {}; for (const k in o) if (!known.has(k)) r[k] = (o as Obj)[k]; return canon(r); };
const two = (v: number): number => Math.round(v * 100) / 100;

export class Papers {
  private c = new Clocks();
  /** health, shields, the great ability: looked at every other tick */
  vitals(s: SwarmState): Json { return s.heroes.map((h): Row => [HERO_STATES.indexOf(h.state), ...VITAL.map(([k, n]) => Math.round((h[k] as number) * n))]); }
  /** the evening: levels, cards, belongings, places */
  affairs(s: SwarmState): Json {
    const at = (key: string, left: number): number => (left < 0 ? -1 : left > 1e5 ? 1e8 : this.c.at(key, Math.round((s.time + left) / TICK))), d = s.draft, c = s.chest, q = s.shop;
    return [s.level, Math.round(s.xp * 10), Math.round(s.xpNext * 10), s.kills, Math.round(s.score), s.dawn, s.event, s.event ? at('event', s.eventT) : 0, [...s.bosses],
      s.heroes.map((h): Row => [h.playerId, h.name, HERO_IDS.indexOf(h.hero), h.color, h.weapons.map((w): Row => [WEAPON_IDS.indexOf(w.id), w.level, w.evolved, Math.round(w.cdMax * 60)]), h.passives.map((p): Row => [PASSIVE_IDS.indexOf(p.id), p.level]), [...h.relics], h.buffs.map((b): Row => [b.id, at(`b${h.id}${b.id}`, b.t), Math.round(b.dur * 10), two(b.v)]), h.rerolls, h.banishes, h.skips, canon(h.stats), others(h, HERO_KNOWN)]),
      d ? [d.seq, d.why, canon(d.options), canon(d.picked), d.more, d.t < 0 ? -1 : this.c.at('draft' + d.seq, s.tick + Math.round(d.t / TICK))] : null,
      c ? [c.seq, c.by, two(c.x), two(c.z), canon(c.prizes), c.gold, two(c.dur), this.c.at('chest' + c.seq, s.tick - Math.round(c.t / TICK))] : null, q ? [q.seq, q.by, canon(q.offers), this.c.at('shop' + q.seq, s.tick - Math.round(q.t / TICK))] : null,
      s.crates.map((x): Row => [x.id, x.kind, two(x.x), two(x.z), x.hp, Math.round(x.hitT / TICK)]), s.shrines.map((x): Row => [x.id, x.kind, two(x.x), two(x.z), two(x.r), x.state, Math.round(x.p * 50), x.t > 0 ? at('s' + x.id, x.t) : x.t < 0 ? -1 : 0, x.by]), others(s, STATE_KNOWN), Math.round(s.day * 2000), s.mode];
  }
  /** what has been done so far: once a second is plenty until the report */
  sums(s: SwarmState): Json { return [s.heroes.map((h): Row => [h.kills, Math.round(h.damage), Math.round(h.taken), Math.round(h.healed), h.revived, h.weapons.map((w): Row => [Math.round(w.damage), w.kills, two(w.a), two(w.b)])]), canon({ ...s.stats, time: Math.round(s.stats.time), gold: Math.round(s.stats.gold) })]; }
}
export type PaperName = 'vitals' | 'affairs' | 'sums';
export const PAPERS: readonly PaperName[] = ['vitals', 'affairs', 'sums'];

const arr = (v: Json | undefined): Json[] => (Array.isArray(v) ? v : []), num = (v: Json | undefined): number => (typeof v === 'number' ? v : 0), str = (v: Json | undefined): string => (typeof v === 'string' ? v : '');
export function readVitals(s: SwarmState, j: Json): void { arr(j).forEach((r, i) => { const h = s.heroes[i], v = arr(r); if (!h) return; h.state = HERO_STATES[num(v[0])] ?? 'alive'; VITAL.forEach(([k, n], q) => { (h as unknown as Record<string, number>)[k] = num(v[q + 1]) / n; }); }); }
const NO_KIT = { meta: {}, mastery: 0, trait: 0, weapons: [], passives: [], relics: [] };
/** `was`: the paper this one replaces; parts that are the very same are not touched again */
export function readAffairs(s: SwarmState, j: Json, was: Json, tick: number): void {
  const v = arr(j), w = arr(was), left = (t: number): number => (t < 0 ? -1 : t >= 1e8 ? 1e9 : Math.max(0, t * TICK - s.time));
  s.level = num(v[0]); s.xp = num(v[1]) / 10; s.xpNext = num(v[2]) / 10; s.kills = num(v[3]); s.score = num(v[4]); s.dawn = num(v[5]); s.event = str(v[6]) as SwarmState['event']; s.eventT = left(num(v[7])); s.bosses = arr(v[8]).map(num);
  arr(v[9]).forEach((r, i) => {
    if (r === arr(w[9])[i] && s.heroes[i]) return; const q = arr(r), hero = HERO_IDS[num(q[2])] ?? 'linnea', h = (s.heroes[i] ??= newSwarmHero(i, { playerId: str(q[0]), name: str(q[1]), hero, color: num(q[3]), kit: NO_KIT }, 0, 0));
    h.playerId = str(q[0]); h.name = str(q[1]); h.hero = hero; h.color = num(q[3]) & 3;
    h.weapons = arr(q[4]).map((x): OwnedWeapon => { const y = arr(x), id = WEAPON_IDS[num(y[0])] ?? 'longbow', o = h.weapons.find((e) => e.id === id) ?? { id, level: 1, evolved: false, cd: 0, cdMax: 1, damage: 0, kills: 0, a: 0, b: 0 }; o.level = num(y[1]); o.evolved = y[2] === true; o.cdMax = num(y[3]) / 60; return o; });
    h.passives = arr(q[5]).map((x): OwnedPassive => ({ id: PASSIVE_IDS[num(arr(x)[0])] ?? 'whetstone', level: num(arr(x)[1]) })); h.relics = arr(q[6]).map(str); h.buffs = arr(q[7]).map((x): Buff => { const y = arr(x); return { id: str(y[0]) as Buff['id'], t: left(num(y[1])), dur: num(y[2]) / 10, v: num(y[3]) }; });
    h.rerolls = num(q[8]); h.banishes = num(q[9]); h.skips = num(q[10]); if (q[11] && typeof q[11] === 'object') h.stats = { ...(q[11] as unknown as HeroStats) }; if (q[12] && typeof q[12] === 'object') Object.assign(h, q[12]);
  });
  const d = v[10], c = v[11], q = v[12]; if (Array.isArray(d)) { const t = num(d[5]); s.draft = { seq: num(d[0]), why: str(d[1]) as NonNullable<SwarmState['draft']>['why'], options: arr(d[2]).map((o) => arr(o) as unknown as Choice[]), picked: arr(d[3]).map((p) => (typeof p === 'number' ? p : null)), more: num(d[4]), t: t < 0 ? -1 : Math.max(0, (t - tick) * TICK) }; } else s.draft = null;
  s.chest = Array.isArray(c) ? { seq: num(c[0]), by: num(c[1]), x: num(c[2]), z: num(c[3]), prizes: arr(c[4]) as unknown as Choice[], gold: num(c[5]), dur: num(c[6]), t: Math.max(0, (tick - num(c[7])) * TICK) } : null; s.shop = Array.isArray(q) ? { seq: num(q[0]), by: num(q[1]), offers: arr(q[2]) as unknown as Choice[], t: Math.max(0, (tick - num(q[3])) * TICK) } : null;
  if (v[13] !== w[13]) s.crates = arr(v[13]).map((x) => { const y = arr(x); return { id: num(y[0]), kind: str(y[1]), x: num(y[2]), z: num(y[3]), hp: num(y[4]), hitT: num(y[5]) * TICK }; });
  arr(v[14]).forEach((x, i) => { const y = arr(x), t = num(y[7]), o = { id: num(y[0]), kind: str(y[1]) as SwarmState['shrines'][number]['kind'], x: num(y[2]), z: num(y[3]), r: num(y[4]), state: str(y[5]) as SwarmState['shrines'][number]['state'], p: num(y[6]) / 50, t: t > 0 ? left(t) : t, by: num(y[8]) }; if (s.shrines[i]) Object.assign(s.shrines[i], o); else s.shrines[i] = o; }); s.shrines.length = arr(v[14]).length; // a stall that was only passing through
  if (v[15] && typeof v[15] === 'object') Object.assign(s, v[15]); s.day = num(v[16]) / 2000; if (v[17] === 'endless' || v[17] === 'night' || v[17] === 'daily') s.mode = v[17];
}
export function readSums(s: SwarmState, j: Json): void {
  const v = arr(j); arr(v[0]).forEach((r, i) => { const h = s.heroes[i], q = arr(r); if (!h) return; h.kills = num(q[0]); h.damage = num(q[1]); h.taken = num(q[2]); h.healed = num(q[3]); h.revived = num(q[4]); arr(q[5]).forEach((x, n) => { const o = h.weapons[n], y = arr(x); if (o) { o.damage = num(y[0]); o.kills = num(y[1]); o.a = num(y[2]); o.b = num(y[3]); } }); });
  if (v[1] && typeof v[1] === 'object') s.stats = v[1] as unknown as SwarmState['stats'];
}
/** clocks that only run: between two papers the guest counts them on */
export function runClocks(s: SwarmState, dt: number, playing: boolean): void {
  if (playing) { if (s.eventT > 0) s.eventT = Math.max(0, s.eventT - dt); for (const q of s.shrines) if (q.t > 0) q.t = Math.max(0, q.t - dt); for (const h of s.heroes) { for (const b of h.buffs) b.t = Math.max(0, b.t - dt); for (const w of h.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - dt); } }
  if (s.draft && s.draft.t > 0) s.draft.t = Math.max(0, s.draft.t - dt); if (s.chest) s.chest.t += dt; if (s.shop) s.shop.t += dt;
}
/** A paper with its past, as the host keeps it. */
export class Lane { ver = 0; now: Json = null; readonly past = new Map<number, Json>(); write(v: Json): void { if (this.ver && equal(v, this.now)) return; this.now = v; this.past.set(++this.ver, v); this.past.delete(this.ver - 60); } }
