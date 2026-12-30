/** Lingering ground effects: a painted-on footprint that shows exactly where it matters, plus whatever lives in it. Nothing here keeps state; every zone is a function of its id and age. */
import type { Zone } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { FL } from './fx/atlas';
import { col, rnd } from './fx/common';
import { D } from './fx/decals';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { SH } from './fx/shapes';
import { Q, lookQ, yawQ } from './fx/solids';
import type { SpriteDef } from './fx/sprites';

const h = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const FOG: SpriteDef = { ...R.P.lavender, life: [1.8, 2.8], size: [0.75, 1.1], grow: 1.5, opacity: 0.36, turb: 0.35, wind: 0.12, gravity: -0.05 };
const DREAM: SpriteDef = { ...FOG, color: '#c9d3ee', color2: '#6b7aa8', opacity: 0.38 };
const SAND: SpriteDef = { ...R.P.skirt, frames: [4, 5, 6, 7], life: [0.9, 1.6], size: [0.6, 1], opacity: 0.26, color: '#e6cd9c', color2: '#9c7a48' };
const SPORES: SpriteDef = { ...R.P.powder, frames: [FL.SPORE, FL.POWDER], life: [1.6, 2.8], size: [0.05, 0.1], gravity: -0.35, turb: 0.35, color: '#e4ebbd', color2: '#8fa56a' };

export function createZones(ctx: ViewCtx): ViewSystem {
  const fx = ctx.vfx.init(ctx), S = fx.sprites; let lights = 0;
  /** expected count per second → spawn a few inside the disc */
  const rate = (perSec: number, dt: number, f: (x: number, y: number, z: number, a: number) => void, z: Zone, inner = 0): void => { let n = perSec * dt * S.k; while (n > 0) { if (n >= 1 || Math.random() < n) { const a = Math.random() * 6.283, d = z.r * Math.sqrt(inner + (1 - inner) * Math.random()) * 0.94, x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d; if (fx.ground.edge(x, zz) > 0) f(x, fx.y(x, zz), zz, a); } n -= 1; } };
  const zone = (c: ViewCtx, z: Zone): void => {
    const dt = c.dt, k = Math.min(1, z.t / z.dur), y = fx.y(z.x, z.z), seed = h(z.id), area = z.r * z.r, fade = Math.min(1, z.t / 0.25) * Math.min(1, (z.dur - z.t) / 0.5), dec = (t: number, color: string, alpha = 1, r = z.r): void => fx.decals.push(t, z.x, y, z.z, r, r, 0, col(color), alpha, k, z.t, seed);
    switch (z.kind) {
      case 'fire': {
        dec(D.FIRE, '#ffffff', fade); const burn = fade * (0.6 + 0.4 * Math.min(1, (1 - k) * 3)); // two layers: a low licking carpet and a few tall tongues near the middle
        rate((12 + area * 8) * burn, dt, (x, yy, zz) => S.emit(R.P.flame, x, yy - 0.05, zz, rnd(-0.15, 0.15), 0.5, rnd(-0.15, 0.15), rnd(0.7, 1.2)), z); rate((3 + area * 1.7) * burn, dt, (x, yy, zz) => { const q = 1 - Math.hypot(x - z.x, zz - z.z) / z.r; S.emit(R.P.flame, z.x + (x - z.x) * 0.75, yy, z.z + (zz - z.z) * 0.75, 0, 1.1, 0, 1.15 + q * 1.15); }, z);
        rate(4 + area * 0.8, dt, (x, yy, zz) => S.emit(R.P.ember, x, yy + 0.3, zz, rnd(-0.4, 0.4), rnd(0.8, 2), rnd(-0.4, 0.4), 0.9), z); rate((0.8 + area * 0.2) * burn, dt, (x, yy, zz) => S.emit(R.P.smoke, x, yy + 0.9, zz, 0, 0.9, 0, 0.75, col('#5d5650'), col('#221f1d')), z);
        if (lights++ < 6) c.engine.lights.flash(z.x, y + 0.9 + z.r * 0.12, z.z, col('#ff8b30'), (3.5 + z.r * 3) * burn * (0.85 + 0.15 * Math.sin(c.now * 13 + seed * 40) * Math.sin(c.now * 7.7 + seed * 9)), 3.5 + z.r * 2, 1.6); break;
      }
      case 'smoke': case 'drowsy': {
        const dream = z.kind === 'drowsy'; dec(D.HAZE, dream ? '#7f8fc2' : '#8b6fc0', 0.95); const env = z.t < 0.5 ? 2.6 : z.dur - z.t < 1.2 ? 0 : 1;
        rate((2.4 + area * 0.85) * env, dt, (x, yy, zz, a) => { const sw = dream ? 0.55 : 0.16; S.emit(dream ? DREAM : FOG, x, yy + rnd(0.15, 0.55), zz, Math.cos(a) * sw + rnd(-0.1, 0.1), 0.05, -Math.sin(a) * sw + rnd(-0.1, 0.1), 0.8 + z.r * 0.07); }, z);
        if (dream) { if (Math.random() < 0.5 * dt) fx.texts.add('z', z.x + rnd(-1, 1) * z.r * 0.6, y + 0.8, z.z + rnd(-1, 1) * z.r * 0.6, col('#dfe4f6'), rnd(0.6, 0.95), 2, 0.8, 0); } else rate(0.5 + area * 0.1, dt, (x, yy, zz) => S.emit(R.P.petal, x, yy + 0.9, zz, 0, 0.7, 0, 0.42, col('#b79be0'), col('#6f4fa8')), z); break;
      }
      case 'frost': {
        dec(D.FROST, '#cfe6fa', 1); const n = Math.min(18, Math.round(3 + area * 0.9)); // crystals stand where the frost is oldest
        for (let i = 0; i < n; i++) { const a = h(z.id * 3 + i) * 6.283, d = Math.sqrt(h(z.id * 7 + i * 1.7)) * z.r * 0.86, x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d, t0 = 0.05 + d / z.r * 0.4, g = Math.min(1, Math.max(0, (z.t - t0) / 0.22)), o = g * (1 + 0.25 * Math.sin(g * Math.PI)) * Math.min(1, (z.dur - z.t) / 0.4), s = (0.4 + 0.5 * h(i * 5 + z.id)) * o; if (s < 0.02) continue; yawQ(a * 3); fx.light.push(SH.CRYSTAL, x, fx.y(x, zz), zz, Q.x, Q.y, Q.z, Q.w, s, s * (0.8 + 0.5 * h(i + 9)), s, col('#a9d4f5'), col('#eef8ff')); }
        rate(1.2 + area * 0.3, dt, (x, yy, zz) => S.emit(R.P.mist, x, yy + 0.15, zz, rnd(-0.3, 0.3), 0.05, rnd(-0.3, 0.3), 0.95), z); rate(1 + area * 0.2, dt, (x, yy, zz) => S.emit(R.P.glint, x, yy + 0.12, zz, 0, 0.1, 0, 0.6, col('#e6f3ff')), z); break;
      }
      case 'spore': {
        fx.decals.push(D.SPORE, z.x, y, z.z, z.r, z.r, 0, col('#5f7048'), 1, k, z.t, seed, col('#a9ba8e')); const n = Math.min(26, Math.round(6 + area * 1.6)); // pin mould, true to its name
        for (let i = 0; i < n; i++) { const a = h(z.id * 3.1 + i) * 6.283, d = Math.sqrt(h(z.id * 5.3 + i * 1.9)) * z.r * 0.8, x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d, g = Math.min(1, Math.max(0, (z.t - h(i + 2) * 0.6) / 0.4)) * Math.min(1, (z.dur - z.t) / 0.5), s = (0.3 + 0.45 * h(i * 3 + z.id)) * g; if (s < 0.03) continue; const w = 0.12 * Math.sin(c.now * 1.6 + i); lookQ(Math.sin(a * 2) * 0.25 + w, -1, Math.cos(a * 2) * 0.25 + w * 0.5); fx.light.push(SH.PIN, x, fx.y(x, zz) - 0.05, zz, Q.x, Q.y, Q.z, Q.w, s * 1.1, s * 1.1, s, col(i % 3 ? '#e9e6c4' : '#7d8a5a')); }
        rate(3 + area * 1.1, dt, (x, yy, zz) => S.emit(SPORES, x, yy + 0.2, zz, 0, 0.5, 0, 1), z); rate(0.8 + area * 0.25, dt, (x, yy, zz) => S.emit(R.P.lavender, x, yy + 0.3, zz, 0, 0.1, 0, 0.8, col('#b4c294'), col('#66774d')), z); break;
      }
      case 'web': dec(D.WEB, '#ffffff', 0.95); for (let i = 0; i < 3; i++) { const a = h(z.id + i) * 6.283, r0 = z.r * 0.95, x0 = z.x + Math.sin(a) * r0, z0 = z.z + Math.cos(a) * r0, x1 = z.x - Math.sin(a + 0.5) * r0, z1 = z.z - Math.cos(a + 0.5) * r0; fx.thread(x0, fx.y(x0, z0) + 0.1, z0, x1, fx.y(x1, z1) + 0.1, z1, col('#ffffff'), 0.014, -0.05, 0.02, 0.02); } break;
      case 'rainarrows': {
        dec(D.TARGET, '#efe3c6', 0.9); const N = Math.round(34 + area * 2.6), sx = 0.3, sz = 0.16; // shafts come in on one slant, quiver, stay a moment
        for (let i = 0; i < N; i++) { const t = z.t - (i + h(i * 1.3 + z.id)) / N * (z.dur - 0.3); if (t < -0.26 || t > 1.25) continue; const a = h(z.id * 3.7 + i * 1.1) * 6.283, d = Math.sqrt(h(z.id * 2.3 + i * 2.1)) * z.r * 0.97, gx = z.x + Math.sin(a) * d, gz = z.z + Math.cos(a) * d; if (fx.ground.edge(gx, gz) < 0.1) continue; const gy = fx.y(gx, gz), jx = sx + (h(i + 5) - 0.5) * 0.14, jz = sz + (h(i + 7) - 0.5) * 0.14;
          if (t < 0) { const u = -t * 38, x = gx - jx * u, yy = gy + u, zz = gz - jz * u; lookQ(jx, -1, jz, i); fx.light.push(SH.RAINARROW, x, yy, zz, Q.x, Q.y, Q.z, Q.w, 1, 1, 1, col('#ffffff')); fx.ribbons.begin(RB.STREAK, 0.055, col('#fff4dc'), 0.7); fx.ribbons.pt(x - jx * 4, yy + 4, zz - jz * 4, 0, 0.3); fx.ribbons.pt(x - jx * 0.6, yy + 0.6, zz - jz * 0.6, 1, 1); }
          else { const q = Math.exp(-t * 10) * 0.2 * Math.sin(t * 80), o = Math.min(1, (1.25 - t) / 0.2); lookQ(jx + q, -1, jz + q * 0.5, i); fx.light.push(SH.RAINARROW, gx + jx * 0.18, gy - 0.18, gz + jz * 0.18, Q.x, Q.y, Q.z, Q.w, o, o, o, col('#ffffff')); if (t - dt < 0) { fx.puff(R.P.dust, 1.4, gx, gy + 0.05, gz, 1, 0.7, 0.05, 0.6, fx.dust, null, 0, 0.7); if (i % 3 === 0) fx.toss(R.T.sliver, 1, gx, gy + 0.05, gz, 1.4, 2.4, col('#d8b27c'), col('#a87842'), 0.8); } } }
        break;
      }
      case 'static': dec(D.STATIC, '#8fbcff', 1); rate(1.2 + area * 0.16, dt, (x, yy, zz) => { const a = Math.random() * 6.283, l = rnd(0.7, 1.6), x1 = x + Math.cos(a) * l, z1 = zz + Math.sin(a) * l; fx.bolt(x, yy + 0.08, zz, x1, fx.y(x1, z1) + 0.12 + Math.random() * 0.4, z1, col('#7fb4ff'), 0.032, 0.16, 0); S.emit(R.P.cold, x1, fx.y(x1, z1) + 0.2, z1, rnd(-2, 2), 2, rnd(-2, 2), 0.9); }, z); if (Math.random() < 1.6 * dt) fx.flash(z.x, y + 0.7, z.z, '#8fbcff', 4, z.r + 2, 0.12, 0.5); break;
      case 'sticky': dec(D.STICKY, '#c98a1e', 1); break;
      case 'dust': dec(D.DUST, '#e2c894', 1); rate(5 + area * 1.1, dt, (x, yy, zz, a) => { const d = Math.hypot(x - z.x, zz - z.z), v = 2.2 + d * 0.5; S.emit(SAND, x, yy + rnd(0.15, 1.2), zz, Math.cos(a) * v, rnd(0, 0.5), -Math.sin(a) * v, 1.15); }, z, 0.2); rate(6 + area * 0.9, dt, (x, yy, zz, a) => S.emit(Math.random() < 0.6 ? R.P.sawdust : R.P.scale, x, yy + rnd(0.3, 2), zz, Math.cos(a) * 4.5, 0.8, -Math.sin(a) * 4.5, 1.1, col('#ecd6a2'), col('#a8814c')), z, 0.2); break;
      default: break; // 'mech': the diorama's own art tells the story
    }
  };
  return { update(c) { lights = 0; for (const z of c.state.zones) zone(c, z); } };
}
