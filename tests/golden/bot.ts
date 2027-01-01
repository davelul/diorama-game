/**
 * FROZEN. The stand-in player of release 3.2, which plays the golden runs (tests/golden.test.ts). src/sim/bot.ts learns to aim, to rank and to awaken;
 * this one never learns anything, so that a hash that moves means the rules have moved. Never edit this file: what had other names in 3.2 is in old.ts.
 */
import { CHARMS, charmCount } from '@/content/charms';
import { ENEMIES } from '@/content/enemies';
import { LAMP_STEPS, lampCost } from '@/content/lamp';
import { TOWERS } from '@/content/towers';
import { Rng } from '@/core/rng';
import type { LevelDef, MechDef } from '@/levels/types';
import { navOf, type Nav } from '@/sim/nav';
import { Path } from '@/sim/path';
import type { Branch, Command, GameState, MoveInput, TowerId } from '@/sim/types';
import { castQ, castR, qCd, towerCost, upgradeCost } from './old';

export interface BotSkill {
  /** seconds between decisions */ react: number;
  /** 0..1 how well money is spent */ build: number;
  /** 0..1 use of dash and distance */ dodge: number;
  /** odds per decision of using a ready ability */ cast: number;
  /** calls waves early when things look fine */ early: boolean;
  /** uses mechanisms */ mech: boolean;
  /** builds one tower next to where it stands, and that is all it ever does */ idle?: boolean;
}
export const COMPETENT: BotSkill = { react: 0.2, build: 1, dodge: 0.9, cast: 0.5, early: true, mech: true };
export const MEDIOCRE: BotSkill = { react: 0.6, build: 0.45, dodge: 0.35, cast: 0.07, early: false, mech: false };

/** Presses as little as possible: what the rules must not let through. */
export const PASSIVE: BotSkill = { react: 1, build: 0, dodge: 0, cast: 0, early: false, mech: false, idle: true };

interface Job { /** -1 = the Lamp */ plot: number; tower: TowerId; branch: Branch; cost: number; up: boolean; /** Lamp level when this was decided */ level?: number }
/** Rough worth of a tower at level 1..4a/4b, in "damage that matters" per second. */
const WORTH: Partial<Record<TowerId, number[]>> = {
  watch: [15, 27, 43, 86, 86], thimble: [21, 38, 62, 116, 118], globe: [19, 35, 54, 98, 100], lens: [25, 43, 68, 130, 127], leyden: [27, 47, 74, 133, 127], lavender: [23, 40, 65, 112, 117],
  toybox: [25, 43, 67, 118, 112], musicbox: [12, 23, 38, 76, 77], moneybox: [16, 23, 32, 40, 46], pins: [12, 18, 28, 54, 50],
};
/** These help others do damage: they want somebody beside them who does. */
const HELPS = new Set<TowerId>(['globe', 'toybox', 'musicbox', 'pins']);
/** What works on thick shells. */
const PIERCING = new Set(['thimble', 'lens', 'leyden', 'lavender', 'watcha', 'thimblea', 'thimbleb', 'lensa', 'lensb', 'leydena', 'lavendera', 'lavenderb', 'toyboxa']);
export class Bot {
  input: MoveInput = { mx: 0, mz: 0, pour: false, focus: 0 };
  /** restrict or bias what it builds (balance experiments) */
  bias: Partial<Record<TowerId, number>> = {}; /** exactly one of these, early */ single: TowerId | '' = '';
  /** the same for the Lamp's steps, 0 = never */ lampBias = 1;
  /** never picks these (experiments) */ avoid: readonly string[] = []; /** builds on these plots only */ only: ReadonlySet<number> | null = null;
  private paths: Path[]; private nav: Nav; private r: Rng; private t = 0; private job: Job | null = null; private jobT = 0; /** how much road each plot overlooks */ readonly cover: number[]; private mind: { x: number; z: number } | null = null; private lane = 0;
  constructor(readonly def: LevelDef, readonly slot: number, readonly skill: BotSkill, seed = 1, nav?: Nav) {
    this.paths = def.paths.map((p, i) => new Path(p.pts, p.width, i)); this.nav = nav ?? navOf(def); this.r = new Rng(seed * 7919 + slot * 31);
    this.cover = def.plots.map((p) => { let n = 0; for (const q of this.paths) for (let s = 6; s < q.length - 2; s += 1) { const c = q.at(s); if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 81) n += 1; } return (n / this.paths.length) * (p.bonus ? 1.25 : 1); });
  }
  think(s: GameState): Command[] {
    const h = s.heroes[this.slot], out: Command[] = []; if (!h || h.state !== 'alive' || s.phase === 'victory' || s.phase === 'defeat') { this.input = { mx: 0, mz: 0, pour: false, focus: 0 }; if (h && s.draft) this.draft(s, out); return out; }
    this.t -= 1 / 30; if (this.t > 0) { this.steer(s); return out; } this.t = this.skill.react * this.r.range(0.8, 1.2); const K = this.skill, r = this.r;
    if (s.draft) this.draft(s, out);
    if (K.idle) { this.idle(s, out); return out; }
    this.watch(s);
    // ---- look around
    let close = 0, n8 = 0, lead: (typeof s.enemies)[0] | null = null, lv = 1e9, nearest = 1e9, nx = 0, nz = 0; for (const e of s.enemies) {
      if (e.flags & 32) continue; const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < 2.4 + ENEMIES[e.type].radius && e.alt < 1.8) close++; if (d < 9) n8++; if (d < nearest) { nearest = d; nx = e.x; nz = e.z; }
      const p = e.alt > 0.5 ? null : this.paths[e.path]; const rem = p ? p.length - e.s : Math.hypot(e.x - this.def.lamp.x, e.z - this.def.lamp.z) * 1.15; const v = rem + d * 0.45 - (ENEMIES[e.type].boss ? 6 : 0); if (v < lv) { lv = v; lead = e; }
    }
    this.input.focus = 0; const blade = h.hero === 'saga'; const wave = s.phase === 'wave'; let goal: { x: number; z: number } | null = null; let pour = false;
    // ---- spend
    const chewed = wave && s.enemies.some((e) => e.act === 'chew'), calm = !wave || (nearest > 7 && lv > 26 && !chewed); if (!this.job || this.jobT <= 0) { this.job = this.plan(s); this.jobT = 6; } this.jobT -= K.react;
    const job = this.job; if (job) {
      const onLamp = job.plot < 0, p = onLamp ? this.nav.snap(this.def.lamp.x, this.def.lamp.z) : this.def.plots[job.plot], d = Math.hypot(p.x - h.x, p.z - h.z), q = s.plots[job.plot]; const need = job.cost - ((onLamp ? s.lamp.poured : q?.poured) ?? 0); const rich = s.gold >= need || (!wave && s.gold > 12 && s.buildT < 6);
      if (rich && (calm || (d < 5 && nearest > 3 && !(chewed && lead && Math.hypot(lead.x - h.x, lead.z - h.z) > h.range)))) { if (onLamp) { if (h.nearLamp) { goal = null; pour = true; } else goal = p; if (s.lamp.level !== job.level) this.job = null; } else if (d > 2.2) goal = p; else { goal = null; if (h.nearPlot === job.plot) { if (q.want !== job.tower || (job.branch && q.branch !== job.branch)) out.push({ t: 'select', plot: job.plot, tower: job.tower, branch: job.branch || undefined }); pour = true; } else goal = p; const done = s.towers.find((t) => t.plot === job.plot); if (done && (!job.up || done.level >= 4)) this.job = null; if (h.flags & 32 && q.poured >= q.cost - 1) this.jobT = 0; } }
    }
    if (pour && this.input.pour && !(h.flags & 32) && s.gold > 0) { pour = false; this.job = null; }   // finished: let go of the button
    // ---- fight
    if (wave && !goal && !pour) {
      if (lead) { const d = Math.hypot(lead.x - h.x, lead.z - h.z), want = h.range * 0.72; if (d > h.range * (blade ? 0.55 : 0.9)) { goal = { x: lead.x, z: lead.z }; if (blade && d > 5 && d < 10 && h.dashCd <= 0 && r.chance(K.dodge * 0.15)) out.push({ t: 'dash' }); } else if (!blade && nearest < want * 0.55 && K.dodge > 0.5) { const l = Math.hypot(h.x - nx, h.z - nz) || 1; goal = { x: h.x + ((h.x - nx) / l) * 4, z: h.z + ((h.z - nz) / l) * 4 }; } }
      // a thief with a full bag, a tower that has been stung
      if (K.dodge > 0.5) { let bd = 20; for (const e of s.enemies) if (e.flags & 262144 && !(e.flags & 65536)) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; if (d > h.range * 0.85) goal = { x: e.x, z: e.z }; this.input.focus = e.id; } } }
      if (nearest > 5 || K.dodge > 0.5) for (const t of s.towers) if (t.jam && t.disabledT > 2.5 && t.invested > 90) { const d = Math.hypot(t.x - h.x, t.z - h.z); if (d < (K.dodge > 0.5 ? 14 : 6) && d > 2.6 && lv > 12) goal = { x: t.x, z: t.z }; else if (d <= 2.6 && lv > 9) goal = { x: h.x, z: h.z }; }
      if (nearest > 6 && !chewed) { let bd = 14 * 14, c: { x: number; z: number } | null = null; for (const p of s.pickups) if (p.to < 0 && (p.kind !== 'oil' || s.lampHp < s.lampMaxHp)) { const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2; if (d < bd) { bd = d; c = p; } } if (c && (lv > 18 || bd < 25)) goal = { x: c.x, z: c.z }; }
      if (K.mech) goal = this.lever(s, lv, out) ?? goal;
    }
    if (!wave && !goal && !pour) goal = this.post(s);
    if (wave) {
      if (!blade && close >= (K.dodge > 0.5 ? 1 : 3) && h.dashCd <= 0 && r.chance(K.dodge * 0.1)) { const l = Math.hypot(h.x - nx, h.z - nz) || 1; this.mind = { x: h.x + ((h.x - nx) / l) * 5, z: h.z + ((h.z - nz) / l) * 5 }; goal = this.mind; this.input = { mx: (h.x - nx) / l, mz: (h.z - nz) / l, pour: false, focus: 0 }; out.push({ t: 'dash' }); }
      if (n8 >= (h.hero === 'flint' || h.hero === 'saga' ? 3 : 4) || (s.bossId && nearest < 9)) { if (qCd(h) <= 0 && r.chance(K.cast)) out.push(castQ(h)); }
      if (h.rCharge >= 1 && r.chance(K.cast * 0.6)) { const crowd = n8 >= 7 || s.bossId > 0 || lv < 14 || (h.hero === 'naal' && s.lampHp < s.lampMaxHp * 0.7); if (crowd) out.push(castR()); }
    }
    if (!wave && !s.draft && K.early && s.buildT > 1 && s.towers.length > 0 && s.gold < 60 && this.ease(s)) out.push({ t: 'ready', on: true }); else if (!wave && s.buildT < 0) out.push({ t: 'ready', on: true });
    if (wave && s.canCall && K.early && !s.draft && !s.bossId && !pour && s.gold < 60 && this.ease(s)) out.push({ t: 'ready', on: true });
    this.mind = goal; this.input.pour = pour; this.steer(s); return out;
  }
  /** Is it worth walking to a lever, and is this the moment to pull it? Looks ahead: what counts is who will be standing there when it strikes. */
  private lever(s: GameState, lv: number, out: Command[]): { x: number; z: number } | null {
    const h = s.heroes[this.slot]; let best: { x: number; z: number } | null = null, bv = 0; for (let i = 0; i < s.mechs.length; i++) {
      const m = s.mechs[i], d = this.def.mechs[i]; if (d.kind !== 'interact' || m.cd > 6 || m.warnT > 0 || m.activeT > 0) continue; const air = Math.hypot(d.x - h.x, d.z - h.z); if (air > 30) continue;
      /** what makes the walk worth while; once there, a lever that is soon ready again may be spent on less */ const worth = (2.8 + 0.3 * Math.min(16, s.wave)) * (d.shapes.includes('all') ? 1.6 : 1), need = worth * Math.min(1, d.cd / 32), at = d.warn + Math.min(1.5, d.dur * 0.4);
      if (air < 2 && m.cd <= 0) { const now = this.caught(s, d, at); if (now >= need && now >= 0.95 * Math.max(this.caught(s, d, at + 0.8), this.caught(s, d, at + 1.6), this.caught(s, d, at + 2.4))) { out.push({ t: 'mech', index: i }); continue; } }
      let v = 0; const way = air < 2 ? 0 : this.nav.dir(h.x, h.z, d.x, d.z).d; if (way > 34 || (lv < 12 && way > 10)) continue; const walk = Math.max(m.cd, way / 6); for (let k = 0; k < 5; k++) v = Math.max(v, this.caught(s, d, walk + at + k)); if (v < (air < 2 ? need : worth)) continue;
      /** what the bow gives up by going there */ let here = 0, there = 0; for (const e of s.enemies) { if (e.flags & 65568) continue; const E = ENEMIES[e.type], p = E.alt > 0.5 ? e : this.paths[e.path].at(Math.min(this.paths[e.path].length, e.s + E.speed * walk)), c = E.boss ? 6 : E.cost; if ((e.x - h.x) ** 2 + (e.z - h.z) ** 2 < h.range * h.range) here += c; if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < h.range * h.range) there += c; }
      v -= way * 0.1 + Math.max(0, here - there) * 0.35; if (v >= (air < 2 ? need : worth) && v > bv) { bv = v; best = d; }
    }
    return best;
  }
  /** What will be standing in the way of a mechanism in `t` seconds, in pests' worth. */
  private caught(s: GameState, d: MechDef, t: number): number {
    let n = 0; for (const e of s.enemies) {
      if (e.flags & 65568) continue; const E = ENEMIES[e.type], air = E.alt > 0.5; if (air && d.effect.air === false) continue; const p = air ? null : this.paths[e.path], q = p ? Math.min(p.length, e.s + E.speed * t) : 0; let x = e.x, z = e.z; if (p && (d.effect.buffRate || d.shapes.some((sh) => sh !== 'all' && 'r' in sh))) { const c = p.at(q); x = c.x; z = c.z; }
      if (d.effect.buffRate && !s.towers.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 80)) continue;   // faster towers want something to shoot at
      for (const sh of d.shapes) if (sh === 'all' || ('r' in sh ? (x - sh.x) ** 2 + (z - sh.z) ** 2 < sh.r ** 2 : p && e.path === sh.path && q > sh.from && q < sh.to)) { n += E.boss ? 6 : E.cost; break; }
    }
    return n;
  }
  /** How far they got in the last wave, 0..1. The next one is called early only when it was not far, and never before a big one. */
  private far = 0; private farNow = 0; private farW = 0;
  private ease(s: GameState): boolean { const big = s.nextWave.some((g) => ENEMIES[g.enemy].cost >= 12); return Math.max(this.far, s.phase === 'wave' ? this.farNow : 0) < 0.62 && !big && s.lampHp > s.lampMaxHp * 0.6; }
  private watch(s: GameState): void { if (s.wave !== this.farW) { this.farW = s.wave; this.far = this.farNow; this.farNow = 0; } for (const e of s.enemies) if (!(e.flags & 65536)) { const p = e.alt > 0.5 ? null : this.paths[e.path]; if (p) this.farNow = Math.max(this.farNow, e.s / p.length); else this.farNow = Math.max(this.farNow, 1 - Math.hypot(e.x - this.def.lamp.x, e.z - this.def.lamp.z) / 40); } }
  /** One watchtower at the plot nearest to the start, then a long look at the scenery. */
  private idle(s: GameState, out: Command[]): void {
    const h = s.heroes[this.slot]; this.mind = null; this.input = { mx: 0, mz: 0, pour: false, focus: 0 }; if (s.phase === 'build' && s.buildT < 0) out.push({ t: 'ready', on: true }); if (s.towers.length) return; let b = 0, bd = 1e9; this.def.plots.forEach((p, i) => { const d = (p.x - this.def.spawn.x) ** 2 + (p.z - this.def.spawn.z) ** 2; if (p.kind === 'std' && d < bd) { bd = d; b = i; } });
    if (h.nearPlot === b) { if (s.plots[b].want !== 'watch') out.push({ t: 'select', plot: b, tower: 'watch' }); this.input.pour = true; } else { this.mind = this.def.plots[b]; this.steer(s); }
  }
  /** Wedged somewhere? Step aside for a moment. */
  private draftAt = -1; private readT = 0; private stuck = 0; private aside = 0; private sx = 0; private sz = 0;
  private steer(s: GameState): void { const h = s.heroes[this.slot], g = this.mind; if (!g || this.input.pour) { this.input.mx = this.input.mz = 0; return; } const d = this.nav.dir(h.x, h.z, g.x, g.z); if (d.d < 0.7) { this.input.mx = this.input.mz = 0; return; } if (this.aside > 0) { this.aside--; this.input.mx = Math.cos(this.lane + s.tick * 0.002 + this.stuck); this.input.mz = Math.sin(this.lane + s.tick * 0.002 + this.stuck); return; } if (Math.hypot(h.x - this.sx, h.z - this.sz) > 0.4) { this.sx = h.x; this.sz = h.z; this.stuck = 0; } else if (++this.stuck > 25) { this.aside = 12; this.stuck = this.r.range(0, 6); this.sx = h.x + 9; }
    this.input.mx = d.x; this.input.mz = d.z; }
  /** Where to wait: by the road, about where the towers are. */
  private post(s: GameState): { x: number; z: number } { if (!s.towers.length) return this.def.spawn; this.lane = (s.nextWave[0]?.path ?? 0) % this.paths.length; const p = this.paths[this.lane]; let b = p.length * 0.5, bs = -1; for (let k = p.length * 0.25; k < p.length * 0.75; k += 3) { const c = p.at(k); let v = 0; for (const t of s.towers) if ((t.x - c.x) ** 2 + (t.z - c.z) ** 2 < 100) v += t.invested; if (v > bs) { bs = v; b = k; } } const c = p.at(b, p.width * 0.5 + 2.5); return { x: c.x, z: c.z }; }
  private plan(s: GameState): Job | null {
    const K = this.skill.build, r = this.r; let best: Job | null = null, bv = 0; const has = (t: TowerId): number => s.towers.reduce((n, q) => n + (q.type === t ? 1 : 0), 0); let air = 0, all = 0; for (const g of s.nextWave) { const c = ENEMIES[g.enemy].cost * g.count; all += c; if (ENEMIES[g.enemy].alt > 0) air += c; } let hard = 0; for (const g of s.nextWave) if (ENEMIES[g.enemy].armour >= 5) hard += ENEMIES[g.enemy].cost * g.count; const airShare = all ? air / all : 0, hardShare = all ? hard / all : 0; let aa = 0, sum = 1, deal = 25, help = 0; for (const t of s.towers) { sum += t.invested; if (HELPS.has(t.type)) help += t.invested; else if (t.type !== 'moneybox') deal += t.invested; if (TOWERS[t.type].air) aa += t.invested; } const needAir = Math.max(0, airShare * 1.1 + 0.25 - aa / sum); const left = Math.max(1, (s.waves > 900 ? s.wave + 10 : s.waves) - s.wave + 1); const income = 60 + s.wave * 16;
    const consider = (plot: number, tower: TowerId, level: number, branch: Branch, cost: number, up: boolean): void => {
      const w = WORTH[tower] ?? [0, 0, 0, 0, 0], i = level === 4 ? (branch === 'b' ? 4 : 3) : level - 1; let gain = w[i] - (level > 1 ? w[level - 2] : 0); const cov = this.cover[plot] / 14; if (tower === 'moneybox') gain *= left < 4 ? 0 : (0.25 * left) / (1 + has('moneybox') * 1.2); else if (tower === 'pins') gain *= Math.min(1, deal / (help + cost)); else if (tower === 'musicbox') { let near = 0; for (const t of s.towers) if (t.plot !== plot && (t.x - this.def.plots[plot].x) ** 2 + (t.z - this.def.plots[plot].z) ** 2 < 60) near += t.level; gain *= near * 0.22; } else gain *= cov * (HELPS.has(tower) ? Math.min(1, (1.1 * deal) / (help + cost)) : 1);
      if (!up) gain *= 1 / (1 + 0.45 * has(tower)); if (TOWERS[tower].air) gain *= 1 + needAir * 1.6 * K; if (PIERCING.has(tower + (level === 4 ? branch : ''))) gain *= 1 + hardShare * 1.2 * K; gain *= this.bias[tower] ?? 1; if (tower === this.single && !up) gain *= has(tower) ? 0 : s.towers.length ? 12 : 1; if (gain <= 0) return;
      const wait = Math.max(0, cost - s.gold) / income; let v = (gain / cost) * Math.pow(gain, 0.15) / (1 + wait * 0.8); v *= 1 + (1 - K) * r.range(-0.85, 0.85) + K * r.range(-0.06, 0.06); if (v > bv) { bv = v; best = { plot, tower, branch, cost, up }; }
    };
    for (const t of s.towers) { if (t.level >= 4) continue; if (t.level < 3) consider(t.plot, t.type, t.level + 1, '', upgradeCost(s, t), true); else for (const b of ['a', 'b'] as const) consider(t.plot, t.type, 4, b, upgradeCost(s, t, b), true); }
    this.def.plots.forEach((p, i) => { if (s.towers.some((t) => t.plot === i) || (this.only && !this.only.has(i))) return; const part = s.plots[i].poured; for (const t of s.unlocked) if ((TOWERS[t].plot === 'path') === (p.kind === 'path')) consider(i, t, 1, '', Math.max(5, towerCost(s, t) - part), false); });
    // the Lamp: worth more the more it has been through, and the more towers there are to do the rest
    const st = LAMP_STEPS[s.lamp.level]; if (st && (K > 0.8 || s.lampHp < s.lampMaxHp * 0.8)) { const cost = Math.max(5, lampCost(s) - s.lamp.poured), hurt = 1 - s.lampHp / s.lampMaxHp, late = Math.min(1, s.wave / Math.min(12, s.waves)); const gain = [40, 74, 130][s.lamp.level] * (0.35 + 1.5 * hurt + 0.75 * late) * (sum > cost * 2.2 ? 1 : 0.2); const v = (gain / cost) * Math.pow(gain, 0.15) / (1 + (Math.max(0, cost - s.gold) / income) * 0.8) * (this.lampBias) * (1 + (1 - K) * r.range(-0.85, 0.4)); if (v > bv) best = { plot: -1, tower: 'watch', branch: '', cost, up: true, level: s.lamp.level }; }
    return best;
  }
  private draft(s: GameState, out: Command[]): void {
    const d = s.draft!; if (d.picked[this.slot] !== null || !d.options[this.slot]?.length) return; if (this.draftAt !== d.round) { this.draftAt = d.round; this.readT = s.tick + 90; } if (s.tick < this.readT) return; let b = '', bv = -1; const h = s.heroes[this.slot];
    for (const id of d.options[this.slot]) { const c = CHARMS[id]; if (!c || (this.avoid.includes(id) && b)) continue; let v = 1 + c.rarity * 0.5 + (c.tags.includes('bow') ? 0.5 : 0) + (c.kind === 'evolution' ? 0.7 : 0) + (c.kind === 'partner' ? 0.4 * Math.min(3, s.towers.filter((t) => c.towers!.includes(t.type)).length) : 0) + this.r.range(0, 0.6);
      if (c.kind === 'coin' && s.wave > s.waves * 0.5) v *= 0.5; if (c.tags.includes('steady') && this.skill.dodge > 0.5) v *= 0.85; v *= 1 + 0.12 * charmCount(h.charms, id); if (this.skill.build < 0.8) v = this.r.next(); if (v > bv) { bv = v; b = id; } }
    if (b) out.push({ t: 'charm', id: b });
  }
}
