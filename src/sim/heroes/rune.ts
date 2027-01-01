/** Rune's rules: ink that finds its own way, a full stop, and the last chapter. */
import { CHARMS } from '@/content/charms';
import { INK as I } from '@/content/heroes';
import type { Cast } from '../cast';
import { Q, TICK, type HeroX, type Mob, type Shot, type World, type ZoneX } from '../world';
import { bowDamage } from './core';
import type { HeroSim } from './index';

/** Turn after the target; if it is gone, after somebody else. */
function seek(w: World, s: Shot): void {
  const p = s.p; let m = w.byId.get(s.target); if (!m || m.dead || m.burrow > 0 || s.hits.includes(s.target)) { m = undefined; let bd = 1e9; for (const q of w.spot(p.x, p.z, I.look, Q.shots)) { if (s.hits.includes(q.e.id)) continue; const d = (q.e.x - p.x) ** 2 + (q.e.z - p.z) ** 2; if (d < bd) { bd = d; m = q; } } s.target = m ? m.e.id : 0; } if (!m) return;
  const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz) || 1, dx = m.e.x + m.vx * 0.05 - p.x, dz = m.e.z + m.vz * 0.05 - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1e-3; const turn = I.turn * TICK, nx = p.vx / v, nz = p.vz / v, tx = dx / d, tz = dz / d; const ang = Math.atan2(nx * tz - nz * tx, nx * tx + nz * tz), a = d < 2 ? ang : Math.max(-turn, Math.min(turn, ang)), c = Math.cos(a), sn = Math.sin(a);
  p.vx = (nx * c - nz * sn) * v; p.vz = (nx * sn + nz * c) * v; p.vy = (m.y - p.y) / Math.max(0.06, d / v) + s.g * TICK;
}
/** Wet it: when it falls within a few seconds, its neighbours get `dmg`, and the ink. */
function wet(w: World, m: Mob, dmg: number, by: number): void { if (m.dead) return; if (m.inkT < w.time || dmg >= m.ink) { m.ink = dmg; m.inkBy = by; } m.inkT = w.time + I.stay; }
const spillOf = (w: World, x: HeroX): number => bowDamage(w, x) * I.mul * (1 + x.m.ink);
/** A drop bursts on whoever it meets, and wets the ones beside it. */
function inkBurst(w: World, s: Shot, hit: Mob, dmg: number): void {
  const x = s.hero, by = s.p.owner, ink = x ? spillOf(w, x) : dmg * I.mul; w.damage(hit, dmg, s.src, by, s.ap, s.p.crit); w.emit({ e: 'impact', kind: 'ink', x: hit.e.x, y: hit.y, z: hit.e.z, r: s.splashR }); wet(w, hit, ink, by);
  for (const m of [...w.query(hit.e.x, hit.e.z, s.splashR, Q.zones)]) if (m !== hit) { w.damage(m, dmg * s.splash, 'ink', by, 99); wet(w, m, ink, by); }
}
/** An inked pest has fallen. */
function spill(w: World, m: Mob): void { const x = m.e.x, z = m.e.z, d = m.ink, by = m.inkBy, h = w.heroes[by], r = I.spillR * (h && h.m.ink > 0 ? 1 + CHARMS.indelible.v.r : 1); m.inkT = -1; w.after(0.1, () => { w.emit({ e: 'burst', kind: 'splash', x, z, r, dir: 0, by }); for (const q of [...w.query(x, z, r, Q.zones)]) { w.damage(q, d, 'ink', by, 99); wet(w, q, d * I.fade, by); } }); }

// ---------- Full Stop ----------
function fullStop(w: World, x: HeroX, c: Cast): void {
  const cx = c.l.x, cz = c.l.z; if (x.m.qe !== 'ellipsis') { blot(w, x, c, cx, cz, c.B, 1); return; } const E = CHARMS.ellipsis.v; let b = 0, bs = 0, bd = 1e9; w.paths.forEach((p, i) => { const q = p.nearest(cx, cz); if (q.d < bd) { bd = q.d; b = i; bs = q.s; } });
  for (let k = 0; k < E.n; k++) { const q = bd < 4 ? w.paths[b].at(Math.max(w.paths[b].gate + 1, bs - k * E.gap)) : { x: cx, z: cz }, qx = q.x, qz = q.z; if (k) w.after(k * E.delay, () => blot(w, x, c, qx, qz, c.B * E.mul, E.r)); else blot(w, x, c, qx, qz, c.B * E.mul, E.r); }
}
function blot(w: World, x: HeroX, c: Cast, cx: number, cz: number, dmg: number, size: number): void {
  const by = x.h.id, r = c.n('r') * size, mid = (l: typeof w.paths): number[] => l.map((p) => { const q = p.nearest(cx, cz); return q.d < r + 1 ? q.s : -1; }), loud = x.m.qe === 'exclamation', X = CHARMS.exclamation.v;
  w.addZone('blot', cx, cz, r, c.n('dur'), by, { src: 'ink', mul: c.n('pull'), slow: c.n('slow'), pull: { road: mid(w.paths), air: mid(w.airPaths) }, onEnd: () => { const R = c.n('endR') * size; w.emit({ e: 'burst', kind: 'blot', x: cx, z: cz, r: R, dir: 0, by }); for (const m of [...w.query(cx, cz, R, Q.zones)]) { if (loud) w.stun(m, X.stun, 'stun'); wet(w, m, spillOf(w, x), by); w.damage(m, dmg * c.n('mul') * (loud ? 1 + X.dmg : 1), 'ink', by, 99); } } });
}
/** Everything around is drawn to the middle: those ahead go back, those behind come along. */
function drawIn(w: World, x: ZoneX): void {
  const z = x.z, P = x.pull!; for (const m of w.query(z.x, z.z, z.r, Q.zones)) {
    w.slow(m, x.slow, 0.15); if (m.mode !== 'road') continue; const at = (m.air ? P.air : P.road)[m.path.id]; if (at === undefined || at < 0) continue; const k = m.boss ? 0.12 : 0.35 + 0.65 * m.cc, ds = at - m.e.s; m.push -= Math.max(-x.mul, Math.min(x.mul, ds * 3)) * k; if (!m.boss) m.laneT = 0;
  }
}

// ---------- The Last Chapter ----------
function chapter(w: World, x: HeroX, c: Cast): void {
  const by = x.h.id, open: { x: number; z: number; t: number }[] = [], again = x.m.re === 'errata', hard = c.n('mul') * (again ? 1 + CHARMS.errata.v.dmg : 1), pools = x.m.re === 'epilogue', E = CHARMS.epilogue.v, R = c.n('r'), gap = c.n('gap'), warn = c.n('warn'); let left = c.n('n'), extra = again ? CHARMS.errata.v.n : 0, n = 0, idle = 0;
  const write = (): void => {
    if (left <= 0) return; const t = w.time; let b: Mob | null = null, bv = 0; const L = w.mobs.filter((m) => !m.dead && !w.safe(m) && m.burrow <= 0);
    for (const m of L) { let v = 0; for (const o of L) if ((o.e.x - m.e.x) ** 2 + (o.e.z - m.e.z) ** 2 < R * R) v += o.boss ? 6 : Math.min(4, o.d.cost); v *= 1 + 0.5 * Math.min(1, m.e.s / m.path.length); for (const o of open) if (o.t > t && (o.x - m.e.x) ** 2 + (o.z - m.e.z) ** 2 < 6) v *= m.boss ? 0.8 : 0.35; if (v > bv) { bv = v; b = m; } }
    if (!b) { if (++idle < 12) w.after(gap, write); return; } left--; const p = w.predict(b, warn), sx = p.x, sz = p.z, last = left <= 0; open.push({ x: sx, z: sz, t: t + warn }); w.emit({ e: 'sign', by, n: n++, x: sx, z: sz, r: R, dur: warn, last });
    w.after(warn, () => { let fell = false; w.emit({ e: 'burst', kind: 'sign', x: sx, z: sz, r: R, dir: 0, by }); for (const m of [...w.query(sx, sz, R, Q.zones)]) { wet(w, m, spillOf(w, x), by); w.damage(m, c.B * hard, 'ink', by, 99); if (m.dead) fell = true; } if (pools) w.addZone('ink', sx, sz, R, E.dur, by, { dps: c.B * E.mul, slow: 1 - E.slow, src: 'ink' }); if (fell && extra > 0) { extra--; if (left++ <= 0) w.after(gap, write); } });
    if (left > 0) w.after(gap, write);
  }; write();
}
export const sim: HeroSim = {
  cast: { b: fullStop, r: chapter },
  kill: (w, x, m) => { if (m.inkT > w.time && m.inkBy === x.h.id) spill(w, m); },
  shots: { ink: { step: (w, s) => { seek(w, s); return false; }, hit: inkBurst } },
  zones: {
    blot: { step: drawIn },
    /** Epilogue: the ink stays on the road */ ink: { beat: 0.25, flat: true, hit: (w, x, m) => { const h = w.heroes[x.by]; w.slow(m, x.slow, 0.4); if (h) wet(w, m, spillOf(w, h), x.by); w.damage(m, x.dps * 0.25, 'ink', x.by, 99, false, true); } },
  },
};
