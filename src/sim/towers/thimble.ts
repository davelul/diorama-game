/** The mortar that throws buttons: where they stand thickest, and only on the ground. */
import { lerpAngle, wrapAngle } from '@/core/math';
import type { Mob } from '../world';
import type { TowerSim } from './index';

export const sim: TowerSim = { step: (w, x, b) => {
  if (x.cd > 0.2 && x.tick % 4) return; const t = x.t, st = x.st, { D, by } = b, list = b.list(); let m: Mob | null = null, bs = 0; const lim = Math.min(list.length, 40);
  for (let i = 0; i < lim; i++) { const a = list[i]; if (w.isAir(a) || a.mode === 'raid') continue; let n = 1; const pa = a.e.x, pz = a.e.z, r2 = st.radius * st.radius; for (let j = 0; j < lim; j++) if (j !== i && (list[j].e.x - pa) ** 2 + (list[j].e.z - pz) ** 2 < r2 && !w.isAir(list[j])) n += Math.min(1, 0.4 + list[j].e.hp / (st.dmg * 2)); const v = n + (a.boss ? 2 : 0) + a.e.s / a.path.length + (a.mode === 'lamp' ? 2 : 0); if (v > bs) { bs = v; m = a; } }
  t.targetId = m ? m.e.id : 0; if (!m) return; const d = Math.hypot(m.e.x - t.x, m.e.z - t.z), tt = (t.branch === 'b' ? 1.15 : 0.75) + d * 0.022; const p = w.predict(m, tt); t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(p.x - t.x, p.z - t.z), 0.3)); t.pitch += (1 - t.pitch) * 0.2; if (x.cd > 0) return; x.cd = st.period; t.shotT = w.time;
  const sx = t.x + Math.sin(t.aim) * b.out, sz = t.z + Math.cos(t.aim) * b.out;
  w.blow(x, (k) => w.lob(t.branch === 'b' ? 'iron' : 'button', by, sx, b.y, sz, p.x, p.z, tt, st.dmg * D * k, st.radius, 'blast', { ap: st.ap, stun: st.stun, tower: x, onLand: st.count > 1 ? (sh) => { for (let i = 0; i < st.count; i++) { const a = (i / st.count) * 6.283 + w.rng.range(0, 0.6), R = w.rng.range(1.3, 2.7), bx = sh.tx + Math.sin(a) * R, bz = sh.tz + Math.cos(a) * R; w.lob('bead', by, sh.tx, w.ground(sh.tx, sh.tz) + 0.4, sh.tz, bx, bz, w.rng.range(0.38, 0.55), st.dmg * 0.42 * D * k, 1.5, 'blast', { ap: 2, quiet: true }); } } : null }));
} };
