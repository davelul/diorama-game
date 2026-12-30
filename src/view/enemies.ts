/** Pests: turns GameState.enemies into posed specimens. Sculpts live in ./pests/models, shading in ./pests/shader. */
import { clamp, clamp01, damp, lerp, lerpAngle, wrapAngle } from '@/core/math';
import { Path } from '@/sim/path';
import { EF, TICK, type Enemy, type EnemyId, type SimEvent } from '@/sim/types';
import { Crowd } from './pests/crowd';
import { Overlay } from './pests/overlay';
import { pestModel } from './pests';
import { Rig } from './pests/rig';
import { pestScale } from './pests/size';
import { PestView, type PoseEnv } from './pests/types';
import type { ViewCtx, ViewSystem } from './types';

const BOSS = new Set<EnemyId>(['spider', 'centipede', 'mouse', 'hawkmoth']);
const KIN: Partial<Record<EnemyId, EnemyId[]>> = { dustbunny: ['dustling'], spider: ['spiderling'] };
const seedOf = (id: number): number => { let n = Math.imul(id ^ 0x5bd1e995, 0x27d4eb2d); n = Math.imul(n ^ (n >>> 15), 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

export interface EnemiesView extends ViewSystem { /** for tests: posed bone texels this frame and the eased state per id */ debug: { readonly data: Float32Array; readonly used: number; view(id: number): PestView | undefined } }
export function createEnemies(ctx: ViewCtx): EnemiesView {
  const crowd = new Crowd(new Rig()), contact = new Overlay('contact'), bars = new Overlay('bar'); const scene = ctx.engine.scene;
  scene.add(crowd.group, contact.mesh, bars.mesh); crowd.fine = (t) => pestModel(t, 'fine');
  // sculpt what this diorama will need up front, anything else on first sight
  const R = ctx.def.roster, want = new Set<EnemyId>([...R.intro.map((i) => i.enemy), R.miniboss.enemy, R.boss.enemy]); for (const t of [...want]) for (const k of KIN[t] ?? []) want.add(k);
  for (const t of want) crowd.ensure(pestModel(t));

  const views = new Map<number, PestView>(), pool: PestView[] = []; let frame = 0, last = ctx.now;
  const roads = (ctx.def.paths ?? []).map((p, i) => new Path(p.pts, p.width, i));
  const env: PoseEnv = { ground: ctx.y, time: 0 };
  const make = (id: number, type: EnemyId): PestView => { const v = pool.pop() ?? new PestView(); Object.assign(v, FRESH); v.id = id; v.type = type; v.model = pestModel(type); v.seed = seedOf(id); v.mem = null; v.fresh = true; v.clock = v.seed * 40; views.set(id, v); return v; };

  function sync(v: PestView, e: Enemy, c: ViewCtx, dt: number): void {
    const a = c.alpha, f = e.flags, m = v.model, k = v.fresh ? 1e3 : 1; const x = e.px + (e.x - e.px) * a, z = e.pz + (e.z - e.pz) * a;
    v.age = Math.max(0, c.now - e.bornT); v.scale = e.scale * pestScale(e.type); v.hp = e.hp / Math.max(1, e.maxHp);
    v.speed = e.speed; const moved = Math.hypot(e.x - e.px, e.z - e.pz) / TICK; v.run = damp(v.run, clamp01(moved / 1.2), 9 * k, dt); v.walk = e.walk - e.speed * TICK * (1 - a);
    v.s = e.s - e.speed * TICK * (1 - a); v.lane = e.lane; v.road = roads[e.path] ?? null;
    const yaw = lerpAngle(e.pdir, e.dir, a); const ny = v.fresh ? yaw : lerpAngle(v.yaw, yaw, 1 - Math.exp(-14 * dt)); v.turn = dt > 1e-4 ? damp(v.turn, clamp(wrapAngle(ny - v.yaw) / dt, -6, 6), 8, dt) : v.turn; v.yaw = ny;
    const bend = (t: number, r = 9): number => 1 - Math.exp(-(t > 0.5 ? r * 1.6 : r) * k * dt); const on = (bit: number): number => (f & bit ? 1 : 0);
    v.frost += (on(EF.FROZEN) - v.frost) * bend(on(EF.FROZEN), 9); v.slow += (on(EF.SLOWED) - v.slow) * bend(1); v.burn += (on(EF.BURNING) - v.burn) * bend(1, 5); v.poison += (on(EF.POISONED) - v.poison) * bend(1, 5);
    v.sleep += (on(EF.ASLEEP) - v.sleep) * bend(1, 4); v.stun += (on(EF.STUNNED) - v.stun) * bend(1); v.shield = e.maxShield > 0 && v.type !== 'larva' ? damp(v.shield, clamp01(e.shield / e.maxShield) > 0 ? 0.35 + 0.65 * clamp01(e.shield / e.maxShield) : 0, 8 * k, dt) : v.type === 'larva' ? clamp01(e.shield / Math.max(1, e.maxShield)) : on(EF.SHIELDED);
    v.elite = on(EF.ELITE); v.stitch += (on(EF.STITCHED) - v.stitch) * bend(1); v.brittle += (on(EF.BRITTLE) - v.brittle) * bend(1); v.confuse += (on(EF.CONFUSED) - v.confuse) * bend(1); v.attack += (on(EF.ATTACKING) - v.attack) * bend(1, 12);
    v.curl += (on(EF.ROLLING) - v.curl) * bend(1, 8); v.burrow += (on(EF.BURROWED) - v.burrow) * bend(1, 5); v.heal += (on(EF.HEALING) - v.heal) * bend(1, 6);
    v.frost *= 1; if (v.slow > 0.01 && v.frost < 0.35) v.frost = Math.max(v.frost, 0); // slowed gets a light rime below
    const act = e.act ?? ''; if (act) { v.act = act; v.actP = clamp01((c.now - e.actT) / Math.max(0.05, e.actD)); v.actW = damp(v.actW, 1, 14 * k, dt); } else { v.actP = 1; v.actW = damp(v.actW, 0, 7 * k, dt); if (v.actW < 0.01) v.act = ''; }
    const ha = c.now - e.hitT; v.hit = ha >= 0 && ha < 0.16 ? (1 - ha / 0.16) ** 1.5 : 0;
    const rate = (1 - on(EF.FROZEN)) * (1 - 0.6 * v.sleep) * (1 - 0.4 * v.slow); v.dt = dt * rate; v.clock += v.dt;
    // ground contact and slope
    const s = Math.sin(v.yaw), q = Math.cos(v.yaw), h = m.half * v.scale, w = h * 0.7; const yF = c.y(x + s * h, z + q * h), yB = c.y(x - s * h, z - q * h);
    if (m.flying || e.alt > 0.05) { const g = (yF + yB) * 0.5; v.alt = v.fresh ? e.alt : damp(v.alt, e.alt, 5, dt); v.y = v.fresh ? g + v.alt : damp(v.y, g + v.alt, 7, dt); v.pitch = damp(v.pitch, 0, 5, dt); v.roll = damp(v.roll, clamp(-v.turn * 0.22, -0.6, 0.6), 5, dt); }
    else { const yL = c.y(x + q * w, z - s * w), yR = c.y(x - q * w, z + s * w); const g = (yF + yB + yL + yR) * 0.25, cy = c.y(x, z); v.alt = 0; v.y = Math.max(g, lerp(g, cy, 0.6)); v.pitch = damp(v.pitch, -Math.atan2(yF - yB, 2 * h), 12 * k, dt); v.roll = damp(v.roll, Math.atan2(yL - yR, 2 * w), 12 * k, dt); }
    v.x = x; v.z = z; sway(v, dt); v.fresh = false;
  }
  /** hair and feelers lag behind the body */
  function sway(v: PestView, dt: number): void {
    if (v.fresh || dt < 1e-4) { v.lx = v.x; v.ly = v.y; v.lz = v.z; return; }
    const ux = (v.x - v.lx) / dt, uy = (v.y - v.ly) / dt, uz = (v.z - v.lz) / dt; v.lx = v.x; v.ly = v.y; v.lz = v.z;
    const T = 0.10; v.vx += (-(v.swX + clamp(ux * T, -1.2, 1.2)) * 90 - v.vx * 9) * dt; v.vy += (-(v.swY + clamp(uy * T, -1, 1)) * 90 - v.vy * 9) * dt; v.vz += (-(v.swZ + clamp(uz * T, -1.2, 1.2)) * 90 - v.vz * 9) * dt;
    v.swX = clamp(v.swX + v.vx * dt, -1.5, 1.5); v.swY = clamp(v.swY + v.vy * dt, -1.5, 1.5); v.swZ = clamp(v.swZ + v.vz * dt, -1.5, 1.5);
  }
  function dying(v: PestView, c: ViewCtx, dt: number): boolean {
    const m = v.model, D = m.dieDur, t0 = v.death; v.death += dt; v.dt = dt; v.clock += dt; v.hit = Math.max(0, 1 - v.death / 0.22) * 0.9; v.frost = damp(v.frost, 0, 3, dt); v.burn = damp(v.burn, 0, 1, dt); v.run = damp(v.run, 0, 10, dt); v.attack = 0; v.actW = damp(v.actW, 0, 10, dt); v.sleep = damp(v.sleep, 0, 8, dt); v.stun = 0; v.curl = damp(v.curl, v.type === 'pillbug' ? 1 : 0, 9, dt);
    if (m.flying) { const T = 0.55, k = clamp01(v.death / T); const g = c.y(v.x, v.z); v.y = g + v.alt * (1 - k * k) + 0.12; if (t0 < T && v.death >= T) { c.vfx.burst({ x: v.x, y: g + 0.1, z: v.z, count: 6, color: m.dust, kind: 'dust', speed: 1.6, size: 0.4, life: 0.6 }); } }
    const s = v.scale, cut = D * 0.60; v.dissolve = clamp01((v.death - cut) / (D - cut)) ** 1.3;
    if (v.stage === 0) v.stage = 1; // the kill itself is dressed by vfx (recipes.death); here only the crumbling, timed to the mesh
    if (v.stage === 1 && v.death > cut) { v.stage = 2; const big = BOSS.has(v.type), r = m.half * s; const bl = m.blobs?.(v); for (let i = 0; i < (big ? 6 : 1); i++) { const o = big ? (i / 5 - 0.5) * 1.6 * r : 0, q = Math.floor((i / 5) * ((bl?.length ?? 4) / 4 - 1)) * 4, x = bl ? bl[q] : v.x + Math.sin(v.yaw) * o, z = bl ? bl[q + 2] : v.z + Math.cos(v.yaw) * o; c.vfx.burst({ x, y: v.y + 0.25 * s, z, count: big ? 14 : 5, color: m.dust, color2: m.dust2, kind: 'dust', speed: 1.4 + r * 0.5, up: 1.1, size: 0.35 + r * 0.18, life: 0.9, spread: r * 0.6 }); c.vfx.burst({ x, y: v.y + 0.3 * s, z, count: big ? 10 : 3, color: m.dust, color2: m.dust2, kind: 'lint', speed: 1.6, up: 2.2, size: 0.10, life: 1.3, gravity: 2.4, spread: r * 0.5 }); } }
    return v.death < D;
  }
  /** Reached the Lamp or removed without a kill: shrink quietly. */
  function leaving(v: PestView, dt: number): boolean { v.dt = dt; v.clock += dt; v.stage += dt; v.dissolve = clamp01(v.stage / 0.35); v.burn = Math.max(v.burn, v.dissolve); v.scale *= Math.exp(-2.5 * dt); return v.stage < 0.36; }

  return {
    update(c) {
      frame++; const dt = clamp(c.now - last, 0, 0.12); last = c.now; env.time = c.now; env.ground = c.y;
      const cam = c.engine.camera; crowd.eye.copy(cam.position); crowd.px = c.engine.renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
      crowd.mats.coverage.value = c.engine.quality.msaa > 0 ? 1 : 0;
      crowd.begin(); contact.begin(); bars.begin();
      for (const e of c.state.enemies) {
        let v = views.get(e.id); if (!v || v.type !== e.type) v = make(e.id, e.type); if (v.death >= 0) continue; v.stage = 0; v.dissolve = 0;
        sync(v, e, c, dt); v.seen = frame; if (v.slow > 0.02) v.frost = Math.max(v.frost, 0.44 * v.slow);
        crowd.add(v, env); shade(v);
        const full = e.hp >= e.maxHp && (e.maxShield <= 0 || e.shield >= e.maxShield); v.lag = damp(v.lag, v.hp, 4, dt); if (v.lag < v.hp) v.lag = v.hp;
        const top = v.y + (v.model.top + 0.16) * v.scale + (v.model.flying ? 0 : 0);
        if (!full && !BOSS.has(v.type) && v.burrow < 0.5) bars.add(v.x, top, v.z, clamp(v.model.half * 0.85, 0.34, 0.8) * Math.sqrt(v.scale), v.hp, v.lag, e.maxShield > 0 ? e.shield / e.maxShield : 0, 0.99);
        const gy = top + 0.34, gs = clamp(v.model.half * 0.55, 0.30, 0.8); if (v.sleep > 0.3) bars.add(v.x, gy + 0.1, v.z, gs * 1.25, 0, 0, 0, 1 + 0.99 * v.sleep); else if (v.stun > 0.3) bars.add(v.x, gy - 0.1, v.z, gs * 1.15, 0, 0, 0, 2 + 0.99 * v.stun); else if (v.confuse > 0.3) bars.add(v.x, gy, v.z, gs * 0.8, 0, 0, 0, 3 + 0.99 * v.confuse);
      }
      for (const [id, v] of views) if (v.seen !== frame) { const alive = v.death >= 0 ? dying(v, c, dt) : leaving(v, dt); if (alive) { crowd.add(v, env); shade(v); } else { views.delete(id); if (pool.length < 256) pool.push(v); } }
      crowd.end(); contact.end(c.now); bars.end(c.now);
    },
    onEvent(e: SimEvent, c) {
      if (e.e === 'die') { let v = views.get(e.id); if (!v) { v = make(e.id, e.type); v.x = e.x; v.z = e.z; v.yaw = e.dir; v.y = e.y; v.scale = e.scale * pestScale(e.type); v.age = 9; v.alt = Math.max(0, e.y - c.y(e.x, e.z)); } if (v.death < 0) { v.death = 0; v.stage = 0; v.dissolve = 0; v.deathDir = v.seed > 0.5 ? 1 : -1; v.age = Math.max(v.age, 9); } }
      else if (e.e === 'shieldbreak') { const v = views.get(e.id); if (v) v.hit = 1; }
    },
    debug: { get data() { return crowd.data; }, get used() { return crowd.used; }, view: (id) => views.get(id) },
    dispose() { crowd.dispose(); contact.dispose(); bars.dispose(); views.clear(); },
  };
  function shade(v: PestView): void {
    const m = v.model, s = v.scale; let a = 0.62 * (1 - v.dissolve) * (1 - v.burrow) * clamp01(v.age * 3), rx = m.foot[0] * 1.35 * s, rz = m.foot[1] * 1.3 * s, y = v.y; if (m.flying) { y = env.ground(v.x, v.z); const h = Math.max(0, v.y - y); a *= 0.55 / (1 + h * 0.18); rx *= 1 + h * 0.10; rz *= 1 + h * 0.10; }
    const bl = m.blobs?.(v); if (bl) { if (a > 0.02) for (let i = 0; i < bl.length; i += 8) contact.add(bl[i], bl[i + 1], bl[i + 2], bl[i + 3], rx, rz, 0, a * 0.8); return; }
    if (a > 0.02) contact.add(v.x, y, v.z, v.yaw, rx, rz, m.flying ? 0 : Math.tan(v.pitch), a);
  }
}
/** values every recycled view starts from */
const FRESH = (() => { const { id: _i, type: _t, model: _m, mem: _n, ...rest } = new PestView() as PestView & Record<string, unknown>; return rest; })();
