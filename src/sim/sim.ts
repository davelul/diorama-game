/**
 * VITRINE's rules. Pure, deterministic, no DOM and no three.js.
 * `new Sim(setup, def)`, then `step(inputs, commands)` thirty times a second. `state` is plain data for view, UI, audio and net.
 */
import { CHARM_IDS, CHARMS, charmFits, EVO_ROUND, rarityOdds } from '@/content/charms';
import { ENEMIES } from '@/content/enemies';
import { tuneOf } from '@/content/rosters';
import { company, RULES, starsFor, earlyBonus } from '@/content/rules';
import { EMBER, LAMP_STEPS, lampCost } from '@/content/lamp';
import { boxIncome, sellValue, towerCost, TOWERS, upgradeCost } from '@/content/towers';
import { clamp, clamp01 } from '@/core/math';
import type { LevelDef, MechShape } from '@/levels/types';
import { HURRY, updateMobs } from './enemies';
import { BOSS_HOLD, Gates, insideTime, type Spawn } from './gates';
import { castQ, castR, endDash, hotPenny, shoot, tickHero } from './heroes';
import { flare, improveLamp, lampLight, lampReach, mendLamp } from './lamp';
import { heroMods, teamMods } from './mods';
import { nearMechAt, nearPlotAt, startDash, stepHeroMotion } from './move';
import type { Path } from './path';
import { spill } from './quill';
import { updateShots, updateZones } from './shots';
import { updateSoldiers } from './soldiers';
import { makeTower, refresh, removeTower, updateTowers } from './towers';
import { ENEMY_IDS, HF, TICK, TOWER_IDS, type Branch, type Command, type EnemyId, type GameState, type Hero, type MoveInput, type Phase, type PlayerSetup, type RunSetup, type SimEvent, type TowerId } from './types';
import { composeWave, dayAt, hpScale, previewOf, shellAt, type WavePlan } from './waves';
import { World, type HeroX, type Mob, type TowerX } from './world';

export interface SlotCommand { slot: number; cmd: Command }

export class Sim {
  readonly state: GameState;
  readonly paths: Path[]; readonly airPaths: Path[];
  /** internals; read-only for tools and tests */
  readonly w: World;
  private plan: WavePlan | null = null; private planKey = ''; private queue: Spawn[] = []; private waveT = 0; private lampAtStart = 0; private dayTo = 0; private dayFix = -1;
  private carry: number[] = []; private lampCarry = 0; private lampR: number; private readonly gates: Gates; /** drafts that wait for the next calm */ private drafts = 0; private rounds = 0; private zoo = 0; private coinHalf = 0; private waited: number[] = [];

  constructor(readonly setup: RunSetup, readonly def: LevelDef) {
    const w = (this.w = new World(setup, def)); this.gates = new Gates(w); this.lampR = lampReach(w); this.paths = w.paths; this.airPaths = w.airPaths; const endless = setup.mode === 'endless';
    w.team = teamMods(setup.players.map((p) => ({ charms: [], perks: p.perks })));
    const lamp = Math.round((RULES.lampHp + w.team.lampHp) * w.mut.lampHp);
    const s: GameState = (this.state = {
      tick: 0, time: 0, levelId: def.id, mode: setup.mode, difficulty: setup.difficulty, seed: setup.seed, mutators: [...setup.mutators],
      phase: 'build', wave: 1, waves: endless ? 9999 : def.waveCount, buildT: setup.patient ? -1 : RULES.firstBuild, ready: [], day: w.mut.dayStart, gold: Math.round(def.startGold + w.team.gold), goldEarned: 0,
      lampHp: lamp, lampMaxHp: lamp, lampHitT: -99, lampShield: 0, lamp: { level: 0, poured: 0, cost: 0, r: 0, spare: false }, gates: this.gates.list(), dim: 0, plots: def.plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 0 })), prices: { build: 1, upgrade: 1, sell: RULES.sell, lamp: 1, early: 1 },
      heroes: [], enemies: [], towers: [], projectiles: [], pickups: [], soldiers: [], zones: [], mechs: def.mechs.map((m) => ({ id: m.id, cd: m.kind === 'periodic' ? m.cd * 0.6 : 0, cdMax: m.cd, warnT: 0, activeT: 0, uses: 0 })),
      draft: null, waveLeft: 0, waveSize: 0, canCall: false, bossId: 0, nextWave: [], speed: 1, unlocked: [...(setup.unlockedTowers ?? TOWER_IDS)], stars: 0, score: 0,
      stats: { kills: 0, leaked: 0, built: 0, time: 0, byType: {}, perfect: 0, lampDmg: 0, lampBy: {}, bosses: 0, elites: 0, sold: 0, early: 0, mechs: 0, spent: 0, stolen: 0, freed: 0, oil: 0 },
    });
    (w as { state: GameState }).state = s; w.onKill = (m, by) => this.onKill(m, by);
    for (const p of setup.players) this.join(p); this.carry = def.plots.map(() => 0); this.dayTo = s.day; this.reprice(); this.prepare(); this.plotCosts();
  }

  // ---------- players ----------
  private join(p: PlayerSetup): number {
    const w = this.w, s = this.state, i = s.heroes.length, sp = this.spawnPoint(i); const perks = [...p.perks]; const m = heroMods(p.hero, [], perks);
    const h: Hero = { id: i, playerId: p.playerId, name: p.name, hero: p.hero, color: p.color, x: sp.x, z: sp.z, px: sp.x, pz: sp.z, dir: 0, pdir: 0, aim: 0, moving: 0, state: 'alive', shotT: -9, shotPeriod: 0.6, targetId: 0, range: m.range, dashT: 0, dashCd: 0, dashCdMax: m.dash, qCd: 0, qCdMax: 10, rCharge: m.startCharge, flags: 0, charms: [], nearPlot: -1, nearMech: -1, nearLamp: false, pourP: 0, kills: 0, damage: 0, coins: 0, built: 0, freed: 0, oil: 0, speed: m.speed, dashDir: 0, dashV: 0, stillT: 0, rerolls: 0, step: 0 };
    s.heroes.push(h); s.ready.push(false);
    w.heroes.push({ h, perks, m, cd: 0, crane: 0, hasteT: -1, haste: 0, dashEnd: -99, walked: 0, charged: false, shots: 0, bigReady: false, latch: false, mechRate: 1, aura: 0, deniedT: -1, strike: null, dart: null, shards: null, again: false, pourAcc: 0, pourEv: 0, qx: 0, qz: 0, input: undefined });
    this.reteam(); return i;
  }
  private spawnPoint(i: number): { x: number; z: number } { const o = [[0, 0], [1.5, 0.4], [-1.5, 0.4], [0, 1.6]][i % 4]; return { x: this.def.spawn.x + o[0], z: this.def.spawn.z + o[1] }; }
  /** Late join. */
  addPlayer(p: PlayerSetup): number { const i = this.join(p); this.caughtUp = false; const h = this.state.heroes[i]; if (this.state.draft) { this.state.draft.options.push([]); this.state.draft.picked.push(''); this.state.draft.price.push(-1); } h.rCharge = Math.max(h.rCharge, 0.3); this.prepare(); return i; }
  removePlayer(slot: number): void { const h = this.state.heroes[slot]; if (!h || h.state === 'gone') return; h.state = 'gone'; h.targetId = 0; h.flags = 0; h.dashT = 0; this.state.ready[slot] = false; const d = this.state.draft; if (d && d.picked[slot] === null) d.picked[slot] = ''; this.reteam(); this.prepare(); }
  /** Someone came back: same figure, same charms. */
  restorePlayer(slot: number): void { const h = this.state.heroes[slot]; if (!h || h.state !== 'gone') return; const p = this.spawnPoint(slot); h.x = h.px = p.x; h.z = h.pz = p.z; h.state = 'alive'; this.caughtUp = false; this.reteam(); this.prepare(); }
  /** Towers a friend brings along. */
  unlock(ids: readonly TowerId[]): void { for (const t of ids) if (TOWERS[t] && !this.state.unlocked.includes(t)) this.state.unlocked.push(t); }
  private active(): HeroX[] { return this.w.heroes.filter((x) => x.h.state !== 'gone'); }
  private reteam(): void {
    const w = this.w; w.team = teamMods(this.active().map((x) => ({ charms: x.h.charms, perks: x.perks }))); this.reprice(); for (const t of w.towers) if (t.t.type === 'pins') refresh(w, t);
  }
  private reprice(): void { const s = this.state, w = this.w, inf = 1 + w.mut.inflation * s.towers.length; s.prices.build = w.team.build * w.mut.towerCost * inf; s.prices.upgrade = w.team.upgrade * w.mut.towerCost * inf; s.prices.sell = clamp(w.team.sell + w.mut.sell, 0.1, 1); s.prices.lamp = w.team.lampCost * w.mut.towerCost; s.prices.early = w.team.early; s.lamp.cost = lampCost(s); }

  // ---------- the tick ----------
  step(inputs: (MoveInput | undefined)[], cmds: SlotCommand[]): SimEvent[] {
    const s = this.state, w = this.w; w.ev = [];
    for (const { cmd } of cmds) if (cmd.t === 'speed') s.speed = cmd.v === 0 ? 0 : cmd.v >= 2 ? 2 : 1;
    if (s.speed === 0) return w.ev;
    s.tick++; s.time = w.time = s.tick * TICK; if (s.phase === 'build' || s.phase === 'wave') s.stats.time += TICK;
    for (const x of w.heroes) x.input = inputs[x.h.id];
    for (const { slot, cmd } of cmds) this.command(slot, cmd);
    if (w.later.length) { const due = w.later.filter((l) => l.t <= w.time); if (due.length) { w.later = w.later.filter((l) => l.t > w.time); for (const l of due) l.f(); } }
    for (const x of w.heroes) this.hero(x);
    this.clock(); this.mechs(); updateTowers(w); updateMobs(w); w.rebuild(); lampLight(w); updateSoldiers(w);
    for (const x of w.heroes) shoot(w, x, x.input?.focus ?? 0);
    updateShots(w); updateZones(w); this.pickups(); this.sweep(); this.lamp();
    s.dim += clamp((w.dimT > w.time ? 1 : 0) - s.dim, -0.8 * TICK, 0.9 * TICK); this.sky(); if (s.tick % 15 === 0) this.plotCosts();
    return w.ev;
  }
  private hero(x: HeroX): void {
    const h = x.h, w = this.w, d0 = h.dashT > 0; stepHeroMotion(h, h.state === 'alive' ? x.input : undefined, this.def, TICK, this.state.towers); if (d0 && h.dashT <= 0) endDash(w, x); tickHero(w, x);
    if (h.state !== 'alive') { h.nearPlot = h.nearMech = -1; h.nearLamp = false; h.pourP = 0; h.flags &= ~HF.POURING; return; }
    h.nearPlot = nearPlotAt(this.def, h.x, h.z); h.nearMech = nearMechAt(this.def, h.x, h.z); h.nearLamp = h.nearPlot < 0 && this.atLamp(h);
    const pour = !!x.input?.pour; if (!pour) x.latch = false; h.flags &= ~HF.POURING; if (pour && !x.latch) { if (h.nearPlot >= 0) this.pour(x, h.nearPlot); else if (h.nearLamp) this.pourLamp(x); } const q = h.nearPlot >= 0 ? this.state.plots[h.nearPlot] : h.nearLamp ? this.state.lamp : null; h.pourP = q && q.cost > 0 ? clamp01(q.poured / q.cost) : 0;
    if (d0 && x.m.lavender > 0 && h.dashT > 0 && this.state.tick % 4 === 0) w.addZone('smoke', h.x, h.z, x.m.lavenderR, x.m.lavenderT, h.id, { dps: 9 * x.m.lavender * (1 + 0.12 * (this.state.wave - 1)), src: 'smoke' });
  }

  // ---------- plots ----------
  towerAt(plot: number): TowerX | undefined { return this.w.towers.find((t) => t.t.plot === plot); }
  private allowed(plot: number, t: TowerId): boolean { const p = this.def.plots[plot]; return !!p && !!TOWERS[t] && (TOWERS[t].plot === 'path') === (p.kind === 'path') && this.state.unlocked.includes(t); }
  /** Keep the displayed price and target of every plot current. */
  private plotCosts(): void {
    const s = this.state; for (let i = 0; i < s.plots.length; i++) {
      const q = s.plots[i], t = this.towerAt(i); if (t) { const v = t.t; if (v.level >= 4) { q.want = ''; q.up = false; q.cost = 0; q.branch = ''; continue; } q.want = v.type; q.up = true; if (v.level < 3) q.branch = ''; q.cost = v.level === 3 && !q.branch ? 0 : upgradeCost(s, v, q.branch); } else { q.up = false; q.branch = ''; q.cost = q.want ? towerCost(s, q.want) : 0; }
    }
  }
  private denied(x: HeroX, why: 'gold' | 'cooldown' | 'locked'): void { if (this.w.time < x.deniedT) return; x.deniedT = this.w.time + 0.6; this.w.emit({ e: 'denied', by: x.h.id, why }); }
  private pour(x: HeroX, i: number): void {
    const s = this.state, q = s.plots[i]; if (s.phase === 'victory' || s.phase === 'defeat') return; if (!q.want || q.cost <= 0) { if (q.up) this.denied(x, 'locked'); return; }
    const left = q.cost - q.poured; if (left > 0 && s.gold <= 0) { this.denied(x, 'gold'); return; }
    x.h.flags |= HF.POURING; this.carry[i] += Math.max(RULES.pourMin, q.cost * RULES.pourShare) * TICK; const n = Math.min(Math.floor(this.carry[i]), left, s.gold);
    if (n > 0) { this.carry[i] = Math.min(1, this.carry[i] - n); q.poured += n; s.gold -= n; s.stats.spent += n; x.pourEv += n; const coin = Math.max(2, q.cost / 16); if (x.pourEv >= coin) { x.pourEv = 0; this.w.emit({ e: 'pour', plot: i, by: x.h.id }); } }
    if (q.poured >= q.cost) { this.complete(i, x); for (const o of this.w.heroes) if (o.h.nearPlot === i) o.latch = true; }
  }
  private complete(i: number, x: HeroX): void {
    const s = this.state, w = this.w, q = s.plots[i]; const cost = q.cost; q.poured = Math.max(0, q.poured - cost); let t = this.towerAt(i);
    if (q.up && t) { if (t.t.level >= 4) return; const br: Branch = t.t.level === 3 ? q.branch || 'a' : ''; t.t.level++; t.t.branch = br; t.t.invested += cost; t.t.builtT = s.time; q.branch = ''; refresh(w, t, true); w.emit({ e: 'upgrade', plot: i, tower: t.t.type, level: t.t.level, branch: br, by: x.h.id }); }
    else if (!t && q.want) { t = makeTower(w, i, q.want, cost); x.h.built++; s.stats.built++; w.emit({ e: 'build', plot: i, tower: q.want, by: x.h.id }); }
    this.reprice(); this.plotCosts();
  }
  private instant(x: HeroX, i: number): void { const s = this.state, q = s.plots[i]; const left = Math.max(0, q.cost - q.poured); if (s.gold < left) { this.denied(x, 'gold'); return; } s.gold -= left; s.stats.spent += left; q.poured = q.cost; this.complete(i, x); }

  private atLamp(h: Hero): boolean { return (h.x - this.w.lampX) ** 2 + (h.z - this.w.lampZ) ** 2 < this.lampR ** 2; }
  private pourLamp(x: HeroX): void {
    const s = this.state, l = s.lamp; if (s.phase === 'victory' || s.phase === 'defeat' || l.cost <= 0) return; const left = l.cost - l.poured; if (left > 0 && s.gold <= 0) { this.denied(x, 'gold'); return; }
    x.h.flags |= HF.POURING; this.lampCarry += Math.max(RULES.pourMin, l.cost * RULES.pourShare) * TICK; const n = Math.min(Math.floor(this.lampCarry), left, s.gold);
    if (n > 0) { this.lampCarry = Math.min(1, this.lampCarry - n); l.poured += n; s.gold -= n; s.stats.spent += n; x.pourEv += n; if (x.pourEv >= Math.max(2, l.cost / 16)) { x.pourEv = 0; this.w.emit({ e: 'pour', plot: -1, by: x.h.id }); } }
    if (l.poured >= l.cost) { improveLamp(this.w, x.h.id); this.reprice(); for (const o of this.w.heroes) if (o.h.nearLamp) o.latch = true; }
  }

  // ---------- commands ----------
  private command(slot: number, c: Command): void {
    const s = this.state, w = this.w, x = w.heroes[slot]; if (!x || x.h.state === 'gone') return; const h = x.h; const over = s.phase === 'victory' || s.phase === 'defeat';
    switch (c.t) {
      case 'select': { const q = s.plots[c.plot]; if (!q || over) return; const t = this.towerAt(c.plot); if (t) { if (t.t.level === 3 && (c.branch === 'a' || c.branch === 'b')) q.branch = c.branch; } else if (this.allowed(c.plot, c.tower)) { q.want = c.tower; x.latch = false; } else this.denied(x, 'locked'); this.plotCosts(); return; }
      case 'build': { const q = s.plots[c.plot]; if (!q || over || this.towerAt(c.plot)) return; if (!this.allowed(c.plot, c.tower)) { this.denied(x, 'locked'); return; } q.want = c.tower; this.plotCosts(); this.instant(x, c.plot); return; }
      case 'upgrade': { const t = this.towerAt(c.plot), q = s.plots[c.plot]; if (!t || over || t.t.level >= 4) return; if (t.t.level === 3) { if (c.branch === 'a' || c.branch === 'b') q.branch = c.branch; if (!q.branch) { this.denied(x, 'locked'); return; } } this.plotCosts(); this.instant(x, c.plot); return; }
      case 'sell': { const t = this.towerAt(c.plot), q = s.plots[c.plot]; if (!q || over) return; if (t) { const v = sellValue(s, t.t) + q.poured; removeTower(w, t); s.gold += v; s.stats.sold++; w.emit({ e: 'sell', plot: c.plot, gold: v, by: slot }); } else if (q.poured > 0) { s.gold += q.poured; w.emit({ e: 'sell', plot: c.plot, gold: q.poured, by: slot }); } q.poured = 0; q.want = ''; this.reprice(); this.plotCosts(); return; }
      case 'lamp': { const l = s.lamp; if (over || h.state !== 'alive') return; if (l.cost <= 0 || !this.atLamp(h)) { this.denied(x, 'locked'); return; } const left = Math.max(0, l.cost - l.poured); if (s.gold < left) { this.denied(x, 'gold'); return; } s.gold -= left; s.stats.spent += left; improveLamp(w, slot); this.reprice(); return; }
      case 'dash': if (h.state !== 'alive') return; if (startDash(h, x.input)) w.emit({ e: 'dash', by: slot, x: h.x, z: h.z, dir: h.dashDir }); return;
      case 'q': if (!over) castQ(w, x, c.x, c.z); return;
      case 'r': if (!over) castR(w, x, c.x, c.z); return;
      case 'mech': { const m = s.mechs[c.index], d = this.def.mechs[c.index]; if (!m || !d || d.kind !== 'interact' || over || h.state !== 'alive') return; if ((h.x - d.x) ** 2 + (h.z - d.z) ** 2 > (RULES.mechReach + 0.8) ** 2) return; if (m.cd > 0 || m.warnT > 0 || m.activeT > 0) { this.denied(x, 'cooldown'); return; } m.uses++; s.stats.mechs++; this.trigger(c.index, slot); return; }
      case 'ready': if (s.phase === 'wave' && !s.canCall && c.on) return; s.ready[slot] = c.on; return;
      case 'charm': this.pick(slot, c.id); return;
      case 'reroll': this.reroll(slot); return;
      case 'ping': w.emit({ e: 'ping', by: slot, x: c.x, z: c.z, kind: c.kind }); return;
      case 'speed': return;
      case 'cheat': this.cheat(c.what, c.v ?? 0); return;
    }
  }
  /** Development only: gold, day, wave, win, lose, killall, zoo, ult, draft, lamp, spawn:<enemy>, elite:<enemy>, charm:<id> (v = hero slot). */
  private cheat(what: string, v: number): void {
    const s = this.state, w = this.w;
    if (what === 'gold') s.gold += v; else if (what === 'day') { this.dayFix = v; s.day = v; } else if (what === 'wave') { s.wave = Math.max(1, Math.round(v)); this.queue = []; for (const m of w.mobs) m.dead = true; this.toBuild(3); } else if (what === 'win') { for (const m of w.mobs) m.dead = true; this.finish(true); } else if (what === 'lose') { s.lampHp = 0; }
    else if (what === 'killall') { for (const m of [...w.mobs]) w.kill(m, -1); } else if (what === 'ult') for (const x of w.heroes) { x.h.rCharge = 1; x.h.qCd = 0; } else if (what === 'zoo') { this.zoo = v || 1; s.buildT = -1; } else if (what === 'start') { s.buildT = 0; } else if (what === 'draft') this.openDraft(); else if (what === 'lamp') { while (s.lamp.level < Math.min(LAMP_STEPS.length, v || 1)) improveLamp(w, -1); this.reprice(); }
    else if (what.startsWith('spawn:') || what.startsWith('elite:')) { const t = what.slice(6) as EnemyId; if (ENEMIES[t]) for (let i = 0; i < Math.max(1, v); i++) w.spawn(t, i, 8 + i * 0.7, { elite: what[0] === 'e', out: true }); } else if (what.startsWith('charm:')) { const id = what.slice(6); if (CHARMS[id] && w.heroes[v]) this.give(w.heroes[v], id); }
  }

  // ---------- phases ----------
  private setPhase(p: Phase): void { this.state.phase = p; this.w.emit({ e: 'phase', phase: p }); }
  /** Compose (or re-compose, when somebody joins) the coming wave and its preview. */
  private prepare(): void {
    const s = this.state; if (s.phase !== 'build') return; const n = Math.max(1, this.active().length); const key = `${s.wave}:${n}`; if (key === this.planKey) return; this.planKey = key; this.plan = this.planFor(s.wave);
    s.nextWave = previewOf(this.plan.groups); s.waveSize = this.plan.groups.reduce((a, g) => a + g.count, 0); this.coming = this.line(this.plan);
  }
  private planFor(wave: number): WavePlan {
    const s = this.state, d = this.def, n = Math.max(1, this.active().length); const given = d.waves?.[wave - 1]; const mods = this.w.mut, players = n, tune = tuneOf(d.id, s.difficulty);
    if (given) return { groups: given.map((g) => ({ ...g, count: Math.max(1, Math.round(g.count * company(players).count * this.w.diff.count * mods.count)) })), theme: 'mixed', boss: given.find((g) => ENEMIES[g.enemy].boss)?.enemy ?? null, hp: hpScale(wave, d.roster.threat, s.difficulty, players, d.waveCount, mods) * tune, pay: company(players).pay };
    return composeWave(d.roster, wave, d.waveCount, s.difficulty, players, s.seed, { paths: this.paths.length, airPaths: this.airPaths.length, mods, tune });
  }
  private coming: Spawn[] = [];
  private line(p: WavePlan): Spawn[] {
    const q: Spawn[] = []; for (const g of p.groups) for (let i = 0; i < g.count; i++) q.push({ t: g.at + i * g.every + (g.enemy === 'ant' && i === g.count - 1 && g.count > 5 ? 1.8 : 0), enemy: g.enemy, path: g.path, hp: g.hp ?? 1, elite: i < (g.elite ?? 0) }); return q.sort((a, b) => a.t - b.t);
  }
  private startWave(): void {
    const s = this.state, w = this.w; if (!this.plan) this.prepare(); const p = this.plan!; const early = earlyBonus(s); if (early > 0) { s.gold += early; s.goldEarned += early; s.stats.early++; s.score += early * 5; w.emit({ e: 'pickup', kind: 'bigcoin', x: w.heroes[0]?.h.x ?? 0, z: w.heroes[0]?.h.z ?? 0, value: early, by: -1 }); }
    w.hpMul = p.hp; w.pay = p.pay; w.shell = shellAt(s.wave, this.def.waveCount); w.biteMul = w.diff.bite * (0.85 + 0.045 * Math.min(s.wave, 30)) * (1 + 0.03 * (this.def.roster.threat - 1)); this.queue = [...this.coming]; this.gates.plan(this.queue);
    s.canCall = false; s.waveSize = this.queue.length + w.mobs.length; s.waveLeft = s.waveSize; this.waveT = 0; this.lampAtStart = s.stats.lampDmg; s.buildT = 0; s.ready = s.ready.map(() => false); this.waited = s.mechs.map(() => 0); s.lamp.holds = s.mode !== 'endless' && s.lampHp > s.lampMaxHp * EMBER.from && !this.queue.some((q) => ENEMIES[q.enemy].boss); s.lamp.ember = 0; this.setPhase('wave'); w.emit({ e: 'wave', wave: s.wave, boss: p.boss });
  }
  private toBuild(t: number): void { const s = this.state; this.caughtUp = false; s.buildT = t; s.waveLeft = 0; s.bossId = 0; s.canCall = false; if (s.phase !== 'build') this.setPhase('build'); this.planKey = ''; this.prepare(); }
  private clock(): void {
    const s = this.state, w = this.w;
    if (this.zoo) { if (s.phase === 'build') { s.phase = 'wave'; w.hpMul = 1; } if (s.tick % 21 === 0 && w.mobs.length < 80) { const t = ENEMY_IDS[(s.tick / 21) % ENEMY_IDS.length]; w.spawn(t, w.rng.int(0, 3) % (ENEMIES[t].alt > 0 ? this.airPaths.length : this.paths.length), 0, { hp: this.zoo }); } s.lampHp = Math.max(s.lampHp, 1); return; }
    if (s.phase === 'build') {
      if (s.draft) { this.draftTick(); return; } if (this.drafts > 0) { this.drafts--; this.openDraft(); return; } if (!this.caughtUp) { this.caughtUp = true; if (this.catchUp()) return; } if (s.tick % 6 === 0) this.gates.show(this.coming, -Math.max(0, s.buildT));
      const act = this.active(); const allReady = act.length > 0 && act.every((x) => s.ready[x.h.id]); if (s.buildT > 0) s.buildT = Math.max(0, s.buildT - TICK); if (allReady || s.buildT === 0) this.startWave(); return;
    }
    if (s.phase !== 'wave') return; if (w.mobs.length < RULES.crowd) this.waveT += TICK;
    this.gates.announce(this.waveT);
    while (this.queue.length && this.queue[0].t <= this.waveT) { const q = this.queue.shift()!; const m = w.spawn(q.enemy, q.path, 0, { hp: w.hpMul * q.hp, elite: q.elite }); if (m.boss) { m.kb = 0; m.ab = 4; m.hold = BOSS_HOLD; m.e.lane = m.laneT = 0; const o = m.path.at(m.path.gate); w.emit({ e: 'entrance', id: m.e.id, type: q.enemy, gate: (m.air ? w.paths.length : 0) + m.path.id, x: o.x, z: o.z, dir: Math.atan2(o.tx, o.tz), dur: insideTime(w, q.enemy, q.path) }); } }
    if (s.tick % 6 === 0) this.gates.show(this.queue, this.waveT); this.tail();
    s.waveLeft = this.queue.length + w.mobs.reduce((n, m) => n + (m.dead ? 0 : 1), 0); if (!w.byId.has(s.bossId) || w.byId.get(s.bossId)!.dead) s.bossId = w.mobs.find((m) => m.boss && !m.dead)?.e.id ?? 0;
    if (s.waveLeft === 0) { this.waveClear(); return; }
    if (s.canCall) { const act = this.active(); if (act.length > 0 && act.every((x) => s.ready[x.h.id])) this.waveClear(true); }
  }
  /** The last ones: they hurry, most of all while nobody is hitting them, and the next wave may be called on top. */
  private tail(): void {
    const s = this.state, w = this.w; let n = 0, inside = false, boss = false; for (const m of w.mobs) if (!m.dead) { n++; if (m.inside) inside = true; if (m.boss) boss = true; }
    const few = !this.queue.length && !inside && !boss && n > 0 && n <= Math.max(3, Math.floor(s.waveSize * 0.1)); const can = few && (s.mode === 'endless' || s.wave < s.waves); if (can !== s.canCall) { s.canCall = can; if (can) s.nextWave = previewOf(this.planFor(s.wave + 1).groups); if (!can) s.ready = s.ready.map(() => false); }
    for (const m of w.mobs) { const to = few && (m.mode === 'road' || m.mode === 'return') && !m.boss ? (w.time - m.e.hitT < 1.5 ? (n <= 2 ? HURRY.hit : 1.2) : HURRY.mul) : 1; if (m.hurry !== to) m.hurry += clamp(to - m.hurry, -TICK * 3, (TICK * (HURRY.mul - 1)) / HURRY.ramp); }
  }
  /** `call`: the next wave is wanted while the last few of this one are still walking. */
  private waveClear(call = false): void {
    const s = this.state, w = this.w, W = s.wave; const perfect = s.stats.lampDmg <= this.lampAtStart + 1e-6; if (perfect) s.stats.perfect++;
    const bonus = Math.round((RULES.clearBase + RULES.clearPer * Math.min(W, 20) + (perfect ? RULES.perfect + w.team.stakes : 0)) * (w.team.stakes > 0 && !perfect ? 0 : 1) * w.diff.gold * (1 + 0.25 * (this.active().length - 1))); s.gold += bonus; s.goldEarned += bonus; s.score += (40 * W + (perfect ? 100 : 0)) * w.diff.score; if (s.lamp.ember) mendLamp(w, s.lampMaxHp * EMBER.back - s.lampHp); w.emit({ e: 'waveclear', wave: W, bonus, perfect });
    for (const { tower, value } of boxIncome(s)) { s.gold += value; s.goldEarned += value; w.emit({ e: 'income', tower: tower.id, value }); }
    mendLamp(w, w.team.lampHeal);
    for (const t of w.towers) if (t.t.type === 'pins') t.t.hp = t.t.maxHp; if (!call) for (const z of w.zones) if (z.z.dur < 1e5) z.z.dur = Math.min(z.z.dur, z.z.t + 1.5); w.dimT = -1; s.lampShield = 0;
    if (s.mode !== 'endless' && W >= s.waves) { this.finish(true); return; }
    s.wave++; this.toBuild(RULES.build * (w.diff.build / 25) * w.mut.buildTime); const every = w.mut.draftEvery || RULES.draftEvery; if (W === RULES.draftFirst || W % every === 0) this.drafts++; if (this.bonus) { this.bonus = false; this.drafts++; } if (call) this.startWave();
  }
  private finish(won: boolean): void {
    const s = this.state, w = this.w; if (s.phase === 'victory' || s.phase === 'defeat') return; s.draft = null; this.queue = []; s.bossId = 0; s.waveLeft = 0; s.canCall = false;
    if (won) { s.stars = starsFor(s.lampHp, s.lampMaxHp); s.score += (500 + 10 * s.lampHp + 250 * s.stars) * w.diff.score; } else s.stars = 0; s.score = Math.round(s.score); this.setPhase(won ? 'victory' : 'defeat');
  }
  private lamp(): void { const s = this.state; if (this.zoo) return; if (s.lampHp <= 0 && s.phase === 'wave') { if (flare(this.w)) return; s.lampHp = 0; this.finish(false); } else if (s.phase === 'build' && s.lampHp <= 0) this.finish(false); }

  // ---------- charms ----------
  private openDraft(): void {
    const s = this.state; if (s.draft) { this.drafts++; return; } this.rounds++; const n = s.heroes.length;
    s.draft = { round: this.rounds, options: s.heroes.map((h) => (h.state === 'gone' ? [] : this.deal(this.w.heroes[h.id]))), picked: s.heroes.map((h) => (h.state === 'gone' ? '' : null)), t: this.active().length > 1 ? RULES.draftTime : -1, price: Array.from({ length: n }, (_, i) => this.rerollPrice(this.w.heroes[i])) }; this.w.emit({ e: 'draft', round: this.rounds });
  }
  /** Whoever came late (or was away) gets the picks the others have had, all but one: one more in every calm, until they have caught up. Follows from the state alone, so it survives a change of host. */
  private caughtUp = false;
  private catchUp(): boolean {
    const s = this.state, behind = (h: Hero): boolean => h.state !== 'gone' && h.charms.length < this.rounds - 1; if (!s.heroes.some(behind)) return false; const options = s.heroes.map((h) => (behind(h) ? this.deal(this.w.heroes[h.id]) : [])); if (!options.some((o) => o.length)) return false;
    s.draft = { round: 100 + s.heroes.reduce((n, h) => n + h.charms.length, 0), options, picked: options.map((o) => (o.length ? null : '')), t: RULES.draftTime, price: s.heroes.map((h) => this.rerollPrice(this.w.heroes[h.id])) }; this.w.emit({ e: 'draft', round: s.draft.round }); return true;
  }
  /** Which draft this is for one figure: the first ones are plainer. */
  private roundFor(h: Hero): number { return Math.min(this.rounds, h.charms.length + 1); }
  private rerollPrice(x: HeroX): number { const k = x.h.rerolls - x.m.freeRerolls; return k < 0 ? 0 : RULES.rerollCost + RULES.rerollStep * k; }
  private deal(x: HeroX, avoid: readonly string[] = []): string[] {
    const s = this.state, r = this.w.rng, round = this.roundFor(x.h), odds = rarityOdds(round, x.m.luck), out: string[] = [], slot = x.h.id; const ok = (id: string): boolean => !out.includes(id) && !CHARMS[id].not?.some((n) => out.includes(n) && !CHARMS[id].evo) && charmFits(id, s, slot);
    const draw = (pool: string[]): string => { let sum = 0; const wt = pool.map((id) => { const c = CHARMS[id]; const synergy = x.h.charms.some((o) => CHARMS[o]?.tags.some((t) => t !== 'bow' && c.tags.includes(t))) ? 1.35 : 1; const v = (c.bias?.[x.h.hero] ?? 1) * synergy * (c.kind === 'partner' ? 1.6 : 1); sum += v; return v; }); let q = r.next() * sum, k = 0; while (k < pool.length - 1 && (q -= wt[k]) > 0) k++; return pool[k]; };
    // one card is a new form of an ability, when its turn has come
    for (const k of ['q', 'r'] as const) if (!out.length && round >= EVO_ROUND[k]) { const l = CHARM_IDS.filter((id) => CHARMS[id].evo === k && ok(id)); if (l.length) { const f = l.filter((id) => !avoid.includes(id)); out.push(draw(f.length ? f : l)); } }
    while (out.length < x.m.options) {
      const rar = r.next(); let want = rar < odds[2] ? 2 : rar < odds[2] + odds[1] ? 1 : 0, pool: string[] = []; const all = CHARM_IDS.filter((id) => !CHARMS[id].evo && ok(id)); for (let k = 0; k < 4 && !pool.length; k++) { pool = all.filter((id) => CHARMS[id].rarity === want && !avoid.includes(id)); if (!pool.length) want = (want + 2) % 3; } if (!pool.length) pool = all; if (!pool.length) break; out.push(draw(pool));
    }
    for (let i = out.length - 1; i > 0; i--) { const j = r.int(0, i); [out[i], out[j]] = [out[j], out[i]]; } return out;
  }
  private draftTick(): void { const d = this.state.draft!; if (d.t > 0) d.t = Math.max(0, d.t - TICK); if (d.t === 0) for (let i = 0; i < d.picked.length; i++) if (d.picked[i] === null) this.pick(i, d.options[i][0] ?? ''); if (d.picked.every((p) => p !== null)) this.state.draft = null; }
  private pick(slot: number, id: string): void { const d = this.state.draft, x = this.w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; if (id && !d.options[slot].includes(id)) return; d.picked[slot] = id; if (id) this.give(x, id); }
  private give(x: HeroX, id: string): void {
    const h = x.h, w = this.w; h.charms.push(id); x.m = heroMods(h.hero, h.charms, x.perks); if (id === 'advance') { const g = CHARMS.advance.v.gold; w.bank(g, h.x, h.z, 'bigcoin', h.id); } this.reteam(); const st = LAMP_STEPS[w.state.lamp.level - 1]; if (st) w.state.lamp.r = st.r * w.team.lampLight; this.plotCosts(); w.emit({ e: 'charm', by: h.id, id });
  }
  private reroll(slot: number): void { const s = this.state, d = s.draft, x = this.w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; const p = d.price[slot]; if (p < 0 || s.gold < p) { this.denied(x, 'gold'); return; } s.gold -= p; s.stats.spent += p; x.h.rerolls++; const old = d.options[slot]; d.options[slot] = this.deal(x, old); d.price[slot] = this.rerollPrice(x); if (d.t >= 0) d.t = Math.max(d.t, 15); }

  // ---------- mechanisms ----------
  private trigger(i: number, by: number): void { const d = this.def.mechs[i], m = this.state.mechs[i]; m.warnT = Math.max(TICK, d.warn); this.mechBy[i] = by; this.w.emit({ e: 'mechwarn', index: i, dur: d.warn }); }
  private mechBy: number[] = [];
  private inShape(sh: MechShape, m: Mob): boolean { if (sh === 'all') return true; if ('r' in sh) { const r = sh.r + m.r; return this.w.dist2(m, sh.x, sh.z) < r * r; } return !m.air && m.e.path === sh.path && m.mode !== 'raid' && m.e.s >= sh.from - m.r && m.e.s <= sh.to + m.r; }
  private pointIn(sh: MechShape, x: number, z: number): boolean { if (sh === 'all') return true; if ('r' in sh) return (x - sh.x) ** 2 + (z - sh.z) ** 2 < sh.r * sh.r; const p = this.paths[sh.path]; if (!p) return false; const q = p.nearest(x, z); return q.d < p.width * 0.5 + 0.4 && q.s >= sh.from && q.s <= sh.to; }
  private mechs(): void {
    const s = this.state, w = this.w; for (let i = 0; i < s.mechs.length; i++) {
      const m = s.mechs[i], d = this.def.mechs[i], f = d.effect;
      if (m.warnT > 0) { m.warnT -= TICK; if (m.warnT > 0) continue; m.warnT = 0; m.activeT = Math.max(TICK, d.dur); const by = this.mechBy[i] ?? -1; w.emit({ e: 'mech', index: i, by });
        const k = Math.max(1, Math.pow(w.hpMul, 0.85)); for (const q of [...w.mobs]) { if (q.dead || w.safe(q) || (f.air === false && w.isAir(q)) || !d.shapes.some((sh) => this.inShape(sh, q))) continue; if (f.stun) w.stun(q, f.stun, 'stun'); if (f.burst) w.damage(q, f.burst * k * (q.boss ? 0.6 : 1), 'mech', by, 10); }
      }
      if (m.activeT > 0) {
        m.activeT = Math.max(0, m.activeT - TICK); const k = Math.max(1, Math.pow(w.hpMul, 0.85)); const by = this.mechBy[i] ?? -1;
        if (f.dps || f.slow !== undefined || f.push) for (const q of [...w.mobs]) { if (q.dead || w.safe(q) || (f.air === false && w.isAir(q)) || !d.shapes.some((sh) => this.inShape(sh, q))) continue; if (f.slow !== undefined) w.slow(q, f.slow, 0.15); if (f.push) q.push += f.push * (q.boss ? 0.2 : 0.4 + 0.6 * q.cc); if (f.dps) w.damage(q, f.dps * k * TICK, 'mech', by, 0, false, true); }
        if (f.buffRate) for (const x of w.heroes) if (x.h.state === 'alive' && d.shapes.some((sh) => this.pointIn(sh, x.h.x, x.h.z))) x.mechRate = Math.max(x.mechRate, f.buffRate);
        if (f.buffRate) for (const t of w.towers) if (d.shapes.some((sh) => this.pointIn(sh, t.t.x, t.t.z))) t.mechRate = Math.max(t.mechRate, f.buffRate);
        if (m.activeT === 0) m.cd = m.cdMax; continue;
      }
      if (d.kind === 'interact') { if (m.cd > 0) m.cd = Math.max(0, m.cd - TICK); } else if (s.phase === 'wave') { m.cd = Math.max(0, m.cd - TICK); if (m.cd > 0) m.waiting = false; else if (m.waiting !== true) { m.waiting = true; this.waited[i] = 0; } else this.waited[i] += TICK; }
    }
    if (s.phase === 'wave' && s.tick % 5 === 0) this.company();
  }
  /** Periodic mechanisms that are ready hold back until somebody will be there to meet them. Those that share a name (tram, tram2 …) go together. */
  private company(): void {
    const s = this.state, w = this.w; for (let i = 0; i < s.mechs.length; i++) {
      if (!s.mechs[i].waiting) continue; const stem = this.def.mechs[i].id.replace(/\d+$/, ''), same = s.mechs.map((_, k) => k).filter((k) => this.def.mechs[k].id.replace(/\d+$/, '') === stem); if (same[0] !== i || !same.every((k) => s.mechs[k].waiting)) continue;
      let sum = 0; for (const k of same) { const d = this.def.mechs[k], f = d.effect; if (!f.dps && !f.burst && !f.push && !f.stun && f.slow === undefined) { sum = 99; break; } for (const m of w.mobs) if (!m.dead && !m.inside && !(f.air === false && w.isAir(m)) && d.shapes.some((sh) => this.willBeIn(sh, m, d.warn))) sum += m.boss ? 4 : m.d.cost >= 5 || m.elite ? 2 : 1; }
      /** something that announces itself for long is not spent on a single straggler, who would be gone by then */ const least = this.def.mechs[i].warn > 3 && !this.def.mechs[i].shapes.includes('all') ? 1 : 0; if (sum >= (this.waited[i] < 8 ? 4 : this.waited[i] < 16 ? 2 + least : 1 + least)) for (const k of same) { s.mechs[k].waiting = false; s.mechs[k].uses++; this.trigger(k, -1); }
    }
  }
  private willBeIn(sh: MechShape, m: Mob, dt: number): boolean { if (sh === 'all') return true; if (m.mode === 'lamp' || m.mode === 'raid') return this.inShape(sh, m); const at = Math.min(m.path.length, m.e.s + m.e.speed * dt * (m.mode === 'flee' ? -1 : 1)); if ('r' in sh) { const p = m.path.at(Math.max(0, at), m.e.lane); return (p.x - sh.x) ** 2 + (p.z - sh.z) ** 2 < sh.r * sh.r; } return !m.air && m.e.path === sh.path && at >= sh.from && at <= sh.to; }

  // ---------- kills, coins ----------
  private onKill(m: Mob, by: number): void {
    const s = this.state, w = this.w, e = m.e; w.flushDot(m); w.emit({ e: 'die', id: e.id, type: e.type, x: e.x, y: w.ground(e.x, e.z) + Math.max(0, e.alt), z: e.z, dir: e.dir, scale: e.scale, by });
    s.stats.kills++; s.stats.byType[e.type] = (s.stats.byType[e.type] ?? 0) + 1; if (m.elite) s.stats.elites++; s.score += m.d.cost * 10 * (m.elite ? 3 : 1) * w.diff.score; if (by >= 0 && by < 100) { const h = w.heroes[by]; if (h) { h.h.kills++; if (h.m.afterDash > 0 && h.dashEnd + h.m.afterDashT > w.time) h.dashEnd = w.time; } } else { const t = w.towerOf(by); if (t) t.t.kills++; }
    let v = m.bounty * w.diff.gold * w.mut.bounty * w.team.bounty; if (w.team.toll > 0 && w.towers.some((t) => t.t.type === 'pins' && (t.t.x - e.x) ** 2 + (t.t.z - e.z) ** 2 < w.team.tollR ** 2)) v *= 1 + w.team.toll; let mag = 0; for (const t of w.towers) if (t.t.type === 'moneybox' && t.st.range > 0 && (t.t.x - e.x) ** 2 + (t.t.z - e.z) ** 2 < t.range * t.range) mag = Math.max(mag, t.st.bonus); v *= 1 + mag;
    // part of it goes straight into the purse, the rest has to be fetched before a thief does
    const atOnce = RULES.atOnce * w.team.atOnce; this.coinHalf += v * atOnce; const now = Math.floor(this.coinHalf); this.coinHalf -= now; w.bank(now, e.x, e.z, 'coin', -1); w.dropCoins(e.x, e.z, v * (1 - atOnce) + m.bag, m.boss ? 3.2 : m.elite ? 1.6 : 0.7);
    for (const x of w.heroes) { if (x.h.state !== 'alive') continue; const near = (x.h.x - e.x) ** 2 + (x.h.z - e.z) ** 2 < 15 * 15; if (near || by === x.h.id) x.h.rCharge = Math.min(1, x.h.rCharge + Math.min(0.08, 0.0042 * m.d.cost) * x.m.ult); }
    if (w.team.gild > 0 && w.rng.chance(w.team.gild)) w.pickup('bigcoin', e.x, e.z, w.team.gildValue, 0.6);
    if (m.tinderT > w.time) { const { x: tx, z: tz } = e, d = m.tinder, hb = m.tinderBy, r = CHARMS.midsummer.v.r; w.after(0.12, () => { w.emit({ e: 'charmfx', by: hb, id: 'midsummer', x: tx, z: tz, r }); w.blast(tx, tz, r, d, 'fire', hb, { ap: 4 }); }); }
    if (m.inkT > w.time) spill(w, m);
    if (m.elite || m.boss) w.pickup('spark', e.x, e.z, 1, 1); if ((s.lampHp < s.lampMaxHp || w.team.oilAlways) && (m.elite || m.boss || w.rng.chance(RULES.oilOdds * w.team.oilOdds * m.d.cost))) w.pickup('oil', e.x, e.z, m.boss ? RULES.oil * 5 : m.elite ? RULES.oil * 2 : RULES.oil, 0.8);
    if (m.d.id === 'dustbunny') { w.emit({ e: 'split', x: e.x, z: e.z }); for (let i = 0; i < 3; i++) { const k = w.spawn('dustling', e.path, Math.max(0.1, e.s + (i - 1) * 0.5), { hp: m.hpMul * (m.elite ? 1.6 : 1), lane: e.lane, out: true }); k.laneT = clamp(e.lane + (i - 1) * 1.1, -1.4, 1.4); k.kb = 0.4 * i; } }
    if (m.d.id === 'mold') w.addZone('spore', e.x, e.z, 2.8 * e.scale, 5.5, -1);
    if (m.boss) { s.stats.bosses++; s.score += 500 * w.diff.score; w.dimT = Math.min(w.dimT, w.time); if (!w.mobs.some((o) => o !== m && !o.dead && o.boss) && s.phase === 'wave' && s.wave % this.def.waveCount !== 0) this.bonus = true; }
    // the large ones halfway through count as well when they are no boss by nature (stags, hornets): the last of them pays
    else if (e.type === this.plan?.boss && s.phase === 'wave' && !this.queue.some((q) => q.enemy === e.type) && !w.mobs.some((o) => o !== m && !o.dead && o.d.id === e.type)) this.bonus = true;
  }
  private bonus = false;
  private pickups(): void {
    const s = this.state, w = this.w; const calm = s.phase !== 'wave'; if (this.bonus && s.phase === 'build') { this.bonus = false; this.drafts++; } let gone = false;
    for (const p of s.pickups) {
      p.px = p.x; p.pz = p.z; if (p.value <= 0) { gone = true; continue; } const age = w.time - p.bornT; if (age < 0.35) continue;
      if (p.to < 0) { let b: HeroX | null = null, bd = 1e9; for (const x of w.heroes) { if (x.h.state !== 'alive') continue; const d = (x.h.x - p.x) ** 2 + (x.h.z - p.z) ** 2, r = x.m.pickup; if ((d < r * r || (calm && p.kind !== 'oil' && age > 0.6)) && d < bd) { bd = d; b = x; } } if (b) p.to = b.h.id; else { if (p.kind === 'oil' && age > RULES.oilT) p.value = 0; continue; } }
      const h = w.heroes[p.to]; if (!h || h.h.state !== 'alive') { p.to = -1; continue; } const dx = h.h.x - p.x, dz = h.h.z - p.z, d = Math.sqrt(dx * dx + dz * dz); const v = Math.min(d, (calm ? 17 : 13) * TICK * (1 + Math.max(0, 3 - d) * 0.15)); if (d > 0.01) { p.x += (dx / d) * v; p.z += (dz / d) * v; }
      if (d - v < 0.55) { this.collect(h, p.kind, p.value, p.x, p.z); p.value = 0; gone = true; }
    }
    if (gone) s.pickups = s.pickups.filter((p) => p.value > 0);
  }
  private coinBits: number[] = [];
  private collect(x: HeroX, kind: GameState['pickups'][0]['kind'], value: number, px: number, pz: number): void {
    const w = this.w, h = x.h; if (kind === 'oil') { const v = mendLamp(w, value, h.id); h.oil += v; w.state.stats.oil += v; if (x.m.oil > 0) h.rCharge = Math.min(1, h.rCharge + x.m.oil); w.emit({ e: 'pickup', kind, x: px, z: pz, value: Math.round(v), by: h.id }); return; } if (kind === 'spark') { h.rCharge = Math.min(1, h.rCharge + 0.12); w.emit({ e: 'pickup', kind, x: px, z: pz, value: 1, by: h.id }); return; }
    const extra = (this.coinBits[h.id] ?? 0) + value * x.m.coin, k = Math.floor(extra); this.coinBits[h.id] = extra - k; w.bank(value + k, px, pz, kind, h.id); hotPenny(w, x);
  }
  private sweep(): void { const s = this.state, w = this.w; if (!w.mobs.some((m) => m.dead)) return; for (const m of w.mobs) if (m.dead) w.byId.delete(m.e.id); w.mobs = w.mobs.filter((m) => !m.dead); s.enemies = w.mobs.map((m) => m.e); }

  // ---------- sky ----------
  /** The day never jumps: it eases toward where the run is, and creeps during the calm. */
  private sky(): void {
    const s = this.state; if (this.dayFix >= 0) { s.day = this.dayFix; return; } const start = this.w.mut.dayStart;
    if (s.phase === 'victory') { s.day = Math.min(1, s.day + 0.012 * TICK * (1 + (1 - s.day) * 8)); return; } if (s.phase === 'defeat') return;
    const W = this.def.waveCount; const p = s.phase === 'wave' ? 0.3 + 0.7 * (s.waveSize ? 1 - s.waveLeft / s.waveSize : 0) : 0.3 * (1 - clamp01(s.buildT / Math.max(1, RULES.build))); const want = dayAt(s.wave, W, clamp01(p), start);
    this.dayTo = s.wave > W ? want : Math.max(this.dayTo, want); s.day += clamp(this.dayTo - s.day, -0.012 * TICK, 0.0055 * TICK);
  }
}
