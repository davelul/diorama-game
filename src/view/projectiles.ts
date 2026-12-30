/** Everything in flight, and what it leaves standing in the ground: arrows stick, quiver and go; needles drag thread; buttons tumble. */
import * as THREE from 'three';
import type { Enemy, Projectile, ProjectileKind, SimEvent } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { col, rnd } from './fx/common';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { RS, SH } from './fx/shapes';
import { Q, lookQ, mulQ, yawQ } from './fx/solids';

interface Track { id: number; kind: ProjectileKind; x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; seed: number; seen: number; age: number }
interface Stuck { shape: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; roll: number; t: number; dur: number; enemy: number; ox: number; oy: number; oz: number; size: number; tint: THREE.Color; on: boolean }
const STICKS: Partial<Record<ProjectileKind, number>> = { arrow: SH.ARROW, bolt: SH.BOLT, firearrow: SH.FIREARROW, needle: SH.NEEDLE, pin: SH.PIN, longshot: SH.LONGSHOT, rainarrow: SH.RAINARROW };
const SIZE: Partial<Record<ProjectileKind, number>> = { arrow: 1.05, bolt: 1.05, firearrow: 1.05, needle: 0.95, pin: 0.8, longshot: 1.05, rainarrow: 1 };
const STREAK: Partial<Record<ProjectileKind, [string, number, number]>> = { arrow: ['#fff4dc', 0.045, 0.5], bolt: ['#ffe9c8', 0.07, 0.55], pin: ['#ffffff', 0.025, 0.5], longshot: ['#ffe2a6', 0.06, 0.75], rainarrow: ['#fff4dc', 0.04, 0.45] };

/** the flame that clings to a burning arrow head */
const FLICK = { ...R.P.flame, life: [0.12, 0.22] as const, size: [0.26, 0.36] as const, grow: 0.5, stretch: 0.7, drag: 4 };
const SOOTY = new THREE.Color('#9a9088'), SOOTY2 = new THREE.Color('#3b3532');

export function createProjectiles(ctx: ViewCtx): ViewSystem {
  const fx = ctx.vfx.init(ctx), tracks = new Map<number, Track>(), pool: Track[] = [];
  const stuck: Stuck[] = Array.from({ length: 96 }, () => ({ shape: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, roll: 0, t: 0, dur: 0, enemy: 0, ox: 0, oy: 0, oz: 0, size: 1, tint: col('#ffffff'), on: false })); let head = 0; let frame = 0;
  const stick = (k: ProjectileKind, x: number, y: number, z: number, dx: number, dy: number, dz: number, dur: number, enemy: Enemy | undefined, tint: THREE.Color): void => {
    const s = stuck[head = (head + 1) % stuck.length], l = Math.hypot(dx, dy, dz) || 1; s.shape = STICKS[k] ?? SH.ARROW; s.dx = dx / l; s.dy = dy / l; s.dz = dz / l; s.x = x; s.y = y; s.z = z; s.roll = rnd(0, 6); s.t = 0; s.dur = dur; s.size = SIZE[k] ?? 1; s.tint = tint; s.on = true; s.enemy = 0;
    if (enemy) { // remember the hole in the pest's own frame
      s.enemy = enemy.id; const c = Math.cos(-enemy.dir), n = Math.sin(-enemy.dir), rx = x - enemy.x, rz = z - enemy.z, m = Math.min(1, 0.55 * R.PEST[enemy.type].size * enemy.scale / (Math.hypot(rx, rz) || 1)); s.ox = (rx * c + rz * n) * m; s.oz = (-rx * n + rz * c) * m; s.oy = Math.max(0.15, Math.min(y - fx.ground.y(x, z) - Math.max(0, enemy.alt), R.PEST[enemy.type].size * enemy.scale * 0.8)); const hx = s.dx * c + s.dz * n, hz = -s.dx * n + s.dz * c; s.dx = hx; s.dz = hz;
    }
  };
  const near = (x: number, y: number, z: number, kinds: (k: ProjectileKind) => boolean): Track | null => { let b: Track | null = null, bd = 6; for (const t of tracks.values()) { if (!kinds(t.kind)) continue; const d = (t.x - x) ** 2 + (t.y - y) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; b = t; } } return b; };
  const heroTint = (c: ViewCtx, owner: number): THREE.Color => (owner >= 0 && owner < 100 ? col(R.PLAYER[(c.state.heroes[owner]?.color ?? 0) % 4]) : col('#e9dcc0'));

  function draw(c: ViewCtx, p: Projectile, t: Track): void {
    const a = c.alpha, x = p.px + (p.x - p.px) * a, y = p.py + (p.y - p.py) * a, z = p.pz + (p.z - p.pz) * a, L = fx.light; const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, ux = p.vx / sp, uy = p.vy / sp, uz = p.vz / sp; const spin = c.now * t.spin + t.seed * 6;
    t.x = x; t.y = y; t.z = z; t.vx = p.vx; t.vy = p.vy; t.vz = p.vz; t.seen = frame; t.age += c.dt;
    const st = STREAK[p.kind]; if (st) { const l = Math.min(sp * 0.055 * (p.crit ? 1.5 : 1), t.age * sp); fx.ribbons.begin(RB.STREAK, st[1] * (p.crit ? 1.4 : 1), col(p.crit ? '#ffcf6a' : st[0]), st[2], p.crit ? 1.6 : 0); fx.ribbons.pt(x - ux * (l + 0.6), y - uy * (l + 0.6), z - uz * (l + 0.6), 0, 0.2); fx.ribbons.pt(x - ux * 0.5, y - uy * 0.5, z - uz * 0.5, 1, 1); fx.ribbons.pt(x, y, z, 0.3, 0.6); }
    switch (p.kind) {
      case 'arrow': case 'bolt': case 'longshot': case 'pin': case 'rainarrow': { lookQ(ux, uy, uz, p.kind === 'pin' ? 0 : spin); const s = SIZE[p.kind]!; L.push(STICKS[p.kind]!, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, p.kind === 'pin' ? R.C_BEADS[p.id % 6] : heroTint(c, p.owner)); break; }
      case 'firearrow': lookQ(ux, uy, uz, spin); L.push(SH.FIREARROW, x, y, z, Q.x, Q.y, Q.z, Q.w, 1.05, 1.05, 1.05, col('#ffffff'), undefined, 7);
        fx.sprites.emit(FLICK, x - ux * 0.16, y - 0.1, z - uz * 0.16, p.vx * 0.72, p.vy * 0.6, p.vz * 0.72, 1); if (Math.random() < 26 * c.dt) fx.sprites.emit(R.P.ember, x, y, z, p.vx * 0.1 + rnd(-0.4, 0.4), rnd(-0.2, 0.6), p.vz * 0.1 + rnd(-0.4, 0.4), 0.75, null, null, 0, 0.5); if (Math.random() < 10 * c.dt) fx.sprites.emit(R.P.wisp, x - ux * 0.6, y, z - uz * 0.6, 0, 0.2, 0, 0.5, SOOTY, SOOTY2, 0, 0.7);
        c.engine.lights.flash(x, y + 0.2, z, col('#ff9440'), 3.2, 4.5, 0.8); fx.trail(100000 + p.id, x, y, z, 0.07, col('#ff8a30'), 0.12, RB.STREAK, 3.4, 0.7); break;
      case 'needle': { lookQ(ux, uy, uz, 0); L.push(SH.NEEDLE, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.95, 0.95, 0.95, col('#ffffff')); // the thread is still coming off the spool: waves travel down it
        const l = Math.min(3.4, t.age * sp), n = 10; if (l > 0.3) { fx.ribbons.begin(RB.THREAD, 0.032, col(R.THREAD), 1, 0.1); for (let i = 0; i <= n; i++) { const k = i / n, w = k * k * 0.34, q = 0.95 + k * l; fx.ribbons.pt(x - ux * q + Math.sin(k * 11 - c.now * 26 + t.seed * 9) * w * uz, y - uy * q + Math.cos(k * 9 - c.now * 22) * w * 0.7 - k * k * 0.3, z - uz * q - Math.sin(k * 11 - c.now * 26 + t.seed * 9) * w * ux, 1 - k * k, 1); } } break; }
      case 'button': mulQ(...ax(t.seed), Math.sin(spin / 2) * 0.8, 0, Math.sin(spin / 2) * 0.6, Math.cos(spin / 2)); fx.rich.push(RS.NBUTTON, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.34, 0.34, 0.34, R.C_BUTTONS[p.id % 6]); fx.trail(100000 + p.id, x, y, z, 0.13, col('#efe4cf'), 0.2, RB.STREAK, 0, 0.35); break;
      case 'bead': mulQ(...ax(t.seed), Math.sin(spin / 2), 0, 0, Math.cos(spin / 2)); L.push(SH.BEAD, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.36, 0.36, 0.36, R.C_BEADS[p.id % 6]); fx.trail(100000 + p.id, x, y, z, 0.08, R.C_BEADS[p.id % 6], 0.16, RB.STREAK, 0, 0.35); break;
      case 'iron': { const yaw = Math.atan2(p.vx, p.vz), pitch = Math.max(-0.7, Math.min(0.5, -uy * 0.6)); yawQ(yaw); const qx = Q.x, qy = Q.y, qz = Q.z, qw = Q.w; mulQ(qx, qy, qz, qw, Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)); fx.rich.push(RS.IRON, x, y - 0.35, z, Q.x, Q.y, Q.z, Q.w, 1.15, 1.15, 1.15, col('#ffffff')); if (Math.random() < 20 * c.dt) fx.sprites.emit(R.P.steam, x - ux * 0.7, y - 0.1, z - uz * 0.7, rnd(-0.3, 0.3), 0.3, rnd(-0.3, 0.3), 0.36, null, null, 0, 0.5); break; }
      case 'mothball': mulQ(...ax(t.seed), Math.sin(spin / 2), 0, 0, Math.cos(spin / 2)); L.push(SH.MOTHBALL, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.5, 0.5, 0.5, col('#ffffff')); if (Math.random() < 40 * c.dt) fx.sprites.emit(R.P.powder, x, y, z, rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4), 1, col('#ffffff'), col('#dfe6e2')); if (Math.random() < 14 * c.dt) fx.sprites.emit(R.P.mist, x, y, z, 0, 0, 0, 0.45); break;
      case 'web': lookQ(ux, uy, uz, spin); L.push(SH.WEB, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.6, 0.6, 0.75, col('#ffffff')); fx.trail(100000 + p.id, x, y, z, 0.035, col('#ffffff'), 0.4, RB.THREAD, 0.1, 0.9); break;
      case 'spit': { const w = 1 + 0.18 * Math.sin(c.now * 24 + t.seed * 9); lookQ(ux, uy, uz, 0); L.push(SH.GLOB, x, y, z, Q.x, Q.y, Q.z, Q.w, 0.3 * w, 0.3 / w, 0.44, col('#c2ab44'), undefined, 0.1); if (Math.random() < 14 * c.dt) fx.sprites.emit(R.P.drop, x, y, z, p.vx * 0.2, 0, p.vz * 0.2, 1, col('#c9b45a')); break; }
      case 'spark': fx.trail(100000 + p.id, x + rnd(-0.12, 0.12), y + rnd(-0.12, 0.12), z + rnd(-0.12, 0.12), 0.075, col('#8fbcff'), 0.14, RB.STREAK, 5, 1); if (Math.random() < 60 * c.dt) fx.sprites.emit(R.P.cold, x, y, z, rnd(-2, 2), rnd(-1, 2), rnd(-2, 2), 1); if (Math.random() < 14 * c.dt) fx.sprites.emit(R.P.flare, x, y, z, 0, 0, 0, 0.36, col('#8fb8ff'), col('#3a6cff')); break;
    }
  }
  const axv: [number, number, number, number] = [0, 0, 0, 1];
  function ax(seed: number): [number, number, number, number] { const a = seed * 3; axv[0] = 0; axv[1] = Math.sin(a); axv[2] = 0; axv[3] = Math.cos(a); return axv; }

  function drawStuck(c: ViewCtx): void {
    for (const s of stuck) {
      if (!s.on) continue; s.t += c.dt; if (s.t >= s.dur) { s.on = false; continue; } let x = s.x, y = s.y, z = s.z, dx = s.dx, dz = s.dz;
      if (s.enemy) { let e: Enemy | undefined; for (const q of c.state.enemies) if (q.id === s.enemy) { e = q; break; } if (!e) { s.on = false; fx.debris.spawn({ ...R.T.splinter, shape: s.shape, size: [s.size, s.size], aspect: undefined, life: [1, 1.8] }, s.x, s.y, s.z, rnd(-1.5, 1.5), rnd(2, 4), rnd(-1.5, 1.5), s.tint); continue; } const a = c.alpha, d = e.pdir + Math.atan2(Math.sin(e.dir - e.pdir), Math.cos(e.dir - e.pdir)) * a, k = Math.cos(d), n = Math.sin(d), ex = e.px + (e.x - e.px) * a, ez = e.pz + (e.z - e.pz) * a; x = ex + s.ox * k + s.oz * n; z = ez - s.ox * n + s.oz * k; y = fx.ground.y(ex, ez) + Math.max(0, e.alt) + s.oy; dx = s.dx * k + s.dz * n; dz = -s.dx * n + s.dz * k; s.x = x; s.y = y; s.z = z; }
      const q = Math.exp(-s.t * 9) * 0.22 * Math.sin(s.t * 75), out = Math.max(0, 1 - Math.max(0, s.t - (s.dur - 0.3)) / 0.3), sc = s.size * out; lookQ(dx + dz * q, s.dy + q * 0.5, dz - dx * q, s.roll); fx.light.push(s.shape, x + dx * 0.16, y + s.dy * 0.16, z + dz * 0.16, Q.x, Q.y, Q.z, Q.w, sc, sc, sc, s.tint, undefined, s.shape === SH.FIREARROW ? Math.max(0, 6 * (1 - s.t / 0.9)) : 0);
    }
  }
  /** map pins (ping) and the four banners of Hold the Line */
  function props(c: ViewCtx): void {
    const v = c.vfx; for (let i = v.pins.length - 1; i >= 0; i--) { const p = v.pins[i]; p.t += c.dt; if (p.t > 5) { v.pins.splice(i, 1); continue; } const y = fx.y(p.x, p.z), k = Math.min(1, p.t / 0.16), f = (1 - k * k) * 5, w = p.t < 0.16 ? 0 : Math.exp(-(p.t - 0.16) * 7) * Math.sin((p.t - 0.16) * 42) * 0.32, o = p.t > 4.7 ? (5 - p.t) / 0.3 : 1; if (k >= 1 && p.t - c.dt < 0.16) { fx.puff(R.P.dust, 5, p.x, y + 0.1, p.z, 1.6, 0.8, 0.1, 0.8, fx.dust); fx.toss(R.T.pebble, 3, p.x, y + 0.1, p.z, 1.4, 2.4, fx.dustDark, fx.dust, 0.8); } fx.rich.push(RS.MAPPIN, p.x, y - 0.12 + f, p.z, Math.sin((0.16 + w) / 2), 0, Math.sin(w * 0.35), Math.cos((0.16 + w) / 2), 1.15 * o, 1.15 * o, 1.15 * o, p.c, undefined, 0.12); }
    for (let i = v.banners.length - 1; i >= 0; i--) { const b = v.banners[i], dur = 12; b.t += c.dt; if (b.t > dur) { v.banners.splice(i, 1); continue; } for (let n = 0; n < 4; n++) { const a = b.dir + Math.PI / 4 + n * Math.PI / 2, t = b.t - n * 0.07; if (t <= 0) continue; const x = b.x + Math.sin(a) * 2.7, z = b.z + Math.cos(a) * 2.7; if (fx.ground.edge(x, z) < 0.4) continue; const y = fx.y(x, z), k = Math.min(1, t / 0.2), w = t < 0.2 ? 0 : Math.exp(-(t - 0.2) * 6) * Math.sin((t - 0.2) * 30) * 0.16, sway = 0.12 * Math.sin(c.now * 2.1 + n * 1.7) + 0.05 * Math.sin(c.now * 5.3 + n), o = b.t > dur - 0.5 ? (dur - b.t) / 0.5 : 1; if (k >= 1 && t - c.dt < 0.2) { fx.wheel(R.P.skirt, 6, x, z, 0.15, 0.12, 2.2, 0.4, 0, 0.7, fx.dust); fx.toss(R.T.pebble, 3, x, y + 0.1, z, 1.6, 2.6, fx.dustDark, fx.dust, 0.8); } yawQ(b.dir + Math.PI / 2 + sway); const qy = Q.y, qw = Q.w; mulQ(0, qy, 0, qw, Math.sin(w), 0, 0, Math.cos(w)); fx.rich.push(RS.BANNER, x, y - 0.15 + (1 - k) * (1 - k) * 4.5 - (1 - o) * 1.2, z, Q.x, Q.y, Q.z, Q.w, 1, o, 1, col('#b3261e'), col('#f2e3c0')); } }
  }
  return {
    update(c) {
      frame++; for (const p of c.state.projectiles) { let t = tracks.get(p.id); if (!t) { t = pool.pop() ?? ({} as Track); t.id = p.id; t.kind = p.kind; t.seed = (p.id * 0.61803) % 1; t.spin = p.kind === 'button' || p.kind === 'bead' || p.kind === 'mothball' ? 9 + t.seed * 6 : 5; t.age = 0; tracks.set(p.id, t); } draw(c, p, t); }
      for (const [id, t] of tracks) if (frame - t.seen > 4) { tracks.delete(id); pool.push(t); }
      drawStuck(c); props(c);
    },
    onEvent(e: SimEvent, c: ViewCtx) {
      if (e.e === 'hit' && (e.src === 'arrow' || e.src === 'bolt' || e.src === 'needle')) { const t = near(e.x, e.y, e.z, (k) => k in STICKS); if (!t || t.kind === 'firearrow' && Math.random() < 0.5) return; const en = c.state.enemies.find((q) => q.id === e.id); if (en) stick(t.kind, e.x, e.y, e.z, t.vx, t.vy, t.vz, rnd(1.4, 2.6), en, col('#f4ead6')); }
      else if (e.e === 'impact' && e.kind in STICKS && e.kind !== 'rainarrow') { if (fx.ground.isWater(e.x, e.z)) return; const t = near(e.x, e.y, e.z, (k) => k === e.kind); const a = Math.random() * 6.28; stick(e.kind, e.x, fx.ground.y(e.x, e.z), e.z, t ? t.vx : Math.cos(a), t ? Math.min(t.vy, -Math.hypot(t.vx, t.vz) * 0.35) : -2.5, t ? t.vz : Math.sin(a), rnd(1.6, 3), undefined, col('#f4ead6')); }
    },
  };
}
