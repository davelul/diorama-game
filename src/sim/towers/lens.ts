/** The burning glass: a beam that grows hotter the longer it stays on one; several at once, or one that sweeps. Needs light. */
import { daylight, LENS_RAMP } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { TICK } from '../world';
import { best, face } from './pick';
import type { TowerSim } from './index';

export const sim: TowerSim = { step: (w, x, { range, y, D, by, list: seen }) => {
  const t = x.t, st = x.st, lit = w.state.lamp.r > 0 && (t.x - w.lampX) ** 2 + (t.z - w.lampZ) ** 2 < w.state.lamp.r ** 2; const sun = Math.max(lit ? 1 : 0, daylight(w.state.day)) * (1 - 0.6 * w.state.dim); const list = seen();
  if (t.branch === 'b') {
    const m = best(w, x, list); t.targetId = m ? m.e.id : 0; if (!m) { t.beams = []; t.ramp = Math.max(0, t.ramp - TICK * 0.7); return; } t.ramp = Math.min(1, t.ramp + TICK / LENS_RAMP.time);
    x.sweep += TICK * 1.15; const want = Math.atan2(m.e.x - t.x, m.e.z - t.z) + Math.sin(x.sweep) * 0.42; t.aim = wrapAngle(lerpAngle(t.aim, want, 0.12)); t.pitch += (Math.atan2(m.y - y, Math.hypot(m.e.x - t.x, m.e.z - t.z)) - t.pitch) * 0.1; t.shotT = w.time;
    const sx = Math.sin(t.aim), sz = Math.cos(t.aim); const ids: number[] = []; for (const o of [...list]) { const dx = o.e.x - t.x, dz = o.e.z - t.z, along = dx * sx + dz * sz; if (along < 0 || Math.abs(dx * sz - dz * sx) > st.radius + o.r) continue; if (ids.length < 10) ids.push(o.e.id); w.damage(o, st.dps * (0.6 + 0.9 * t.ramp) * sun * x.rate * D * TICK, 'beam', by, 0, false, true); } t.beams = ids; return;
  }
  for (let i = x.targets.length - 1; i >= 0; i--) { const m = w.byId.get(x.targets[i]); if (!m || m.dead || m.burrow > 0 || w.dist2(m, t.x, t.z) > (range + 0.8 + m.r) ** 2) { x.targets.splice(i, 1); x.ramps.splice(i, 1); } }
  while (x.targets.length < st.count) { const m = best(w, x, list.filter((q) => !x.targets.includes(q.e.id)), (q) => -w.remaining(q) + Math.min(25, q.e.hp / (st.dps * 2)) + (q.boss ? 20 : 0) + (q.mode === 'lamp' ? 50 : 0)); if (!m) break; x.targets.push(m.e.id); x.ramps.push(t.ramp * LENS_RAMP.keep); }
  let sum = 0; for (let i = 0; i < x.targets.length; i++) { x.ramps[i] = Math.min(1, x.ramps[i] + (TICK * x.rate) / LENS_RAMP.time); sum += x.ramps[i]; const m = w.byId.get(x.targets[i])!; w.damage(m, st.dps * (1 + (LENS_RAMP.max - 1) * x.ramps[i]) * sun * x.rate * D * TICK, 'beam', by, 0, false, true); }
  t.beams = [...x.targets]; t.targetId = x.targets[0] ?? 0; t.ramp = x.targets.length ? sum / x.targets.length : Math.max(0, t.ramp - TICK * 0.8); if (x.targets.length) { const m = w.byId.get(x.targets[0])!; face(t, m, y, 0.35); t.shotT = w.time; }
} };
