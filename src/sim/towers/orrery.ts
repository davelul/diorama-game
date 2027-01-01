/**
 * The Orrery (towers.md 6.17): moons that go round it, always, and hit whoever crosses their ring, on the ground or in the air. With one branch two heavy ones in a wide ring, with the other eight that go out and in like breath. Awake, All in Line.
 * Nothing about the moons goes over the wire: where they are follows from the clock of the game, the pace and the ring (Tower.boost, Tower.range) and one angle, Tower.ramp, which only changes when the pace does. moonsOf() says it, for whoever draws them too.
 */
import { TOWERS, towerStats, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { memory } from '../memory';
import type { Tower } from '../types';
import { Q, TICK, type TowerX, type World } from '../world';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';
import { thickest } from './pick';
import { shove } from './wind';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.orrery.ways[i].v;
const FULL = Math.PI * 2;
/** v: units a second along the ring; again: seconds before the same one is hit once more; leap: a moon that is hurried on never skips over anybody by more than this; breath: seconds, and how far in; knocks: units that Comets take one and the same monster back in all, all of them together. They come round twice a second, and whoever walks slowly, in the cold or beside a bell, would never get across the ring, and everybody behind it would wait */
const MOON = { v: 11, again: 0.4, leap: 0.9, breath: 10, inner: 2, knocks: 3 };
/** Six of them from this height, this long. */
const FALL = { high: 9, t: 0.45 };
/** An orrery: how far round its first moon is, or not yet known; until when they stand in line, and until when they hurry. */
const mem = memory(() => ({ a: NaN, still: -1, fast: -1 }));

/** Ring and pace as they look on the other side of the wire, so that host and guests reckon with the same numbers. */
const ringOf = (t: Pick<Tower, 'range'>): number => Math.round(t.range * 64) / 64;
const turnOf = (t: Pick<Tower, 'range' | 'boost'>): number => (MOON.v / Math.max(1, ringOf(t))) * (Math.round(t.boost * 256) / 256);
const wrap = (a: number): number => { const r = a % FULL; return r < 0 ? r + FULL : r; };
/** Where the moons are at this moment of the game: the angle of the first (0 = +z, toward +x), how many there are on the ring, all at the same distance from each other, and its radius; and of Inner Ring, which turns along with the first, or 0. */
export function moonsOf(t: Pick<Tower, 'type' | 'level' | 'branch' | 'craft' | 'range' | 'boost' | 'ramp'>, time: number): { a: number; n: number; r: number; inner: number } {
  const R = ringOf(t), breath = 0.5 - 0.5 * Math.cos((time / MOON.breath) * FULL); return { a: wrap(t.ramp + turnOf(t) * time), n: towerStats(t.type, t.level, t.branch, t.craft).count, r: t.branch === 'b' ? MOON.inner + (R - MOON.inner) * breath : R, inner: wayOf(t.craft) & 1 ? R * way(0).ring : 0 };
}
/** One moon here, for a moment. */
function touch(w: World, x: TowerX, b: Bench, at: number, r: number, share: number): void {
  const t = x.t, st = x.st, i = t.plot; for (const m of [...w.query(t.x + Math.sin(at) * r, t.z + Math.cos(at) * r, st.radius, Q.towers)]) {
    if (m.dead || (m.orb[i] ?? -9) > w.time) continue; m.orb[i] = w.time + MOON.again; t.shotT = w.time; w.blow(x, (k) => w.mute(() => w.damage(m, st.dmg * b.on(m) * k * share, 'frost', b.by, b.ap))); if (m.dead) continue; if (st.push > 0) shove(w, m, st.push, MOON.knocks); if (b.way & 2) w.slow(m, way(1).pace, way(1).t);
  }
}
const act: ActSim = {
  warn: 0.5,
  ready: (w, x, b) => { const r = b.range * wakeOf('orrery', x.t.branch).v.far; if (!w.spot(x.t.x, x.t.z, r, Q.towers).length) return null; mem(x).still = w.time + act.warn; return { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r }; },
  go: (w, x, b, g) => {
    const V = wakeOf('orrery', x.t.branch).v, D = b.D; for (let i = 0; i < V.comets; i++) w.after(i * V.apart, () => {
      const m = thickest(w, x, w.spot(x.t.x, x.t.z, g.r, Q.yours), V.r, true); if (!m) return; const p = w.predict(m, FALL.t), y = w.ground(p.x, p.z);
      w.lob('star', b.by, p.x + 2, y + FALL.high, p.z + 2, p.x, p.z, FALL.t, 0, V.r, 'frost', { tower: x, onLand: (s) => w.mute(() => w.blast(s.tx, s.tz, V.r, V.dmg * D, 'frost', b.by, { ap: V.through, airMul: 1, flat: true })) });
    });
  },
  sig: (w, x) => { mem(x).fast = w.time + wakeOf('orrery', x.t.branch).v.t; },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, M = mem(x), t0 = w.time; if (Number.isNaN(M.a)) M.a = wrap(t.ramp + turnOf(t) * (t0 - TICK));   // a new one, or a new host: where everybody has seen them last
    const go = M.still > t0 ? 0 : turnOf(t) * TICK * (M.fast > t0 ? wakeOf('orrery', t.branch).v.fast : 1), was = M.a; M.a = wrap(M.a + go); t.ramp = wrap(M.a - turnOf(t) * t0); if (!go || w.state.phase !== 'wave') return;
    const { n, r, inner } = moonsOf(t, t0), steps = Math.max(1, Math.ceil((go * r) / MOON.leap)); for (let k = 1; k <= steps; k++) { const a = was + (go * k) / steps; for (let i = 0; i < n; i++) touch(w, x, b, a + (i * FULL) / n, r, 1); if (inner) touch(w, x, b, a, inner, way(0).share); }
  },
  /** They stand still. Core takes a little off the ramp of whoever is stuck: not off this one. */
  stuck: (_w, x) => { const t = x.t, M = mem(x); if (Number.isNaN(M.a)) M.a = wrap(t.ramp); t.boost = 0; t.ramp = M.a / 0.96; },
  act,
};
