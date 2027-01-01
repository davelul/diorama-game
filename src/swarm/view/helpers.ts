/** Those who fight beside the players at night: small knights with bows, stone guards, the horn blower, the sky guard and the riders of the Wild Hunt from the tower game; the dragon, the wolf and the copies are in pets.ts, the magpie who sells things in magpie.ts. */
import * as THREE from 'three';
import { clamp01, damp, lerp, lerpAngle, smooth } from '@/core/math';
import { PLAYER_COLORS } from '@/core/palette';
import { Stags } from '@/view/figures/stag';
import { Troop, type TroopKind, type Wreck } from '@/view/figures/troops';
import { SOLDIER_SCALE } from '@/view/soldiers';
import type { Helper } from '../types';
import type { CrowdView } from './crowd';
import type { FiguresView } from './figures';
import { makePets } from './pets';
import type { SwarmCtx, SwarmSystem } from './types';

interface Unit { id: number; kind: Helper['kind']; owner: number; shotT: number; row: number; x: number; y: number; vy: number; z: number; yaw: number; phase: number; mv: number; guard: number; born: number; seed: number; seen: number; ttl: number; gone: number }
interface Fallen { kind: TroopKind; row: number; x: number; y: number; z: number; yaw: number; w: Wreck }
const DUST = '#d9cbb0';

export function makeHelpers(ctx: SwarmCtx, crowd: CrowdView, figures: FiguresView): SwarmSystem {
  const root = new THREE.Group(), troops = new Map<TroopKind, Troop>(), units = new Map<number, Unit>(), fallen: Fallen[] = [], stags = new Stags('hunt'), pets = makePets(ctx, crowd, figures), herd: (number | null)[] = Array.from({ length: stags.rows }, () => null); let frame = 0, seed = 7; root.name = 'helpers'; ctx.engine.scene.add(root); root.add(stags.group);
  for (const k of ['tin', 'drummer', 'nutcracker', 'guard'] as const) { const t = new Troop(k, 'night'); troops.set(k, t); root.add(t.mesh); } const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pose = (t: Troop, u: Unit, now: number): void => t.pose({ t: now, phase: u.phase, mv: u.mv, guard: u.guard, atk: Math.max(0, now - u.shotT), seed: u.seed, born: u.born });
  const break_ = (u: Unit, c: SwarmCtx): void => { const k = u.kind as TroopKind, t = troops.get(k)!, back = u.yaw + Math.PI + (rand() - 0.5) * 1.2; pose(t, u, c.now); if (fallen.length > 26) { const f = fallen.shift()!; troops.get(f.kind)!.release(f.row); } fallen.push({ kind: k, row: u.row, x: u.x, y: u.y, z: u.z, yaw: u.yaw, w: t.shatter(Math.sin(back - u.yaw), Math.cos(back - u.yaw), 1.1, rand) }); };
  return {
    update(c) {
      frame++; pets.update(c); const dt = c.dt, a = c.alpha, now = c.now;
      for (const s of c.state.helpers) {
        if (s.kind === 'magpie') continue; const x = s.px + (s.x - s.px) * a, z = s.pz + (s.z - s.pz) * a, yaw = lerpAngle(s.pdir, s.dir, a); if (pets.take(s, x, z, yaw, c)) continue; if (s.kind !== 'stag' && !troops.has(s.kind as TroopKind)) continue; /* somebody from a later night than this picture knows */ let u = units.get(s.id); if (u && u.kind !== s.kind) { units.delete(s.id); u = undefined; }
        if (!u) { let row = -1; if (s.kind === 'stag') { row = herd.indexOf(null); if (row >= 0) herd[row] = s.id; } else { const t = troops.get(s.kind as TroopKind)!; row = t.take(); const h = c.state.heroes[s.owner]; t.uniforms.uPlayer.value.set(PLAYER_COLORS[h ? h.color % 4 : 0]); } u = { id: s.id, kind: s.kind, owner: s.owner, shotT: s.shotT, row, x, z, y: c.y(x, z), vy: 0, yaw, phase: (s.id * 0.37) % 1, mv: 0, guard: 0, born: Math.max(0, now - s.bornT), seed: (s.id * 0.618) % 1, seen: frame, ttl: s.ttl, gone: 0 }; units.set(s.id, u); if (s.kind !== 'stag' && u.born < 0.5) crowd.puff(x, u.y + 0.4, z, 0.55, DUST, u.seed, 0.35); }
        const d = Math.hypot(x - u.x, z - u.z), g = c.y(x, z); u.seen = frame; u.shotT = s.shotT; u.ttl = s.ttl; u.x = x; u.z = z; u.yaw = yaw; u.born += dt; if (u.row < 0) continue;
        if (s.kind === 'stag') { u.phase = (u.phase + dt * 2.7) % 1; u.y += (g - u.y) * (1 - Math.exp(-14 * dt)); stags.put(u.row, x, u.y, z, yaw, 1.25, u.phase, smooth(0, 0.25, u.born), Math.exp(-Math.max(0, now - s.shotT) * 7)); continue; }
        const t = troops.get(s.kind as TroopKind)!, size = t.spec.size * SOLDIER_SCALE, busy = now - s.shotT < 1.6; u.phase = (u.phase + d / (t.spec.hip * size * 2.3)) % 1; u.mv = damp(u.mv, d > dt * 0.4 ? clamp01(0.45 + s.moving * 0.55) : 0, 12, dt); u.guard = damp(u.guard, busy ? 1 : 0, busy ? 16 : 5, dt); u.vy -= 22 * dt; u.y += u.vy * dt; if (u.y <= g) { u.y = u.y < g - 0.02 ? lerp(u.y, g, 1 - Math.exp(-18 * dt)) : g; u.vy = 0; }
        pose(t, u, now); t.put(u.row); t.place(u.row, x, u.y, z, yaw, SOLDIER_SCALE * lerp(0.35, 1, smooth(0, 0.22, u.born))); crowd.ground.add(x, g, z, yaw, 0.42 * size, 0.42 * size, 0, 0.36);
      }
      for (const [id, u] of units) if (u.seen !== frame) {
        u.gone += dt; if (u.kind === 'stag') { const k = 1 - u.gone / 0.45; u.phase = (u.phase + dt * 2.7) % 1; u.x += Math.sin(u.yaw) * 15 * dt; u.z += Math.cos(u.yaw) * 15 * dt; if (k > 0 && u.row >= 0) { u.y = lerp(u.y, c.y(u.x, u.z), 0.2); stags.put(u.row, u.x, u.y, u.z, u.yaw, 1.25, u.phase, k, 0); continue; } if (u.row >= 0) { stags.clear(u.row); herd[u.row] = null; } units.delete(id); continue; }
        const t = troops.get(u.kind as TroopKind)!; if (u.ttl < 0.2 && u.row >= 0) { const k = u.gone / 0.34; /* its time is up: a salute, a hop, and gone */ if (k < 1) { u.mv = u.guard = 0; pose(t, u, now); t.put(u.row); t.place(u.row, u.x, u.y + Math.sin(k * Math.PI) * 0.35, u.z, u.yaw + k * k * 5, SOLDIER_SCALE * (1 - k * k)); continue; } t.release(u.row); crowd.puff(u.x, u.y + 0.3, u.z, 0.4, DUST, u.seed, 0.3); } else if (u.row >= 0) break_(u, c); units.delete(id);
      }
      for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i], t = troops.get(f.kind)!, size = t.spec.size * SOLDIER_SCALE, sn = Math.sin(f.yaw), cs = Math.cos(f.yaw); if (t.settle(f.w, Math.min(dt, 0.04), (x, z) => (c.y(f.x + (x * cs + z * sn) * size, f.z + (z * cs - x * sn) * size) - f.y) / size)) { t.put(f.row); t.place(f.row, f.x, f.y, f.z, f.yaw, SOLDIER_SCALE); } else { t.release(f.row); fallen.splice(i, 1); } }
      stags.sync(); pets.finish(c);
    },
    onEvent(e, c) { pets.onEvent?.(e, c); }, warm: () => pets.warm?.() ?? [],
    dispose() { pets.dispose?.(); root.removeFromParent(); for (const t of troops.values()) t.dispose(); stags.dispose(); units.clear(); },
  };
}
