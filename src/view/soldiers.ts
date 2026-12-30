/** Everyone who marches for the players: tin rank and file, the drum corps, the nutcracker, Tinn's guards and the spectral stag. */
import * as THREE from 'three';
import { clamp01, damp, lerp, lerpAngle, smooth } from '@/core/math';
import type { Soldier } from '@/sim/types';
import { PLAYER_COLORS } from '@/core/palette';
import { Stags } from './figures/stag';
import { Troop, type TroopKind, type Wreck } from './figures/troops';
import type { ViewCtx, ViewSystem } from './types';

/** Drawn a little larger than the rules think they are, like the heroes. */
export const SOLDIER_SCALE = 1.2;
interface Unit { id: number; s: Soldier; row: number; x: number; y: number; vy: number; z: number; yaw: number; phase: number; mv: number; guard: number; born: number; seed: number; seen: number; ttl: number; hp: number; gone: number }
interface Fallen { kind: TroopKind; row: number; x: number; y: number; z: number; yaw: number; w: Wreck }

export function createSoldiers(ctx: ViewCtx): ViewSystem {
  const root = new THREE.Group(); ctx.engine.scene.add(root); const troops = new Map<TroopKind, Troop>(), units = new Map<number, Unit>(), fallen: Fallen[] = []; let stags: Stags | null = null, frame = 0, first = true; const stagRow = new Map<number, number>();
  const troop = (k: TroopKind): Troop => { let t = troops.get(k); if (!t) { t = new Troop(k); troops.set(k, t); root.add(t.mesh); } return t; };
  // sculpt everyone while the level loads, so that nothing hitches in a fight; the stag only if somebody can call it
  if (ctx.state.heroes.some((h) => h.hero === 'linnea')) { stags = new Stags(); root.add(stags.group); } (['tin', 'drummer', 'nutcracker', 'guard'] as const).forEach(troop);
  let seed = 7; const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tint = (t: Troop, s: Soldier, c: ViewCtx): void => { const h = c.state.heroes.find((q) => q.id === s.owner); t.uniforms.uPlayer.value.set(PLAYER_COLORS[h ? h.color % 4 : 0]); };
  const drop = (u: Unit, c: ViewCtx): void => {
    const k = u.s.kind as TroopKind, t = troop(k), size = t.spec.size * SOLDIER_SCALE; const back = u.s.dir + Math.PI + (rand() - 0.5) * 1.2; pose(t, u, c, 0); const rel = back - u.yaw; if (fallen.length > 26) { const f = fallen.shift()!; troops.get(f.kind)!.release(f.row); }
    fallen.push({ kind: k, row: u.row, x: u.x, y: u.y, z: u.z, yaw: u.yaw, w: t.shatter(Math.sin(rel), Math.cos(rel), 1.1, rand) }); c.vfx.burst({ kind: 'dust', x: u.x, y: u.y + 0.2 * size, z: u.z, count: k === 'nutcracker' ? 12 : 5 });
  };
  const pose = (t: Troop, u: Unit, c: ViewCtx, dt: number): void => { void dt; t.pose({ t: c.now, phase: u.phase, mv: u.mv, guard: u.guard, atk: Math.max(0, c.now - u.s.shotT), seed: u.seed, born: u.born }); };
  return {
    update(c) {
      frame++; const dt = c.dt, a = c.alpha;
      for (const s of c.state.soldiers) {
        const x = s.px + (s.x - s.px) * a, z = s.pz + (s.z - s.pz) * a, yaw = lerpAngle(s.pdir, s.dir, a); let u = units.get(s.id);
        if (!u) { let row = -1; if (s.kind === 'stag') { if (!stags) { stags = new Stags(); root.add(stags.group); } for (let i = 0; i < stags.rows; i++) if (![...stagRow.values()].includes(i)) { row = i; stagRow.set(s.id, i); break; } } else { const t = troop(s.kind); row = t.take(); tint(t, s, c); } u = { id: s.id, s, row, x, z, y: c.y(x, z), vy: 0, yaw, phase: (s.id * 0.37) % 1, mv: 0, guard: 0, born: first ? 9 : 0, seed: (s.id * 0.618) % 1, seen: frame, ttl: s.ttl, hp: s.hp, gone: 0 }; units.set(s.id, u); }
        const d = Math.hypot(x - u.x, z - u.z); u.s = s; u.seen = frame; u.ttl = s.ttl; u.hp = s.hp; u.x = x; u.z = z; u.yaw = yaw; u.born += dt;
        if (s.kind === 'stag') { u.phase = (u.phase + dt * 2.7) % 1; const gy = c.y(x, z); u.y = u.y + (gy - u.y) * (1 - Math.exp(-14 * dt)); if (u.row >= 0) stags!.put(u.row, x, u.y, z, yaw, 1.05, u.phase, smooth(0, 0.35, u.born), Math.exp(-Math.max(0, c.now - s.shotT) * 7)); continue; }
        const t = troop(s.kind), size = t.spec.size * SOLDIER_SCALE, gy = c.y(x, z); u.phase = (u.phase + d / (t.spec.hip * size * 2.3)) % 1; u.mv = damp(u.mv, d > dt * 0.4 ? clamp01(0.45 + s.moving * 0.55) : 0, 12, dt); u.guard = damp(u.guard, c.now - s.shotT < 1.6 ? 1 : 0, c.now - s.shotT < 1.6 ? 16 : 5, dt);
        u.vy -= 22 * dt; u.y += u.vy * dt; if (u.y <= gy) { u.y = u.y < gy - 0.02 ? lerp(u.y, gy, 1 - Math.exp(-18 * dt)) : gy; u.vy = 0; } if (u.row < 0) continue;
        pose(t, u, c, dt); t.put(u.row); t.place(u.row, x, u.y, z, yaw, SOLDIER_SCALE * lerp(0.35, 1, smooth(0, 0.22, u.born)));
      }
      for (const [id, u] of units) if (u.seen !== frame) {
        if (u.s.kind === 'stag') { u.gone += dt; const k = 1 - u.gone / 0.45; u.phase = (u.phase + dt * 2.7) % 1; u.x += Math.sin(u.yaw) * 15 * dt; u.z += Math.cos(u.yaw) * 15 * dt; if (k > 0 && u.row >= 0) { u.y = lerp(u.y, c.y(u.x, u.z), 0.2); stags!.put(u.row, u.x, u.y, u.z, u.yaw, 1.05, u.phase, k, 0); continue; } if (u.row >= 0) stags!.clear(u.row); stagRow.delete(id); units.delete(id); continue; }
        const t = troop(u.s.kind);
        if (u.ttl < 0.2 && u.row >= 0) { // their time is up: a salute, a hop, and back into the box
          if (u.gone === 0) c.vfx.burst({ kind: 'dust', x: u.x, y: u.y + 0.1, z: u.z, count: 5 }); u.gone += dt; const k = u.gone / 0.34; if (k < 1) { u.mv = 0; u.guard = 0; pose(t, u, c, dt); t.put(u.row); t.place(u.row, u.x, u.y + Math.sin(k * Math.PI) * 0.35, u.z, u.yaw + k * k * 5, SOLDIER_SCALE * (1 - k * k)); continue; } t.release(u.row);
        } else if (u.row >= 0) drop(u, c);
        units.delete(id);
      }
      for (let i = fallen.length - 1; i >= 0; i--) {
        const f = fallen[i], t = troops.get(f.kind)!, size = t.spec.size * SOLDIER_SCALE, sn = Math.sin(f.yaw), cs = Math.cos(f.yaw);
        if (t.settle(f.w, Math.min(dt, 0.04), (x, z) => (c.y(f.x + (x * cs + z * sn) * size, f.z + (z * cs - x * sn) * size) - f.y) / size)) { t.put(f.row); t.place(f.row, f.x, f.y, f.z, f.yaw, SOLDIER_SCALE); } else { t.release(f.row); fallen.splice(i, 1); }
      }
      stags?.sync(); first = false;
    },
    dispose() { ctx.engine.scene.remove(root); for (const t of troops.values()) t.dispose(); stags?.dispose(); units.clear(); },
  };
}
