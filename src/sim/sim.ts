/** PLACEHOLDER sim so every other module has live data from minute one. The sim agent replaces the internals; keep the class surface. */
import type { LevelDef } from '@/levels/types';
import { Rng } from '@/core/rng';
import { Path } from './path';
import { ENEMY_IDS, TOWER_IDS, EF, TICK, type Command, type Enemy, type GameState, type Hero, type MoveInput, type PlayerSetup, type RunSetup, type SimEvent } from './types';

export interface SlotCommand { slot: number; cmd: Command }

export class Sim {
  readonly state: GameState;
  readonly paths: Path[]; readonly airPaths: Path[];
  private rng: Rng; private nextId = 1; private ev: SimEvent[] = []; private spawnT = 0;
  constructor(readonly setup: RunSetup, readonly def: LevelDef) {
    this.rng = new Rng(setup.seed);
    this.paths = def.paths.map((p, i) => new Path(p.pts, p.width, i));
    this.airPaths = def.airPaths.map((p, i) => new Path(p.pts, p.width, i, true));
    this.state = {
      tick: 0, time: 0, levelId: def.id, mode: setup.mode, difficulty: setup.difficulty, seed: setup.seed, mutators: setup.mutators,
      phase: 'build', wave: 1, waves: def.waveCount, buildT: 5, ready: setup.players.map(() => false), day: 0, gold: def.startGold, goldEarned: 0,
      lampHp: 100, lampMaxHp: 100, lampHitT: -99, lampShield: 0, dim: 0, plots: def.plots.map(() => ({ want: '', branch: '', up: false, poured: 0, cost: 0 })), prices: { build: 1, upgrade: 1, sell: 0.75 }, unlocked: [...TOWER_IDS], heroes: setup.players.map((p, i) => this.mkHero(p, i)),
      enemies: [], towers: [], projectiles: [], pickups: [], soldiers: [], zones: [], mechs: def.mechs.map((m) => ({ id: m.id, cd: 0, cdMax: m.cd, warnT: 0, activeT: 0, uses: 0 })),
      draft: null, waveLeft: 0, waveSize: 0, bossId: 0, nextWave: [], speed: 1, stars: 0, score: 0, stats: { kills: 0, leaked: 0, built: 0, time: 0, byType: {}, perfect: 0, lampDmg: 0, bosses: 0, elites: 0, sold: 0, early: 0, mechs: 0, downs: 0, spent: 0 },
    };
  }
  private mkHero(p: PlayerSetup, i: number): Hero {
    const x = this.def.spawn.x + (i % 2) * 1.6 - 0.8, z = this.def.spawn.z + Math.floor(i / 2) * 1.6;
    return { id: i, playerId: p.playerId, name: p.name, hero: p.hero, color: p.color, x, z, px: x, pz: z, dir: 0, pdir: 0, aim: 0, moving: 0, hp: 100, maxHp: 100, shield: 0, state: 'alive', downT: 0, reviveP: 0,
      shotT: -9, shotPeriod: 0.7, targetId: 0, range: 11, dashT: 0, dashCd: 0, dashCdMax: 2.5, qCd: 0, qCdMax: 10, rCharge: 0, flags: 0, charms: [], nearPlot: -1, nearMech: -1, pourP: 0, kills: 0, damage: 0, coins: 0, revives: 0, built: 0, speed: 6, dashDir: 0, dashV: 0, stillT: 0, rerolls: 0 };
  }
  addPlayer(p: PlayerSetup): number { const i = this.state.heroes.length; this.state.heroes.push(this.mkHero(p, i)); this.state.ready.push(false); return i; }
  removePlayer(slot: number): void { const h = this.state.heroes[slot]; if (h) h.state = 'gone'; }

  step(inputs: (MoveInput | undefined)[], cmds: SlotCommand[]): SimEvent[] {
    const s = this.state; this.ev = [];
    if (s.speed === 0) return this.ev;
    s.tick++; s.time += TICK;
    s.day = (s.time / 240) % 1;
    for (const { slot, cmd } of cmds) this.command(slot, cmd);
    for (const h of s.heroes) {
      h.px = h.x; h.pz = h.z; h.pdir = h.dir;
      const i = inputs[h.id]; const m = i ? Math.min(1, Math.hypot(i.mx, i.mz)) : 0; h.moving = m;
      if (i && m > 0.01) {
        const nx = h.x + i.mx * 6 * TICK, nz = h.z + i.mz * 6 * TICK;
        if (!this.def.blocked?.(nx, nz)) { h.x = nx; h.z = nz; }
        h.dir = Math.atan2(i.mx, i.mz);
      }
      let best: Enemy | null = null, bd = h.range;
      for (const e of s.enemies) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd) { bd = d; best = e; } }
      h.targetId = best?.id ?? 0;
      if (best) { h.aim = Math.atan2(best.x - h.x, best.z - h.z); if (s.time - h.shotT > h.shotPeriod) { h.shotT = s.time; const y = this.def.height(h.x, h.z) + 1.1; const v = 26, d = Math.max(0.1, bd); s.projectiles.push({ id: this.nextId++, kind: 'arrow', x: h.x, y, z: h.z, px: h.x, py: y, pz: h.z, vx: (best.x - h.x) / d * v, vy: 1.5, vz: (best.z - h.z) / d * v, owner: h.id, crit: false }); this.ev.push({ e: 'shot', owner: h.id, kind: 'arrow', x: h.x, y, z: h.z, dir: h.aim }); } }
    }
    this.spawnT -= TICK;
    if (this.spawnT <= 0 && s.enemies.length < 80) { this.spawnT = 0.7; this.spawn(); }
    for (const e of s.enemies) {
      e.px = e.x; e.pz = e.z; e.pdir = e.dir; e.s += e.speed * TICK; e.walk += e.speed * TICK;
      const p = (e.alt > 0 ? this.airPaths : this.paths)[e.path]; const q = p.at(e.s, e.lane); e.x = q.x; e.z = q.z; e.dir = Math.atan2(q.tx, q.tz);
      if (e.s >= p.length - 0.5) { e.hp = 0; s.lampHp = Math.max(1, s.lampHp - 1); s.lampHitT = s.time; this.ev.push({ e: 'lamp', dmg: 1, x: e.x, z: e.z }); }
    }
    for (const p of s.projectiles) {
      p.px = p.x; p.py = p.y; p.pz = p.z; p.x += p.vx * TICK; p.y += p.vy * TICK; p.z += p.vz * TICK; p.vy -= 6 * TICK;
      for (const e of s.enemies) if (e.hp > 0 && Math.hypot(e.x - p.x, e.z - p.z) < 0.8) { e.hp -= 12; e.hitT = s.time; p.vx = NaN; this.ev.push({ e: 'hit', id: e.id, x: p.x, y: p.y, z: p.z, dmg: 12, crit: false, src: 'arrow' }); if (e.hp <= 0) { this.ev.push({ e: 'die', id: e.id, type: e.type, x: e.x, y: this.def.height(e.x, e.z) + e.alt, z: e.z, dir: e.dir, scale: e.scale, by: p.owner }); s.pickups.push({ id: this.nextId++, kind: 'coin', x: e.x, z: e.z, px: e.x, pz: e.z, value: 1, bornT: s.time, to: -1 }); this.ev.push({ e: 'coin', x: e.x, z: e.z, value: 1 }); } break; }
      if (p.y < this.def.height(p.x, p.z) - 0.2) p.vx = NaN;
    }
    s.projectiles = s.projectiles.filter((p) => !Number.isNaN(p.vx)); s.enemies = s.enemies.filter((e) => e.hp > 0);
    for (const c of s.pickups) { c.px = c.x; c.pz = c.z; for (const h of s.heroes) { const d = Math.hypot(c.x - h.x, c.z - h.z); if (d < 3) { c.to = h.id; c.x += (h.x - c.x) * 0.25; c.z += (h.z - c.z) * 0.25; if (d < 0.6) { c.value = -c.value; s.gold += 1; this.ev.push({ e: 'pickup', kind: c.kind, x: c.x, z: c.z, value: 1, by: h.id }); } } } }
    s.pickups = s.pickups.filter((c) => c.value > 0);
    return this.ev;
  }
  private spawn(): void {
    const s = this.state; const type = ENEMY_IDS[s.tick % ENEMY_IDS.length]; const fly = type === 'moth' || type === 'hornet' || type === 'hawkmoth';
    const path = this.rng.int(0, (fly ? this.airPaths : this.paths).length - 1); const p = (fly ? this.airPaths : this.paths)[path];
    const lane = this.rng.range(-0.4, 0.4) * p.width; const q = p.at(0, lane);
    const e: Enemy = { id: this.nextId++, type, x: q.x, z: q.z, px: q.x, pz: q.z, dir: Math.atan2(q.tx, q.tz), pdir: Math.atan2(q.tx, q.tz), alt: fly ? 2.4 : 0, hp: 40, maxHp: 40, shield: 0, maxShield: 0, path, s: 0, lane, speed: this.rng.range(1.5, 2.6), walk: 0, flags: 0, scale: 1, hitT: -9, bornT: s.time, act: '', actT: 0, actD: 0 };
    s.enemies.push(e); this.ev.push({ e: 'spawn', id: e.id, type, x: e.x, z: e.z });
  }
  private command(slot: number, c: Command): void {
    const s = this.state;
    if (c.t === 'build' && !s.towers.some((t) => t.plot === c.plot)) { const p = this.def.plots[c.plot]; if (!p) return; s.towers.push({ id: this.nextId++, plot: c.plot, type: c.tower, level: 1, branch: '', x: p.x, z: p.z, hp: 100, maxHp: 100, aim: 0, pitch: 0, targetId: 0, shotT: -9, period: 1, ramp: 0, disabledT: 0, boost: 1, range: 10, builtT: s.time, invested: 50, kills: 0, damage: 0, beams: [] }); this.ev.push({ e: 'build', plot: c.plot, tower: c.tower, by: slot }); }
    if (c.t === 'upgrade') { const t = s.towers.find((q) => q.plot === c.plot); if (t && t.level < 4) { t.level++; if (t.level === 4) t.branch = c.branch || 'a'; t.builtT = s.time; this.ev.push({ e: 'upgrade', plot: c.plot, tower: t.type, level: t.level, branch: t.branch, by: slot }); } }
    if (c.t === 'cheat' && c.what === 'day') { s.time = (c.v ?? 0) * 240; }
  }
}
void EF;
