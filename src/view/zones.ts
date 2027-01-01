/**
 * Lingering ground effects: a painted footprint that shows exactly where it matters, plus a few drawings that live in it.
 * The footprint carries the meaning (each kind has its own pattern, not only its own colour); what floats above it stays low, sparse
 * and near the rim, so pests, road and heroes stay readable inside. Nothing here keeps state; every zone is a function of its id and age.
 */
import type { Zone } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { FL } from './fx/atlas';
import { col, rnd } from './fx/common';
import { D } from './fx/decals';
import * as X from './fx/dolls';
import { lookOf, zoneBy } from './fx/looks';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { SH } from './fx/shapes';
import { Q, lookQ, yawQ } from './fx/solids';
import type { SpriteDef } from './fx/sprites';

const h = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** violet cloud that rolls along the edge of the smoke */
const FOG: SpriteDef = { ...R.P.lavender, life: [1.5, 2.3], size: [0.42, 0.72], grow: 1.35, opacity: 0.9, turb: 0.2, wind: 0.1, gravity: -0.03, drag: 0.5 };
/** sleepy mist: smaller, bluer, it drifts round and round */
const DREAM: SpriteDef = { ...FOG, size: [0.32, 0.54], color: '#dfe6ff', color2: '#93a5e6', opacity: 0.88 };
const SAND: SpriteDef = { ...R.P.skirt, life: [0.6, 1.1], size: [0.26, 0.46], opacity: 0.92, color: '#f6dfa8', color2: '#d0a060', drag: 1 };
const SPORES: SpriteDef = { ...R.P.powder, frames: [FL.SPORE, FL.POWDER], life: [1.4, 2.4], size: [0.1, 0.17], gravity: -0.35, turb: 0.35, color: '#f0f6b0', color2: '#9cc24a', glow: 0.7 };
const MILDEW: SpriteDef = { ...FOG, size: [0.2, 0.34], color: '#d6e89a', color2: '#8fae52', life: [0.9, 1.5] };

/** arrow rain on the move: where the middle was when each arrow was let go */
interface Walk { at: Float32Array; x: number; z: number; seen: number }
const CAP = 110;

export function createZones(ctx: ViewCtx): ViewSystem {
  const fx = ctx.vfx.init(ctx), S = fx.sprites, white = col('#ffffff'); let lights = 0, now = 0, dt = 0;
  /** the last spot found by `spot` */
  let px = 0, py = 0, pz = 0, pa = 0;
  /** how many this frame for an expected number per second */
  const some = (perSec: number): number => { const n = perSec * dt * S.k, f = Math.floor(n); return f + (Math.random() < n - f ? 1 : 0); };
  /** a random place in the ring inner..1 of the zone; false = off the diorama */
  const spot = (z: Zone, inner = 0, outer = 0.94): boolean => { pa = Math.random() * 6.283; const d = z.r * Math.sqrt(inner * inner + (outer * outer - inner * inner) * Math.random()); px = z.x + Math.sin(pa) * d; pz = z.z + Math.cos(pa) * d; if (fx.ground.edge(px, pz) <= 0) return false; py = fx.y(px, pz); return true; };
  const zone = (c: ViewCtx, z: Zone): void => {
    const k = Math.min(1, z.t / z.dur), y = fx.y(z.x, z.z), seed = h(z.id), area = z.r * z.r, rim = z.r * 2, left = z.dur - z.t, fade = Math.min(1, z.t / 0.25) * Math.min(1, left / 0.5);
    const mine = lookOf(c, z.owner)?.zones?.[z.kind]; if (mine) { mine(fx, z, k, c); return; }
    switch (z.kind) {
      case 'fire': {
        ground(z, D.FIRE, y, white, fade, k, seed); const burn = fade * (0.6 + 0.4 * Math.min(1, (1 - k) * 3)); // low tongues all over, a few tall ones near the middle
        for (let n = some((6 + area * 4.4) * burn); n > 0; n--) if (spot(z)) S.emit(R.P.flame, px, py - 0.05, pz, 0, 0.35, 0, rnd(0.8, 1.35));
        for (let n = some((2 + area * 1.2) * burn); n > 0; n--) if (spot(z, 0, 0.62)) S.emit(R.P.flame, px, py, pz, 0, 0.8, 0, rnd(1.7, 2.5));
        for (let n = some(2 + area * 0.4); n > 0; n--) if (spot(z)) S.emit(R.P.ember, px, py + 0.3, pz, rnd(-0.4, 0.4), rnd(0.8, 2), rnd(-0.4, 0.4), 1.1);
        for (let n = some((0.35 + area * 0.07) * burn); n > 0; n--) if (spot(z, 0, 0.6)) S.emit(R.P.smoke, px, py + 1.1, pz, 0, 0.9, 0, 0.7);
        if (lights++ < 6) c.engine.lights.flash(z.x, y + 0.9 + z.r * 0.12, z.z, col('#ff8b30'), (3 + z.r * 2.4) * burn * (0.9 + 0.1 * Math.sin(now * 9 + seed * 40)), 3.5 + z.r * 2, 1.6); break;
      }
      case 'smoke': case 'drowsy': {
        const dream = z.kind === 'drowsy'; ground(z, D.HAZE, y, col(dream ? '#a9b8ff' : '#a878f0'), fade, k, seed, white, dream ? 1 : 0);
        const env = z.t < 0.4 ? 2.6 : left < 1.1 ? 0 : 1, sw = dream ? 0.7 : 0.28; // the bank stands round the rim and rolls sideways; the middle keeps only small ones
        for (let n = some((1.2 + rim * 1.15) * env); n > 0; n--) if (spot(z, 0.78, 1)) S.emit(dream ? DREAM : FOG, px, py + 0.2, pz, Math.cos(pa) * sw, 0, -Math.sin(pa) * sw, 0.85 + z.r * 0.05);
        for (let n = some((0.4 + area * 0.09) * env); n > 0; n--) if (spot(z, 0, 0.7)) S.emit(dream ? DREAM : FOG, px, py + 0.15, pz, Math.cos(pa) * sw, 0, -Math.sin(pa) * sw, 0.55);
        if (dream) { if (Math.random() < 0.5 * dt) fx.texts.add('z', z.x + rnd(-1, 1) * z.r * 0.6, y + 0.8, z.z + rnd(-1, 1) * z.r * 0.6, col('#c6d0ff'), rnd(0.7, 1), 2, 1, 0); } else for (let n = some(0.4 + area * 0.06); n > 0; n--) if (spot(z)) S.emit(R.P.petal, px, py + 0.9, pz, 0, 0.7, 0, 0.6, col('#d9b8ff'), col('#8a5fd0')); break;
      }
      case 'frost': {
        ground(z, D.FROST, y, col('#d6ecff'), fade, k, seed); const n = Math.min(18, Math.round(3 + area * 0.9)); // crystals stand where the frost is oldest
        for (let i = 0; i < n; i++) { const a = h(z.id * 3 + i) * 6.283, d = Math.sqrt(h(z.id * 7 + i * 1.7)) * z.r * 0.86, x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d, t0 = 0.05 + d / z.r * 0.4, g = Math.min(1, Math.max(0, (z.t - t0) / 0.22)), o = g * (1 + 0.25 * Math.sin(g * Math.PI)) * Math.min(1, left / 0.4), s = (0.45 + 0.5 * h(i * 5 + z.id)) * o; if (s < 0.02) continue; yawQ(a * 3); fx.light.push(SH.CRYSTAL, x, fx.y(x, zz), zz, Q.x, Q.y, Q.z, Q.w, s, s * (0.8 + 0.5 * h(i + 9)), s, col('#9fd4ff'), white); }
        for (let m = some(0.5 + area * 0.1); m > 0; m--) if (spot(z, 0.6, 1)) S.emit(R.P.mist, px, py + 0.12, pz, rnd(-0.4, 0.4), 0.05, rnd(-0.4, 0.4), 0.75);
        for (let m = some(0.8 + area * 0.16); m > 0; m--) if (spot(z)) S.emit(R.P.glint, px, py + 0.15, pz, 0, 0.1, 0, 0.75, white); break;
      }
      case 'spore': {
        ground(z, D.SPORE, y, col('#6f8a3c'), 1, k, seed, col('#d2e07a')); const n = Math.min(22, Math.round(5 + area * 1.2)); // pin mould, true to its name
        for (let i = 0; i < n; i++) { const a = h(z.id * 3.1 + i) * 6.283, d = Math.sqrt(h(z.id * 5.3 + i * 1.9)) * z.r * 0.8, x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d, g = Math.min(1, Math.max(0, (z.t - h(i + 2) * 0.6) / 0.4)) * Math.min(1, left / 0.5), s = (0.35 + 0.5 * h(i * 3 + z.id)) * g; if (s < 0.03) continue; const w = 0.12 * Math.sin(now * 1.6 + i); lookQ(Math.sin(a * 2) * 0.25 + w, -1, Math.cos(a * 2) * 0.25 + w * 0.5); fx.light.push(SH.PIN, x, fx.y(x, zz) - 0.05, zz, Q.x, Q.y, Q.z, Q.w, s * 1.4, s * 1.4, s, col(i % 3 ? '#f2f0b4' : '#8fb04a')); }
        for (let m = some(1.4 + area * 0.5); m > 0; m--) if (spot(z)) S.emit(SPORES, px, py + 0.2, pz, 0, 0.5, 0, 1);
        for (let m = some(0.5 + rim * 0.3); m > 0; m--) if (spot(z, 0.75, 1)) S.emit(MILDEW, px, py + 0.2, pz, 0, 0.1, 0, 1); break;
      }
      case 'web': ground(z, D.WEB, y, white, fade, k, seed); for (let i = 0; i < 3; i++) { const a = h(z.id + i) * 6.283, r0 = z.r * 0.95, x0 = z.x + Math.sin(a) * r0, z0 = z.z + Math.cos(a) * r0, x1 = z.x - Math.sin(a + 0.5) * r0, z1 = z.z - Math.cos(a + 0.5) * r0; fx.thread(x0, fx.y(x0, z0) + 0.1, z0, x1, fx.y(x1, z1) + 0.1, z1, white, 0.03, -0.05, 0.2, 0.02); } break;
      case 'rainarrows': arrows(z, y, k, seed, area); break;
      case 'static': ground(z, D.STATIC, y, col('#7fb4ff'), fade, k, seed); for (let n = some(0.9 + area * 0.1); n > 0; n--) if (spot(z)) { const a = Math.random() * 6.283, l = rnd(0.9, 1.9), x1 = px + Math.cos(a) * l, z1 = pz + Math.sin(a) * l, y1 = fx.y(x1, z1) + 0.12; fx.bolt(px, py + 0.1, pz, x1, y1 + Math.random() * 0.5, z1, col('#3f8cff'), 0.12, 0.17, 0); S.emit(R.P.zap, x1, y1 + 0.1, z1, 0, 0, 0, 0.45); } break;
      case 'sticky': ground(z, D.STICKY, y, col('#e09a1c'), 1, k, seed); break;
      case 'dust': ground(z, D.DUST, y, col('#f0d08c'), fade, k, seed); // everything runs round the eye of the storm
        for (let n = some(3 + rim * 1.8); n > 0; n--) if (spot(z, 0.62, 1)) { const v = 3.4 + z.r * 0.35; S.emit(SAND, px, py + rnd(0.15, 0.8), pz, Math.cos(pa) * v, rnd(0, 0.5), -Math.sin(pa) * v, 1.1); }
        for (let n = some(4 + area * 0.4); n > 0; n--) if (spot(z, 0.2, 1)) S.emit(R.P.sawdust, px, py + rnd(0.3, 1.6), pz, Math.cos(pa) * 5, 1, -Math.sin(pa) * 5, 1.4, col('#fff0c0'), col('#c89858')); break;
      case 'seam': X.seam(fx, z.id, z.x, z.z, z.r, z.dir ?? 0, z.t, z.dur); break;
      case 'blot': X.blot(fx, z.id, z.x, z.z, z.r, z.t, z.dur); break;
      case 'ink': ground(z, D.BLOTCH, y, col(X.NIGHTINK), 1, k, seed, col(X.VIOLET), 1); for (let n = some(0.8 + area * 0.12); n > 0; n--) if (spot(z, 0, 0.8)) S.emit(R.P.firefly, px, py + 0.15, pz, 0, 0.7, 0, 0.9, col('#e2ccff'), col('#8a4dff')); break;
      default: zoneBy(z.kind)?.(fx, z, k, c); break; // new kinds. 'mech': the diorama's own art tells the story
    }
  };
  const ground = (z: Zone, type: number, y: number, c: ReturnType<typeof col>, alpha: number, k: number, seed: number, c2 = white, p = 0): void => fx.decals.push(type, z.x, y, z.z, z.r, z.r, 0, c, alpha, k, z.t, seed, c2, p);
  const walks = new Map<number, Walk>(), idle: Walk[] = [], forget = (w: Walk, id: number): void => { if (now - w.seen > 0.5) { walks.delete(id); idle.push(w); } };
  /** arrow rain: shafts come in on one slant with a clean streak, strike with a small star, quiver, stay a moment */
  const arrows = (z: Zone, y: number, k: number, seed: number, area: number): void => {
    let w = walks.get(z.id); if (!w) { w = idle.pop() ?? { at: new Float32Array(CAP * 2), x: 0, z: 0, seen: 0 }; w.at.fill(NaN); w.x = z.x; w.z = z.z; walks.set(z.id, w); } w.seen = now; const f = 1 - Math.exp(-14 * dt); w.x += (z.x - w.x) * f; w.z += (z.z - w.z) * f; // the target may walk along: arrows stay where they fell
    fx.decals.push(D.TARGET, w.x, y, w.z, z.r, z.r, 0, col('#d8f08a'), Math.min(1, (z.dur - z.t) / 0.4), k, z.t, seed); const N = Math.min(CAP, Math.round(26 + area * 2)), sx = 0.3, sz = 0.16;
    for (let i = 0; i < N; i++) {
      const t = z.t - (i + h(i * 1.3 + z.id)) / N * (z.dur - 0.3); if (t < -0.26 || t > 1.05) continue; if (Number.isNaN(w.at[i * 2])) { w.at[i * 2] = w.x; w.at[i * 2 + 1] = w.z; } const a = h(z.id * 3.7 + i * 1.1) * 6.283, d = Math.sqrt(h(z.id * 2.3 + i * 2.1)) * z.r * 0.97, gx = w.at[i * 2] + Math.sin(a) * d, gz = w.at[i * 2 + 1] + Math.cos(a) * d; if (fx.ground.edge(gx, gz) < 0.1) continue; const gy = fx.y(gx, gz), jx = sx + (h(i + 5) - 0.5) * 0.14, jz = sz + (h(i + 7) - 0.5) * 0.14;
      if (t < 0) { const u = -t * 38, x = gx - jx * u, yy = gy + u, zz = gz - jz * u; lookQ(jx, -1, jz, i); fx.light.push(SH.RAINARROW, x, yy, zz, Q.x, Q.y, Q.z, Q.w, 1.1, 1.1, 1.1, white); fx.ribbons.begin(RB.STREAK, 0.085, col('#f4ffc0'), 1, 1); fx.ribbons.pt(x - jx * 4.6, yy + 4.6, zz - jz * 4.6, 1, 0.05); fx.ribbons.pt(x - jx * 0.6, yy + 0.6, zz - jz * 0.6, 1, 1); fx.ribbons.pt(x, yy, zz, 1, 0.3); }
      else { const q = Math.exp(-t * 10) * 0.2 * Math.sin(t * 60), o = Math.min(1, (1.05 - t) / 0.15); lookQ(jx + q, -1, jz + q * 0.5, i); fx.light.push(SH.RAINARROW, gx + jx * 0.18, gy - 0.18, gz + jz * 0.18, Q.x, Q.y, Q.z, Q.w, o, o, o, white); if (t - dt < 0) { S.emit(R.P.star, gx, gy + 0.12, gz, 0, 1, 0, 0.62, col('#f8ffd0'), col('#9ad04a')); if (i % 2 === 0) fx.puff(R.P.dust, 1, gx, gy + 0.05, gz, 1, 0.6, 0.05, 0.7, fx.dust, null, 0, 0.7); } }
    }
  };
  return { update(c) { lights = 0; dt = c.dt; now = c.now; for (const z of c.state.zones) zone(c, z); if (walks.size) walks.forEach(forget); } };
}
