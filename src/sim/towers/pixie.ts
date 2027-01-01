/**
 * The Pixie Tree (towers.md 6.21): many small lights at once, one for each monster in turn, and every one finds its own way. High or low is all the same to them. With one branch six sharp ones at the same target, with the other eighteen. Awake, all of them come out.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { memory } from '../memory';
import { elCode } from '../types';
import { Q, type Mob, type TowerX, type World } from '../world';
import type { ShotSim } from '../shots';
import type { Bench } from './core';
import { pick } from './pick';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.pixie.ways[i].v;
const WILD = elCode('wild');
/** So many in the air, from all trees together; beyond that one light carries what several would have. */
export const SWARM = 90;
/** How fast (the slowest, and the spread), how far a light looks for somebody new, and how long it can be away. turn: how hard it pulls toward its target at first, and how much more with every second, so that in the end it always gets there. */
const LIGHT = { v: 13, more: 3, reach: 4, lasts: 4, turn: 2.5, grow: 16, wide: 1.25 };
/** Of a light: at whom, for how much, since when, how often it may still look for somebody else, until when, whether it is one of those of the great moment, whom no door stops, and how much longer the mark it leaves stays. */
const flight = memory(() => ({ to: 0, dmg: 0, t0: 0, again: 1, until: 0, great: false, marks: 1 }));

/** Seen, in the order in which they are served: as the tower has been told, and then whoever has least way left. */
function row(w: World, x: TowerX, list: readonly Mob[]): Mob[] {
  const mode = x.t.mode, key = (m: Mob): number => w.remaining(m) - (m.mode === 'lamp' ? 50 : 0) - (mode === 1 ? m.e.hp + m.e.shield + (m.boss ? 1e7 : 0) : mode === 2 && w.isAir(m) ? 1e6 : 0), l = [...list].sort((a, b) => key(a) - key(b) || a.e.id - b.e.id), one = pick(w, x, list); if (one && l[0] !== one) { l.splice(l.indexOf(one), 1); l.unshift(one); } return l;
}
/** The one they all take: wings first. Whoever wants them at the one that has come furthest says so. */
function single(w: World, x: TowerX, list: readonly Mob[]): Mob | null { const wings = x.t.mode === 1 ? list.filter((m) => w.isAir(m)) : []; return pick(w, x, wings.length ? wings : list); }
function flying(w: World): number { let n = 0; for (const s of w.shots) if (s.p.kind === 'pixie' && s.ttl > -50) n++; return n; }
/** One light, off to one side and then round. */
function light(w: World, x: TowerX, b: Bench, m: Mob, i: number, dmg: number, ap: number, o: { quiet: boolean; again: number; lasts: number; great?: boolean; marks?: number }): void {
  const t = x.t, a = Math.atan2(m.e.x - t.x, m.e.z - t.z) + ((i * 0.618) % 1 - 0.5) * 2 * LIGHT.wide, v = LIGHT.v + ((i * 0.382) % 1) * LIGHT.more, s = w.fire('pixie', b.by, t.x + Math.sin(a) * b.out, b.y + ((i * 0.27) % 1) * 0.8, t.z + Math.cos(a) * b.out, null, v, 0, 'needle', { dir: a, reach: 4, ap, pierce: 1e6, w: 0, quiet: o.quiet }), F = flight(s); s.p.vy = 1.5 + ((i * 0.73) % 1) * 3;
  F.to = m.e.id; F.dmg = dmg; F.t0 = w.time; F.again = o.again; F.until = w.time + o.lasts; F.great = o.great ?? false; F.marks = o.marks ?? 1; s.ttl = o.lasts;
}
const pixie: ShotSim = {
  step: (w, s, dt) => {
    const F = flight(s), p = s.p, t = w.time; if (t >= F.until) { s.ttl = -99; return true; } let m = w.byId.get(F.to);
    if (!m || m.dead || m.burrow > 0) {   // on to the nearest one
      m = undefined; if (F.again > 0) { let bd = 1e9; for (const o of w.spot(p.x, p.z, LIGHT.reach, Q.yours)) { const d = (o.e.x - p.x) ** 2 + (o.e.z - p.z) ** 2; if (d < bd) { bd = d; m = o; } } } if (m) { F.again--; F.to = m.e.id; } else if (F.again < 2) { s.ttl = -99; return true; }
    }
    const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz) || 1, go = Math.min(Math.max(v, LIGHT.v), LIGHT.v + LIGHT.more) * dt;
    if (m) {
      const dx = m.e.x - p.x, dy = m.y - p.y, dz = m.e.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
      if (d <= go + m.r * 0.6) { p.x = m.e.x; p.y = m.y; p.z = m.e.z; s.ttl = -99; const sting = (): void => { w.damage(m, F.dmg, 'needle', p.owner, s.ap); }; if (F.great) w.mute(sting); else w.from(p.px, p.pz, sting); if (F.marks > 1 && !m.dead && m.e.mark === WILD && m.markBy === p.owner && m.markT > t && m.markT !== Infinity) m.markT = t + (m.markT - t) * F.marks; return true; }
      const k = Math.min(1, (LIGHT.turn + LIGHT.grow * (t - F.t0)) * dt), nx = (p.vx / v) * (1 - k) + (dx / d) * k, ny = (p.vy / v) * (1 - k) + (dy / d) * k, nz = (p.vz / v) * (1 - k) + (dz / d) * k, l = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * dt; p.vx = (nx * go) / l; p.vy = (ny * go) / l; p.vz = (nz * go) / l;
    }
    p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(p.y + p.vy * dt, w.ground(p.x, p.z) + 0.25); s.ttl = Math.max(0.2, F.until - t); return true;
  },
  hit: () => { /* whoever is merely in its way */ },
};
const again = (b: Bench): { again: number; lasts: number } => (b.way & 1 ? { again: 1e6, lasts: way(0).lives } : { again: 1, lasts: LIGHT.lasts });

const act: ActSim = {
  warn: 0.4,
  ready: (w, x, b) => { const t = x.t, r = b.range * wakeOf('pixie', t.branch).v.far; return w.spot(t.x, t.z, r, Q.towers).length ? { x: t.x, z: t.z, x2: t.x, z2: t.z, r } : null; },
  go: (w, x, b, g) => {
    const V = wakeOf('pixie', x.t.branch).v, M = mem(x); M.marks = 1; let owed = 0;
    for (let i = 0; i < V.n; i++) w.after((i * V.over) / V.n, () => {
      const l = w.spot(x.t.x, x.t.z, g.r, Q.yours); owed++; if (!l.length || flying(w) >= SWARM) return; x.t.shotT = w.time; light(w, x, b, l[w.rng.int(0, l.length - 1)], i, V.dmg * b.D * owed, V.through, { ...again(b), quiet: i % 5 > 0, great: true, marks: M.marks }); owed = 0;
    });
  },
  sig: (_w, x) => { mem(x).marks = wakeOf('pixie', x.t.branch).v.marks; },
};
/** What the marks of the act are worth this time. */
const mem = memory(() => ({ marks: 1 }));

export const sim: TowerSim = {
  step: (w, x, b) => {
    if (x.cd > 0.12 && x.tick % 3) return; const t = x.t, st = x.st, list = b.list(), one = list.length ? (t.branch === 'a' ? single(w, x, list) : pick(w, x, list)) : null; t.targetId = one ? one.e.id : 0; if (!one) return; t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(one.e.x - t.x, one.e.z - t.z), 0.3)); if (x.cd > 0) return;
    const n = st.count, lights = Math.min(n, SWARM - flying(w)); if (lights <= 0) return; x.cd = st.period; t.shotT = w.time; const l = t.branch === 'a' ? [one] : row(w, x, list), rest = again(b);
    w.blow(x, (k) => { for (let i = 0; i < lights; i++) { const m = l[i % l.length], carries = Math.floor(n / lights) + (i < n % lights ? 1 : 0); light(w, x, b, m, i, st.dmg * b.on(m) * carries * k, b.ap, { ...rest, quiet: i > 0 }); } });
  },
  act, shots: { pixie },
};
