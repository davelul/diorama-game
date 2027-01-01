/** Plays a night by itself: for balance, for pictures and as company in tests. Sees only what a player sees (the state and what is announced), thinks a few times a second and is as good as it is told to be. */
import { Rng } from '@/core/rng';
import type { StageDef } from '../stages/types';
import { FIGURES } from '../content/figures';
import { veiled } from '../content/pests';
import { FF, type Choice, type DropKind, type Foe, type MoveInput, type SwarmCommand, type SwarmEvent, type SwarmHero, type SwarmState } from '../types';
import { Table } from './draft';
import type { Ground } from '@/sim/landing';
import { Grid } from './grid';
import { aimFoes, groundOf, nightAuto, shapeA } from './lands';
import { Places } from './places';
import { armStats, emptyArm } from './stats';

export interface SwarmBot { slot: number; think(s: SwarmState, stage: StageDef): { move: MoveInput; commands: SwarmCommand[] }; /** what was announced on the ground (optional: without it the bot goes by the pests alone) */ hear?(l: readonly SwarmEvent[]): void }
/** new: somebody's first evening. fair: has got the hang of it. good: has played for weeks. still: stands there (what the weapons do by themselves). */
export type Skill = 'new' | 'fair' | 'good' | 'still';
interface Style { /** seconds between two thoughts */ beat: number; /** how far off things are seen coming */ see: number; /** weight of danger against light */ care: number; /** notices what is announced */ tells: number; dash: number; /** wrong steps */ slip: number; /** chance of the sensible card */ wise: number; /** walks to places */ roam: number; /** keeps a hand on the own weapon */ hand: boolean; /** uses the ability when so much stands in it (a crowned one counts twice, a boss five times), so many seconds after seeing it */ cast: number; late: number; /** steps out of trouble with it */ flee: boolean }
/** what a bot is told to leave alone, for comparison (tools/swarm-bot --no) */ export interface Without { hand?: boolean; cast?: boolean }
const STYLE: Record<Skill, Style> = {
  new: { beat: 0.36, see: 4.2, care: 0.8, tells: 0.5, dash: 0.3, slip: 0.09, wise: 0.4, roam: 0.35, hand: false, cast: 7, late: 1.5, flee: false }, fair: { beat: 0.22, see: 5.2, care: 1.05, tells: 0.8, dash: 0.7, slip: 0.03, wise: 0.8, roam: 0.7, hand: true, cast: 4, late: 0, flee: false },
  good: { beat: 0.13, see: 6, care: 1.15, tells: 1, dash: 1, slip: 0.01, wise: 1, roam: 1, hand: true, cast: 4, late: 0, flee: true }, still: { beat: 1, see: 0, care: 0, tells: 0, dash: 0, slip: 0, wise: 0.8, roam: 0, hand: false, cast: 1e9, late: 0, flee: false },
};
const WANT: Record<DropKind, number> = { glim1: 1, glim2: 3, glim3: 9, coin: 0.6, purse: 5, chest: 30, goldchest: 60, jam: 1, magnet: 14, firework: 10, bell: 8, sugar: 9, mushroom: 9, cloak: 5, lens2x: 7, ward: 6 };
const N = 16, SN = Array.from({ length: N }, (_, i) => Math.sin(i * Math.PI * 2 / N)), CS = Array.from({ length: N }, (_, i) => Math.cos(i * Math.PI * 2 / N));
interface Zone { x: number; z: number; r: number; dir: number; len: number; from: number; to: number }

class Bot implements SwarmBot {
  private readonly rng: Rng; private grid: Grid | null = null; private next = 0; private readonly move: Required<Omit<MoveInput, 'hold'>> = { mx: 0, mz: 0, aim: 0, dist: 0, atk: 0, focus: 0 }; private ground: Ground | null = null; private readonly arm = emptyArm(); private seenT = 0; private readonly zones: Zone[] = []; private seq = -1; private wait = 0; private wayT = -9; private wayX = 1e9; private wayZ = 1e9; private readonly dirs = new Float64Array(N + 1); private readonly near: Foe[] = []; private readonly to = { x: 0, z: 0 }; private readonly st: Style; private usedT = -99; private orbit = 1;
  constructor(readonly slot: number, seed: number, readonly skill: Skill, private readonly not: Without = {}) { this.rng = new Rng((seed * 7919 + slot * 131 + 17) >>> 0); this.st = STYLE[skill]; this.orbit = this.rng.sign(); }
  private now = 0; private readonly cl = new Map<number, { x: number; z: number; w: number; l: number }>();
  hear(l: readonly SwarmEvent[]): void { for (const e of l) if (e.e === 'tell') { if (this.rng.next() < this.st.tells) this.zones.push({ x: e.x, z: e.z, r: e.r, dir: e.dir ?? 0, len: e.len ?? 0, from: this.now + e.dur - 1.6, to: this.now + e.dur + (e.id <= -9 ? 2.5 : 0.35) }); } }
  think(s: SwarmState, stage: StageDef): { move: MoveInput; commands: SwarmCommand[] } {
    const c: SwarmCommand[] = [], h = s.heroes[this.slot]; this.now = s.time; if (!h || h.state === 'gone') return { move: { mx: 0, mz: 0 }, commands: c };
    if (s.phase === 'draft' || s.phase === 'chest') { this.choose(s, h, c); return { move: this.move, commands: c }; }
    if (h.state !== 'alive' || s.phase === 'defeat') { this.move.mx = this.move.mz = this.move.atk = 0; return { move: this.move, commands: c }; } if (this.skill === 'still') { this.move.mx = this.move.mz = 0; if (h.ult >= 1) c.push({ t: 'ult' }); return { move: this.move, commands: c }; }
    if (s.time < this.next) return { move: this.move, commands: c }; this.next = s.time + this.st.beat * this.rng.range(0.8, 1.2); this.grid ??= new Grid(stage, 1); this.steer(s, h, this.grid, c, stage); this.point(s, h); return { move: this.move, commands: c };
  }
  private choose(s: SwarmState, h: SwarmHero, c: SwarmCommand[]): void {
    const d = s.draft; if (d) { if (d.picked[this.slot] !== null) return; if (this.seq !== d.seq) { this.seq = d.seq; this.wait = 6; } if (--this.wait > 0) return; this.wait = 30; const l = d.options[this.slot]; if (!l?.length) return;
      const i = this.rng.next() < this.st.wise ? Table.best(h, l) : this.rng.int(0, l.length - 1), dull = Table.worth(h, l[i]) < 10; if (d.why === 'scales' && Table.worth(h, l[i]) < 9) { c.push({ t: 'skip', seq: d.seq }); return; } if (dull && d.why === 'level' && this.st.wise > 0.7) { if (h.rerolls > 0) { c.push({ t: 'reroll', seq: d.seq }); return; } if (h.weapons.length + h.passives.length >= 9 && h.skips > 0 && Table.worth(h, l[i]) < 6) { c.push({ t: 'skip', seq: d.seq }); return; } } c.push({ t: 'pick', seq: d.seq, i }); return; }
    if (s.chest) { if (s.chest.by === this.slot && s.chest.t > Math.min(1, s.chest.dur)) c.push({ t: 'close', seq: s.chest.seq }); return; }
    if (s.shop && s.shop.by === this.slot) { if (--this.wait > 0) return; this.wait = 8; let b = -1, bq = 8; s.shop.offers.forEach((o: Choice, i) => { if (o.price === undefined || o.price < 0 || o.price > h.gold) return; const q = Table.worth(h, o); if (q > bq) { bq = q; b = i; } }); c.push(b >= 0 ? { t: 'buy', seq: s.shop.seq, i: b } : { t: 'close', seq: s.shop.seq }); }
  }
  private steer(s: SwarmState, h: SwarmHero, g: Grid, c: SwarmCommand[], stage: StageDef): void {
    const st = this.st, dirs = this.dirs.fill(0), near = this.near; near.length = 0; const see = st.see + 1.5; let crowd = 0, close = 0, bossNear = false; for (const f of s.foes) { if (f.flags & (FF.RISING | FF.THIEF)) continue; const dx = f.x - h.x, dz = f.z - h.z, d2 = dx * dx + dz * dz, big = f.flags & FF.BOSS; if (d2 > (big ? 144 : see * see)) continue; near.push(f); if (big) bossNear = true; if (d2 < 9) close++; crowd++; }
    // danger: where would I stand in a moment, and who stands there then?
    const v = h.speed || 5, reach = [0.18, 0.45, 0.8]; for (let k = 0; k <= N; k++) {
      let q = 0; const mx = k < N ? SN[k] : 0, mz = k < N ? CS[k] : 0; for (let j = 0; j < 3; j++) { const t = reach[j], x = h.x + mx * v * t, z = h.z + mz * v * t, w = 1.25 - j * 0.35;
        if (!g.inside(x, z, 0.5) || g.isSolid(x, z) || stage.land.blocked?.(x, z)) { q += j ? 5 : 9; if (!j) break; } if (stage.creek && stage.creek.at(x, z) > 0) q += 6;
        for (const f of near) { const sp = Math.min(f.speed, 7) * t, fx = f.x + Math.sin(f.dir) * sp - x, fz = f.z + Math.cos(f.dir) * sp - z, r = (f.flags & FF.BOSS ? 2.3 : f.flags & FF.ELITE ? 1.35 : 0.9) + 0.25, d = Math.hypot(fx, fz); if (f.flags & (FF.FROZEN | FF.ASLEEP)) { if (d < r) q += w * 0.4; continue; } if (d < r) q += w * (3 + (f.flags & (FF.ELITE | FF.BOSS) ? 4 : 0)); else if (d < r + 2.2) q += w * 1.1 * (1 - (d - r) / 2.2); if (f.flags & (FF.CHARGING | FF.WINDUP) && f.act === 'charge') { const dx = x - f.x, dz = z - f.z, a = dx * Math.sin(f.dir) + dz * Math.cos(f.dir), o = Math.abs(dx * Math.cos(f.dir) - dz * Math.sin(f.dir)); if (a > 0 && a < 9 && o < r + 0.5) q += 3 * w; } }
        for (const o of s.shots) { if (o.owner >= 0) continue; const ox = o.x + Math.sin(o.dir) * o.speed * t - x, oz = o.z + Math.cos(o.dir) * o.speed * t - z, d = Math.hypot(ox, oz); if (d < 1.1) q += 3.2 * w * (1.3 - d); } for (const o of s.areas) if (o.owner < 0 && (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 0.4) ** 2) q += 2.2 * w;
        for (const z0 of this.zones) if (s.time > z0.from && s.time < z0.to) { const dx = x - z0.x, dz = z - z0.z; if (z0.len) { const a = dx * Math.sin(z0.dir) + dz * Math.cos(z0.dir), o = Math.abs(dx * Math.cos(z0.dir) - dz * Math.sin(z0.dir)); if (a > -1 && a < z0.len + 1 && o < z0.r + 0.6) q += 4 * w * (1.3 - o / (z0.r + 0.8)); } else { const d = Math.hypot(dx, dz); if (d < z0.r + 0.6) q += 4 * w * (1.4 - d / (z0.r + 0.6)); } } }
      dirs[k] -= q * st.care;
    }
    for (let i = 0; i < this.zones.length; i++) if (this.zones[i].to < s.time) this.zones.splice(i--, 1);
    // light, and other things worth having
    const low = h.hp / h.maxHp, cl = this.cl; cl.clear(); let gx = 0, gz = 0, gb = 0; for (const d of s.drops) { if (d.to >= 0) continue; const dx = d.x - h.x, dz = d.z - h.z, l2 = dx * dx + dz * dz; if (l2 > 700) continue; const l = Math.sqrt(l2) + 1.2, w = d.kind === 'jam' ? (low < 0.75 ? 30 * (1.2 - low) : 0.3) : WANT[d.kind];
      if (l < 7) { const q = Math.min(2.2, 5 * w / (l * l)); for (let k = 0; k < N; k++) { const p = (SN[k] * dx + CS[k] * dz) / l * q; if (p > 0) dirs[k] += Math.min(1.2, p); } } const key = Math.round(d.x / 4) * 1000 + Math.round(d.z / 4), c0 = cl.get(key); if (c0) { c0.w += w; } else cl.set(key, { x: d.x, z: d.z, w, l }); }
    for (const q of cl.values()) { const far = Math.min(30, q.w) * 2 / (q.l + 5); if (far > gb) { let n = 0; for (const f of near) if ((f.x - q.x) ** 2 + (f.z - q.z) ** 2 < 6) n++; const k = far / (1 + n * 0.35 * st.care); if (k > gb) { gb = k; gx = q.x; gz = q.z; } } }
    // places: a lamp when it is quiet enough, the spot of a siege, a friend on the ground
    let hold = false; const goal = (x: number, z: number, w: number, r: number): void => { const d = Math.hypot(x - h.x, z - h.z); if (d < r) { if (w > 2) hold = true; return; } if (w > gb) { gb = w; gx = x; gz = z; } }; if (st.roam > 0) {
      if (s.spot && low > 0.35) goal(s.spot.x, s.spot.z, 4, s.spot.r * 0.6); for (const o of s.heroes) if (o.state === 'down' && o.id !== h.id && low > 0.3) goal(o.x, o.z, 5 * st.roam, 1.6);
      let busy = false; for (const p of s.shrines) { const d = Math.hypot(p.x - h.x, p.z - h.z); if (p.kind === 'lamp' && p.state !== 'done' && (d < 34 || p.p > 0) && low > 0.45 && s.time > 40) { if (d < p.r) busy = true; goal(p.x, p.z, (p.p > 0 && d < 8 ? 3.4 : 2.4 * st.roam) * (1.2 - d / 60), p.r * 0.55); } else if (p.kind === 'fountain' && p.state !== 'done' && low < 0.45) goal(p.x, p.z, 3.5, 1); else if (p.kind === 'secret' && p.state !== 'done' && st.roam >= 1 && d < 16) goal(p.x, p.z, 2.5, 1.2); else if (Places.open(p) && ((p.kind === 'stall' && h.gold > 70 && s.time - this.usedT > 90) || (p.kind === 'cursed' && low > 0.8 && s.level > 13 && crowd < 12 && st.roam >= 0.7) || (p.kind === 'scales' && st.roam >= 1 && s.time > 200)) && d < 30) { if (h.near === p.id) { c.push({ t: 'use' }); this.usedT = s.time; } else goal(p.x, p.z, 2.2, 1); } } void busy; }
    if (gb > 0) { if (s.time - this.wayT > 1.2 || Math.hypot(gx - this.wayX, gz - this.wayZ) > 3) { g.way(0, gx, gz, 45); this.wayT = s.time; this.wayX = gx; this.wayZ = gz; } const o = this.to; let dx = gx - h.x, dz = gz - h.z; if (Math.hypot(dx, dz) > 3 && g.follow(0, h.x, h.z, o)) { dx = o.x - h.x; dz = o.z - h.z; } const l = Math.hypot(dx, dz) || 1, w = Math.min(3, 1.3 + gb * 0.5); for (let k = 0; k < N; k++) dirs[k] += w * (SN[k] * dx + CS[k] * dz) / l; }
    // in a crowd go round it rather than away from it; do not dither; do not hug the edge
    if (hold) dirs[N] += 1.6; else dirs[N] -= 0.6; let mx = 0, mz = 0; for (const f of near) { mx += f.x - h.x; mz += f.z - h.z; } const ml = Math.hypot(mx, mz); if (ml > 1 && crowd > 5) for (let k = 0; k < N; k++) dirs[k] += 0.55 * this.orbit * (SN[k] * mz - CS[k] * mx) / ml; for (let k = 0; k < N; k++) { dirs[k] += 0.35 * (SN[k] * this.move.mx + CS[k] * this.move.mz); if (!g.inside(h.x + SN[k] * 6, h.z + CS[k] * 6, 0.5)) dirs[k] -= 1.1 * st.care; }
    // who carries a door is slower to turn than we are to walk round him
    for (const f of near) { if (f.type !== 'knight' || f.flags & (FF.FROZEN | FF.STUNNED | FF.ASLEEP)) continue; const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz); if (l < 4 && l > 0.1 && -(dx * Math.sin(f.dir) + dz * Math.cos(f.dir)) > l * 0.3) for (let k = 0; k < N; k++) dirs[k] += 0.5 * st.wise * this.orbit * (SN[k] * dz - CS[k] * dx) / l; }
    let b = 0; for (let k = 1; k <= N; k++) if (dirs[k] > dirs[b]) b = k; if (this.rng.next() < 0.02) this.orbit = -this.orbit; if (this.rng.next() < st.slip) b = this.rng.int(0, N); this.move.mx = b < N ? SN[b] : 0; this.move.mz = b < N ? CS[b] : 0;
    if (h.dashCd <= 0 && this.rng.next() < st.dash && (dirs[b] < -4.5 * st.care || (close > 5 && low < 0.6))) c.push({ t: 'dash' }); if (h.ult >= 1 && (close > 3 || crowd > 14 || bossNear || low < 0.35)) c.push({ t: 'ult' });
    if (!this.not.cast && st.cast < 1e6 && crowd > 0) this.able(s, h, g, c, low);
  }
  /** the hand: on somebody with a crown, a shaman or a goblin with a keg if there is one in reach, else on the nearest, as the aim of a player's own screen would have it */
  private point(s: SwarmState, h: SwarmHero): void {
    const m = this.move, o = this.st.hand && !this.not.hand ? h.weapons.find((w) => w.id === FIGURES[h.hero].weapon) : undefined; m.atk = m.focus = 0; if (!o) return; armStats(this.arm, o, h.stats); const reach = this.arm.v.reach ?? (o.id === 'quill' ? 12 : this.arm.area); let b: Foe | null = null, bq = 1e9;
    for (const f of s.foes) { if (f.flags & FF.RISING || f.act === 'burrow') continue; const d = Math.hypot(f.x - h.x, f.z - h.z); if (d > reach + 1 || f.type === 'shade' && veiled(f.type, (f.flags & FF.BURNING) !== 0, s.time - f.hitT, d)) continue; const q = d - (f.flags & (FF.ELITE | FF.BOSS | FF.THIEF) || f.type === 'mold' || f.type === 'sapper' ? 100 : 0); if (q < bq) { bq = q; b = f; } }
    // what works on a whole place is sent where most of them are, as anybody would
    if (b && bq > 0 && (o.id === 'sledge' || o.id === 'glo')) { const l: Foe[] = []; for (const f of s.foes) if (!(f.flags & FF.RISING) && Math.hypot(f.x - h.x, f.z - h.z) <= reach) l.push(f); let most = 0; const step = Math.max(1, Math.floor(l.length / 12)); for (let i = 0; i < l.length; i += step) { let n = 0; for (const f of l) if ((f.x - l[i].x) ** 2 + (f.z - l[i].z) ** 2 < 3) n++; if (n > most) { most = n; b = l[i]; } } }
    if (b) { m.atk = 2; m.focus = b.id; m.aim = Math.atan2(b.x - h.x, b.z - h.z); m.dist = Math.hypot(b.x - h.x, b.z - h.z); }
  }
  /** the one ability */
  private able(s: SwarmState, h: SwarmHero, g: Grid, c: SwarmCommand[], low: number): void {
    const st = this.st, say = (x: number, z: number, id = 0): void => { c.push({ t: 'cast', slot: 'a', x, z, ...(id > 0 ? { id } : {}) }); this.seenT = 0; }, by = (r: number): number => { let n = 0; for (const f of this.near) if ((f.x - h.x) ** 2 + (f.z - h.z) ** 2 < r * r) n++; return n; };
    if (h.againAt > s.time) { const q = h.hero === 'tora' ? s.shots.find((o) => o.owner === h.id && o.kind === 'sledge' && o.speed === 0) : null; if (q) { const dx = h.x - q.x, dz = h.z - q.z, l = Math.hypot(dx, dz) || 1; let n = 0; for (const f of s.foes) { const a = ((f.x - q.x) * dx + (f.z - q.z) * dz) / l, o = Math.abs((f.x - q.x) * dz - (f.z - q.z) * dx) / l; if (a > 0 && a < l && o < 1.5 + 0.4) n += f.flags & (FF.ELITE | FF.BOSS) ? 2 : 1; } if (n >= 4) say(h.x, h.z); } return; }
    if (h.aAt > s.time) return; /** the emptiest of eight directions */ const out = (len: number): { x: number; z: number } => { let b = 0, bq = 1e9; for (let i = 0; i < 8; i++) { const k = i * 2, x = h.x + SN[k] * len, z = h.z + CS[k] * len; let q = g.inside(x, z, 0.8) && !g.isSolid(x, z) ? 0 : 50; for (const f of s.foes) { const d = Math.hypot(f.x - x, f.z - z); if (d < 4) q += 1 - d / 4; } if (q < bq) { bq = q; b = k; } } return { x: h.x + SN[b] * len, z: h.z + CS[b] * len }; };
    if (h.hero === 'ravn' || (h.hero === 'ylva' && st.flee && low < 0.35)) { const n = by(2); if (h.hero === 'ravn' ? n >= (st.flee ? 3 : st.cast) || (st.flee && low < 0.35 && n >= 2) : n >= 5) { const p = out(h.hero === 'ravn' ? 7 : 7.5); say(p.x, p.z); return; } if (h.hero === 'ravn') return; }
    const S = shapeA(h), a = nightAuto(this.ground ??= groundOf(g), h, aimFoes(s.foes, s.heroes, s.time, S.delay, h), 'a'); if (a.value < (h.hero === 'rune' ? Math.max(5, st.cast) : st.cast)) { this.seenT = 0; return; } if (this.ripe(s)) say(a.x, a.z, a.id);
  }
  /** whoever plays for the first evening needs a moment to find the key */ private ripe(s: SwarmState): boolean { if (!this.st.late) return true; if (!this.seenT) this.seenT = s.time; return s.time - this.seenT >= this.st.late; }
}
export function swarmBot(slot: number, seed: number, skill: Skill = 'fair', not?: Without): SwarmBot { return new Bot(slot, seed, skill, not); }
