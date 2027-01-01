/** A made-up night with some of everything in it, for whoever draws, sounds or lays out: `/?swarm=meadow&fake&foes=400`. No rules: the crowd walks in circles, shots fly out and begin again. Owned by the lead; add what you need to see. */
import { Rng } from '@/core/rng';
import type { StageDef } from './stages/types';
import { PESTS } from './content/pests';
import { newSwarmState } from './sim';
import { FF, TICK, WEAPON_IDS, type Area, type AreaKind, type DropKind, type EnemyId, type Foe, type HelperKind, type ShotKind, type SwarmCommand, type SwarmEvent, type SwarmSession, type SwarmSetup, type SwarmState } from './types';

export const FAKE = {
  foes: ['silverfish', 'beetle', 'dustbunny', 'dustling', 'moth', 'pillbug', 'ant', 'earwig', 'larva', 'woodworm', 'weevil', 'mold', 'hornet', 'stag', 'spiderling'] as EnemyId[], bosses: ['spider', 'centipede', 'mouse', 'hawkmoth'] as EnemyId[],
  shots: ['arrow', 'splitarrow', 'wave', 'ink', 'matches', 'needle', 'ball', 'shell', 'bead', 'pin', 'top', 'scissors', 'marble', 'plane', 'crane', 'button', 'note', 'iron', 'soldierball', 'spit', 'web', 'sting', 'spore'] as ShotKind[],
  areas: ['fire', 'smoke', 'mothball', 'frost', 'blizzard', 'lantern', 'lighthouse', 'lens', 'sunmirror', 'blot', 'seam', 'thread', 'notes', 'pinsring', 'glue', 'light', 'web', 'spores', 'dust', 'lava', 'ice'] as AreaKind[],
  drops: ['glim1', 'glim2', 'glim3', 'coin', 'purse', 'chest', 'goldchest', 'jam', 'magnet', 'firework', 'bell', 'sugar', 'mushroom', 'cloak', 'lens2x', 'ward'] as DropKind[], helpers: ['tin', 'nutcracker', 'drummer', 'guard', 'stag', 'magpie'] as HelperKind[],
};
const FLIES = new Set<EnemyId>((Object.keys(PESTS) as EnemyId[]).filter((id) => PESTS[id].alt > 0));
/** `only` narrows it down: 'crowd', 'shots', 'areas', 'drops', or the name of one kind, e.g. 'lighthouse' */
export class FakeSwarmSession implements SwarmSession {
  readonly state: SwarmState; readonly slot = 0; readonly isHost = true; alpha = 1; paused = false; private acc = 0; private m = { mx: 0, mz: 0 }; private ev: SwarmEvent[] = []; private rng: Rng; private id = 1000; private orbit = new Map<number, { r: number; a: number; w: number }>();
  constructor(setup: SwarmSetup, readonly stage: StageDef, foes = 200, only = '') {
    this.rng = new Rng(setup.seed); const s = this.state = newSwarmState(setup, stage), r = this.rng, on = (group: string, k: string): boolean => !only || only === group || only === k, c = stage.spawn; s.time = 300; s.day = 0.35; s.level = 14; s.xp = 40; s.xpNext = 100; s.kills = 1234;
    const h = s.heroes[0]; h.gold = 215; h.ult = 0.7; h.hp = 72; WEAPON_IDS.slice(0, 6).forEach((id, i) => h.weapons.push({ id, level: 8 - i, evolved: i === 0, cd: 0, cdMax: 1, damage: 9000 >> i, kills: 100, a: 0, b: 0 })); h.passives.push({ id: 'whetstone', level: 3 }, { id: 'spool', level: 2 }, { id: 'candle', level: 5 });
    const foe = (type: EnemyId, i: number, rad: number, a: number, scale = 1, flags = 0): void => { const id = this.id++; this.orbit.set(id, { r: rad, a, w: (i % 2 ? 1 : -1) * r.range(0.6, 1.6) / rad }); s.foes.push({ id, type, x: c.x, z: c.z, px: c.x, pz: c.z, dir: 0, pdir: 0, alt: FLIES.has(type) ? r.range(1.2, 1.9) : 0, hp: 5, maxHp: 10, scale, flags, hitT: -9, bornT: s.time - 9, walk: r.range(0, 9), speed: 2, act: '', actT: 0, actD: 0 }); };
    if (on('crowd', '')) { for (let i = 0; i < foes; i++) foe(FAKE.foes[i % 23 % FAKE.foes.length], i, 5 + 19 * Math.sqrt(r.next()), r.range(0, 6.283), i % 41 === 40 ? 1.7 : 1, i % 41 === 40 ? FF.ELITE : i % 17 === 3 ? FF.FROZEN : i % 19 === 4 ? FF.BURNING : i % 29 === 5 ? FF.INKED : i % 31 === 6 ? FF.POISONED : i % 23 % 15 === 8 && i % 2 ? FF.SHIELDED /* a larva in its jumper */ : 0); if (foes > 30) { foe(FAKE.bosses[setup.seed % 4], 0, 12, 1, 1.4, FF.BOSS); s.bosses.push(s.foes[s.foes.length - 1].id); } }
    else FAKE.foes.concat(FAKE.bosses).forEach((k, i) => k === only && foe(k, i, 6, 0));
    const grid = (i: number, n: number, z: number): { x: number; z: number } => ({ x: c.x + (i % n - (n - 1) / 2) * 2.4, z: c.z + z + Math.floor(i / n) * 2.4 });
    FAKE.drops.filter((k) => on('drops', k)).forEach((kind, i) => { const p = grid(i, 8, 4); s.drops.push({ id: this.id++, kind, x: p.x, z: p.z, px: p.x, pz: p.z, value: 1, bornT: s.time - 5, to: -1 }); }); if (on('drops', '')) for (let i = 0; i < 150; i++) { const a = r.range(0, 6.283), d = r.range(3, 20), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; s.drops.push({ id: this.id++, kind: i % 9 ? 'glim1' : 'glim2', x, z, px: x, pz: z, value: 1, bornT: s.time - 5, to: -1 }); }
    FAKE.areas.filter((k) => (only === 'areas' ? true : k === only || (!only && ['fire', 'pinsring', 'lantern', 'thread'].includes(k)))).forEach((kind, i, l) => { const p = l.length === 1 || kind === 'pinsring' || kind === 'lantern' ? { x: c.x, z: c.z } : { x: c.x + (i % 7 - 3) * 5.5, z: c.z - 8 + Math.floor(i / 7) * 6 }; s.areas.push({ id: this.id++, kind, owner: 0, to: kind === 'pinsring' || kind === 'lantern' ? 0 : -1, x: p.x, z: p.z, px: p.x, pz: p.z, r: ['lighthouse', 'lens', 'thread', 'seam', 'sunmirror'].includes(kind) ? 0.7 : 2.4, dir: 0.6, pdir: 0.6, len: 8, v: 6, bornT: s.time, dur: 6, evolved: false }); });
    FAKE.helpers.filter((k) => on('helpers', k)).forEach((kind, i) => { const x = c.x - 5 + i * 2, z = c.z - 3; s.helpers.push({ id: this.id++, kind, owner: 0, x, z, px: x, pz: z, dir: 0, pdir: 0, moving: i % 2, shotT: -9, bornT: s.time - 5, ttl: 99 }); });
    if (on('crates', '')) stage.crates.spots.slice(0, 20).forEach(([x, z], i) => s.crates.push({ id: i, kind: stage.crates.kind, x, z, hp: 1, hitT: -9 })); this.shots = FAKE.shots.filter((k) => on('shots', k)); this.move(0);
  }
  private shots: ShotKind[];
  private move(dt: number): void {
    const s = this.state, h = s.heroes[0], c = this.stage.spawn; s.tick++; s.time += dt; h.px = h.x; h.pz = h.z; h.pdir = h.dir; h.x += this.m.mx * 6 * dt; h.z += this.m.mz * 6 * dt; h.moving = Math.hypot(this.m.mx, this.m.mz); if (h.moving > 0.1) h.dir = Math.atan2(this.m.mx, this.m.mz);
    for (const f of s.foes) { const o = this.orbit.get(f.id)!; o.a += o.w * dt; f.px = f.x; f.pz = f.z; f.pdir = f.dir; f.x = c.x + Math.sin(o.a) * o.r; f.z = c.z + Math.cos(o.a) * o.r; f.dir = o.a + (o.w > 0 ? 1.571 : -1.571); f.walk += Math.abs(o.w) * o.r * dt; if (dt && this.rng.chance(0.004)) { f.hitT = s.time; this.ev.push({ e: 'hit', id: f.id, x: f.x, z: f.z, dmg: this.rng.int(4, 60), crit: this.rng.chance(0.15), src: 'longbow', n: 1 }); } }
    if (this.shots.length && s.tick % 3 === 0) { const kind = this.shots[(s.tick / 3) % this.shots.length], a = this.shots.length === 1 ? s.tick * 0.1 : (s.tick / 3) % this.shots.length / this.shots.length * 6.283; s.shots.push({ id: this.id++, kind, owner: 0, x: h.x, z: h.z, px: h.x, pz: h.z, h: 0.9, ph: 0.9, dir: a, speed: 9, r: 0.4, bornT: s.time, life: 1.6, evolved: false, crit: false }); }
    for (const q of s.shots) { q.px = q.x; q.pz = q.z; q.x += Math.sin(q.dir) * q.speed * dt; q.z += Math.cos(q.dir) * q.speed * dt; } s.shots = s.shots.filter((q) => s.time - q.bornT < q.life);
    for (const a of s.areas) { a.px = a.x; a.pz = a.z; a.pdir = a.dir; if (a.to >= 0) { a.x = h.x; a.z = h.z; } if (a.kind === 'pinsring' || a.kind === 'lighthouse' || a.kind === 'lens') a.dir += dt * 1.6; if (a.kind === 'notes') a.r = 1 + ((s.time - a.bornT) % a.dur) * 1.5; if (s.time - a.bornT > a.dur) a.bornT = s.time; }
  }
  setInput(m: { mx: number; mz: number }): void { this.m = { ...m }; } send(c: SwarmCommand): void { if (c.t === 'cheat' && c.what === 'event') this.ev.push(JSON.parse(c.id!) as SwarmEvent); }
  update(dt: number): void { if (this.paused) return; this.acc += Math.min(dt, 0.25); while (this.acc >= TICK) { this.acc -= TICK; this.move(TICK); } this.alpha = this.acc / TICK; }
  drain(): SwarmEvent[] { const e = this.ev; this.ev = []; return e; } dispose(): void {}
}
export const fakeArea = (o: Partial<Area> & { kind: AreaKind }): Area => ({ id: 1, owner: 0, to: -1, x: 0, z: 0, px: 0, pz: 0, r: 2, dir: 0, pdir: 0, len: 0, v: 0, bornT: 0, dur: 5, evolved: false, ...o });
export const isFoe = (f: Foe | null): f is Foe => !!f;
