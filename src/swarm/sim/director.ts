/** Directs the night: who comes when and from where, formations, fine specimens, bosses, things that happen, dawn. The plan stands in content/nights.ts. */
import { BOSS_AT, CASTS, ERRAND, DAWN, DAYLIGHT, curve, ELITE_EVERY, ELITE_FROM, EVENT_EVERY, EVENT_FROM, EVENTS, HEADS, RATE, bite, toughness, xpNeed, type NightRules, type Shape } from '../content/nights';
import { PESTS } from '../content/pests';
import { temperOf } from './bosses';
import { FF, type EnemyId, type SwarmEventId } from '../types';
import type { Heroes } from './heroes';
import type { Mob, SpawnOpts, World } from './world';

/** more at once than this is only a mess: alone, in company */ export const CAP = [300, 370, 420, 450];
/** a table of one to four: heads, health, a boss's health, how hard they bite, and light for a level, times. Heads are few on purpose: more bodies mostly mean more glimmers. */ export const HEADS_BY = [1, 1.35, 1.65, 1.9], HP_BY = [1, 1.65, 2.4, 3.3], BOSS_BY = [1, 2.1, 3.3, 4.8], BITE_BY = [1, 1.08, 1.14, 1.2], XP_BY = [1, 1.5, 1.95, 2.35];
/** share of the missing heads made up for in a second */ const REFILL = 0.3;
/** just outside of what a figure sees */ const VX = 24.5, VZ = 17.5, YARD = 3.5;

/** who there is most of */ const most = (l: Partial<Record<EnemyId, number>>): EnemyId => (Object.keys(l) as EnemyId[]).reduce((a, b) => (l[b]! > l[a]! ? b : a));

export class Director {
  private acc = 0; private formT = 26; private eliteT = ELITE_FROM; eventT = EVENT_FROM; bossN = 0; private warned = false; private readonly plans: { t: number; f: () => void }[] = []; private last: SwarmEventId | '' = ''; private hunted: Mob[] = []; private thiefM: Mob | null = null; private stallId = -1; private readonly seen = new Set<SwarmEventId>(); private lullT = 0; private again = 0; /** the errand between the first boss and the seventh minute has been handed out */ private extra = false;
  private readonly yaw: number; readonly cast; private readonly spot = { x: 0, z: 0, ok: false };
  constructor(readonly w: World, readonly rules: NightRules, readonly heroes: Heroes) { this.cast = CASTS[w.state.stage]; this.yaw = (w.stage.camera?.yaw ?? 0) * Math.PI / 180; this.eliteT /= rules.elites; w.visit = (slot, n) => this.rouse(slot, n); }
  rouse(slot: number, n: number): void { for (let i = 0; i < n; i++) this.come(this.any(), {}, slot); }
  /** minutes into the night */ get min(): number { return this.w.state.time / 60; }
  /** minutes for the choice of who comes */ private get castMin(): number { return Math.min(14.9, this.min + (this.min < 14 ? this.rules.early * Math.min(1, this.min / 2) : 0)); }
  get party(): number { let n = 0; for (const h of this.w.heroes) if (h.here) n++; return Math.max(1, Math.min(4, n)); }
  /** so many times the usual crowd; what each of them carries adds up */ private get curse(): number { let k = 1; for (const h of this.w.heroes) if (h.here) k += h.h.stats.curse - 1; return k; }
  private plan(delay: number, f: () => void): void { this.plans.push({ t: this.w.now + delay, f }); }
  /** the factors of this hour */
  tune(): void { const w = this.w, m = this.min, n = this.party - 1; w.hpK = toughness(m) * this.rules.hp * HP_BY[n] * (1 + this.rules.grow * Math.max(0, Math.min(15, m) - 6)); w.dmgK = bite(m) * this.rules.dmg * BITE_BY[n]; w.speedK = this.rules.speed * (1.1 + Math.min(0.4, m * 0.032) + Math.max(0, m - 15) * 0.012); w.armourK = 1 + m * 0.42; }
  private pick(l: Partial<Record<EnemyId, number>>): EnemyId { let t = 0; const ks = Object.keys(l) as EnemyId[]; for (const k of ks) t += l[k]!; let r = this.w.rng.next() * t; for (const k of ks) if ((r -= l[k]!) <= 0) return k; return ks[0]; }
  /** somebody of this hour, now and then of the hour before */ any(): EnemyId { const c = this.cast.mix, i = Math.min(c.length - 1, Math.floor(this.castMin)); return this.pick(c[i > 0 && this.w.rng.next() < 0.2 ? i - 1 : i]); }
  fine(): EnemyId { return this.w.rng.pick(this.cast.fine[Math.min(2, Math.floor(this.min / 5))]); }
  /** a place outside every picture, near that figure's; `ok` false = there is none, come out of the ground */
  private place(slot: number, a = this.w.rng.next() * 6.283): { x: number; z: number; ok: boolean } {
    const w = this.w, g = w.grid, h = w.heroes[slot].h, s = this.spot, c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    for (let i = 0; i < 7; i++) {
      const dx = Math.sin(a), dz = Math.cos(a), k = Math.min(VX / Math.max(1e-3, Math.abs(dx)), VZ / Math.max(1e-3, Math.abs(dz))) + w.rng.next() * YARD, x = dx * k, z = dz * k; s.x = h.x + x * c + z * n; s.z = h.z - x * n + z * c; a += 2.4;
      if (!g.inside(s.x, s.z, 0.8) || g.isSolid(s.x, s.z)) continue; let seen = false; for (const o of w.heroes) if (o.slot !== slot && o.h.state === 'alive' && Math.abs(o.h.x - s.x) < VX - 3 && Math.abs(o.h.z - s.z) < VZ - 3) seen = true; if (!seen) { s.ok = true; return s; }
    }
    for (let i = 0; i < 6; i++) { const r = 10 + w.rng.next() * 7; s.x = h.x + Math.sin(a) * r; s.z = h.z + Math.cos(a) * r; a += 1.3; if (g.inside(s.x, s.z, 0.8) && !g.isSolid(s.x, s.z)) break; } const p = w.free(s.x, s.z, 0.6); s.x = p.x; s.z = p.z; s.ok = false; return s;
  }
  private anyone(): number { const l = this.w.heroes.filter((h) => h.h.state === 'alive'); return l.length ? this.w.rng.pick(l).slot : 0; }
  /** one more, from outside or out of the ground; more of them come from where a figure is heading */
  come(type: EnemyId, o: SpawnOpts = {}, slot = this.anyone(), at?: number): Mob { const h = this.w.heroes[slot].h, p = this.place(slot, at ?? (h.moving > 0.3 && this.w.rng.next() < 0.45 ? h.dir - this.yaw + this.w.rng.range(-0.9, 0.9) : undefined)); return this.w.spawn(type, p.x, p.z, { to: slot, dir: Math.atan2(h.x - p.x, h.z - p.z), rising: !p.ok, ...o }); }
  /** a straggler: ahead of its figure again */ readonly ahead = (m: Mob): void => { const slot = m.to >= 0 ? m.to : this.anyone(), h = this.w.heroes[slot].h, p = this.place(slot, h.moving > 0.3 ? h.dir - this.yaw + this.w.rng.range(-1.1, 1.1) : undefined); this.w.moveTo(m, p.x, p.z); if (!p.ok) { m.rise = 0.6; m.f.flags |= FF.RISING; } };

  step(dt: number, going: boolean): void {
    const w = this.w, s = w.state, t = s.time, n = this.party - 1, r = this.rules; for (let i = 0; i < this.plans.length; i++) if (this.plans[i].t <= t) { const p = this.plans.splice(i--, 1)[0]; p.f(); }
    if (s.mode !== 'endless' && t > DAWN + DAYLIGHT.after && Math.floor(t) !== Math.floor(t - dt)) for (const m of w.mobs) if (m.boss && !m.dead) w.hurt(m, m.f.maxHp * DAYLIGHT.share, { by: -1, src: 'event', pure: true });
    if (s.event) this.during(dt); if (!going) return; const m = Math.min(15, this.min), fight = s.bosses.length > 0;
    if (s.event !== 'calm') {
      const c = this.curse, heads = Math.min(CAP[3], CAP[n] * c, curve(HEADS, m) * HEADS_BY[n] * r.heads * c * (fight ? this.bossN > 1 ? 0.6 : 0.75 : 1) * (this.min > 15 ? 1.1 : 1)), rate = curve(RATE, m) * HEADS_BY[n] * r.rate * c * (fight ? 0.6 : 1) * (s.event === 'eclipse' ? 1.25 : 1) + Math.max(0, heads - s.foes.length) * REFILL * (fight ? 0.5 : 1);
      this.acc = Math.min(8, this.acc + rate * dt); while (this.acc >= 1) { this.acc--; if (s.foes.length < heads) this.come(this.any()); }
      if ((this.formT -= dt) <= 0) { this.formT = w.rng.range(17, 25) * (m > 10 ? 0.55 : m > 6 ? 0.7 : 1) / Math.sqrt(r.rate); if (!fight) for (let i = m > 11 ? 2 : 1; i > 0; i--) if (s.foes.length < CAP[n] - 20) this.formation(); }
      if ((this.eliteT -= dt) <= 0) { this.eliteT = ELITE_EVERY / r.elites * w.rng.range(0.85, 1.15); this.elite(); }
    }
    if (!this.extra && t > ERRAND.from && !s.event && (!fight || t > ERRAND.last)) { this.extra = true; const l = ERRAND.of.filter((id) => !this.seen.has(id)), id = w.rng.pick(l.length ? l : ERRAND.of); this.eventT = Math.max(this.eventT, EVENTS[id].dur + 35); this.start(id); }
    const next = BOSS_AT[this.bossN]; if (!s.event && (this.eventT -= dt * r.events) <= 0) { if ((next !== undefined && next - r.bossSoon - t < 22) || fight) this.eventT = 12; else { this.eventT = w.rng.range(EVENT_EVERY[0], EVENT_EVERY[1]); this.start(this.choose()); } }
    if (next !== undefined) { const at = next - (this.bossN < 2 ? r.bossSoon : 0); if (t >= at - 4 && !this.warned) { this.warned = true; w.emit({ e: 'warn', what: 'boss', type: this.cast.bosses[this.bossN], dur: 4 }); } if (t >= at) { this.warned = false; this.boss(this.bossN++); } }
    else if (s.mode === 'endless' && t >= this.again) { if (this.again) this.boss(3); this.again = Math.max(t, 900) + 150; }
  }
  /** the first half minute: a few glimmers to find out what they are, and somebody who is there at once */
  open(): void { const w = this.w, r = w.rng; for (const h of w.heroes) for (let i = 0; i < 3; i++) { const a = i * 2.1 + r.next(), p = w.free(h.h.x + Math.sin(a) * 4.5, h.h.z + Math.cos(a) * 4.5, 0.4); w.drop('glim1', p.x, p.z, 1); } for (let k = 0; k < 3; k++) this.plan(0.8 + k * 3.2, () => { for (let i = 0; i < 4 + this.party; i++) { const h = w.heroes[i % w.heroes.length].h, a = (i + k * 0.4) * 6.283 / (4 + this.party) + r.range(-0.3, 0.3), q = 9.5 + r.next() * 3, p = w.free(h.x + Math.sin(a) * q, h.z + Math.cos(a) * q, 0.6); w.spawn(this.any(), p.x, p.z, { rising: true, to: h.id, dir: a + Math.PI }); } }); }
  elite(type = this.fine(), o: SpawnOpts = {}): Mob { const m = this.come(type, { elite: true, ...o }); this.w.emit({ e: 'warn', what: 'elite', type, dur: 2 }); return m; }
  /** 0, 1, 2 = the three of the night (2 is the great one); more = those who come after dawn */
  boss(i: number, type?: EnemyId): void {
    const w = this.w, n = this.party - 1, great = i >= 2, kind = type ?? (i > 2 ? w.rng.pick(['spider', 'centipede', 'mouse', 'hawkmoth', 'dragon'] as const) : this.cast.bosses[i]), slot = this.anyone(), h = w.heroes[slot].h;
    const put = (k: EnemyId, hp: number, a?: number): void => { const p = this.place(slot, a), m = w.spawn(k, h.x + (p.x - h.x) * 0.72, h.z + (p.z - h.z) * 0.72, { boss: true, rising: true, to: slot, hp: this.rules.bossHp * BOSS_BY[n] / HP_BY[n] * hp, scale: great ? 1.3 : 1, dmg: [0.65, 0.85, 1.05][Math.min(2, i)], dir: Math.atan2(h.x - p.x, h.z - p.z) }); m.rise = 1; if (great) m.phase = 9; else if (i === 0) { m.phase = 8; const b = temperOf(m); b.rage = -1; b.t = 1; } w.emit({ e: 'boss', id: m.f.id, type: k, x: m.f.x, z: m.f.z }); };
    put(kind, great ? 1.7 : i === 0 ? 0.7 : 0.88); if (i >= 1 && this.rules.pairs) put(this.cast.bosses[(i + 1) % 3], 0.55, w.rng.next() * 6.283);
  }
  get greatDown(): boolean { return this.bossN >= BOSS_AT.length && this.w.state.bosses.length === 0; }

  // -------------------------------------------------------------------------------------------- formations
  private formation(): void { const m = this.min, l = this.cast.shapes.filter((s) => s[0] <= m + this.rules.early && s[0] > m - 6.5); if (l.length) { const s = this.w.rng.pick(l); this.shape(s[1], s[2], s[3]); } }
  shape(k: Shape, lead: EnemyId, foot: EnemyId): void {
    const w = this.w, slot = this.anyone(), h = w.heroes[slot].h, m = this.min, many = Math.round(6 + m * 1.6 + this.party * 2); if (k === 'circle') { this.circle(lead, foot, many + 8, 12.5, 3.2); return; }
    const p = { ...this.place(slot) }, dir = Math.atan2(h.x - p.x, h.z - p.z), s = Math.sin(dir), c = Math.cos(dir), put = (t: EnemyId, side: number, back: number, form = 5.5): void => { const x = p.x + c * side - s * back, z = p.z - s * side - c * back; if (w.grid.inside(x, z, 0.5)) w.spawn(t, x, z, { dir, to: slot, form, rising: !p.ok }); };
    if (k === 'wall') { const n = Math.min(22, many + 4), gap = 2 + Math.floor(w.rng.next() * (n - 5)); for (let i = 0; i < n; i++) if (i !== gap && i !== gap + 1) put(i % 5 === 2 ? lead : foot, (i - (n - 1) / 2) * 1.25, 0); }
    else if (k === 'column') { for (let i = 0; i < many + 6; i++) put(i % 7 ? foot : lead, (i % 3 - 1) * 0.95 + Math.sin(i * 0.5) * 0.7, i * 0.55, 5 + i * 0.05); }
    else if (k === 'wedge') { put(lead, 0, 0, 3); for (let i = 1; i <= Math.min(9, many / 2); i++) { put(foot, i * 0.95, i * 0.85, 3.4); put(foot, -i * 0.95, i * 0.85, 3.4); } }
    else { const n = Math.min(7, 3 + Math.floor(m / 3)); for (let i = 0; i < n; i++) put(lead, (i - (n - 1) / 2) * 1.5, 0, 3.5); for (let i = 0; i < n - 1; i++) put(foot, (i - (n - 2) / 2) * 1.8, 3.2, 2.5); }
  }
  /** out of the ground all around, walking inward, with two gaps */
  private circle(lead: EnemyId, foot: EnemyId, n: number, r: number, form: number): void {
    const w = this.w, h = w.heroes[this.anyone()].h, g1 = Math.floor(w.rng.next() * n), g2 = (g1 + Math.floor(n / 2)) % n; for (let i = 0; i < n; i++) { if (i === g1 || i === g2 || i === (g1 + 1) % n || i === (g2 + 1) % n) continue; const a = i * 6.283 / n, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; if (!w.grid.inside(x, z, 0.5) || w.grid.isSolid(x, z)) continue; w.spawn(i % 4 ? foot : lead, x, z, { rising: true, dir: a + Math.PI, form, to: h.id, speed: 0.8 }); }
  }

  // -------------------------------------------------------------------------------------------- things that happen
  choose(): SwarmEventId { const m = this.min, l: { id: SwarmEventId; q: number }[] = []; for (const id of Object.keys(EVENTS) as SwarmEventId[]) { const e = EVENTS[id]; if (m >= e.from && id !== this.last) l.push({ id, q: e.weight * (this.cast.events[id] ?? 1) * (this.seen.has(id) ? 0.55 : 1.4) }); } let t = 0; for (const q of l) t += q.q; let r = this.w.rng.next() * t; for (const q of l) if ((r -= q.q) <= 0) return q.id; return 'rush'; }
  start(id: SwarmEventId): void {
    const w = this.w, s = w.state, r = w.rng, slot = this.anyone(), h = w.heroes[slot].h, m = this.min, d = EVENTS[id], dir = r.next() * 6.283, many = 1 + 0.35 * (this.party - 1); if (s.event) this.end(false); this.last = id; this.seen.add(id); s.event = id; s.eventT = d.dur; s.stats.events++; let x = h.x, z = h.z;
    switch (id) {
      case 'rush': for (let k = 0; k < 3; k++) this.plan(k * 2.8, () => this.stampede(k ? this.anyone() : slot, k ? r.next() * 6.283 : dir, Math.round((11 + m * 1.2) * many))); break;
      case 'ring': { const slow = (t: EnemyId): EnemyId => (PESTS[t].hp > 60 || PESTS[t].alt > 0 ? 'beetle' : t); this.circle(slow(this.fine()), slow(this.any()), Math.round((22 + m * 1.1) * many), 13.5, 5); this.plan(4, () => { if (s.event === 'ring') this.circle('beetle', 'ant', Math.round((20 + m) * many), 14, 4); }); break; }
      case 'thief': { const p = this.place(slot), q = w.spawn('earwig', h.x + (p.x - h.x) * 0.55, h.z + (p.z - h.z) * 0.55, { thief: true, rising: true, to: slot }); this.thiefM = q; x = q.f.x; z = q.f.z; break; }
      case 'cloud': for (let i = 0, /** small ones come thicker */ bats = this.cast.cloud === 'bats'; i < Math.round((22 + m * 2) * many * (bats ? 1.6 : 1)); i++) this.plan(i * 0.28 * (bats ? 0.7 : 1), () => { this.come(this.cast.cloud === 'hornet' && r.next() < 0.75 ? 'moth' : this.cast.cloud, { speed: 1.12, xp: 0.8 }, this.anyone(), dir + r.range(-0.7, 0.7)); }); break;
      case 'eclipse': w.emit({ e: 'warn', what: 'dark', type: '', dur: d.dur }); for (const o of w.heroes) w.buff(o.slot, 'double', d.dur); break;
      case 'hunt': this.hunted = []; for (let i = 0; i < 3; i++) this.hunted.push(this.elite(this.fine(), { hp: 0.8, speed: 1.12 })); break;
      case 'rain': { const each = Math.max(1, Math.round(xpNeed(s.level) * XP_BY[this.party - 1] * 0.022)); for (let i = 0; i < 54; i++) this.plan(0.5 + i * 0.2, () => { const o = w.heroes[this.anyone()].h, a = r.next() * 6.283, q = 2 + r.next() * 9; w.drop('glim1', o.x + Math.sin(a) * q, o.z + Math.cos(a) * q, each); }); break; }
      case 'siege': { for (let i = 0; i < 8; i++) { const a = r.next() * 6.283, k = 9 + r.next() * 4, f = w.free(h.x + Math.sin(a) * k, h.z + Math.cos(a) * k, 4); if (!w.grid.isSolid(f.x, f.z) && w.grid.inside(f.x, f.z, 5)) { x = f.x; z = f.z; break; } } s.spot = { x, z, r: 4.6, p: 0 }; break; }
      case 'calm': { let near = false; for (const q of s.shrines) if (q.kind === 'stall' && Math.hypot(q.x - h.x, q.z - h.z) < 16) { near = true; x = q.x; z = q.z; } if (!near) { const p = w.free(h.x + Math.sin(dir) * 6, h.z + Math.cos(dir) * 6, 2); this.stallId = 100 + s.stats.events; s.shrines.push({ id: this.stallId, kind: 'stall', x: p.x, z: p.z, r: 3, state: 'idle', p: 0, t: 0, by: -1 }); x = p.x; z = p.z; } break; }
    }
    this.lullT = 0; w.emit({ e: 'event', id, dur: d.dur, x, z, dir });
  }
  /** a file of them straight across the picture, announced on the ground */
  private stampede(slot: number, dir: number, n: number): void {
    const w = this.w, h = w.heroes[slot].h, s = Math.sin(dir), c = Math.cos(dir), x = h.x - s * 21, z = h.z - c * 21, warn = 1.5, k = this.cast.rush, kind: EnemyId = this.min < 2.5 ? most(this.cast.mix[0]) : this.min > 9 && k === 'silverfish' ? 'earwig' : k; w.emit({ e: 'tell', id: -1, x, z, r: 3.4, dir, len: 42, dur: warn }); w.hold(h.x, h.z, warn + 2.4);
    this.plan(warn, () => { for (let i = 0; i < n; i++) { const a = (i % 5 - 2) * 1.35 + w.rng.range(-0.3, 0.3), b = Math.floor(i / 5) * 0.95 + w.rng.next() * 0.6, px = x + c * a - s * b, pz = z - s * a - c * b, out = !w.grid.inside(px, pz, 0.5), q = w.free(px, pz, 0.5); w.spawn(kind, q.x, q.z, { dir, form: 5.2, ev: true, speed: 9 / PESTS[kind].speed, dmg: 1.15, xp: 0.8, rising: out }); } });
  }
  private during(dt: number): void {
    const w = this.w, s = w.state; s.eventT = Math.max(0, s.eventT - dt); let done = s.eventT <= 0, won = done && s.event !== 'thief' && s.event !== 'hunt' && s.event !== 'siege';
    if (s.event === 'siege' && s.spot) { const q = s.spot; let n = 0; for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - q.x) ** 2 + (h.h.z - q.z) ** 2 < q.r * q.r) n++; if (n) { q.p = Math.min(1, q.p + dt / 17); if ((this.lullT -= dt) <= 0) { this.lullT = 0.55; this.come(this.any()); } } if (q.p >= 1) { done = won = true; w.drop('chest', q.x, q.z, 1); w.drop('purse', q.x + 1.2, q.z, 10); } }
    else if (s.event === 'thief') { const m = this.thiefM; if (!m || m.dead) { done = true; won = !!m && m.by >= 0; } else if (done) w.remove(m); }
    else if (s.event === 'hunt' && this.hunted.every((m) => m.dead)) { done = won = true; const h = w.heroes[this.anyone()].h; w.drop('purse', h.x + 1.5, h.z + 1.5, 10); }
    if (done) this.end(won);
  }
  end(won: boolean): void { const s = this.w.state, id = s.event; if (!id) return; s.event = ''; s.eventT = 0; s.spot = null; this.thiefM = null; if (id === 'calm' && this.stallId >= 0) { const i = s.shrines.findIndex((q) => q.id === this.stallId); if (i >= 0) s.shrines.splice(i, 1); this.stallId = -1; } this.w.emit({ e: 'eventend', id, won }); }
  /** clocks, for a night that is taken up again elsewhere */ clocks(): number[] { return [this.formT, this.eliteT, this.eventT, this.bossN, this.again]; }
  wind(c: readonly number[]): void { [this.formT, this.eliteT, this.eventT, this.bossN, this.again] = c; this.extra = this.w.state.time > ERRAND.from; }
}
