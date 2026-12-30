/** Pests: turns GameState.enemies into living creatures. Sculpts live in ./pests/models, shading in ./pests/shader, what is drawn around them in ./pests/overlay. */
import { clamp, clamp01, damp, lerp, lerpAngle, wrapAngle } from '@/core/math';
import { Path } from '@/sim/path';
import { EF, TICK, type Enemy, type EnemyId, type SimEvent } from '@/sim/types';
import { gateIndex, gateLift, gateShown } from './gates-emerge';
import { Crowd } from './pests/crowd';
import { ease, POP } from './pests/anim';
import { face } from './pests/faces';
import { Ground, Ice, Marks, MK } from './pests/overlay';
import { pestModel } from './pests';
import { Rig } from './pests/rig';
import { hex } from './pests/sculpt';
import { pestScale } from './pests/size';
import { PestView, type PoseEnv } from './pests/types';
import type { ViewCtx, ViewSystem } from './types';

const BOSS = new Set<EnemyId>(['spider', 'centipede', 'mouse', 'hawkmoth']);
const KIN: Partial<Record<EnemyId, EnemyId[]>> = { dustbunny: ['dustling'], spider: ['spiderling'], hawkmoth: ['moth'] };
/** share of health at which a boss changes: must follow sim/bosses.ts */
const PHASES: Partial<Record<EnemyId, number[]>> = { spider: [0.6, 0.28], centipede: [0.75, 0.5, 0.25], mouse: [0.62, 0.3], hawkmoth: [0.65, 0.32] };
/** a hit shows for one bright frame and a short stagger, then the pest is left in peace this long, so a beam does not make it flicker */
const CALM = 0.42, FLASH = 0.055, STAGGER = 0.30; /** when a whole flock is hit at once only so many light up, the rest just stagger: no flash the size of the road */ const BRIGHT = 4;
const seedOf = (id: number): number => { let n = Math.imul(id ^ 0x5bd1e995, 0x27d4eb2d); n = Math.imul(n ^ (n >>> 15), 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

// shared by all pests of one frame, so that nothing is allocated per pest: the flags looked at and the time step
let F = 0, KD = 0, lit = 0;
const on = (bit: number): number => (F & bit ? 1 : 0), to = (now: number, goal: number, r = 9): number => now + (goal - now) * (1 - Math.exp(-r * KD));

export interface EnemiesView extends ViewSystem { /** for tests: posed bone texels this frame and the eased state per id */ debug: { readonly data: Float32Array; readonly used: number; view(id: number): PestView | undefined } }
export function createEnemies(ctx: ViewCtx): EnemiesView {
  const crowd = new Crowd(new Rig()), ground = new Ground(), marks = new Marks(), ice = new Ice(), scene = ctx.engine.scene;
  scene.add(crowd.group, ground.mesh, marks.mesh, ice.mesh); crowd.fine = (t) => pestModel(t, 'fine');
  // sculpt what this diorama will need up front, anything else on first sight
  const R = ctx.def.roster, want = new Set<EnemyId>([...R.intro.map((i) => i.enemy), R.miniboss.enemy, R.boss.enemy]); for (const t of [...want]) for (const k of KIN[t] ?? []) want.add(k);
  for (const t of want) crowd.ensure(pestModel(t));

  const views = new Map<number, PestView>(), pool: PestView[] = []; let frame = 0, last = ctx.now;
  const roads = (ctx.def.paths ?? []).map((p, i) => new Path(p.pts, p.width, i));
  const env: PoseEnv = { ground: ctx.y, time: 0 };
  const make = (id: number, type: EnemyId): PestView => { const v = pool.pop() ?? new PestView(); Object.assign(v, FRESH); v.id = id; v.type = type; v.model = pestModel(type); v.seed = seedOf(id); v.mem = null; v.fresh = true; v.clock = v.seed * 40; v.deathDir = v.seed > 0.5 ? 1 : -1; views.set(id, v); return v; };

  function sync(v: PestView, e: Enemy, c: ViewCtx, dt: number): void {
    const a = c.alpha, f = e.flags, m = v.model, k = v.fresh ? 1e3 : 1, boss = BOSS.has(e.type), x = e.px + (e.x - e.px) * a, z = e.pz + (e.z - e.pz) * a; F = f; KD = k * dt;
    v.age = Math.max(0, c.now - e.bornT); v.scale = e.scale * pestScale(e.type); v.hp = e.hp / Math.max(1, e.maxHp);
    v.speed = e.speed; const moved = Math.hypot(e.x - e.px, e.z - e.pz) / TICK; v.run = damp(v.run, clamp01(moved / 1.2), 9 * k, dt); v.walk = e.walk - e.speed * TICK * (1 - a);
    v.s = e.s - e.speed * TICK * (1 - a); v.lane = e.lane; v.road = roads[e.path] ?? null; v.gate = gateIndex(!!m.flying, e.path, v.s, e.type === 'centipede' ? 10 : m.half * v.scale); if (v.gate) v.age = Math.max(v.age, 1); // through a gate nobody grows out of the ground
    const yaw = lerpAngle(e.pdir, e.dir, a), ny = v.fresh ? yaw : lerpAngle(v.yaw, yaw, 1 - Math.exp(-14 * dt)); v.turn = dt > 1e-4 ? damp(v.turn, clamp(wrapAngle(ny - v.yaw) / dt, -6, 6), 8, dt) : v.turn; v.yaw = ny;
    v.frozen = to(v.frozen, on(EF.FROZEN), f & EF.FROZEN ? 22 : 10); v.slow = to(v.slow, on(EF.SLOWED)); v.frost = Math.max(v.frozen, (m.flying ? 0.08 : 0.24) * v.slow); v.burn = to(v.burn, on(EF.BURNING), 7); v.poison = to(v.poison, on(EF.POISONED), 6); v.sleep = to(v.sleep, on(EF.ASLEEP), 5); v.stun = to(v.stun, on(EF.STUNNED)); v.dazzle = to(v.dazzle, on(EF.DAZZLED), 5); v.hurry = to(v.hurry, on(EF.HURRY), 4); v.loot = to(v.loot, on(EF.LOADED), 8);
    v.shield = v.type === 'larva' ? clamp01(e.shield / Math.max(1, e.maxShield)) : e.maxShield > 0 ? damp(v.shield, e.shield > 0 ? 0.35 + 0.65 * clamp01(e.shield / e.maxShield) : 0, 8 * k, dt) : on(EF.SHIELDED);
    v.elite = on(EF.ELITE); v.stitch = to(v.stitch, on(EF.STITCHED)); v.brittle = to(v.brittle, on(EF.BRITTLE)); v.confuse = to(v.confuse, on(EF.CONFUSED)); v.attack = to(v.attack, e.act === 'jam' ? 0 : Math.max(on(EF.ATTACKING), e.act === 'chew' ? 1 : 0), 12); v.curl = to(v.curl, on(EF.ROLLING), 8); v.burrow = to(v.burrow, on(EF.BURROWED), 5); v.heal = to(v.heal, on(EF.HEALING), 6);
    const ph = PHASES[e.type]; if (ph) { let n = 0; for (const q of ph) if (v.hp < q) n++; v.phase = to(v.phase, n / ph.length, 2.2); }
    const act = e.act ?? ''; if (act) { v.act = act; v.actP = clamp01((c.now - e.actT) / Math.max(0.05, e.actD)); v.actW = damp(v.actW, 1, 14 * k, dt); } else { v.actP = 1; v.actW = damp(v.actW, 0, 7 * k, dt); if (v.actW < 0.01) v.act = ''; }
    v.glow = to(v.glow, Math.max(v.heal, boss && act ? 0.8 : 0), 6);
    if (e.hitT > v.seenHit) { v.seenHit = e.hitT; if (e.hitT > v.hurtT + CALM && c.now - e.hitT < 0.2) v.hurtT = lit < BRIGHT ? c.now : c.now - FLASH * 1.05; } const ha = c.now - v.hurtT; v.hit = ha >= 0 && ha < FLASH ? (boss ? 0.40 : 0.60) : 0; if (v.hit) lit++; v.hurt = ha >= 0 && ha < STAGGER ? (1 - ha / STAGGER) * (boss ? 0.45 : 1) : 0;
    const rate = (1 - on(EF.FROZEN)) * (1 - 0.6 * v.sleep) * (1 - 0.4 * v.slow) * (1 + 0.25 * v.hurry); v.dt = dt * rate; v.clock += v.dt;
    // ground contact and slope
    const s = Math.sin(v.yaw), q = Math.cos(v.yaw), h = m.half * v.scale, w = h * 0.7, yF = c.y(x + s * h, z + q * h), yB = c.y(x - s * h, z - q * h);
    if (m.flying || e.alt > 0.05) { const g = Math.max((yF + yB) * 0.5, c.def.waterY ?? -1e3); v.alt = v.fresh ? e.alt : damp(v.alt, e.alt, 5, dt); v.y = gateLift(v.gate, v.s, v.fresh ? g + v.alt : damp(v.y, g + v.alt, 7, dt)); v.pitch = damp(v.pitch, 0, 5, dt); v.roll = damp(v.roll, clamp(-v.turn * 0.22, -0.6, 0.6), 5, dt); }
    else { const yL = c.y(x + q * w, z - s * w), yR = c.y(x - q * w, z + s * w), g = (yF + yB + yL + yR) * 0.25, cy = c.y(x, z); v.alt = 0; v.y = Math.max(g, lerp(g, cy, 0.6)); v.pitch = damp(v.pitch, -Math.atan2(yF - yB, 2 * h), 12 * k, dt); v.roll = damp(v.roll, Math.atan2(yL - yR, 2 * w), 12 * k, dt); }
    v.x = x; v.z = z; sway(v, dt); face(v, dt); v.fresh = false;
  }
  /** locks and feelers lag behind the body */
  function sway(v: PestView, dt: number): void {
    if (v.fresh || dt < 1e-4) { v.lx = v.x; v.ly = v.y; v.lz = v.z; return; } const n = Math.min(6, Math.ceil(dt * 120)), h = dt / n, T = 0.10, ux = clamp(((v.x - v.lx) / dt) * T, -1.2, 1.2), uy = clamp(((v.y - v.ly) / dt) * T, -1, 1), uz = clamp(((v.z - v.lz) / dt) * T, -1.2, 1.2); v.lx = v.x; v.ly = v.y; v.lz = v.z;
    for (let i = 0; i < n; i++) { v.vx += (-(v.swX + ux) * 90 - v.vx * 9) * h; v.vy += (-(v.swY + uy) * 90 - v.vy * 9) * h; v.vz += (-(v.swZ + uz) * 90 - v.vz * 9) * h; v.swX = clamp(v.swX + v.vx * h, -1.5, 1.5); v.swY = clamp(v.swY + v.vy * h, -1.5, 1.5); v.swZ = clamp(v.swZ + v.vz * h, -1.5, 1.5); }
  }
  /** Small ones: flat, up, puff. Big ones play their last scene and go in a row of puffs. */
  function dying(v: PestView, c: ViewCtx, dt: number): boolean {
    const m = v.model, big = BOSS.has(v.type), pop = big ? m.dieDur : v.type === 'stag' ? 0.40 : POP; v.death += dt; v.dt = dt; v.clock += dt; const t = v.type === 'stag' ? v.death * (POP / 0.40) : v.death;
    v.hit = v.death < FLASH ? 0.5 : 0; v.hurt = 0; v.frozen = v.frost = damp(v.frost, 0, 12, dt); v.run = damp(v.run, 0, 10, dt); v.attack = 0; v.actW = damp(v.actW, 0, 10, dt); v.sleep = v.stun = v.confuse = v.dazzle = 0; v.phase = big ? damp(v.phase, 0, 2, dt) : 0; face(v, dt);
    if (big && v.stage < 1 && v.death > pop * 0.45) { v.stage = 1; const g = c.y(v.x, v.z), bl = m.blobs?.(v), s = v.scale; for (let i = 0; i < 7; i++) { const o = (i / 6 - 0.5) * 2 * m.half * s, q = Math.floor((i / 6) * ((bl?.length ?? 4) / 4 - 1)) * 4; puff(bl ? bl[q] : v.x + Math.sin(v.yaw) * o, (bl ? bl[q + 1] : m.flying ? g : v.y) + 0.7 * s, bl ? bl[q + 2] : v.z + Math.cos(v.yaw) * o, 1.5 * s, i % 2 ? m.dust2 : m.dust, 0.7, i * ((pop * 0.55) / 7), i / 7); } }
    if (v.death < pop) { const real = v.death; v.death = big ? real : t; if (big) v.scale = lerp(v.scale, v.scale * Math.exp(-7 * dt), real > pop - 0.35 ? 1 : 0); crowd.add(v, env); shade(v, big ? 1 - ease((real - pop + 0.35) / 0.35) : 1); v.death = real; return true; }
    if (!big) puff(v.x, v.y + (m.flying ? 0.15 : 0.36 * m.top) * v.scale, v.z, (0.35 + 0.62 * Math.max(m.foot[0], 0.55 * m.top)) * v.scale * 1.15, m.dust, 0.42, 0, v.seed); return false;
  }
  /** Reached the Lamp or removed without a kill: a blink and gone. */
  function leaving(v: PestView, dt: number): boolean { v.dt = dt; v.clock += dt; v.stage += dt; v.scale *= Math.exp(-14 * dt); if (v.stage > 0.22) return false; crowd.add(v, env); return true; }

  // ---- puffs: short lived, no allocation once the pool is warm
  interface Puff { x: number; y: number; z: number; r: number; c: readonly number[]; t: number; dur: number; wait: number; seed: number }
  const puffs: Puff[] = [], spare: Puff[] = [];
  function puff(x: number, y: number, z: number, r: number, color: string, dur: number, wait: number, seed: number): void { if (puffs.length > 90) return; const p = spare.pop() ?? ({} as Puff); p.x = x; p.y = y; p.z = z; p.r = r; p.c = hex(color); p.t = 0; p.dur = dur; p.wait = wait; p.seed = seed; puffs.push(p); }

  function shade(v: PestView, k = 1): void {
    const m = v.model, s = v.scale; let a = 0.40 * k * (1 - v.burrow) * clamp01(v.age * 3) * gateShown(v.gate, v.s), rx = m.foot[0] * 1.12 * s, rz = m.foot[1] * 1.08 * s, y = v.y; if (m.flying) { y = Math.max(env.ground(v.x, v.z), ctx.def.waterY ?? -1e3); const h = Math.max(0, v.y - y); a *= 0.8 / (1 + h * 0.12); rx *= 0.8; rz *= 0.8; } if (a < 0.02) return;
    const bl = m.blobs?.(v); if (bl) { for (let i = 4; i < bl.length; i += 8) ground.add(bl[i], bl[i + 1], bl[i + 2], bl[i + 3], rx, rz, 0, a * (v.gate ? gateShown(v.gate, v.s - 0.46 - (i / 4) * 0.4) : 1)); return; }
    ground.add(v.x, y, v.z, v.yaw, rx, rz, m.flying ? 0 : Math.tan(v.pitch), a); if (v.elite > 0.5) { const q = Math.max(rx, rz) * 1.35 + 0.14; ground.add(v.x, y + 0.01, v.z, 0, q, q, 0, -a * 2.2); }
  }
  /** everything drawn around a living pest; the rig still stands at it */
  function dress(v: PestView, e: Enemy): void {
    const m = v.model, s = v.scale, seen = gateShown(v.gate, v.s); if (seen < 0.05) return; const boss = BOSS.has(v.type), H = m.head, r = crowd.rig.pt(H[0], H[1], H[2], H[3]), hx = r.px, hy = r.py, hz = r.pz, size = clamp(m.half * 0.75, 0.34, 1.1) * s, mid = v.y + (m.flying ? 0.05 : 0.34 * m.top) * s, girth = Math.max(m.foot[0], 0.5 * m.top) * s;
    const full = e.hp >= e.maxHp && (e.maxShield <= 0 || e.shield >= e.maxShield); v.lag = v.lag < v.hp ? v.hp : damp(v.lag, v.hp, 4, Math.max(v.dt, 0.004));
    if (!full && !boss && v.burrow < 0.5) marks.add(MK.bar, v.x, v.y + (m.top + 0.10) * s, v.z, clamp(m.half * 0.74, 0.30, 0.72) * Math.sqrt(s), seen, 0, 0.7, v.hp, v.lag, e.maxShield > 0 ? e.shield / e.maxShield : 0);
    if (v.burrow > 0.6) return;
    if (v.frozen > 0.02) { const g = m.flying ? v.y - 0.5 * m.top * s : v.y, bl = m.blobs?.(v), k = boss ? 0.5 : 1; if (bl) { for (let i = 4; i < bl.length; i += 12) ice.add(bl[i], bl[i + 1], bl[i + 2], bl[i + 3] + i, 0.95 * s, 0.75 * s, 0.75 * s, v.frozen); } else ice.add(v.x, g, v.z, v.yaw + 0.3, (Math.min(m.foot[0], 0.9) + 0.16) * s * 1.12, (m.top * (boss ? 0.5 : 0.92) + 0.05) * s, (m.foot[1] * k + 0.18) * s * 1.10, v.frozen); }
    if (v.sleep > 0.3) marks.add(MK.bubble, hx, hy - 0.10 * s, hz, 0.34 * Math.sqrt(s) * (boss ? 2 : 1), v.sleep, v.seed, 1.0 * s); else if (v.stun > 0.3) marks.add(MK.stars, hx, hy + 0.10 * s, hz, size * 0.85, v.stun, v.seed, 0.7); else if (v.confuse > 0.3) marks.add(MK.what, hx + 0.12, hy + 0.34 * s, hz, 0.30 * Math.sqrt(s) * (boss ? 1.8 : 1), v.confuse, v.seed, 0.7); else if (v.dazzle > 0.3) marks.add(MK.dazzle, hx, hy + 0.02, hz, size * 0.95, v.dazzle * 0.9, v.seed, 0.9);
    if (v.burn > 0.05) { const n = boss ? 3 : 1; for (let i = 0; i < n; i++) { const o = n > 1 ? (i - 1) * 0.55 * m.half * s : 0; marks.add(MK.flame, v.x + Math.sin(v.yaw) * o, mid + girth * 0.55, v.z + Math.cos(v.yaw) * o, girth * (boss ? 0.6 : 0.95) * (0.6 + 0.4 * v.burn), v.burn, v.seed + i * 0.37, girth * 0.5); } }
    if (v.poison > 0.05) marks.add(MK.poison, v.x, mid + girth * 0.55, v.z, girth * (boss ? 0.8 : 1.05), v.poison, v.seed, girth * 1.2);
    if (v.elite > 0.5) marks.add(MK.glint, v.x, mid + 0.1, v.z, girth * 1.35, seen, v.seed, girth); if (v.heal > 0.1) marks.add(MK.heal, v.x, mid + 0.2, v.z, girth * 1.0, v.heal, v.seed, girth);
  }

  let now = ctx, step = 0;
  /** those the sim no longer knows: play their exit, then keep the view for the next one */
  const reap = (v: PestView, id: number): void => { if (v.seen === frame || (v.death >= 0 ? dying(v, now, step) : leaving(v, step))) return; views.delete(id); if (pool.length < 256) pool.push(v); };
  return {
    update(c) {
      frame++; const dt = clamp(c.now - last, 0, 0.12); last = c.now; env.time = c.now; env.ground = c.y;
      const cam = c.engine.camera; crowd.eye.copy(cam.position); crowd.px = c.engine.renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360)); marks.px.value = crowd.px;
      lit = 0; crowd.begin(); ground.begin(); marks.begin(); ice.begin();
      for (const e of c.state.enemies) {
        let v = views.get(e.id); if (!v || v.type !== e.type) v = make(e.id, e.type); if (v.death >= 0) continue; v.stage = 0; sync(v, e, c, dt); v.seen = frame; if (e.flags & EF.INSIDE && !v.gate) continue; // deep in the dark: gates-emerge hides what is behind the mouth
        crowd.add(v, env); dress(v, e); shade(v);
      }
      now = c; step = dt; views.forEach(reap);
      for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; if (p.wait > 0) { p.wait -= dt; continue; } p.t += dt; if (p.t >= p.dur) { spare.push(p); puffs[i] = puffs[puffs.length - 1]; puffs.pop(); continue; } marks.add(MK.puff, p.x, p.y + p.t * 0.5, p.z, p.r * 1.3, 1, p.seed, p.r * 0.6, p.c[0], p.c[1], p.c[2], p.t / p.dur); }
      crowd.end(); ground.end(); marks.end(); ice.end();
    },
    onEvent(e: SimEvent, c) {
      if (e.e === 'die') { let v = views.get(e.id); if (!v) { v = make(e.id, e.type); v.x = e.x; v.z = e.z; v.yaw = e.dir; v.y = e.y; v.scale = e.scale * pestScale(e.type); v.alt = Math.max(0, e.y - c.y(e.x, e.z)); } if (v.death < 0) { v.death = 0; v.stage = 0; v.age = Math.max(v.age, 9); } }
      else if (e.e === 'shieldbreak') { const v = views.get(e.id); if (v) v.hurtT = c.now; }
    },
    debug: { get data() { return crowd.data; }, get used() { return crowd.used; }, view: (id) => views.get(id) },
    dispose() { crowd.dispose(); ground.dispose(); marks.dispose(); ice.dispose(); views.clear(); },
  };
}
/** values every recycled view starts from */
const FRESH = (() => { const { id: _i, type: _t, model: _m, mem: _n, ...rest } = new PestView() as PestView & Record<string, unknown>; return rest; })();
