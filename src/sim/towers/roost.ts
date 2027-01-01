/**
 * The Dragon Roost (towers.md 6.13): a young dragon flies out, over the longest queue on any road or flyway, against the traffic, and breathes fire on everybody it passes. One branch has an old one, a long flight and a road that burns afterwards; the other two sisters who take turns. Awake, their mother comes.
 * The flight is a zone (ZoneKind drake) that moves along a line: Zone.path counts the roads first and after them the flyways. Zone.p says who it is: 0 a young one, 1 the mother, 2 the second sister.
 */
import { TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { touch } from '../elements';
import { memory } from '../memory';
import { bringDown } from '../states';
import { EF, elCode } from '../types';
import { Q, TICK, type Mob, type TowerX, type World, type ZoneX } from '../world';
import type { ZoneSim } from '../zones';
import type { Bench } from './core';
import type { ActSim, TowerSim } from './index';
import { called } from './pick';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.roost.ways[i].v;
/** rise: seconds from looking to flying; v: units a second; high: how far up its breath reaches; lead: how far in front of the first one it begins; look: seconds until it looks again when nobody was there */
const FLY = { rise: 0.5, v: 9, high: 2.6, lead: 0.8, look: 0.2 };
/** Share of the blow that they burn with every second, and for how long; beat: seconds between two bites of anything that burns here */
const BURN = { share: 0.06, time: 3, beat: 0.2 };
const FIRE = elCode('fire');
/** The Old One: patches of fire of this radius (× half its width), so far from each other (× their own), for so long. */
const TRAIL = { r: 0.8, each: 1.7, time: 3.5 };
/** What one of them is worth to a pass: a little for being there, more for health, up to here; a little for being close to the Hearth, and a lot for standing where a Warden has pointed. */
const WORTH = { least: 0.5, most: 4, near: 0.5, called: 10 };

/** Of a roost: how much longer the next pass is, whose turn it is, and the mother while she is on her way. */
const mem = memory(() => ({ long: 1, turn: 0, mother: null as ZoneX | null }));
/** Looking over a whole board costs something: only one roost in a step. */
const turn = memory(() => ({ tick: -1 }));
/** Of a flight: where it began, how high it reaches, whom it has met, what it does to them, and how far it is to the next patch of fire. */
const flight = memory(() => ({ from: -1, high: 0, hit: new Set<number>(), dmg: 0, ap: 0, burn: 0, time: 0, low: false, fire: 0, next: 0 }));
/** Low Pass: until when this one is not brought down again. */
const low = memory(() => ({ until: -1 }));

const lines = (w: World): number => w.paths.length + w.airPaths.length;
const lineOf = (w: World, i: number): World['paths'][number] => (i < w.paths.length ? w.paths[i] : w.airPaths[i - w.paths.length]);
/** On that line, and where the breath gets to it. */
const along = (w: World, m: Mob, p: World['paths'][number], high: number): boolean => m.path === p && !m.dead && !w.safe(m) && m.burrow <= 0 && (m.mode === 'road' || m.downT > w.time) && m.e.alt <= high;

// ---------- what goes on burning ----------
/** Dragon fire keeps a book of its own. World.burn piles everybody's fires up, three times the hottest at most, and what a dragon leaves is hot: a single spark from anybody else would make three of it. How hot somebody burns with it, until when, how far that has been paid out, and by whom. */
const ember = memory(() => ({ dps: 0, until: -1, at: 0, by: -1, on: false }));
/** The island: whoever burns with it, the patches of the burning road, and whether somebody is looking after all that already. */
const hearth = memory(() => ({ on: [] as Mob[], road: [] as ZoneX[], at: 0, lit: false }));
/** When a burning road last bit this one, and whose. */
const scorched = memory(() => ({ at: -1, by: 0 }));
/** So that one sees it burn and a Flint finds something there to blow into: one layer that does no harm. Where something burns already nothing has to be done. */
const glow = (w: World, m: Mob, until: number, by: number): void => { if (m.burnT > w.time && m.burn > 0) return; m.burn = 0; m.burnN = 1; m.burnT = until; m.burnBy = by; };
/** Sets somebody alight. There is room for one dragon fire on a monster: the hotter one goes on, and whatever the other would still have burned after it is over burns along with it. */
function singe(w: World, m: Mob, dps: number, dur: number, by: number): void {
  if (m.dead || !(dps > 0)) return; const S = ember(m), t = w.time, end = t + dur;
  if (S.until > t) { const hot = S.dps >= dps, first = hot ? S.until : end, last = hot ? end : S.until; S.until = first + (Math.max(0, last - first) * Math.min(S.dps, dps)) / Math.max(S.dps, dps); if (!hot) { S.dps = dps; S.by = by; } }
  else { S.dps = dps; S.until = end; S.at = t; S.by = by; }
  if (!S.on) { S.on = true; hearth(w).on.push(m); } glow(w, m, S.until, S.by); tend(w);
}
/** Looks after all of it, a few times a second, for as long as there is any: no tower does, for a fire does not go out when somebody sells the nest. */
function tend(w: World): void { const H = hearth(w); if (H.lit) return; H.lit = true; H.at = w.time; w.with({ el: FIRE, great: null, jump: null }, () => w.after(BURN.beat, () => burning(w))); }
function burning(w: World): void {
  const H = hearth(w), t = w.time, dt = t - H.at; let n = 0; H.at = t; H.lit = false;
  w.mute(() => {   // what burns on one's skin or under one's feet comes from no side: no door helps
    for (const m of H.on) { const S = ember(m); if (m.dead) { S.on = false; continue; } const d = Math.min(S.until, t) - S.at; S.at = t; if (d > 0) w.damage(m, S.dps * d, 'fire', S.by, 0, false, true); if (m.dead || S.until <= t) { S.on = false; continue; } H.on[n++] = m; glow(w, m, S.until, S.by); } H.on.length = n; n = 0;
    // the road sets nobody alight: so much a second wherever one stands on it, and whoever stands in two patches burns once
    for (const q of H.road) { if (q.z.t >= q.z.dur) continue; H.road[n++] = q; for (const m of [...w.query(q.z.x, q.z.z, q.z.r, Q.yours)]) { const S = scorched(m); if (w.isAir(m) || (S.at === t && S.by === q.by)) continue; S.at = t; S.by = q.by; touch(w, m, q.by); w.damage(m, q.dps * dt, 'fire', q.by, 0, false, true); } } H.road.length = n;
  });
  if (H.on.length || H.road.length) tend(w);
}

// ---------- the flight ----------

const drake: ZoneSim = { step: (w, x) => {
  const z = x.z, F = flight(x); if (F.from < 0) return; const p = lineOf(w, z.path), s = F.from + z.v * z.t, q = p.at(Math.max(0, s)); z.x = q.x; z.z = q.z; z.dir = Math.atan2(-q.tx, -q.tz);
  for (const m of [...w.query(z.x, z.z, z.r, Q.zones)]) {
    if (F.hit.has(m.e.id) || m.e.alt > F.high) continue; F.hit.add(m.e.id); w.damage(m, F.dmg, 'fire', x.by, F.ap); singe(w, m, F.burn, F.time, x.by); if (!F.low || m.dead || !m.air || low(m).until > w.time) continue; if (bringDown(w, m, way(0).down)) low(m).until = w.time + way(0).again;
  }
  if (F.fire > 0 && !p.air && z.t >= F.next) { const r = z.r * TRAIL.r; F.next = z.t + (TRAIL.each * r) / FLY.v; hearth(w).road.push(w.addZone('fire', z.x, z.z, r, TRAIL.time, x.by, { dps: F.fire, src: 'fire', tick: 1e9 })); tend(w); }   // tick: what fire on the ground does to everybody (zones.ts) is not for this one
} };
/** Off it goes: from s, so far, against the traffic. */
function fly(w: World, b: Bench, line: number, s: number, far: number, v: number, half: number, who: number): ZoneX {
  const p = lineOf(w, line), from = Math.min(p.length, s), to = Math.max(p.gate, from - far), q = p.at(from), z = w.addZone('drake', q.x, q.z, half, Math.max(TICK, (from - to) / v), b.by, { src: 'fire' }); z.z.path = line; z.z.v = -v; z.z.p = who; z.z.dir = Math.atan2(-q.tx, -q.tz); flight(z).from = from; return z;
}
/** The stretch with most in it: for each of those who could be the first, everybody up to `far` behind it, and the middle within range. */
function queue(w: World, x: TowerX, b: Bench, far: number): { line: number; m: Mob } | null {
  const t = x.t, S = called(w, x), dmg = Math.max(1, x.st.dmg); let best = 0, out: { line: number; m: Mob } | null = null;
  for (let i = 0; i < lines(w); i++) {
    const p = lineOf(w, i), on: Mob[] = []; for (const m of w.mobs) if (along(w, m, p, FLY.high) && !(m.e.flags & EF.HIDDEN)) on.push(m); if (!on.length) continue; on.sort((a, c) => c.e.s - a.e.s || a.e.id - c.e.id);
    const v = on.map((m) => Math.min(WORTH.most, WORTH.least + (m.e.hp + m.e.shield) / dmg) + (S && w.dist2(m, S.x, S.z) < (S.r ?? 3.2) ** 2 ? WORTH.called : 0)); let sum = 0;
    for (let k = 0, j = 0; k < on.length; k++) { while (j < on.length && on[j].e.s >= on[k].e.s - far) sum += v[j++]; const mid = p.at(Math.max(0, on[k].e.s - far / 2)), ok = (mid.x - t.x) ** 2 + (mid.z - t.z) ** 2 <= b.range * b.range, val = sum + (WORTH.near * on[k].e.s) / p.length; if (ok && val > best) { best = val; out = { line: i, m: on[k] }; } sum -= v[k]; }
  } return out;
}
const act: ActSim = {
  warn: 1,
  /** the whole of the line with most on it: her wings are seen over the Hearth first */
  ready: (w) => { let best = 0, line = -1; for (let i = 0; i < lines(w); i++) { const p = lineOf(w, i); let n = 0; for (const m of w.mobs) if (along(w, m, p, 99)) n++; if (n > best) { best = n; line = i; } } if (line < 0) return null; const p = lineOf(w, line), a = p.at(p.length), x = a.x, z = a.z, q = p.at(p.gate); return { x, z, x2: q.x, z2: q.z, r: TOWERS.roost.wake.a.v.half }; },
  go: (w, x, b, g) => {
    const V = wakeOf('roost', x.t.branch).v; let line = 0, bd = 1e9; for (let i = 0; i < lines(w); i++) { const p = lineOf(w, i), a = p.at(p.length), d1 = (a.x - g.x) ** 2 + (a.z - g.z) ** 2, q = p.at(p.gate), d = d1 + (q.x - g.x2) ** 2 + (q.z - g.z2) ** 2; if (d < bd) { bd = d; line = i; } }
    const p = lineOf(w, line), z = fly(w, b, line, p.length, p.length, V.pace, V.half, 1), F = flight(z); F.high = 99; F.dmg = V.dmg * b.D; F.ap = V.through; F.burn = V.burn * b.D; F.time = V.time; F.low = (b.way & 1) > 0; mem(x).mother = z; x.t.shotT = w.time;
  },
  /** The young ones do not want to miss anything. */
  sig: (_w, x) => { const M = mem(x), V = wakeOf('roost', x.t.branch).v, z = M.mother; if (z) z.onEnd = () => { x.cd = 0; M.long = V.long; }; },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    const st = x.st, t = x.t, T = turn(w), M = mem(x); if (x.cd > 0 || T.tick === w.state.tick) return; T.tick = w.state.tick; const far = st.count * M.long, q = queue(w, x, b, far); if (!q) { x.cd = FLY.look; return; }
    x.cd = st.period; M.long = 1; t.shotT = w.time; t.targetId = q.m.e.id; t.aim = Math.atan2(q.m.e.x - t.x, q.m.e.z - t.z); const { line, m } = q, ways = wayOf(t.craft), who = t.branch === 'b' && (M.turn ^= 1) ? 2 : 0, hot = (ways & 2) > 0, first = hot && ways !== 3 ? TOWERS.roost.ways[1].less?.first ?? 1 : 1;
    w.blow(x, (k) => w.after(FLY.rise, () => {
      if (!w.towers.includes(x)) return; const dmg = st.dmg * b.on(m) * k, z = fly(w, b, line, m.e.s + FLY.lead, far, FLY.v, st.radius, who), F = flight(z); F.high = FLY.high; F.dmg = dmg * first; F.ap = b.ap; F.burn = dmg * BURN.share * (hot ? way(1).burn : 1); F.time = hot ? way(1).time : BURN.time; F.low = (ways & 1) > 0; F.fire = st.dps * b.D;
    }));
  },
  fresh: (_w, x) => { mem(x).long = 1; },
  act, zones: { drake },
};
