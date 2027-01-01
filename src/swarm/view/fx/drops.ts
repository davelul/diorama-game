/** Glimmers and finds. A glimmer lies and winks; once it is fetched it hops up, swings out to one side and streaks home. The rest is found, not earned: ten small proud things on a ring of light, chests under a beam. */
import type * as THREE from 'three';
import { col, rnd } from '@/view/fx/common';
import { yawQ, mulQ, Q } from '@/view/fx/solids';
import { P } from './palette';
import type { DropKind } from '../../types';
import type { MakeSystem } from '../types';
import { FK, FO } from './flats';
import { WHITE, kitOf } from './kit';
import { PK } from './paint';
import { SB, ST } from './shapes';

/** a glimmer on its way: where it left the ground, to which side it swings */
interface Flight { d0: number; side: number; t: number; seen: number; x: number; y: number; z: number }
/** what a find does while it lies there: turns about itself, swings, rolls round its own middle; or only leans from side to side */
interface Find { shape: number; size: number; color: THREE.Color; y: number; turn?: number; swing?: number; roll?: number; glow?: number }
const FIND: Partial<Record<DropKind, Find>> = {
  jam: { shape: ST.JAM, size: 1.1, color: col('#ffb04a'), y: 0.08 }, magnet: { shape: ST.MAGNET, size: 1.15, color: col('#8fb8ff'), y: 0.1, turn: 1.5 }, firework: { shape: ST.ROCKET, size: 1, color: col('#dfe8ff'), y: 0.06, turn: 0.7 }, bell: { shape: ST.BELL, size: 1.05, color: col('#ffc98a'), y: 0.1, swing: 0.3 }, sugar: { shape: ST.SWEET, size: 1.05, color: col('#ffe04a'), y: 0.04, glow: 1.35 },
  mushroom: { shape: ST.MUSHROOM, size: 1.05, color: col('#ff8a7a'), y: 0.02 }, cloak: { shape: ST.CLOAK, size: 1.1, color: col('#a8b8ff'), y: 0.08 }, lens2x: { shape: ST.LENS, size: 1.1, color: col('#9fdcff'), y: 0.08, roll: 1.2 }, ward: { shape: ST.WARD, size: 1.12, color: col('#7ab4f0'), y: 0.06 }, purse: { shape: ST.PURSE, size: 0.95, color: col('#ffc93c'), y: 0.03 },
};
/** both are of dark wood with corners of gold; the rich one is redder, brighter, and has the dragon on its lid */
export const CHEST = { wood: col('#6e4838'), band: col('#e9b64e'), gold: col('#8c3c3a'), goldBand: col('#ffd45a'), dragon: col('#ffe08a'), light: col('#ffd98a'), rich: col('#ffb84a') };
const GOLD = col('#ffc93c'), TIER: Partial<Record<DropKind, number>> = { glim1: 0, glim2: 1, glim3: 2 }, SIZE = [0.23, 0.29, 0.4];

export const drops: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, glims, small, things, flats, under } = kit, fly = new Map<number, Flight>(), pool: Flight[] = []; let frame = 0;
  return {
    update(c) {
      frame++; const A = c.alpha, now = c.now; let beams = 0;
      for (const d of c.state.drops) {
        const x = d.px + (d.x - d.px) * A, z = d.pz + (d.z - d.pz) * A, home = d.to >= 0; if (!kit.near(x, z, home ? 3 : 1)) continue;
        const tier = TIER[d.kind], seed = (d.id * 0.618) % 1, age = Math.max(0, now - d.bornT), born = Math.min(1, age / 0.34), hop = Math.sin(Math.PI * born) * 0.9, g = kit.y(x, z);
        if (tier !== undefined) {
          const size = SIZE[tier] * (0.4 + 0.6 * born); if (!home) { glims.push(tier, x, g + 0.34 + 0.05 * Math.sin(now * 2.6 + seed * 6) + hop, z, size, seed, 1); continue; }
          const h = kit.hero(d.to); if (!h) continue; const hx = kit.hx(h), hz = kit.hz(h), ax = hx - x, az = hz - z, D = Math.sqrt(ax * ax + az * az) || 0.001; let f = fly.get(d.id);
          if (!f) { f = pool.pop() ?? ({} as Flight); f.d0 = Math.max(0.6, D); f.side = seed < 0.5 ? -1 : 1; f.t = 0; f.x = x; f.y = g + 0.34; f.z = z; fly.set(d.id, f); } f.seen = frame; f.t += c.dt; if (D > f.d0) f.d0 = D;
          const u = 1 - D / f.d0, s = Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.03)), w = f.side * Math.min(2.1, f.d0 * 0.26) * s * (0.55 + 0.9 * ((seed * 7) % 1)), px = x + az / D * w, pz = z - ax / D * w, py = kit.y(px, pz) + 0.34 + (0.6 + 0.45 * seed) * s + 0.66 * u * u;
          const k = c.dt > 0 ? Math.min(1, c.dt * 11) : 0; f.x += (px - f.x) * k; f.y += (py - f.y) * k; f.z += (pz - f.z) * k; let tx = px - f.x, ty = py - f.y, tz = pz - f.z; const L = Math.sqrt(tx * tx + ty * ty + tz * tz), M = 1.9; if (L > M) { tx *= M / L; ty *= M / L; tz *= M / L; }
          glims.push(tier, px, py, pz, size * 0.86, seed, 1, true, tx, ty, tz); continue;
        }
        const bob = 0.06 * Math.sin(now * 2.2 + seed * 6), sc = born < 1 ? 0.5 + 0.5 * born + 0.25 * Math.sin(Math.PI * born) : 1, lift = home ? 0.7 : 0;
        if (d.kind === 'coin') { yawQ(now * 3.4 + seed * 6); mulQ(Q.x, Q.y, Q.z, Q.w, Math.sin(Math.PI / 4), 0, 0, Math.cos(Math.PI / 4)); small.push(SB.COIN, x, g + 0.36 + hop + bob + lift, z, Q.x, Q.y, Q.z, Q.w, 0.27 * sc, 0.27 * sc, 0.27 * sc, GOLD, WHITE, 1.1); if (home) flats.push(FK.STREAK, FO.LYING, x, g + 0.9, z, 0, 0.06, 0.2, GOLD, GOLD, 0.5, 0, 0, 0.5); continue; }
        if (d.kind === 'chest' || d.kind === 'goldchest') {
          const rich = d.kind === 'goldchest', land = age < 0.5 ? Math.abs(Math.cos(age / 0.5 * Math.PI * 1.5)) * (1 - age / 0.5) * 2.4 : 0, k = (rich ? 1.12 : 0.95), wood = rich ? CHEST.gold : CHEST.wood, band = rich ? CHEST.goldBand : CHEST.band, jig = Math.max(0, Math.sin(now * 1.9 + seed * 6) - 0.9) * 8 * Math.sin(now * 46) * 0.05, yaw = 0.32 + jig;
          yawQ(yaw); things.push(ST.CHEST, x, g + land, z, Q.x, Q.y, Q.z, Q.w, k, k, k, wood, band, 1); const hy = 0.64 * k; things.push(ST.LID, x - Math.sin(yaw) * 0.43 * k, g + land + hy, z - Math.cos(yaw) * 0.43 * k, Q.x, Q.y, Q.z, Q.w, k, k, k, wood, band, 1); if (rich) things.push(ST.DRAGON, x - Math.sin(yaw) * 0.43 * k, g + land + hy, z - Math.cos(yaw) * 0.43 * k, Q.x, Q.y, Q.z, Q.w, k, k, k, CHEST.dragon, WHITE, 1);
          under.push(PK.FIND, x, g, z, 1.35 * k, CHEST.light, WHITE, 1, 0, now + seed, seed); if (beams++ < 5) flats.push(FK.COLUMN, FO.STANDING, x, g + 0.4, z, 0, 0.62 * k, rich ? 4.6 : 3.7, rich ? CHEST.rich : CHEST.light, CHEST.rich, rich ? 0.8 : 0.62, Math.min(1, age * 1.6), seed, 1.5, 1); if (Math.random() < c.dt * (rich ? 4 : 2)) core.wheel(P.glint, 1, x, z, 0.8, 0.9, 0, 0.7, 0, 0.7); c.engine.lights.flash(x, g + 1.4, z, CHEST.light, 6, 5, 1.5); continue;
        }
        const f = FIND[d.kind]; if (!f) continue; yawQ(f.turn ? now * f.turn + seed * 6 : Math.sin(now * 0.9 + seed * 6) * 0.5); mulQ(-0.27, 0, 0, 0.963, Q.x, Q.y, Q.z, Q.w); const k = f.size * sc; let ox = 0, oy = 0; // leaning back: its face is turned to the one who looks down at it
        const w = f.swing ? f.swing * Math.sin(now * 3 + seed * 6) : f.roll ? now * f.roll : 0; if (w) { const s = Math.sin(w / 2), c2 = Math.cos(w / 2); mulQ(Q.x, Q.y, Q.z, Q.w, 0, 0, s, c2); if (f.roll) { /* about its middle, half a unit up */ ox = Math.sin(w) * 0.5 * k; oy = (1 - Math.cos(w)) * 0.5 * k; } }
        things.push(f.shape, x + ox, g + f.y + bob + hop + 0.06 + lift + oy * 0.88, z - oy * 0.47, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, f.glow ?? 1); if (!home) under.push(PK.FIND, x, g, z, d.kind === 'purse' ? 0.62 : 0.82, f.color, WHITE, 1, 0, now + seed * 9, seed); if (Math.random() < c.dt * 1.2) core.sprites.emit(P.glint, x + rnd(-0.4, 0.4), g + rnd(0.4, 1.1), z + 0.3, 0, 0.2, 0, 0.6, f.color);
      }
      if (fly.size && frame % 8 === 0) for (const [id, f] of fly) if (f.seen < frame - 2) { fly.delete(id); pool.push(f); }
    },
  };
};
