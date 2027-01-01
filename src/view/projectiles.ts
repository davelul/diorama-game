/** Everything in flight, each with a streak or a tail of its own, the shadow that heavy things send ahead, and what stays standing in the ground: arrows stick, quiver and go. */
import * as THREE from 'three';
import type { Enemy, Projectile, ProjectileKind, SimEvent } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { col, rnd, len2, len3 } from './fx/common';
import type { DebrisDef } from './fx/debris';
import { D } from './fx/decals';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { RS, SH } from './fx/shapes';
import { lookOf, shotBy } from './fx/looks';
import { Q, lookQ, mulQ, yawQ } from './fx/solids';

/** a shot as it is drawn: where it is in this frame, and what it needs to remember of itself. `age` in seconds, `seed` 0..1 */
export interface Track { id: number; kind: ProjectileKind; x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; seed: number; seen: number; age: number }
interface Stuck { shape: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; roll: number; t: number; dur: number; enemy: number; ox: number; oy: number; oz: number; size: number; tint: THREE.Color; on: boolean }
const STICKS: Partial<Record<ProjectileKind, number>> = { arrow: SH.ARROW, bolt: SH.BOLT, firearrow: SH.FIREARROW, needle: SH.NEEDLE, pin: SH.PIN, longshot: SH.LONGSHOT, rainarrow: SH.RAINARROW };
const SIZE: Partial<Record<ProjectileKind, number>> = { arrow: 1.15, bolt: 1.15, firearrow: 1.15, needle: 1.05, pin: 0.9, longshot: 1.15, rainarrow: 1.05 };
/** colour, half width, seconds of flight it covers */
const STREAK: Partial<Record<ProjectileKind, readonly [string, number, number]>> = { arrow: ['#fff0c0', 0.085, 0.14], bolt: ['#ffd08a', 0.13, 0.12], pin: ['#ffffff', 0.06, 0.13], longshot: ['#ffc93c', 0.12, 0.19], rainarrow: ['#f4ffc0', 0.085, 0.12], button: ['#fff0d0', 0.2, 0.13], bead: ['#ffffff', 0.13, 0.1], mothball: ['#e8f4ff', 0.17, 0.1], shard: ['#eef5ff', 0.13, 0.12], spit: ['#e6d44a', 0.12, 0.09] };
/** things that come down heavily send their shadow ahead: [radius, seconds before landing] */
const HEAVY: Partial<Record<ProjectileKind, number>> = { button: 1.15, iron: 2.1, bead: 0.7, mothball: 0.9 };

/** the flame that clings to a burning arrow head */
const FLICK = { ...R.P.flame, life: [0.14, 0.22] as const, size: [0.34, 0.46] as const, grow: 0.5, stretch: 0.7, drag: 4 };
const BLUE = '#3f8cff';

/** what an arrow becomes when the pest it sat in is gone */
const LOOSE: Record<number, DebrisDef> = {};
/** how each kind falls, as in sim/world (`fire` and `lob`) */
const GRAV: Partial<Record<ProjectileKind, number>> = { button: 16, bead: 16, iron: 16, mothball: 16, web: 16, spit: 16, arrow: 7, bolt: 7, longshot: 7, pin: 7, rainarrow: 7 };
const h1 = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function createProjectiles(ctx: ViewCtx): ViewSystem {
  const fx = ctx.vfx.init(ctx), tracks = new Map<number, Track>(), pool: Track[] = [];
  const stuck: Stuck[] = Array.from({ length: 96 }, () => ({ shape: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, roll: 0, t: 0, dur: 0, enemy: 0, ox: 0, oy: 0, oz: 0, size: 1, tint: col('#ffffff'), on: false })); let head = 0; let frame = 0;
  const stick = (k: ProjectileKind, x: number, y: number, z: number, dx: number, dy: number, dz: number, dur: number, enemy: Enemy | undefined, tint: THREE.Color): void => {
    const s = stuck[head = (head + 1) % stuck.length], l = len3(dx, dy, dz) || 1; s.shape = STICKS[k] ?? SH.ARROW; s.dx = dx / l; s.dy = dy / l; s.dz = dz / l; s.x = x; s.y = y; s.z = z; s.roll = rnd(0, 6); s.t = 0; s.dur = dur; s.size = SIZE[k] ?? 1; s.tint = tint; s.on = true; s.enemy = 0;
    if (enemy) { // remember the hole in the pest's own frame
      s.enemy = enemy.id; const c = Math.cos(-enemy.dir), n = Math.sin(-enemy.dir), rx = x - enemy.x, rz = z - enemy.z, m = Math.min(1, 0.55 * R.PEST[enemy.type].size * enemy.scale / (len2(rx, rz) || 1)); s.ox = (rx * c + rz * n) * m; s.oz = (-rx * n + rz * c) * m; s.oy = Math.max(0.15, Math.min(y - fx.ground.y(x, z) - Math.max(0, enemy.alt), R.PEST[enemy.type].size * enemy.scale * 0.8)); const hx = s.dx * c + s.dz * n, hz = -s.dx * n + s.dz * c; s.dx = hx; s.dz = hz;
    }
  };
  const near = (x: number, y: number, z: number, kind: ProjectileKind | null): Track | null => { let b: Track | null = null, bd = 6; for (const t of tracks.values()) { if (kind ? t.kind !== kind : !(t.kind in STICKS)) continue; const d = (t.x - x) ** 2 + (t.y - y) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; b = t; } } return b; };
  const heroTint = (c: ViewCtx, owner: number): THREE.Color => (owner >= 0 && owner < 100 ? col(R.PLAYER[(c.state.heroes[owner]?.color ?? 0) % 4]) : col('#fff0d0'));

  function draw(c: ViewCtx, p: Projectile, t: Track): void {
    const a = c.alpha, x = p.px + (p.x - p.px) * a, y = p.py + (p.y - p.py) * a, z = p.pz + (p.z - p.pz) * a, L = fx.light; const sp = len3(p.vx, p.vy, p.vz) || 1, ux = p.vx / sp, uy = p.vy / sp, uz = p.vz / sp; const spin = c.now * t.spin + t.seed * 6;
    t.x = x; t.y = y; t.z = z; t.vx = p.vx; t.vy = p.vy; t.vz = p.vz; t.seen = frame; t.age += c.dt;
    const mine = lookOf(c, p.owner)?.shots?.[p.kind]; if (mine) { mine(fx, p, t, c); return; }
    const st = STREAK[p.kind]; if (st) { // hard and tapered: longer the faster it goes, bent like the flight itself
      const T = Math.min(st[2] * (p.crit ? 1.5 : 1), t.age), l = T * sp, w = st[1] * (p.crit ? 1.35 : 1) * (p.owner >= 0 && p.owner < 100 && !c.localSlots.includes(p.owner) ? 0.6 : 1), g = GRAV[p.kind] ?? 0; if (l > 0.25) { fx.ribbons.begin(RB.STREAK, w, p.kind === 'bead' ? R.C_BEADS[p.id % 6] : col(p.crit ? '#ffc21e' : st[0]), 1, p.crit ? 1 : 0.6); for (let i = 0; i <= 4; i++) { const q = T * (1 - i / 4); fx.ribbons.pt(x - p.vx * q, y - p.vy * q - 0.5 * g * q * q, z - p.vz * q, 1, i === 4 ? 0.55 : 0.04 + 0.32 * i); } }
    }
    const hv = HEAVY[p.kind]; if (hv && p.vy < 0) { // the shadow grows and tightens where it will come down
      const g = GRAV[p.kind] ?? 0; let gx = x, gz = z, gy = fx.y(x, z), T = 0; for (let i = 0; i < 2; i++) { const hgt = Math.max(0, y - gy); T = g > 0 ? (p.vy + Math.sqrt(p.vy * p.vy + 2 * g * hgt)) / g : hgt / Math.max(1, -p.vy); gx = x + p.vx * T; gz = z + p.vz * T; gy = fx.y(gx, gz); }
      if (T < 0.7 && fx.ground.edge(gx, gz) > 0) { const k = 1 - T / 0.7; fx.decals.push(D.SHADOW, gx, gy, gz, hv * (1.5 - 0.5 * k), hv, 0, col('#2a2050'), 0.25 + 0.45 * k, k, t.age, t.seed); }
    }
    switch (p.kind) {
      case 'arrow': case 'bolt': case 'longshot': case 'pin': case 'rainarrow': { lookQ(ux, uy, uz, p.kind === 'pin' ? 0 : spin); const s = SIZE[p.kind]!; L.push(STICKS[p.kind]!, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, p.kind === 'pin' ? R.C_BEADS[p.id % 6] : heroTint(c, p.owner)); break; }
      case 'firearrow': lookQ(ux, uy, uz, spin); L.push(SH.FIREARROW, x, y, z, Q.x, Q.y, Q.z, Q.w, 1.15, 1.15, 1.15, col('#ffffff'), undefined, 1);
        if (Math.random() < 34 * c.dt) fx.sprites.emit(FLICK, x - ux * 0.16, y - 0.12, z - uz * 0.16, p.vx * 0.8, p.vy * 0.7, p.vz * 0.8, 1); if (Math.random() < 12 * c.dt) fx.sprites.emit(R.P.ember, x, y, z, p.vx * 0.1 + rnd(-0.4, 0.4), rnd(-0.2, 0.6), p.vz * 0.1 + rnd(-0.4, 0.4), 1, null, null, 0, 0.5);
        c.engine.lights.flash(x, y + 0.2, z, col('#ff9440'), 3, 4.5, 0.8); fx.trail(100000 + p.id, x, y, z, 0.17, col('#ff7a1e'), 0.13, RB.STREAK, 1, 1); break;
      case 'needle': { lookQ(ux, uy, uz, 0); const s = SIZE.needle!; L.push(SH.NEEDLE, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, col('#ffffff')); // the thread is still coming off the spool: slow waves travel down it
        const l = Math.min(3.4, t.age * sp), n = 10; if (l > 0.3) { fx.ribbons.begin(RB.THREAD, 0.05, col(R.THREAD), 1, 0.35); for (let i = 0; i <= n; i++) { const k = i / n, w = k * k * 0.3, q = 0.95 + k * l; fx.ribbons.pt(x - ux * q + Math.sin(k * 9 - c.now * 14 + t.seed * 9) * w * uz, y - uy * q + Math.cos(k * 8 - c.now * 12) * w * 0.7 - k * k * 0.3, z - uz * q - Math.sin(k * 9 - c.now * 14 + t.seed * 9) * w * ux, 1, 1 - k * 0.6); } } break; }
      case 'ink': { // a drop with a wet, glowing tail that swings after it like the end of a letter
        const w = 1 + 0.10 * Math.sin(c.now * 21 + t.seed * 9), far = p.owner >= 0 && p.owner < 100 && !c.localSlots.includes(p.owner) ? 0.7 : 1, s = (p.crit ? 0.78 : 0.6) * far, o = 0.10 * Math.sin(t.age * 17 + t.seed * 6); lookQ(ux, uy, uz, spin); L.push(SH.INKDROP, x, y, z, Q.x, Q.y, Q.z, Q.w, s * w, s * w, s / w, col('#6a2cf0'), col('#ffffff'), 0.95);
        fx.trail(100000 + p.id, x + uz * o, y + o * 0.6, z - ux * o, 0.27 * far, col('#8a4dff'), 0.26, RB.LIGHT, 1, 1); fx.trail(200000 + p.id, x + uz * o, y + o * 0.6, z - ux * o, 0.07 * far, col('#f0e4ff'), 0.16, RB.STREAK, 1, 1); if (Math.random() < 9 * c.dt * far) fx.sprites.emit(R.P.drop, x, y, z, p.vx * 0.12 + rnd(-0.5, 0.5), 0.4, p.vz * 0.12 + rnd(-0.5, 0.5), 1.1, col('#9a5cff'), col('#d9c2ff')); break; }
      case 'shard': { lookQ(ux, uy, uz, 0); const k = Math.sin(spin * 2), q = Math.cos(spin * 2); mulQ(Q.x, Q.y, Q.z, Q.w, k * 0.96, k * 0.28, 0, q); L.push(SH.SHARD, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.52, 0.52, 0.52, col('#ffffff'), col('#ffc43a'), 1); break; }
      case 'button': tumble(t.seed, spin); fx.rich.push(RS.NBUTTON, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.42, 0.42, 0.42, R.C_BUTTONS[p.id % 6]); break;
      case 'bead': tumble(t.seed, spin); L.push(SH.BEAD, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.44, 0.44, 0.44, R.C_BEADS[p.id % 6]); break;
      case 'iron': { const yaw = Math.atan2(p.vx, p.vz), pitch = Math.max(-0.7, Math.min(0.5, -uy * 0.6)); yawQ(yaw); const qx = Q.x, qy = Q.y, qz = Q.z, qw = Q.w; mulQ(qx, qy, qz, qw, Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)); fx.rich.push(RS.IRON, x, y - 0.35, z, Q.x, Q.y, Q.z, Q.w, 1.15, 1.15, 1.15, col('#ffffff')); if (Math.random() < 14 * c.dt) fx.sprites.emit(R.P.steam, x - ux * 0.7, y + 0.3, z - uz * 0.7, 0, 0.3, 0, 0.8); break; }
      case 'mothball': tumble(t.seed, spin); L.push(SH.MOTHBALL, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.56, 0.56, 0.56, col('#ffffff')); if (Math.random() < 10 * c.dt) fx.sprites.emit(R.P.mist, x, y, z, 0, 0, 0, 0.42); break;
      case 'web': lookQ(ux, uy, uz, spin); L.push(SH.WEB, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.66, 0.66, 0.8, col('#ffffff')); fx.trail(100000 + p.id, x, y, z, 0.06, col('#ffffff'), 0.4, RB.THREAD, 0.4, 1); break;
      case 'spit': { const w = 1 + 0.16 * Math.sin(c.now * 16 + t.seed * 9); lookQ(ux, uy, uz, 0); L.push(SH.GLOB, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.34 * w, 0.34 / w, 0.5, col('#d8c43a'), undefined, 0.25); if (Math.random() < 10 * c.dt) fx.sprites.emit(R.P.drop, x, y, z, p.vx * 0.2, 0, p.vz * 0.2, 1.1, col('#e6d44a')); break; }
      case 'spark': { // a little star with a crackling tail, redrawn on twos
        const n = Math.floor(c.now * 12) + p.id * 7, jx = (h1(n) - 0.5) * 0.3, jy = (h1(n + 0.3) - 0.5) * 0.3; fx.ribbons.begin(RB.BOLT, 0.17, col(BLUE), 1, 1); const l = Math.min(1.7, t.age * sp); for (let i = 0; i <= 4; i++) { const k = i / 4, w = Math.sin(k * 3.14) * (i & 1 ? 1 : -1); fx.ribbons.pt(x - ux * l * (1 - k) + jx * w, y - uy * l * (1 - k) + jy * w, z - uz * l * (1 - k) - jx * w, 1, 0.2 + 0.8 * k); }
        if (Math.random() < 13 * c.dt) fx.sprites.emit(R.P.zap, x, y, z, 0, 0, 0, 0.62); if (Math.random() < 14 * c.dt) fx.sprites.emit(R.P.cold, x, y, z, rnd(-2, 2), rnd(-1, 2), rnd(-2, 2), 1); break; }
      default: shotBy(p.kind)?.(fx, p, t, c); break; // new kinds, fired by somebody who does not draw them (a blessing, a reaction)
    }
  }
  /** spin about an axis of its own */
  const tumble = (seed: number, spin: number): void => { const a = seed * 3, k = Math.sin(spin / 2); mulQ(0, Math.sin(a), 0, Math.cos(a), k * 0.8, 0, k * 0.6, Math.cos(spin / 2)); };

  function drawStuck(c: ViewCtx): void {
    for (const s of stuck) {
      if (!s.on) continue; s.t += c.dt; if (s.t >= s.dur) { s.on = false; continue; } let x = s.x, y = s.y, z = s.z, dx = s.dx, dz = s.dz;
      if (s.enemy) { let e: Enemy | undefined; for (const q of c.state.enemies) if (q.id === s.enemy) { e = q; break; } if (!e) { s.on = false; fx.debris.spawn(LOOSE[s.shape] ??= { ...R.T.splinter, shape: s.shape, size: [s.size, s.size], aspect: undefined, life: [1, 1.8] }, s.x, s.y, s.z, rnd(-1.5, 1.5), rnd(2, 4), rnd(-1.5, 1.5), s.tint); continue; } const a = c.alpha, d = e.pdir + Math.atan2(Math.sin(e.dir - e.pdir), Math.cos(e.dir - e.pdir)) * a, k = Math.cos(d), n = Math.sin(d), ex = e.px + (e.x - e.px) * a, ez = e.pz + (e.z - e.pz) * a; x = ex + s.ox * k + s.oz * n; z = ez - s.ox * n + s.oz * k; y = fx.ground.y(ex, ez) + Math.max(0, e.alt) + s.oy; dx = s.dx * k + s.dz * n; dz = -s.dx * n + s.dz * k; s.x = x; s.y = y; s.z = z; }
      const q = Math.exp(-s.t * 9) * 0.22 * Math.sin(s.t * 75), out = Math.max(0, 1 - Math.max(0, s.t - (s.dur - 0.3)) / 0.3), sc = s.size * out; lookQ(dx + dz * q, s.dy + q * 0.5, dz - dx * q, s.roll); fx.light.push(s.shape, x + dx * 0.16, y + s.dy * 0.16, z + dz * 0.16, Q.x, Q.y, Q.z, Q.w, sc, sc, sc, s.tint, undefined, s.shape === SH.FIREARROW ? Math.max(0, 1 - s.t / 0.9) : 0);
    }
  }
  /** map pins (ping) and the four banners of Hold the Line */
  function props(c: ViewCtx): void {
    const v = c.vfx; for (let i = v.pins.length - 1; i >= 0; i--) { const p = v.pins[i]; p.t += c.dt; if (p.t > 5) { v.pins.splice(i, 1); continue; } const y = fx.y(p.x, p.z), k = Math.min(1, p.t / 0.16), f = (1 - k * k) * 5, w = p.t < 0.16 ? 0 : Math.exp(-(p.t - 0.16) * 7) * Math.sin((p.t - 0.16) * 42) * 0.32, o = p.t > 4.7 ? (5 - p.t) / 0.3 : 1; if (k >= 1 && p.t - c.dt < 0.16) { fx.puff(R.P.dust, 5, p.x, y + 0.1, p.z, 1.6, 0.8, 0.1, 0.8, fx.dust); fx.toss(R.T.pebble, 3, p.x, y + 0.1, p.z, 1.4, 2.4, fx.dustDark, fx.dust, 0.8); } fx.rich.push(RS.MAPPIN, p.x, y - 0.12 + f, p.z, Math.sin((0.16 + w) / 2), 0, Math.sin(w * 0.35), Math.cos((0.16 + w) / 2), 1.15 * o, 1.15 * o, 1.15 * o, p.c, undefined, 0.12); }
    for (let i = v.banners.length - 1; i >= 0; i--) { const b = v.banners[i], dur = 12; b.t += c.dt; if (b.t > dur) { v.banners.splice(i, 1); continue; } for (let n = 0; n < 4; n++) { const a = b.dir + Math.PI / 4 + n * Math.PI / 2, t = b.t - n * 0.07; if (t <= 0) continue; const x = b.x + Math.sin(a) * 2.7, z = b.z + Math.cos(a) * 2.7; if (fx.ground.edge(x, z) < 0.4) continue; const y = fx.y(x, z), k = Math.min(1, t / 0.2), w = t < 0.2 ? 0 : Math.exp(-(t - 0.2) * 6) * Math.sin((t - 0.2) * 30) * 0.16, sway = 0.12 * Math.sin(c.now * 2.1 + n * 1.7) + 0.05 * Math.sin(c.now * 5.3 + n), o = b.t > dur - 0.5 ? (dur - b.t) / 0.5 : 1; if (k >= 1 && t - c.dt < 0.2) { fx.wheel(R.P.skirt, 6, x, z, 0.15, 0.12, 2.2, 0.4, 0, 0.7, fx.dust); fx.toss(R.T.pebble, 3, x, y + 0.1, z, 1.6, 2.6, fx.dustDark, fx.dust, 0.8); } yawQ(b.dir + Math.PI / 2 + sway); const qy = Q.y, qw = Q.w; mulQ(0, qy, 0, qw, Math.sin(w), 0, 0, Math.cos(w)); fx.rich.push(RS.BANNER, x, y - 0.15 + (1 - k) * (1 - k) * 4.5 - (1 - o) * 1.2, z, Q.x, Q.y, Q.z, Q.w, 1, o, 1, col('#e8362c'), col('#fff0cc')); } }
  }
  const sweep = (t: Track, id: number): void => { if (frame - t.seen > 4) { tracks.delete(id); pool.push(t); } };
  /** which way was the shot going that has just arrived here? */
  ctx.vfx.flight = (x, y, z, out) => { const t = near(x, y, z, null); if (!t) return false; const l = len3(t.vx, t.vy, t.vz) || 1; out.x = t.vx / l; out.y = t.vy / l; out.z = t.vz / l; return true; };
  return {
    update(c) {
      frame++; for (const p of c.state.projectiles) { let t = tracks.get(p.id); if (!t) { t = pool.pop() ?? ({} as Track); t.id = p.id; t.kind = p.kind; t.seed = (p.id * 0.61803) % 1; t.spin = p.kind === 'button' || p.kind === 'bead' || p.kind === 'mothball' ? 9 + t.seed * 6 : 5; t.age = 0; tracks.set(p.id, t); } draw(c, p, t); }
      tracks.forEach(sweep);
      drawStuck(c); props(c);
    },
    onEvent(e: SimEvent, c: ViewCtx) {
      if (e.e === 'hit' && (e.src === 'arrow' || e.src === 'bolt' || e.src === 'needle')) { const t = near(e.x, e.y, e.z, null); if (!t || t.kind === 'firearrow' && Math.random() < 0.5) return; const en = c.state.enemies.find((q) => q.id === e.id); if (en) stick(t.kind, e.x, e.y, e.z, t.vx, t.vy, t.vz, rnd(1.4, 2.6), en, col('#fff4e0')); }
      else if (e.e === 'impact' && e.kind in STICKS && e.kind !== 'rainarrow') { if (fx.ground.isWater(e.x, e.z)) return; const t = near(e.x, e.y, e.z, e.kind); const a = Math.random() * 6.28; stick(e.kind, e.x, fx.ground.y(e.x, e.z), e.z, t ? t.vx : Math.cos(a), t ? Math.min(t.vy, -len2(t.vx, t.vz) * 0.35) : -2.5, t ? t.vz : Math.sin(a), rnd(1.6, 3), undefined, col('#fff4e0')); }
    },
  };
}
