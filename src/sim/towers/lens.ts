/**
 * The Sun Obelisk (towers.md 6.5): a beam that grows hotter the longer it stays on one; several at once, or a broad one that sweeps. Needs light: the sun's, or the Hearth's. Awake, it is noon for a while, and then the clock does not matter.
 */
import { daylight, LENS_RAMP, TOWERS, wakeOf, wayOf } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { memory } from '../memory';
import { Q, TICK, type Mob, type TowerX, type World } from '../world';
import type { Bench } from './core';
import { face, pick } from './pick';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.lens.ways[i].v;
/** warm: how many beams still have the glow of somebody who has fallen in them; glow: what the broad one has of it on top of its own heat. Noon: until when, who stands in it, and what a fall gives the others (0 without the signature). */
/** k: what Temper adds to the half second of beam that runs now; mode: what it was told when it chose. */
const mem = memory(() => ({ warm: 0, glow: 0, noon: -1, ids: [] as number[], light: 0, k: 1, mode: 0 }));
/** How broad it sweeps, how fast, and how fast it cools; and how fast the glow of somebody who has fallen leaves it again. */
const SWEEP = { wide: 0.42, pace: 1.15, cool: 0.7, glow: 0.25 };
/** A beam has no single blows: each half second of it (steps) counts as one. */
const HELD = 15;
function blow(w: World, x: TowerX): number { const M = mem(x); if (x.tick % HELD === 0) w.blow(x, (k) => { M.k = k; }); return M.k; }
/** Whom it likes best: far along, but worth heating up for. */
const likes = (w: World, x: TowerX) => (q: Mob): number => -w.remaining(q) + Math.min(25, q.e.hp / (x.st.dps * 2)) + (q.boss ? 20 : 0) + (q.mode === 'lamp' ? 50 : 0);

/** The light it works with: the sun as high as it stands, all of it in the light of a strong Hearth, and never less than Night Owl leaves it. */
function light(w: World, x: TowerX, b: Bench): number {
  const t = x.t, L = w.state.lamp, lit = L.r > 0 && (t.x - w.lampX) ** 2 + (t.z - w.lampZ) ** 2 < L.r ** 2; let sun = Math.max(lit ? 1 : 0, daylight(w.state.day));
  if (b.way & 2) { sun = Math.max(sun, way(1).p / 100); if (b.way === 2) sun = Math.min(sun, TOWERS.lens.ways[1].less?.noon ?? 9); } return sun * (1 - 0.6 * w.state.dim);
}
/** Who burns, for the eye: its own beams, and at noon those of everybody else. */
function show(w: World, x: TowerX, own: readonly number[]): void { const M = mem(x); x.t.beams = M.noon > w.time ? [...own, ...M.ids.filter((id) => !own.includes(id))] : [...own]; }

/** The strongest in range, bosses before all; of two alike the older. */
const strongest = (list: readonly Mob[], n: number): Mob[] => { const v = (m: Mob): number => m.e.hp + m.e.shield + (m.boss ? 1e7 : 0); return [...list].sort((p, q) => v(q) - v(p) || p.e.id - q.e.id).slice(0, n); };
const act: ActSim = {
  warn: 0.4,
  ready: (w, x, b) => (w.spot(x.t.x, x.t.z, b.range, Q.towers).length ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r: b.range } : null),
  go: (w, x, b) => {
    const V = wakeOf('lens', x.t.branch).v, M = mem(x), n = Math.round(V.lasts / V.beat); M.noon = w.time + V.lasts; M.light = 0;
    const beat = (): void => { if (!w.towers.includes(x) || x.t.disabledT > 0) { M.ids = []; return; } const l = strongest(w.spot(x.t.x, x.t.z, b.range, Q.yours), V.most); M.ids = l.map((m) => m.e.id); w.mute(() => { for (const m of l) w.damage(m, V.dmg * b.D, 'beam', b.by, 99); }); };
    beat(); for (let i = 1; i < n; i++) w.after(i * V.beat, beat);
  },
  sig: (_w, x, b) => { mem(x).light = wakeOf('lens', x.t.branch).v.light * b.D; },   // see kill()
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, st = x.st, M = mem(x), { range, D, by } = b, sun = light(w, x, b), list = b.list();
    if (t.branch === 'b') {
      M.glow = Math.max(0, M.glow - TICK * SWEEP.glow); const m = pick(w, x, list); t.targetId = m ? m.e.id : 0; if (!m) { show(w, x, []); t.ramp = Math.max(0, t.ramp - TICK * SWEEP.cool); return; }
      // Afterglow: cold, it starts half hot like any other. But this one keeps its heat from one to the next, and then the half comes on top and cools off again
      if (M.warm > 0) { M.warm = 0; const { heat } = way(0); if (t.ramp < heat) t.ramp = heat; else M.glow = heat; } t.ramp = Math.min(1, t.ramp + TICK / LENS_RAMP.time);
      x.sweep += TICK * SWEEP.pace; const want = Math.atan2(m.e.x - t.x, m.e.z - t.z) + Math.sin(x.sweep) * SWEEP.wide; t.aim = wrapAngle(lerpAngle(t.aim, want, 0.12)); t.pitch += (Math.atan2(m.y - b.y, Math.hypot(m.e.x - t.x, m.e.z - t.z)) - t.pitch) * 0.1; t.shotT = w.time;
      const sx = Math.sin(t.aim), sz = Math.cos(t.aim), ids: number[] = [], k = blow(w, x); for (const o of [...w.query(t.x, t.z, range, Q.yours)]) { const dx = o.e.x - t.x, dz = o.e.z - t.z, far = dx * sx + dz * sz; if (far < 0 || Math.abs(dx * sz - dz * sx) > st.radius + o.r) continue; if (ids.length < 10) ids.push(o.e.id); w.damage(o, st.dps * (0.6 + 0.9 * (t.ramp + M.glow)) * sun * x.rate * D * k * TICK, 'beam', by, b.ap, false, true); } show(w, x, ids); return;
    }
    for (let i = x.targets.length - 1; i >= 0; i--) { const m = w.byId.get(x.targets[i]); if (!m || m.dead || m.burrow > 0 || w.dist2(m, t.x, t.z) > (range + 0.8 + m.r) ** 2) { x.targets.splice(i, 1); x.ramps.splice(i, 1); } }
    // told something else, or pointed at somebody: it lets go of whom it holds
    if (M.mode !== t.mode) { M.mode = t.mode; x.targets.length = x.ramps.length = 0; } else if (x.signal && x.signal.t > w.time && x.targets.length) { const m = pick(w, x, list, likes(w, x)); if (m && !x.targets.includes(m.e.id)) { x.targets[0] = m.e.id; x.ramps[0] *= LENS_RAMP.keep; } }
    while (x.targets.length < st.count) { const m = pick(w, x, list.filter((q) => !x.targets.includes(q.e.id)), likes(w, x)); if (!m) break; x.targets.push(m.e.id); let heat = t.ramp * LENS_RAMP.keep; if (M.warm > 0) { M.warm--; heat = Math.max(heat, way(0).heat); } x.ramps.push(heat); }
    let sum = 0; const k = x.targets.length ? blow(w, x) : 1; for (let i = 0; i < x.targets.length; i++) { x.ramps[i] = Math.min(1, x.ramps[i] + (TICK * x.rate) / LENS_RAMP.time); sum += x.ramps[i]; const m = w.byId.get(x.targets[i])!; w.damage(m, st.dps * (1 + (LENS_RAMP.max - 1) * x.ramps[i]) * sun * x.rate * b.on(m) * k * TICK, 'beam', by, b.ap, false, true); }
    show(w, x, x.targets); t.targetId = x.targets[0] ?? 0; t.ramp = x.targets.length ? sum / x.targets.length : Math.max(0, t.ramp - TICK * 0.8); if (x.targets.length) { const m = w.byId.get(x.targets[0])!; face(t, m, b.y, 0.35); t.shotT = w.time; }
  },
  fresh: (_w, x) => { const M = mem(x); M.warm = 0; M.glow = 0; M.noon = -1; M.ids = []; M.light = 0; M.k = 1; },
  kill: (w, x, m) => {
    const M = mem(x), t = x.t; if (wayOf(t.craft) & 1 && (t.targetId === m.e.id || t.beams.includes(m.e.id))) M.warm = Math.min(Math.max(1, x.st.count), M.warm + 1);
    // up in light at noon. A moment later, so that whoever has felled it is done with its blow first
    if (M.noon > w.time && M.light > 0) { const { x: mx, z: mz } = m.e, V = wakeOf('lens', t.branch).v; w.with({ el: 0, great: null, jump: null }, () => w.after(0, () => w.mute(() => { for (const o of [...w.query(mx, mz, V.r, Q.yours)]) w.damage(o, M.light, 'beam', 100 + t.id); }))); }
  },
  act,
};
