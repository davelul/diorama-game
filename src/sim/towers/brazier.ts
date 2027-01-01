/**
 * The Flame Gate (towers.md 6.12): a broad cone of fire on whoever comes first on the ground, seen or not, and on all who stand in it. Beside the road, or right across it: it blocks nobody and nobody can bite it. Awake, a wall of fire rolls up the road.
 * With one branch the flame is narrow and long, with the other it lays a strip of fire across the road now and then.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { lerpAngle, wrapAngle } from '@/core/math';
import { touch } from '../elements';
import { memory } from '../memory';
import { Q, TICK, type Mob, type TowerX, type World, type ZoneX } from '../world';
import { inZone } from '../zones';
import { front } from './pick';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.brazier.ways[i].v;
/** Steps between two licks; how fast it turns, a step; what goes on burning on them: share of the flame, seconds. On a gate across the road they stand in the fire itself. */
const FLAME = { beat: 3, turn: 0.16, burn: 0.12, lasts: 1.5, inside: 1.1 };
/** The strip: how far off somebody makes it worth while, how long and how wide (half), how long it lies, what it goes through, and how whoever has crossed it burns. */
const STRIP = { far: 1.5, len: 3.8, half: 0.6, lasts: 5, ap: 4, burn: 20, time: 3, lead: 1.2 };
/** Steps between two bites of the road that burns behind the wall: a patch every so many of its radii, and whoever stands in two of them burns once. */
const ROAD = { beat: 6, r: 0.8, gap: 1.7 };
interface Strip { z: ZoneX; dmg: number; burn: number; had: Set<number> }
/** heat: how far the flame has grown (Bellows). lit: when it last burned somebody. k: what Temper adds to the half second of fire that burns now. next: seconds until a strip. road: what burns behind the wall. */
const mem = memory(() => ({ heat: 0, lit: -99, k: 1, next: 0, strips: [] as Strip[], road: [] as ZoneX[] }));
/** A wall of flame: where on its road it is, whom it has gone over, and how those burn. */
const wall = memory(() => ({ s: 0, had: new Set<number>(), burn: 0, time: 0 }));
/** When a road last burned this one, and whose. */
const scorched = memory(() => ({ tick: -1, by: 0 }));

/** Sets somebody alight without piling it up. There is room for one fire on a monster: a hotter one goes on as it is and not a moment longer, a weaker one gives way, and whatever it would still have burned after this one is over burns along with it. */
function singe(w: World, m: Mob, dps: number, dur: number, by: number): void { const t = w.time, now = m.burnT > t ? m.burn * m.burnN : 0, over = m.burnT - t - dur; if (m.dead || !(dps > 0) || now > dps) return; m.burnT = -1; w.burn(m, dps, now > 0 && over > 0 ? dur + (over * now) / dps : dur, by); }
const standing = (w: World, m: Mob): boolean => !w.isAir(m);

/** Fire across the road, for everybody who comes over it for the first time. It goes on when the gate is stuck. ap: so much armour it goes through */
function strips(w: World, x: TowerX, ap: number): void {
  const S = mem(x).strips; if (!S.length) return; for (const q of S) for (const m of inZone(w, q.z, STRIP.half, STRIP.len / 2)) { if (m.air && w.isAir(m)) continue; if (q.had.has(m.e.id)) continue; q.had.add(m.e.id); w.mute(() => w.damage(m, q.dmg, 'fire', q.z.by, ap)); singe(w, m, q.burn, STRIP.time, q.z.by); }
  if (S.some((q) => q.z.z.t >= q.z.z.dur - TICK)) mem(x).strips = S.filter((q) => q.z.z.t < q.z.z.dur - TICK);
}
/** The road behind the wall. It burns by itself and sets nobody alight: so much a second, wherever one stands on it. */
function road(w: World, x: TowerX): void {
  const M = mem(x), n = w.state.tick; if (!M.road.length || n % ROAD.beat) return; M.road = M.road.filter((q) => q.z.t < q.z.dur);
  for (const q of M.road) w.with(q.deal, () => w.mute(() => { for (const m of [...w.query(q.z.x, q.z.z, q.z.r, Q.zones)]) { const S = scorched(m); if (w.isAir(m) || (S.tick === n && S.by === q.by)) continue; S.tick = n; S.by = q.by; touch(w, m, q.by); w.damage(m, q.dps * TICK * ROAD.beat, 'fire', q.by, 0, false, true); } }));
}
/** The first point of its road that lies within reach and that the nearest of them has yet to come to; if it is past all of them, the next nearest. */
function place(w: World, x: TowerX, range: number): { x: number; z: number; dir: number } | null {
  const t = x.t, r2 = range * range, l = w.spot(t.x, t.z, range * STRIP.far, Q.yours).filter((m) => m.mode === 'road' && standing(w, m) && !m.air).sort((a, b) => w.dist2(a, t.x, t.z) - w.dist2(b, t.x, t.z) || a.e.id - b.e.id);
  for (let i = 0; i < l.length && i < 6; i++) { const P = l[i].path; for (let s = l[i].e.s + l[i].r + STRIP.lead; s < P.length; s += 0.5) { const q = P.at(s); if ((q.x - t.x) ** 2 + (q.z - t.z) ** 2 <= r2) return { x: q.x, z: q.z, dir: Math.atan2(-q.tz, q.tx) }; } } return null;
}

const act: ActSim = {
  warn: 0.5,
  ready: (w, x, b) => {
    const V = wakeOf('brazier', x.t.branch).v, F = front(w, x); if (!F || !w.spot(x.t.x, x.t.z, b.range * V.far, Q.towers).some((m) => standing(w, m))) return null;
    const P = w.paths[F.path], s = Math.min(P.length, F.s + V.before), a = P.at(s), ax = a.x, az = a.z, z = P.at(Math.max(P.gate, s - V.road)); return { x: ax, z: az, x2: z.x, z2: z.z, r: V.half };
  },
  go: (w, x, b) => {
    const V = wakeOf('brazier', x.t.branch).v, F = front(w, x); if (!F) return; const P = w.paths[F.path], s = Math.min(P.length, F.s + V.before), q = P.at(s), far = Math.min(V.road, s - P.gate); if (far <= 0) return; x.t.shotT = w.time;
    const Z = w.addZone('flamewall', q.x, q.z, 0.7, far / V.pace, b.by, { dps: V.dmg * b.D, src: 'fire' }), z = Z.z; z.len = V.half * 2; z.path = F.path; z.v = -V.pace; z.dir = Math.atan2(-q.tz, q.tx); const W = wall(Z); W.s = s; W.burn = V.burn * b.D; W.time = V.burnFor;
  },
  // behind it the road burns
  sig: (w, x, b) => { const V = wakeOf('brazier', x.t.branch).v, F = front(w, x); if (!F) return; const P = w.paths[F.path], s0 = Math.min(P.length, F.s + V.before), r = V.half * ROAD.r; for (let d = r; d < V.road; d += r * ROAD.gap) { const s = s0 - d; if (s < P.gate) break; w.after(d / V.pace, () => { if (!w.towers.includes(x)) return; const q = P.at(s); mem(x).road.push(w.addZone('fire', q.x, q.z, r, V.lasts, b.by, { dps: V.dps * b.D, tick: 1e9 })); }); } },
};

export const sim: TowerSim = {
  step: (w, x, b) => {
    const t = x.t, st = x.st, M = mem(x), t0 = w.time, { range, D, by } = b; strips(w, x, b.ap > st.ap ? b.ap : STRIP.ap); road(w, x);
    let m: Mob | null = null, bs = -1e9; for (const o of b.list()) { if (!standing(w, o)) continue; const v = -w.remaining(o) + (o.mode === 'lamp' ? 50 : 0) + (o.mode === 'flee' || o.mode === 'raid' ? 20 : 0); if (v > bs) { bs = v; m = o; } }
    t.targetId = m ? m.e.id : 0; const V1 = way(0), V2 = way(1), grows = (b.way & 1) > 0, from = b.way === 1 ? TOWERS.brazier.ways[0].less?.start ?? 1 : 1, top = V1.most - from;
    if (!m) { M.heat = Math.max(0, M.heat - (top / V1.back) * TICK); t.ramp = Math.max(0, t.ramp - TICK * 3); }
    else {
      if (w.dist2(m, t.x, t.z) > 0.2) t.aim = wrapAngle(lerpAngle(t.aim, Math.atan2(m.e.x - t.x, m.e.z - t.z), FLAME.turn));
      if (x.tick % FLAME.beat === 0) {
        const half = (st.arc * Math.PI) / 360, near = (o: Mob): boolean => { const dx = o.e.x - t.x, dz = o.e.z - t.z, d = Math.hypot(dx, dz); return d < FLAME.inside + o.r * 0.5 || Math.abs(wrapAngle(Math.atan2(dx, dz) - t.aim)) < half + Math.atan2(o.r, d); }, cone = w.query(t.x, t.z, range, Q.yours).filter((o) => standing(w, o) && near(o));
        if (cone.length) {
          const mark = x.tick % 15 === 0, rest = t0 - M.lit; if (mark || rest > 0.5) w.blow(x, (k) => { M.k = k; }); if (rest > 0.5 && t.branch !== 'b') t.shotT = t0; M.lit = t0;
          const all = D * M.k, grown = grows ? from + M.heat : 1; if (grows) M.heat = Math.min(top, M.heat + V1.grow * TICK * FLAME.beat);
          if (b.way & 2 && rest >= V2.rest) for (const o of cone) w.damage(o, st.dps * V2.x * all, 'fire', by, b.ap);
          for (const o of cone) { if (o.dead) continue; if (mark) touch(w, o, by); w.damage(o, st.dps * grown * TICK * FLAME.beat * x.rate * all, 'fire', by, b.ap, false, true); singe(w, o, st.dps * FLAME.burn * all, FLAME.lasts, by); } t.ramp = Math.min(1, 0.4 + 0.6 * (grows ? M.heat / top : 0.5));
        }
      }
    }
    if (t.branch !== 'b') return; if (M.next > 0) M.next -= TICK * x.rate; if (M.next > 0 || x.tick % 6) return; const p = place(w, x, range); if (!p) return; M.next = st.period; t.shotT = t0;
    w.blow(x, (k) => { const Z = w.addZone('fire', p.x, p.z, STRIP.half, STRIP.lasts, by, { tick: 1e9 }); Z.z.dir = p.dir; Z.z.len = STRIP.len; M.strips.push({ z: Z, dmg: st.dmg * D * k, burn: STRIP.burn * D * k, had: new Set() }); });
  },
  stuck: (w, x) => { strips(w, x, STRIP.ap); road(w, x); },
  fresh: (_w, x) => { const M = mem(x); for (const q of M.strips) q.z.z.dur = 0; for (const q of M.road) q.z.dur = 0; M.strips = []; M.road = []; M.heat = 0; M.lit = -99; M.k = 1; M.next = 0; },
  gone: (_w, x) => { const M = mem(x); for (const q of M.strips) q.z.z.dur = 0; for (const q of M.road) q.z.dur = 0; },
  act,
  zones: { flamewall: {
    shape: 'line', flat: true, step: (w, x, dt) => {
      const z = x.z, P = w.paths[z.path], W = wall(x); if (!P) return; W.s = Math.max(P.gate, W.s + z.v * dt); const q = P.at(W.s); z.x = q.x; z.z = q.z; z.dir = Math.atan2(-q.tz, q.tx);
      for (const m of inZone(w, x)) if (!w.isAir(m) && !W.had.has(m.e.id)) { W.had.add(m.e.id); w.damage(m, x.dps, 'fire', x.by); singe(w, m, W.burn, W.time, x.by); }
    },
  } },
};
