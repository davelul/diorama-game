/** Places where something goes on. Ours light the ground or draw a rim on it and leave the middle readable; what belongs to foes and arenas always has the broken red-orange rim. */
import type * as THREE from 'three';
import { col, rnd } from '@/view/fx/common';
import { D } from '@/view/fx/decals';
import { C_BEADS, P as TOWER } from '@/view/fx/recipes';
import { P } from './palette';
import { lookQ, yawQ, Q } from '@/view/fx/solids';
import type { Area } from '../../types';
import type { MakeSystem } from '../types';
import { FK, FO } from './flats';
import { TAU, WHITE, kitOf } from './kit';
import { PK } from './paint';
import { SB } from './shapes';

/** progress for the shaders: grows in and leaves in fixed times, however long the area lasts (endless ones stay in the middle) */
const span = (t: number, dur: number, gi: number, go: number): number => { if (dur > 1e6) return t < gi ? 0.1 * t / gi : 0.5; const o = Math.min(go, dur * 0.4), i = Math.min(gi, dur * 0.3); return t < i ? 0.1 * t / i : t > dur - o ? 0.9 + 0.1 * Math.min(1, (t - dur + o) / o) : 0.5; };
const env = (t: number, dur: number, gi: number, go: number): number => { const a = Math.min(1, t / gi); return dur > 1e6 ? a : a * Math.min(1, Math.max(0, dur - t) / go); };
const C = { lamp: col('#ffc877'), lampRim: col('#ffd98a'), house: col('#ffe9a8'), sun: col('#ffe48a'), sunRim: col('#fff6cc'), frost: col('#8fd4ff'), snow: col('#ffffff'), note: col('#ffd45a'), sleep: col('#9fb0ff'), ink: col('#7a4ae8'), inkRim: col('#c9a6ff'), smoke: col('#b892f2'), moth: col('#e2ddf2'), steam: col('#eef4ff'), thread: col('#ff3a55'), threadLit: col('#ffd0d8'), seam: col('#ffc23c'), glue: col('#e8a83c'), pin: col('#d8e4ff'), webRim: col('#e8e2f0'), spore: col('#a8c23c'), sporeDot: col('#e8f29a'), dust: col('#c8ac86'), dustDot: col('#f0e0c0'), flame: col('#ffd884') };

export const areas: MakeSystem = (c0) => {
  const kit = kitOf(c0)!, { core, small, flats, under } = kit; let fires = 0, lights = 0, hush = 1;
  const some = (rate: number, dt: number): number => { const v = rate * dt * core.sprites.k; const f = Math.floor(v); return f + (Math.random() < v - f ? 1 : 0); };
  const ray = { x: 0, z: 0, len: 0 };
  /** a lane that starts at the middle of the area: beams and seams are drawn from their middle */
  const lane = (a: Area, x: number, z: number, dir: number, from: number): void => { ray.len = Math.max(0.5, a.len - from); const m = from + ray.len / 2; ray.x = x + Math.sin(dir) * m; ray.z = z + Math.cos(dir) * m; };
  const glow = (x: number, z: number, y: number, c: THREE.Color, i: number, r: number, pr: number): void => { if (lights++ < 5) c0.engine.lights.flash(x, kit.y(x, z) + y, z, c, i, r, pr); };
  return {
    update(c) {
      const A = c.alpha, now = c.now, dt = c.dt; fires = lights = 0; let burning = 0, cover = 0; for (const a of c.state.areas) if (a.owner >= 0) { if (a.kind === 'fire') burning += 5 + a.r * a.r * 2.4; if (!a.len && a.kind !== 'light' && kit.near(a.x, a.z, 0)) cover += a.r * a.r; }
      // the more of the picture they take together, the quieter each is: a seventh of it at full strength, then the same amount of paint is shared
      cover *= Math.PI / (3.2 * c.seen.hx * c.seen.hz); hush += (Math.min(1, Math.max(0.34, 0.14 / Math.max(0.01, cover))) - hush) * Math.min(1, dt * 3); const flame = Math.min(1, 130 / Math.max(1, burning));
      for (const a of c.state.areas) {
        const x = a.px + (a.x - a.px) * A, z = a.pz + (a.z - a.pz) * A; if (!kit.near(x, z, (a.len || a.r) + 1)) continue;
        let dd = (a.dir - a.pdir) % TAU; if (dd > Math.PI) dd -= TAU; else if (dd < -Math.PI) dd += TAU; const dir = a.pdir + dd * A, y = kit.y(x, z), t = Math.max(0, now - a.bornT), seed = (a.id * 0.618) % 1, q = kit.loud(a.owner), r = a.r, endless = a.dur > 1e6;
        switch (a.kind) {
          case 'fire': { if (a.v === 1 && a.owner >= 0) { /* steam of the flatiron */ under.push(PK.REEK, x, y, z, r, C.steam, WHITE, q * 0.45 * hush, span(t, a.dur, 0.2, 0.6), t, seed); if (Math.random() < dt * 5) core.puff(P.steam, 1, x, y + 0.2, z, 0.8, 0.8, r * 0.6, 0.8, null, null, 0, 0.7); break; } fires++; under.push(a.owner < 0 ? PK.LAVA : PK.BLAZE, x, y, z, r, WHITE, WHITE, q * hush, span(t, a.dur, 0.25, 0.5), t, seed, a.evolved ? 1 : 0); const live = env(t, a.dur, 0.2, 0.6); if (live < 0.1) break;
            for (let i = some((5 + r * r * 2.4) * flame * live, dt); i > 0; i--) { const u = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 0.92, px = x + Math.cos(u) * d, pz = z + Math.sin(u) * d; core.sprites.emit(P.flame, px, kit.y(px, pz), pz, a.evolved ? -Math.cos(u) * 1.6 : 0, 0.4, a.evolved ? -Math.sin(u) * 1.6 : 0, (a.evolved ? 1.35 : 1.1) * rnd(0.7, 1.15) * (1.1 - 0.35 * d / r), null, null, 0, 0.95); }
            for (let i = some(r * 0.7 * flame * live, dt); i > 0; i--) core.sprites.emit(P.ember, x + rnd(-r, r) * 0.6, y + 0.3, z + rnd(-r, r) * 0.6, 0, 1, 0, 1); if (fires <= 3) glow(x, z, 1.1, C.flame, 9 * live * (0.85 + 0.15 * Math.sin(now * 17 + seed * 9)), r * 2.6, 1.6); break; }
          case 'smoke': under.push(PK.REEK, x, y, z, r, C.smoke, WHITE, q * 0.8 * hush, span(t, a.dur, 0.35, 0.7), t, seed); for (let i = some(r * 0.8 / (burning ? 1.5 : 1), dt); i > 0; i--) core.sprites.emit(P.lavender, x + rnd(-r, r) * 0.6, y + 0.25, z + rnd(-r, r) * 0.6, rnd(-0.3, 0.3), 0.15, rnd(-0.3, 0.3), 0.7, null, null, 0, 0.7); break;
          case 'mothball': { under.push(PK.REEK, x, y, z, r, C.moth, WHITE, q * 0.75 * hush, span(t, a.dur, 0.35, 0.7), t, seed); const e = env(t, a.dur, 0.12, 0.3), k = 0.42 * e * (1 + 0.5 * Math.max(0, 1 - t * 5)); yawQ(seed * 6 + t); small.push(SB.MOTHBALL, x, y + k * 0.8, z, Q.x, Q.y, Q.z, Q.w, k, k, k, WHITE, WHITE, 1); break; }
          case 'frost': if (endless) { under.push(PK.HALO, x, y, z, r, C.frost, C.snow, q * 0.5 * Math.min(1, t * 3), 1, t, seed); if (Math.random() < dt * 5) core.wheel(P.rime, 1, x, z, r * 0.95, 0.5, -0.3, 0.3, 0.9, 0.8); } else { under.push(PK.COLD, x, y, z, r, C.frost, WHITE, q, span(t, a.dur, 0.15, 0.4), t, seed); if (Math.random() < dt * r * 2) core.puff(P.rime, 1, x, y + 0.3, z, 0.5, 0.8, r * 0.8, 0.9); } break;
          case 'blizzard': under.push(PK.GALE, x, y, z, r, C.frost, C.snow, q * Math.max(0.42, 0.7 * hush), span(t, a.dur, 0.5, 0.6), t, seed); for (let i = some(5 + r * 2, dt); i > 0; i--) { const u = Math.random() * TAU, d = r * rnd(0.35, 1), px = x + Math.cos(u) * d, pz = z + Math.sin(u) * d; core.sprites.emit(P.rime, px, kit.y(px, pz) + rnd(0.3, 2.4), pz, -Math.sin(u) * 6, 0.2, Math.cos(u) * 6, 1.05, null, null, 0, 0.8); } break;
          case 'lantern': { const own = a.to >= 0, beat = 0.5 + 0.5 * Math.sin(now * 7.8), k = env(t, a.dur, 0.3, 0.4); under.push(PK.LIGHT, x, y, z, r * (0.6 + 0.4 * k), C.lamp, C.lampRim, q * k, 0, t, seed, a.evolved ? 1 : 0.75, 0, 0, 0, beat * 0.4); if (q === 1) glow(x, z, own ? 1.5 : 1, C.lamp, 5 * k, r * 1.9, 1.7); break; }
          case 'lighthouse': { lane(a, x, z, dir, 0.7); const k = env(t, a.dur, 0.4, 0.4); under.push(PK.BEAM, ray.x, y, ray.z, r * 0.45, C.house, WHITE, q * k * 0.95, 0, t, seed, 2.2, 0.35, dir, ray.len / 2 + 0.3); glow(ray.x, ray.z, 1.6, C.house, 7 * k, 9, 1.6); break; }
          case 'sunmirror': case 'lens': { lane(a, x, z, dir, a.kind === 'lens' ? 0.5 : 0); const k = env(t, a.dur, 0.12, 0.2), end = 0.86 + 0.14 * Math.min(1, t * 8); under.push(PK.BEAM, ray.x, y, ray.z, Math.max(0.3, r * end), C.sun, C.sunRim, q * k, 0, t, seed, 1, 1, dir, ray.len / 2 + 0.3); const ex = x + Math.sin(dir) * a.len * rnd(0.2, 1), ez = z + Math.cos(dir) * a.len * rnd(0.2, 1); if (Math.random() < dt * 30 * core.sprites.k) core.puff(P.finespark, 1, ex, kit.y(ex, ez) + 0.15, ez, 1.6, 2.6, 0.2, 0.9); glow(ray.x, ray.z, 1.2, C.sun, 6 * k, 6, 1.6); break; }
          case 'blot': under.push(PK.MAW, x, y, z, r, C.ink, C.inkRim, q, span(t, a.dur, 0.3, 0.4), t, seed); for (let i = some(6, dt); i > 0; i--) { const u = Math.random() * TAU, px = x + Math.cos(u) * r, pz = z + Math.sin(u) * r; core.sprites.emit(P.drop, px, y + 0.3, pz, -Math.cos(u) * 4 - Math.sin(u) * 2, 1.4, -Math.sin(u) * 4 + Math.cos(u) * 2, 1, C.ink, C.inkRim); } break;
          case 'seam': lane(a, x, z, dir, 0); under.push(PK.SEAM, ray.x, y, ray.z, Math.max(0.5, r), a.evolved ? C.seam : C.seam, WHITE, q, Math.min(1, t / a.dur), t, seed, 0, 0, dir, ray.len / 2 + 0.3); break;
          case 'thread': { const e = env(t, a.dur, 0.06, 0.25), ex = x + Math.sin(dir) * a.len, ez = z + Math.cos(dir) * a.len; if (e < 0.03) break; core.thread(x, y + 0.42, z, ex, kit.y(ex, ez) + 0.42, ez, C.thread, 0.055 * (0.5 + 0.5 * e), 0.02 + 0.06 * (1 - e), 1, a.dur - t < 0.3 ? 0.12 : 0.03); lane(a, x, z, dir, 0); under.push(PK.HALO, x, y, z, 0.2, C.threadLit, WHITE, q * e * 0.8, 1, t, seed); break; }
          case 'notes': { const k = a.dur > 1e6 ? 0.5 : Math.min(1, t / a.dur), al = Math.min(1, t * 12) * Math.min(1, (1 - k) * 5), cc = a.evolved ? C.sleep : C.note; under.push(PK.STAFF, x, y, z, r, cc, WHITE, q * al, 0, t, seed, a.evolved ? 1 : 0); const n = Math.min(9, 3 + Math.floor(r * 0.9)); for (let i = 0; i < n; i++) { const b = i / n * TAU + seed * 6 + t * 0.5, px = x + Math.cos(b) * (r - 0.25), pz = z + Math.sin(b) * (r - 0.25), s = 0.85 * al * Math.min(1, r / 2); yawQ(Math.sin(t * 7 + i) * 0.3); small.push(SB.NOTE, px, kit.y(px, pz) + 0.35 + 0.18 * Math.sin(t * 9 + i * 2), pz, Q.x, Q.y, Q.z, Q.w, s, s, s, cc, cc, 1); } break; }
          case 'pinsring': { const n = Math.max(1, Math.round(a.v)), e = env(t, a.dur, 0.2, 0.3); for (let i = 0; i < n; i++) { const b = dir + i / n * TAU, sx = Math.sin(b), sz = Math.cos(b), px = x + sx * r, pz = z + sz * r; lookQ(sz * 0.6 + sx * 0.8, 0, -sx * 0.6 + sz * 0.8); const k = 1.25 * e; small.push(SB.PIN, px, kit.y(px, pz) + 0.75, pz, Q.x, Q.y, Q.z, Q.w, k, k, k, C_BEADS[i % C_BEADS.length], WHITE, 1); } flats.push(FK.WHIRL, FO.LYING, x, y + 0.7, z, dir + 0.35, r * 1.11, r * 1.11, C.pin, C.frost, q * 0.6 * e, 0, 0, n, 0, 0.045); if (a.evolved) under.push(PK.HALO, x, y, z, r, C.pin, WHITE, q * 0.35 * e, 1, t, seed); break; }
          case 'glue': core.decals.push(D.STICKY, x, y, z, r, r, seed * 6, C.glue, env(t, a.dur, 0.2, 0.4) * q, Math.min(0.98, t / Math.min(a.dur, 1e6)), t, seed); break;
          case 'light': { const k = env(t, a.dur, 0.5, 0.6); under.push(PK.LIGHT, x, y, z, r * (0.7 + 0.3 * k), C.lampRim, C.sunRim, k, 0, t, seed, 0.25, 0, 0, 0, 0.3); glow(x, z, 2.4, C.lamp, 12 * k, r * 2.2, 1.5); if (Math.random() < dt * 3) core.wheel(P.glint, 1, x, z, r * 0.7 * Math.random(), 0.3, 0, 0.8, 0.2, 0.7); break; }
          case 'web': core.decals.push(D.WEB, x, y, z, r, r, seed * 6, WHITE, 0.95 * env(t, a.dur, 0.15, 0.4), Math.min(0.98, t / a.dur), t, seed); under.push(PK.BAD, x, y, z, r, C.webRim, WHITE, 0.55, span(t, a.dur, 0.2, 0.4), t, seed, 2); break;
          case 'spores': under.push(PK.BAD, x, y, z, r, C.spore, C.sporeDot, 0.95, span(t, a.dur, 0.3, 0.5), t, seed, 1); if (Math.random() < dt * r * 1.6) core.puff(P.wisp, 1, x, y + 0.2, z, 0.3, 0.8, r * 0.7, 1.2, C.sporeDot, C.spore); break;
          case 'dust': under.push(PK.BAD, x, y, z, r, C.dust, C.dustDot, 0.9, span(t, a.dur, 0.25, 0.5), t, seed, 2); if (Math.random() < dt * r * 2.5) core.puff(P.dust, 1, x, y + 0.2, z, 0.6, 0.5, r * 0.7, 1.4, C.dustDot, C.dust); break;
          case 'lava': under.push(PK.LAVA, x, y, z, r, WHITE, WHITE, 1, span(t, a.dur, 0.25, 0.8), t, seed); if (Math.random() < dt * r * 1.5) core.puff(TOWER.ember, 1, x, y + 0.15, z, 0.4, 1.4, r * 0.7, 1.1); glow(x, z, 0.8, C.flame, 8, r * 2.4, 1.6); break;
          case 'ice': under.push(PK.ICE, x, y, z, r, WHITE, WHITE, 1, span(t, a.dur, 0.25, 0.5), t, seed); break;
        }
      }
    },
  };
};
