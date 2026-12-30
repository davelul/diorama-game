/** Brass buttons, drops of lamp oil and charged beads. They hop out of a pest, spin where they lie, wink, and swoop to whoever walks past. */
import * as THREE from 'three';
import type { Pickup } from '@/sim/types';
import type { ViewCtx, ViewSystem } from './types';
import { col, rnd } from './fx/common';
import * as R from './fx/recipes';
import { RB } from './fx/ribbons';
import { RS, SH } from './fx/shapes';
import { Q, mulQ, yawQ } from './fx/solids';

const BRASSES = ['#f0b64e', '#e2a33c', '#f4c56a', '#d99a35'].map((c) => new THREE.Color(c)), ENAMELS = ['#b3261e', '#1f5f78', '#3f6b3a'].map((c) => new THREE.Color(c));
const T = [0.52, 0.3, 0.17], H = [1.35, 0.42, 0.12];
/** bounce height at age t after hopping out: three decaying arcs */
function hop(t: number): number { for (let i = 0; i < 3; i++) { if (t < T[i]) { const k = t / T[i]; return H[i] * 4 * k * (1 - k); } t -= T[i]; } return 0; }

export function createPickups(ctx: ViewCtx): ViewSystem {
  const fx = ctx.vfx.init(ctx), simple = ctx.engine.quality.particles < 0.5, fly = new Map<number, { t: number; y: number; seen: number }>(); let frame = 0; const sweep = (f: { seen: number }, id: number): void => { if (frame - f.seen > 2) fly.delete(id); };
  const one = (c: ViewCtx, p: Pickup): void => {
    const a = c.alpha, x = p.px + (p.x - p.px) * a, z = p.pz + (p.z - p.pz) * a, age = Math.max(0, c.now - p.bornT), seed = (p.id * 0.61803) % 1, g = fx.y(x, z), big = p.kind === 'bigcoin';
    let y = g + hop(age * (0.92 + seed * 0.2)), lean = 0.3, sp = 2.6 + seed * 1.2, k = Math.min(1, age / 0.12); const lie = y - g < 0.01;
    if (p.to >= 0) { // swoop: lifts off, curves up to the chest, spins faster and faster
      let f = fly.get(p.id); if (!f) { f = { t: 0, y: y - g, seen: 0 }; fly.set(p.id, f); } f.t += c.dt; f.seen = frame; const h = c.state.heroes[p.to]; const d = h ? Math.hypot(h.x - x, h.z - z) : 1, r = Math.min(1, f.t / 0.22); y = g + f.y * (1 - r) + r * (0.35 + 0.75 * Math.exp(-d * 0.25) + 0.55 * Math.sin(Math.min(1, f.t * 2.4) * Math.PI)); sp = 14; lean = 0.7; k *= d < 1 ? 0.6 + 0.4 * d : 1;
      if (p.kind !== 'oil') fx.trail(200000 + p.id, x, y + 0.2, z, big ? 0.14 : 0.075, p.kind === 'spark' ? col('#7fb4ff') : col('#ffc93c'), 0.2, RB.STREAK, 1, 1); if (Math.random() < 4 * c.dt) fx.sprites.emit(R.P.foil, x, y + 0.2, z, 0, 0.3, 0, 0.8);
    }
    const spin = c.now * sp + seed * 6.28;
    if (p.kind === 'coin' || big) {
      const s = (big ? 0.42 : 0.235) * k, tilt = lie || p.to >= 0 ? Math.PI / 2 - lean * 0.35 : Math.PI / 2 + Math.sin(age * 19) * 0.7; y += s * 1.04 + 0.03 + (p.to < 0 ? 0.05 * Math.sin(c.now * 2.4 + seed * 6) + 0.05 : 0); yawQ(spin); const qy = Q.y, qw = Q.w; mulQ(0, qy, 0, qw, Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2));
      if (simple && !big) fx.light.push(SH.COINLET, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, BRASSES[p.id & 3]); else fx.rich.push(big ? RS.BIGBUTTON : RS.BUTTON, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, BRASSES[p.id & 3], ENAMELS[p.id % 3]);
      if (Math.random() < (big ? 1.4 : 0.32) * c.dt) { const f = Math.random() * 6.28; fx.sprites.emit(R.P.glint, x + Math.cos(f) * s * 0.7, y + Math.sin(f) * s * 0.7, z, 0, 0, 0, big ? 1.4 : 0.85); }
    } else if (p.kind === 'oil') {
      const b = 1 + 0.09 * Math.pow(Math.max(0, Math.sin(c.now * 5.2 + seed * 6)), 6), s = 0.42 * k * b; y += 0.52 + 0.07 * Math.sin(c.now * 2.2 + seed * 6); yawQ(Math.sin(c.now * 1.1 + seed * 6) * 0.7 + (p.to >= 0 ? spin : 0)); fx.rich.push(RS.OIL, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, col('#ffb52e'), undefined, 0.45); if (Math.random() < 1.2 * c.dt) fx.sprites.emit(R.P.glint, x + rnd(-0.25, 0.25), y + rnd(-0.2, 0.3), z, 0, 0.1, 0, 0.8);
    } else {
      y += 0.45 + 0.08 * Math.sin(c.now * 3 + seed * 6); yawQ(spin * 0.6); const s = 0.3 * k; fx.rich.push(RS.SPARK, x, y, z, Q.x, Q.y, Q.z, Q.w, s, s, s, col('#8fc0ff'), undefined, 1.6 + 0.7 * Math.sin(c.now * 7 + seed * 6)); if (Math.random() < 7 * c.dt) fx.sprites.emit(R.P.cold, x, y, z, rnd(-1.6, 1.6), rnd(-0.5, 1.6), rnd(-1.6, 1.6), 0.9); c.engine.lights.flash(x, y, z, col('#9cc4ff'), 1.8, 3, 0.5);
    }
  };
  return { update(c) { frame++; for (const p of c.state.pickups) one(c, p); if (fly.size) fly.forEach(sweep); } };
}
