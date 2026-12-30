/**
 * VITRINE's rules. Pure, deterministic, no DOM and no three.js.
 * `new Sim(setup, def)`, then `step(inputs, commands)` thirty times a second. `state` is plain data for view, UI, audio and net.
 */
import { CHARM_IDS, CHARMS, charmCount, rarityOdds } from '@/content/charms';
import { ENEMIES } from '@/content/enemies';
import { tuneOf } from '@/content/rosters';
import { RULES, starsFor, earlyBonus } from '@/content/rules';
import { boxIncome, sellValue, towerCost, TOWERS, upgradeCost } from '@/content/towers';
import { clamp, clamp01 } from '@/core/math';
import type { LevelDef, MechShape } from '@/levels/types';
import { updateMobs } from './enemies';
import { castQ, castR, endDash, hotPenny, hurtHero, revive, shoot, tickHero } from './heroes';
import { heroMods, teamMods } from './mods';
import { nearMechAt, nearPlotAt, startDash, stepHeroMotion } from './move';
import type { Path } from './path';
import { updateShots, updateZones } from './shots';
import { updateSoldiers } from './soldiers';
import { makeTower, refresh, removeTower, updateTowers } from './towers';
import { ENEMY_IDS, HF, TICK, TOWER_IDS, type Branch, type Command, type EnemyId, type GameState, type Hero, type MoveInput, type Phase, type PlayerSetup, type RunSetup, type SimEvent, type TowerId } from './types';
import { composeWave, dayAt, hpScale, previewOf, type WavePlan } from './waves';
import { World, type HeroX, type Mob, type TowerX } from './world';

export interface SlotCommand { slot: number; cmd: Command }
interface Spawn { t: number; enemy: EnemyId; path: number; hp: number; elite: boolean }

export class Sim {
  readonly state: GameState;
  readonly paths: Path[]; readonly airPaths: Path[];
  /** internals; read-only for tools and tests */
  readonly w: World;
  private plan: WavePlan | null = null; private planKey = ''; private queue: Spawn[] = []; private waveT = 0; private lampAtStart = 0; private dayTo = 0; private dayFix = -1;
  private carry: number[] = []; private bonusDrafts = 0; private rounds = 0; private autoWait = -1; private zoo = 0;

  constructor(readonly setup: RunSetup, readonly def: LevelDef) {
    const w = (this.w = new World(setup, def)); this.paths = w.paths; this.airPaths = w.airPaths; const endless = setup.mode === 'endless';
    w.team = teamMods(setup.players.map((p) => ({ charms: [], perks: p.perks })));
    const lamp = Math.round((RULES.lampHp + w.team.lampHp) * w.mut.lampHp);
    const s: GameState = (this.state = {
      tick: 0, time: 0, levelId: def.id, mode: setup.mode, difficulty: setup.difficulty, seed: setup.seed, mutators: [...setup.mutators],
      phase: 'build', wave: 1, waves: endless ? 9999 : def.waveCount, buildT: setup.patient ? -1 : RULES.firstBuild, ready: [], day: w.mut.dayStart, gold: Math.round(def.startGold + w.team.gold), goldEarned: 0,
      lampHp: lamp, lampMaxHp: lamp, lampHitT: -99, lampShield: 0, dim: 0, plots: def.plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 0 })), prices: { build: 1, upgrade: 1, sell: RULES.sell },
      heroes: [], enemies: [], towers: [], projectiles: [], pickups: [], soldiers: [], zones: [], mechs: def.mechs.map((m) => ({ id: m.id, cd: m.kind === 'periodic' ? m.cd * 0.6 : 0, cdMax: m.cd, warnT: 0, activeT: 0, uses: 0 })),
      draft: null, waveLeft: 0, waveSize: 0, bossId: 0, nextWave: [], speed: 1, unlocked: [...(setup.unlockedTowers ?? TOWER_IDS)], stars: 0, score: 0,
      stats: { kills: 0, leaked: 0, built: 0, time: 0, byType: {}, perfect: 0, lampDmg: 0, lampBy: {}, bosses: 0, elites: 0, sold: 0, early: 0, mechs: 0, downs: 0, spent: 0 },
    });
    (w as { state: GameState }).state = s; w.onKill = (m, by) => this.onKill(m, by);
    for (const p of setup.players) this.join(p); this.carry = def.plots.map(() => 0); this.dayTo = s.day; this.reprice(); this.prepare(); this.plotCosts();
  }

  // ---------- players ----------
  private join(p: PlayerSetup): number {
    const w = this.w, s = this.state, i = s.heroes.length, sp = this.spawnPoint(i); const perks = [...p.perks]; const m = heroMods(p.hero, [], perks);
    const h: Hero = { id: i, playerId: p.playerId, name: p.name, hero: p.hero, color: p.color, x: sp.x, z: sp.z, px: sp.x, pz: sp.z, dir: 0, pdir: 0, aim: 0, moving: 0, hp: m.hp, maxHp: m.hp, shield: 0, state: 'alive', downT: 0, reviveP: 0, shotT: -9, shotPeriod: 0.6, targetId: 0, range: m.range, dashT: 0, dashCd: 0, dashCdMax: m.dash, qCd: 0, qCdMax: 10, rCharge: m.startCharge, flags: 0, charms: [], nearPlot: -1, nearMech: -1, pourP: 0, kills: 0, damage: 0, coins: 0, revives: 0, built: 0, speed: m.speed, dashDir: 0, dashV: 0, stillT: 0, rerolls: 0 };
    s.heroes.push(h); s.ready.push(false);
    w.heroes.push({ h, perks, m, cd: 0, crane: 0, hurtT: -9, hasteT: -1, haste: 0, dashEnd: -99, armourT: -1, walked: 0, charged: false, shots: 0, bigReady: false, matchUsed: false, echoT: 0, echoMul: 0, latch: false, downs: 0, mechRate: 1, aura: 0, invulnT: 0, slowT: -1, slow: 1, dimT: -1, deniedT: -1, strike: null, pourAcc: 0, pourEv: 0, qx: 0, qz: 0, input: undefined });
    this.reteam(); return i;
  }
  private spawnPoint(i: number): { x: number; z: number } { const o = [[0, 0], [1.5, 0.4], [-1.5, 0.4], [0, 1.6]][i % 4]; return { x: this.def.spawn.x + o[0], z: this.def.spawn.z + o[1] }; }
  /** Late join. Reuses the slot of someone who left when the table is full. */
  addPlayer(p: PlayerSetup): number { const i = this.join(p); const h = this.state.heroes[i]; if (this.state.draft) { this.state.draft.options.push([]); this.state.draft.picked.push(''); this.state.draft.price.push(-1); } this.w.heroes[i].invulnT = this.w.time + 2; h.rCharge = Math.max(h.rCharge, 0.3); this.prepare(); return i; }
  removePlayer(slot: number): void { const h = this.state.heroes[slot]; if (!h || h.state === 'gone') return; h.state = 'gone'; h.targetId = 0; h.flags = 0; h.dashT = 0; this.state.ready[slot] = false; const d = this.state.draft; if (d && d.picked[slot] === null) d.picked[slot] = ''; this.reteam(); this.prepare(); }
  /** Someone came back: same figure, same charms. */
  restorePlayer(slot: number): void { const h = this.state.heroes[slot], x = this.w.heroes[slot]; if (!h || h.state !== 'gone') return; const p = this.spawnPoint(slot); h.x = h.px = p.x; h.z = h.pz = p.z; h.state = 'alive'; h.hp = h.maxHp; x.invulnT = this.w.time + 2; this.reteam(); this.prepare(); }
  private active(): HeroX[] { return this.w.heroes.filter((x) => x.h.state !== 'gone'); }
  private reteam(): void {
    const w = this.w; w.team = teamMods(this.active().map((x) => ({ charms: x.h.charms, perks: x.perks }))); this.reprice(); for (const t of w.towers) if (t.t.type === 'pins') refresh(w, t);
  }
  private reprice(): void { const s = this.state, w = this.w, inf = 1 + w.mut.inflation * s.towers.length; s.prices.build = w.team.build * w.mut.towerCost * inf; s.prices.upgrade = w.team.upgrade * w.mut.towerCost * inf; s.prices.sell = clamp(w.team.sell + w.mut.sell, 0.1, 1); }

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
    this.clock(); this.mechs(); updateTowers(w); updateMobs(w); w.rebuild(); updateSoldiers(w);
    for (const x of w.heroes) shoot(w, x, x.input?.focus ?? 0);
    updateShots(w); updateZones(w); this.pickups(); this.sweep(); this.lamp();
    s.dim += clamp((w.dimT > w.time ? 1 : 0) - s.dim, -0.8 * TICK, 0.9 * TICK); this.sky(); if (s.tick % 15 === 0) this.plotCosts();
    return w.ev;
  }
  private hero(x: HeroX): void {
    const h = x.h, w = this.w, d0 = h.dashT > 0; stepHeroMotion(h, h.state === 'alive' ? x.input : undefined, this.def, TICK, this.state.towers); if (d0 && h.dashT <= 0) endDash(w, x); tickHero(w, x);
    if (h.state !== 'alive') { h.nearPlot = h.nearMech = -1; h.pourP = 0; h.flags &= ~HF.POURING; return; }
    h.nearPlot = nearPlotAt(this.def, h.x, h.z); h.nearMech = nearMechAt(this.def, h.x, h.z);
    const pour = !!x.input?.pour; if (!pour) x.latch = false; h.flags &= ~HF.POURING; if (pour && !x.latch && h.nearPlot >= 0) this.pour(x, h.nearPlot); const q = h.nearPlot >= 0 ? this.state.plots[h.nearPlot] : null; h.pourP = q && q.cost > 0 ? clamp01(q.poured / q.cost) : 0;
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

  // ---------- commands ----------
  private command(slot: number, c: Command): void {
    const s = this.state, w = this.w, x = w.heroes[slot]; if (!x || x.h.state === 'gone') return; const h = x.h; const over = s.phase === 'victory' || s.phase === 'defeat';
    switch (c.t) {
      case 'select': { const q = s.plots[c.plot]; if (!q || over) return; const t = this.towerAt(c.plot); if (t) { if (t.t.level === 3 && (c.branch === 'a' || c.branch === 'b')) q.branch = c.branch; } else if (this.allowed(c.plot, c.tower)) { q.want = c.tower; x.latch = false; } else this.denied(x, 'locked'); this.plotCosts(); return; }
      case 'build': { const q = s.plots[c.plot]; if (!q || over || this.towerAt(c.plot)) return; if (!this.allowed(c.plot, c.tower)) { this.denied(x, 'locked'); return; } q.want = c.tower; this.plotCosts(); this.instant(x, c.plot); return; }
      case 'upgrade': { const t = this.towerAt(c.plot), q = s.plots[c.plot]; if (!t || over || t.t.level >= 4) return; if (t.t.level === 3) { if (c.branch === 'a' || c.branch === 'b') q.branch = c.branch; if (!q.branch) { this.denied(x, 'locked'); return; } } this.plotCosts(); this.instant(x, c.plot); return; }
      case 'sell': { const t = this.towerAt(c.plot), q = s.plots[c.plot]; if (!q || over) return; if (t) { const v = sellValue(s, t.t) + q.poured; removeTower(w, t); s.gold += v; s.stats.sold++; w.emit({ e: 'sell', plot: c.plot, gold: v, by: slot }); } else if (q.poured > 0) { s.gold += q.poured; w.emit({ e: 'sell', plot: c.plot, gold: q.poured, by: slot }); } q.poured = 0; q.want = ''; this.reprice(); this.plotCosts(); return; }
      case 'dash': if (h.state !== 'alive') return; if (startDash(h, x.input)) w.emit({ e: 'dash', by: slot, x: h.x, z: h.z, dir: h.dashDir }); return;
      case 'q': if (!over) castQ(w, x, c.x, c.z); return;
      case 'r': if (!over) castR(w, x, c.x, c.z); return;
      case 'mech': { const m = s.mechs[c.index], d = this.def.mechs[c.index]; if (!m || !d || d.kind !== 'interact' || over || h.state !== 'alive') return; if ((h.x - d.x) ** 2 + (h.z - d.z) ** 2 > (RULES.mechReach + 0.8) ** 2) return; if (m.cd > 0 || m.warnT > 0 || m.activeT > 0) { this.denied(x, 'cooldown'); return; } m.uses++; s.stats.mechs++; this.trigger(c.index, slot); return; }
      case 'ready': s.ready[slot] = c.on; return;
      case 'charm': this.pick(slot, c.id); return;
      case 'reroll': this.reroll(slot); return;
      case 'ping': w.emit({ e: 'ping', by: slot, x: c.x, z: c.z, kind: c.kind }); return;
      case 'speed': return;
      case 'cheat': this.cheat(c.what, c.v ?? 0); return;
    }
  }
  /** Development only: gold, day, wave, win, lose, killall, zoo, ult, nospawn, draft, spawn:<enemy>, elite:<enemy>. */
  private cheat(what: string, v: number): void {
    const s = this.state, w = this.w;
    if (what === 'gold') s.gold += v; else if (what === 'day') { this.dayFix = v; s.day = v; } else if (what === 'wave') { s.wave = Math.max(1, Math.round(v)); this.queue = []; for (const m of w.mobs) m.dead = true; this.toBuild(3); } else if (what === 'win') { for (const m of w.mobs) m.dead = true; this.finish(true); } else if (what === 'lose') { s.lampHp = 0; }
    else if (what === 'killall') { for (const m of [...w.mobs]) w.kill(m, -1); } else if (what === 'ult') for (const x of w.heroes) { x.h.rCharge = 1; x.h.qCd = 0; } else if (what === 'zoo') { this.zoo = v || 1; s.buildT = -1; } else if (what === 'start') { s.buildT = 0; } else if (what === 'draft') this.openDraft();
    else if (what.startsWith('spawn:') || what.startsWith('elite:')) { const t = what.slice(6) as EnemyId; if (ENEMIES[t]) for (let i = 0; i < Math.max(1, v); i++) w.spawn(t, i, 1 + i * 0.7, { elite: what[0] === 'e' }); } else if (what.startsWith('charm:')) { const id = what.slice(6); if (CHARMS[id]) this.give(w.heroes[0], id); }
  }

  // ---------- phases ----------
  private setPhase(p: Phase): void { this.state.phase = p; this.w.emit({ e: 'phase', phase: p }); }
  /** Compose (or re-compose, when somebody joins) the coming wave and its preview. */
  private prepare(): void {
    const s = this.state; if (s.phase !== 'build') return; const n = Math.max(1, this.active().length); const key = `${s.wave}:${n}`; if (key === this.planKey) return; this.planKey = key; const d = this.def;
    const given = d.waves?.[s.wave - 1]; const mods = this.w.mut, players = n, tune = tuneOf(d.id);
    if (given) this.plan = { groups: given.map((g) => ({ ...g, count: Math.max(1, Math.round(g.count * (1 + RULES.coopCount * (players - 1)) * this.w.diff.count * mods.count)) })), theme: 'mixed', boss: given.find((g) => ENEMIES[g.enemy].boss)?.enemy ?? null, hp: hpScale(s.wave, d.roster.threat, s.difficulty, players, d.waveCount, mods) * tune };
    else this.plan = composeWave(d.roster, s.wave, d.waveCount, s.difficulty, players, s.seed, { paths: this.paths.length, airPaths: this.airPaths.length, mods, tune });
    s.nextWave = previewOf(this.plan.groups); s.waveSize = this.plan.groups.reduce((a, g) => a + g.count, 0);
  }
  private startWave(): void {
    const s = this.state, w = this.w; if (!this.plan) this.prepare(); const p = this.plan!; const early = earlyBonus(s); if (early > 0) { s.gold += early; s.goldEarned += early; s.stats.early++; s.score += early * 5; w.emit({ e: 'pickup', kind: 'bigcoin', x: w.heroes[0]?.h.x ?? 0, z: w.heroes[0]?.h.z ?? 0, value: early, by: -1 }); }
    w.hpMul = p.hp; w.biteMul = w.diff.bite * (0.85 + 0.045 * Math.min(s.wave, 30)) * (1 + 0.03 * (this.def.roster.threat - 1)); this.queue = [];
    for (const g of p.groups) for (let i = 0; i < g.count; i++) this.queue.push({ t: g.at + i * g.every + (g.enemy === 'ant' && i === g.count - 1 && g.count > 5 ? 1.8 : 0), enemy: g.enemy, path: g.path, hp: g.hp ?? 1, elite: i < (g.elite ?? 0) });
    this.queue.sort((a, b) => a.t - b.t); s.waveSize = this.queue.length; s.waveLeft = s.waveSize; this.waveT = 0; this.lampAtStart = s.stats.lampDmg; s.buildT = 0; s.ready = s.ready.map(() => false); for (const x of w.heroes) x.matchUsed = false; this.setPhase('wave'); w.emit({ e: 'wave', wave: s.wave, boss: p.boss });
  }
  private toBuild(t: number): void { const s = this.state; s.buildT = t; s.waveLeft = 0; s.bossId = 0; if (s.phase !== 'build') this.setPhase('build'); this.planKey = ''; this.prepare(); }
  private clock(): void {
    const s = this.state, w = this.w;
    if (this.zoo) { if (s.phase === 'build') { s.phase = 'wave'; w.hpMul = 1; } if (s.tick % 21 === 0 && w.mobs.length < 80) { const t = ENEMY_IDS[(s.tick / 21) % ENEMY_IDS.length]; w.spawn(t, w.rng.int(0, 3) % (ENEMIES[t].alt > 0 ? this.airPaths.length : this.paths.length), 0, { hp: this.zoo }); } s.lampHp = Math.max(s.lampHp, 1); return; }
    if (s.phase === 'build') {
      if (s.draft) { this.draftTick(); return; }
      const act = this.active(); const allReady = act.length > 0 && act.every((x) => s.ready[x.h.id]); if (s.buildT > 0) s.buildT = Math.max(0, s.buildT - TICK); if (allReady || s.buildT === 0) this.startWave(); return;
    }
    if (s.phase !== 'wave') return; this.waveT += TICK;
    while (this.queue.length && this.queue[0].t <= this.waveT) { const q = this.queue.shift()!; const m = w.spawn(q.enemy, q.path, 0, { hp: w.hpMul * q.hp, elite: q.elite }); if (m.boss) { m.kb = 0; m.ab = 6; } }
    s.waveLeft = this.queue.length + w.mobs.reduce((n, m) => n + (m.dead ? 0 : 1), 0); if (!w.byId.has(s.bossId) || w.byId.get(s.bossId)!.dead) s.bossId = w.mobs.find((m) => m.boss && !m.dead)?.e.id ?? 0;
    if (s.waveLeft === 0) this.waveClear();
  }
  private waveClear(): void {
    const s = this.state, w = this.w, W = s.wave; const perfect = s.stats.lampDmg <= this.lampAtStart + 1e-6; if (perfect) s.stats.perfect++;
    const bonus = Math.round((RULES.clearBase + RULES.clearPer * Math.min(W, 20) + (perfect ? RULES.perfect : 0)) * w.diff.gold * (1 + 0.25 * (this.active().length - 1))); s.gold += bonus; s.goldEarned += bonus; s.score += (40 * W + (perfect ? 100 : 0)) * w.diff.score; w.emit({ e: 'waveclear', wave: W, bonus, perfect });
    for (const { tower, value } of boxIncome(s)) { s.gold += value; s.goldEarned += value; w.emit({ e: 'income', tower: tower.id, value }); }
    if (w.team.lampHeal > 0 && s.lampHp < s.lampMaxHp) { const v = Math.min(s.lampMaxHp - s.lampHp, w.team.lampHeal); s.lampHp += v; w.emit({ e: 'heal', what: 'lamp', id: 0, x: w.lampX, z: w.lampZ, value: Math.round(v) }); }
    for (const x of w.heroes) { revive(w, x, 1); x.hurtT = -9; } for (const t of w.towers) if (t.t.type === 'pins') t.t.hp = t.t.maxHp; for (const z of w.zones) if (z.z.dur < 1e5) z.z.dur = Math.min(z.z.dur, z.z.t + 1.5); w.dimT = -1; s.lampShield = 0;
    if (s.mode !== 'endless' && W >= s.waves) { this.finish(true); return; }
    s.wave++; this.toBuild(RULES.build * (w.diff.build / 25) * w.mut.buildTime); const every = w.mut.draftEvery || RULES.draftEvery; if (W === RULES.draftFirst || W % every === 0) this.openDraft();
  }
  private finish(won: boolean): void {
    const s = this.state, w = this.w; if (s.phase === 'victory' || s.phase === 'defeat') return; s.draft = null; this.queue = []; s.bossId = 0; s.waveLeft = 0;
    if (won) { s.stars = starsFor(s.lampHp, s.lampMaxHp); s.score += (500 + 10 * s.lampHp + 250 * s.stars) * w.diff.score; } else s.stars = 0; s.score = Math.round(s.score); this.setPhase(won ? 'victory' : 'defeat');
  }
  private lamp(): void { const s = this.state; if (this.zoo) return; if (s.lampHp <= 0 && s.phase === 'wave') { s.lampHp = 0; this.finish(false); } else if (s.phase === 'build' && s.lampHp <= 0) this.finish(false); }

  // ---------- charms ----------
  private openDraft(): void {
    const s = this.state; if (s.draft) { this.bonusDrafts++; return; } this.rounds++; const n = s.heroes.length;
    s.draft = { round: this.rounds, options: s.heroes.map((h) => (h.state === 'gone' ? [] : this.deal(this.w.heroes[h.id]))), picked: s.heroes.map((h) => (h.state === 'gone' ? '' : null)), t: RULES.draftTime, price: Array.from({ length: n }, (_, i) => this.rerollPrice(this.w.heroes[i])) }; this.w.emit({ e: 'draft', round: this.rounds });
  }
  private rerollPrice(x: HeroX): number { const k = x.h.rerolls - x.m.freeRerolls; return k < 0 ? 0 : RULES.rerollCost + RULES.rerollStep * k; }
  private deal(x: HeroX, avoid: readonly string[] = []): string[] {
    const r = this.w.rng, odds = rarityOdds(this.rounds, x.m.luck), out: string[] = []; const ok = (id: string): boolean => { const c = CHARMS[id]; return !out.includes(id) && charmCount(x.h.charms, id) < c.max && (!c.heroes || c.heroes.includes(x.h.hero)); };
    for (let i = 0; i < x.m.options; i++) {
      let rar = r.next(); let want = rar < odds[2] ? 2 : rar < odds[2] + odds[1] ? 1 : 0; let pool: string[] = []; for (let k = 0; k < 4 && !pool.length; k++) { pool = CHARM_IDS.filter((id) => CHARMS[id].rarity === want && ok(id) && !avoid.includes(id)); if (!pool.length) want = (want + 2) % 3; } if (!pool.length) pool = CHARM_IDS.filter(ok); if (!pool.length) break; void rar;
      let sum = 0; const wt = pool.map((id) => { const c = CHARMS[id]; const synergy = x.h.charms.some((o) => CHARMS[o]?.tags.some((t) => t !== 'bow' && c.tags.includes(t))) ? 1.35 : 1; const v = (c.bias?.[x.h.hero] ?? 1) * synergy; sum += v; return v; }); rar = r.next() * sum; let k = 0; while (k < pool.length - 1 && (rar -= wt[k]) > 0) k++; out.push(pool[k]);
    } return out;
  }
  private draftTick(): void { const d = this.state.draft!; d.t = Math.max(0, d.t - TICK); if (d.t <= 0) for (let i = 0; i < d.picked.length; i++) if (d.picked[i] === null) this.pick(i, d.options[i][0] ?? ''); if (d.picked.every((p) => p !== null)) { this.state.draft = null; if (this.bonusDrafts > 0) { this.bonusDrafts--; this.openDraft(); } } }
  private pick(slot: number, id: string): void { const d = this.state.draft, x = this.w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; if (id && !d.options[slot].includes(id)) return; d.picked[slot] = id; if (id) this.give(x, id); }
  private give(x: HeroX, id: string): void {
    const h = x.h, w = this.w; h.charms.push(id); const hp0 = x.m.hp; x.m = heroMods(h.hero, h.charms, x.perks); h.maxHp = x.m.hp; if (x.m.hp > hp0) h.hp += x.m.hp - hp0; this.reteam(); this.plotCosts(); w.emit({ e: 'charm', by: h.id, id });
  }
  private reroll(slot: number): void { const s = this.state, d = s.draft, x = this.w.heroes[slot]; if (!d || !x || d.picked[slot] !== null) return; const p = d.price[slot]; if (p < 0 || s.gold < p) { this.denied(x, 'gold'); return; } s.gold -= p; s.stats.spent += p; x.h.rerolls++; const old = d.options[slot]; d.options[slot] = this.deal(x, old); d.price[slot] = this.rerollPrice(x); d.t = Math.max(d.t, 12); }

  // ---------- mechanisms ----------
  private trigger(i: number, by: number): void { const d = this.def.mechs[i], m = this.state.mechs[i]; m.warnT = Math.max(TICK, d.warn); this.mechBy[i] = by; this.w.emit({ e: 'mechwarn', index: i, dur: d.warn }); }
  private mechBy: number[] = [];
  private inShape(sh: MechShape, m: Mob): boolean { if (sh === 'all') return true; if ('r' in sh) { const r = sh.r + m.r; return this.w.dist2(m, sh.x, sh.z) < r * r; } return !m.air && m.e.path === sh.path && m.mode !== 'hunt' && m.e.s >= sh.from - m.r && m.e.s <= sh.to + m.r; }
  private pointIn(sh: MechShape, x: number, z: number): boolean { if (sh === 'all') return true; if ('r' in sh) return (x - sh.x) ** 2 + (z - sh.z) ** 2 < sh.r * sh.r; const p = this.paths[sh.path]; if (!p) return false; const q = p.nearest(x, z); return q.d < p.width * 0.5 + 0.4 && q.s >= sh.from && q.s <= sh.to; }
  private mechs(): void {
    const s = this.state, w = this.w; for (let i = 0; i < s.mechs.length; i++) {
      const m = s.mechs[i], d = this.def.mechs[i], f = d.effect;
      if (m.warnT > 0) { m.warnT -= TICK; if (m.warnT > 0) continue; m.warnT = 0; m.activeT = Math.max(TICK, d.dur); const by = this.mechBy[i] ?? -1; w.emit({ e: 'mech', index: i, by });
        const k = Math.max(1, Math.pow(w.hpMul, 0.85)); for (const q of [...w.mobs]) { if (q.dead || (f.air === false && w.isAir(q)) || !d.shapes.some((sh) => this.inShape(sh, q))) continue; if (f.stun) w.stun(q, f.stun, 'stun'); if (f.burst) w.damage(q, f.burst * k * (q.boss ? 0.6 : 1), 'mech', by, 10); }
        if (f.heroes && f.burst) for (const x of w.heroes) if (x.h.state === 'alive' && d.shapes.some((sh) => this.pointIn(sh, x.h.x, x.h.z))) hurtHero(w, x, Math.min(45, f.burst * 0.25), null); }
      if (m.activeT > 0) {
        m.activeT = Math.max(0, m.activeT - TICK); const k = Math.max(1, Math.pow(w.hpMul, 0.85)); const by = this.mechBy[i] ?? -1;
        if (f.dps || f.slow !== undefined || f.push) for (const q of [...w.mobs]) { if (q.dead || (f.air === false && w.isAir(q)) || !d.shapes.some((sh) => this.inShape(sh, q))) continue; if (f.slow !== undefined) w.slow(q, f.slow, 0.15); if (f.push) q.push += f.push * (q.boss ? 0.2 : 0.4 + 0.6 * q.cc); if (f.dps) w.damage(q, f.dps * k * TICK, 'mech', by, 0, false, true); }
        if (f.heroes || f.buffRate) for (const x of w.heroes) if (x.h.state === 'alive' && d.shapes.some((sh) => this.pointIn(sh, x.h.x, x.h.z))) { if (f.buffRate) x.mechRate = Math.max(x.mechRate, f.buffRate); if (f.heroes && f.dps && s.tick % 15 === 0) hurtHero(w, x, f.dps * 0.125, null); if (f.heroes && f.slow !== undefined) { x.slow = Math.min(x.slow, 0.5 + f.slow * 0.5); x.slowT = w.time + 0.1; } }
        if (f.buffRate) for (const t of w.towers) if (d.shapes.some((sh) => this.pointIn(sh, t.t.x, t.t.z))) t.mechRate = Math.max(t.mechRate, f.buffRate);
        if (m.activeT === 0) m.cd = m.cdMax; continue;
      }
      if (d.kind === 'interact') { if (m.cd > 0) m.cd = Math.max(0, m.cd - TICK); } else if (s.phase === 'wave') { m.cd -= TICK; if (m.cd <= 0) { m.cd = 0; m.uses++; this.trigger(i, -1); } }
    }
  }

  // ---------- kills, coins ----------
  private onKill(m: Mob, by: number): void {
    const s = this.state, w = this.w, e = m.e; w.flushDot(m); w.emit({ e: 'die', id: e.id, type: e.type, x: e.x, y: w.ground(e.x, e.z) + Math.max(0, e.alt), z: e.z, dir: e.dir, scale: e.scale, by });
    s.stats.kills++; s.stats.byType[e.type] = (s.stats.byType[e.type] ?? 0) + 1; if (m.elite) s.stats.elites++; s.score += m.d.cost * 10 * (m.elite ? 3 : 1) * w.diff.score; if (by >= 0 && by < 100) { const h = w.heroes[by]; if (h) h.h.kills++; } else { const t = w.towerOf(by); if (t) t.t.kills++; }
    let v = m.bounty * w.diff.gold * w.mut.bounty; let mag = 0; for (const t of w.towers) if (t.t.type === 'moneybox' && t.st.range > 0 && (t.t.x - e.x) ** 2 + (t.t.z - e.z) ** 2 < t.range * t.range) mag = Math.max(mag, t.st.bonus); v *= 1 + mag;
    w.dropCoins(e.x, e.z, v + m.bag, m.boss ? 3.2 : m.elite ? 1.6 : 0.7);
    for (const x of w.heroes) { if (x.h.state !== 'alive') continue; const near = (x.h.x - e.x) ** 2 + (x.h.z - e.z) ** 2 < 15 * 15; if (near || by === x.h.id) x.h.rCharge = Math.min(1, x.h.rCharge + Math.min(0.08, 0.0042 * m.d.cost) * x.m.ult); if (by === x.h.id && x.m.gild > 0 && w.rng.chance(x.m.gild)) w.pickup('bigcoin', e.x, e.z, x.m.gildValue, 0.6); }
    if (m.elite || m.boss) { w.pickup('spark', e.x, e.z, 1, 1); if (m.elite) w.pickup('heart', e.x, e.z, 25, 1); } else if (w.heroes.some((x) => x.h.state === 'alive' && x.h.hp < x.h.maxHp * 0.7) && w.rng.chance(0.03 + 0.01 * m.d.cost)) w.pickup('heart', e.x, e.z, 18, 0.6);
    if (m.d.id === 'dustbunny') { w.emit({ e: 'split', x: e.x, z: e.z }); for (let i = 0; i < 3; i++) { const k = w.spawn('dustling', e.path, Math.max(0.1, e.s + (i - 1) * 0.5), { hp: m.hpMul * (m.elite ? 1.6 : 1), lane: e.lane }); k.laneT = clamp(e.lane + (i - 1) * 1.1, -1.4, 1.4); k.kb = 0.4 * i; } }
    if (m.d.id === 'mold') w.addZone('spore', e.x, e.z, 2.8 * e.scale, 5.5, -1);
    if (m.boss) { s.stats.bosses++; s.score += 500 * w.diff.score; w.dimT = Math.min(w.dimT, w.time); if (!w.mobs.some((o) => o !== m && !o.dead && o.boss) && s.phase === 'wave' && s.wave % this.def.waveCount !== 0) this.bonus = true; }
    // the large ones halfway through count as well when they are no boss by nature (stags, hornets): the last of them pays
    else if (e.type === this.plan?.boss && s.phase === 'wave' && !this.queue.some((q) => q.enemy === e.type) && !w.mobs.some((o) => o !== m && !o.dead && o.d.id === e.type)) this.bonus = true;
  }
  private bonus = false;
  private pickups(): void {
    const s = this.state, w = this.w; const calm = s.phase !== 'wave'; if (this.bonus && s.phase === 'build') { this.bonus = false; this.openDraft(); } let gone = false;
    for (const p of s.pickups) {
      p.px = p.x; p.pz = p.z; if (p.value <= 0) { gone = true; continue; } const age = w.time - p.bornT; if (age < 0.35) continue;
      if (p.to < 0) { let b: HeroX | null = null, bd = 1e9; for (const x of w.heroes) { if (x.h.state !== 'alive') continue; if (p.kind === 'heart' && x.h.hp >= x.h.maxHp) continue; const d = (x.h.x - p.x) ** 2 + (x.h.z - p.z) ** 2, r = x.m.pickup; if ((d < r * r || (calm && age > 0.6)) && d < bd) { bd = d; b = x; } } if (b) p.to = b.h.id; else { if (p.kind === 'heart' && age > 25) p.value = 0; continue; } }
      const h = w.heroes[p.to]; if (!h || h.h.state !== 'alive') { p.to = -1; continue; } const dx = h.h.x - p.x, dz = h.h.z - p.z, d = Math.sqrt(dx * dx + dz * dz); const v = Math.min(d, (calm ? 17 : 13) * TICK * (1 + Math.max(0, 3 - d) * 0.15)); if (d > 0.01) { p.x += (dx / d) * v; p.z += (dz / d) * v; }
      if (d - v < 0.55) { this.collect(h, p.kind, p.value, p.x, p.z); p.value = 0; gone = true; }
    }
    if (gone) s.pickups = s.pickups.filter((p) => p.value > 0);
  }
  private coinBits: number[] = [];
  private collect(x: HeroX, kind: GameState['pickups'][0]['kind'], value: number, px: number, pz: number): void {
    const w = this.w, h = x.h; if (kind === 'heart') { const v = Math.min(h.maxHp - h.hp, value); h.hp += v; w.emit({ e: 'pickup', kind, x: px, z: pz, value: Math.round(v), by: h.id }); return; } if (kind === 'spark') { h.rCharge = Math.min(1, h.rCharge + 0.12); w.emit({ e: 'pickup', kind, x: px, z: pz, value: 1, by: h.id }); return; }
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
