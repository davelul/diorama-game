/** The rules of a night (docs/SWARM.md). STAND-IN by the lead so that everything can be started: a crowd that walks at you and arrows that fly. `core` replaces the inside; the outside stays. */
import { Rng } from '@/core/rng';
import type { StageDef } from '../stages/types';
import { TICK, type HeroStats, type MoveInput, type SwarmCommand, type SwarmEvent, type SwarmHero, type SwarmPlayer, type SwarmSetup, type SwarmState } from '../types';

export interface SlotCommand { slot: number; c: SwarmCommand }
export const plainStats = (): HeroStats => ({ might: 1, haste: 1, area: 1, reach: 1, lasting: 1, speed: 1, luck: 1, greed: 1, growth: 1, magnet: 2.2, curse: 1, amount: 0, armour: 0, regen: 0, crit: 0.05, critMul: 2, revives: 0 });
export function newSwarmHero(id: number, p: SwarmPlayer, x: number, z: number): SwarmHero {
  return { id, playerId: p.playerId, name: p.name, hero: p.hero, color: p.color, x, z, px: x, pz: z, dir: 0, pdir: 0, aim: 0, moving: 0, state: 'alive', hp: 100, maxHp: 100, shield: 0, hurtT: -9, reviveP: 0, downT: 0, lives: 0,
    dashT: 0, dashCd: 0, dashCdMax: 2.2, dashDir: 0, dashV: 0, speed: 6, stillT: 0, ult: 0, ultT: 0, shotT: -9, shotPeriod: 1, combo: 0, weapons: [], passives: [], relics: [], buffs: [], stats: plainStats(), flags: 0, kills: 0, damage: 0, taken: 0, healed: 0, gold: 0, revived: 0, rerolls: 0, banishes: 0, skips: 0, near: -1 };
}
export function newSwarmState(setup: SwarmSetup, stage: StageDef): SwarmState {
  return { tick: 0, time: 0, stage: setup.stage, night: setup.night, mode: setup.mode, seed: setup.seed, vows: setup.vows, phase: 'play', dawn: 900, day: 0, level: 1, xp: 0, xpNext: 5, speed: 1,
    heroes: setup.players.map((p, i) => newSwarmHero(i, p, stage.spawn.x + (i % 2 ? 1.6 : -1.6) * (setup.players.length > 1 ? 1 : 0), stage.spawn.z + (i > 1 ? 2 : 0))),
    foes: [], shots: [], areas: [], helpers: [], drops: [], crates: [], shrines: stage.shrines.map((s, i) => ({ id: i, kind: s.kind, x: s.x, z: s.z, r: 3.4, state: 'idle', p: 0, t: 0, by: -1 })),
    draft: null, chest: null, shop: null, event: '', eventT: 0, bosses: [], kills: 0, score: 0, stats: { time: 0, kills: 0, byType: {}, elites: 0, bosses: 0, gold: 0, chests: 0, crates: 0, shrines: 0, evolved: [], level: 1, downs: 0, revives: 0, events: 0, maxCombo: 0 } };
}
export class SwarmSim {
  readonly state: SwarmState; private readonly rng: Rng; private id = 1; private cd = 0;
  constructor(readonly setup: SwarmSetup, readonly stage: StageDef) { this.rng = new Rng(setup.seed); this.state = newSwarmState(setup, stage); for (const h of this.state.heroes) h.weapons.push({ id: 'longbow', level: 1, evolved: false, cd: 0, cdMax: 0.6, damage: 0, kills: 0, a: 0, b: 0 }); }
  /** one step of 1/30 s: `input[slot]` is where each figure wants to go (length <= 1) */
  step(input: readonly MoveInput[], commands: readonly SlotCommand[]): SwarmEvent[] {
    void commands; const s = this.state, ev: SwarmEvent[] = [], b = this.stage.land.bounds, lim = b.type === 'rect' ? Math.min(b.hx, b.hz) : b.r; s.tick++; s.time += TICK; s.day = Math.min(1, s.time / s.dawn);
    for (const h of s.heroes) { const m = input[h.id] ?? { mx: 0, mz: 0 }; h.px = h.x; h.pz = h.z; h.pdir = h.dir; h.x = Math.max(-lim, Math.min(lim, h.x + m.mx * h.speed * TICK)); h.z = Math.max(-lim, Math.min(lim, h.z + m.mz * h.speed * TICK)); h.moving = Math.hypot(m.mx, m.mz); if (h.moving > 0.1) h.dir = Math.atan2(m.mx, m.mz); }
    if (s.foes.length < 120 && s.tick % 6 === 0) { const h = this.rng.pick(s.heroes), a = this.rng.range(0, 6.283), r = 26, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; s.foes.push({ id: this.id++, type: this.rng.pick(['beetle', 'ant', 'dustbunny', 'moth'] as const), x, z, px: x, pz: z, dir: a, pdir: a, alt: 0, hp: 10, maxHp: 10, scale: 1, flags: 0, hitT: -9, bornT: s.time, walk: 0, speed: 2.4, act: '', actT: 0, actD: 0 }); }
    for (const f of s.foes) { const h = near(s.heroes, f.x, f.z)!; const dx = h.x - f.x, dz = h.z - f.z, l = Math.hypot(dx, dz) || 1; f.px = f.x; f.pz = f.z; f.pdir = f.dir; f.dir = Math.atan2(dx, dz); if (l > 0.9) { f.x += dx / l * f.speed * TICK; f.z += dz / l * f.speed * TICK; f.walk += f.speed * TICK; } }
    if ((this.cd -= TICK) <= 0) for (const h of s.heroes) { const f = near(s.foes, h.x, h.z); if (!f || Math.hypot(f.x - h.x, f.z - h.z) > 14) continue; this.cd = 0.5; h.aim = Math.atan2(f.x - h.x, f.z - h.z); h.shotT = s.time; ev.push({ e: 'fire', by: h.id, weapon: 'longbow', evolved: false, x: h.x, z: h.z, dir: h.aim, r: 0, arc: 0, step: 0 }); s.shots.push({ id: this.id++, kind: 'arrow', owner: h.id, x: h.x, z: h.z, px: h.x, pz: h.z, h: 1, ph: 1, dir: h.aim, speed: 22, r: 0.3, bornT: s.time, life: 0.9, evolved: false, crit: false }); }
    for (const q of s.shots) { q.px = q.x; q.pz = q.z; q.x += Math.sin(q.dir) * q.speed * TICK; q.z += Math.cos(q.dir) * q.speed * TICK; const f = near(s.foes, q.x, q.z); if (f && Math.hypot(f.x - q.x, f.z - q.z) < 0.9) { q.life = 0; f.hp = 0; ev.push({ e: 'hit', id: f.id, x: f.x, z: f.z, dmg: 10, crit: false, src: 'longbow', n: 1 }, { e: 'die', id: f.id, type: f.type, x: f.x, z: f.z, dir: f.dir, scale: f.scale, flags: f.flags, by: q.owner, src: 'longbow' }); s.kills++; } }
    s.shots = s.shots.filter((q) => s.time - q.bornT < q.life); s.foes = s.foes.filter((f) => f.hp > 0); return ev;
  }
}
function near<T extends { x: number; z: number }>(l: readonly T[], x: number, z: number): T | null { let b: T | null = null, d = 1e9; for (const t of l) { const q = (t.x - x) ** 2 + (t.z - z) ** 2; if (q < d) { d = q; b = t; } } return b; }

