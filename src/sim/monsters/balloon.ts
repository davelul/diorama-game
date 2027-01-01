/** The Goblin Balloon: flies over every wall and lets its crew down where its route comes near a road. Shot down before that, they land hard. */
import type { Path } from '../path';
import { memory } from '../memory';
import { isFree } from '../states';
import { TICK, type Mob, type World } from '../world';
import type { MonsterSim } from './index';

/** from, to: the part of its route on which it may let down; near, far: how much road the crew must have left; hover: seconds above the spot; warn: seconds until the first one comes down, gap: between two; light, high: how much faster and higher it is afterwards; hurt, stun: how they land when the basket falls; pay: what each is worth; drop: how high the rope begins; fall: how far a falling basket looks for a road, and never for the last `near` of it: shooting it early must not bring its crew further than it would have come; late: this far past the spot it keeps its crew */
export const BALLOON = { from: 0.3, to: 0.75, near: 18, far: 62, hover: 2, warn: 0.5, crew: 3, crowned: 4, gap: 0.45, light: 1.35, hurt: 0.6, stun: 1.5, pay: 0.6, high: 0.6, drop: 2.4, r: 1.3, fall: 7, late: 3 } as const;
/** how many are still aboard. phase: 0 on its way, 1 towards the spot, 2 above it, 3 light */
const mem = memory(() => ({ crew: BALLOON.crew as number, sent: 0 }));
type Plan = NonNullable<Mob['plan']>;
/** the routes never change: each is looked at once */
const spots = memory(() => ({ plan: null as Plan | null, known: false }));

/** Where a balloon on this route lets down: the point of any road that is nearest to it, as long as there is enough of that road left and not too much. */
export function dropPoint(w: World, route: Path): Plan | null {
  const S = spots(route); if (S.known) return S.plan; S.known = true; let bd = 1e9; const a = { x: 0, z: 0, tx: 0, tz: 0 }, b = { ...a };
  for (let s = route.length * BALLOON.from; s <= route.length * BALLOON.to; s += 1) {
    route.at(s, 0, a); for (const P of w.paths) for (let rs = Math.max(P.gate + 1, P.length - BALLOON.far); rs <= P.length - BALLOON.near; rs += 0.25) { P.at(rs, 0, b); const d = (b.x - a.x) ** 2 + (b.z - a.z) ** 2; if (d < bd - 1e-6) { bd = d; S.plan = { s, road: P.id, rs, x: b.x, z: b.z }; } }
  } return S.plan;
}
/** Where a basket falls that comes down here: the nearest road with enough of it left, else where they were going anyway. */
function under(w: World, m: Mob): { road: number; rs: number } | null {
  const { x, z } = m.e, p = { x: 0, z: 0, tx: 0, tz: 0 }; let bd = BALLOON.fall ** 2, at: { road: number; rs: number } | null = null;
  for (const P of w.paths) for (let s = P.gate + 1; s <= P.length - BALLOON.near; s += 0.25) { P.at(s, 0, p); const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd - 1e-6) { bd = d; at = { road: P.id, rs: s }; } }
  return at ?? dropPoint(w, m.path);
}
/** One of them, on the road. */
function goblin(w: World, m: Mob, road: number, s: number, i: number, alt: number): Mob { return w.spawn('beetle', road, s + i * 0.5, { out: true, alt, bounty: BALLOON.pay * w.pay, hp: m.hpMul, elite: m.elite && i === 0, lane: [0, 0.5, -0.5, 0][i % 4] }); }
/** The basket falls: everybody who is still in it, on the nearest road, and none of them enjoys it. */
function spill(w: World, m: Mob): void {
  const M = mem(m), e = m.e; if (M.crew <= 0) return; const at = under(w, m); if (!at) { M.crew = 0; return; }
  while (M.crew > 0) { M.crew--; const k = goblin(w, m, at.road, at.rs, M.sent++, Math.max(0.3, e.alt)); k.e.hp *= BALLOON.hurt; w.stun(k, BALLOON.stun, 'stun'); }
  if (m.phase < 3) m.phase = 3; if (e.act === 'summon') e.act = '';
}
export const sim: MonsterSim = {
  born(w, m) { if (m.elite) mem(m).crew = BALLOON.crowned; m.plan = null; dropPoint(w, m.path); },
  /** hauled down, thrown, or a toad: everybody tumbles out at once. Whoever is only blinded or led astray keeps them, and tries again */
  step(w, m) { if (!m.inside && mem(m).crew > 0 && (m.downT > w.time || m.e.held === 3 || m.e.held === 2 || m.toadT > w.time)) spill(w, m); },
  think(w, m, speed) {
    const e = m.e, M = mem(m), P = dropPoint(w, m.path); if (M.crew <= 0 && m.phase < 2) m.phase = 3; if (m.phase === 3) { if (m.mode === 'raid') { m.mode = 'return'; m.plan = null; } return speed * BALLOON.light; }
    if (m.phase === 0) { if (!P || m.mode !== 'road' || e.s < P.s || e.s > P.s + BALLOON.late || m.confT > w.time) return speed; m.phase = 1; m.plan = P; m.mode = 'raid'; }
    if (m.mode !== 'raid' || !m.plan) { m.phase = 0; if (e.act === 'summon') e.act = ''; return speed; }   // somebody has carried it off: it tries again if it can
    if (m.phase === 1) { if ((m.plan.x - e.x) ** 2 + (m.plan.z - e.z) ** 2 > 0.02) return speed; m.phase = 2; m.timer = 0; w.act(m, 'summon', BALLOON.hover); w.emit({ e: 'tell', id: e.id, x: m.plan.x, z: m.plan.z, r: BALLOON.r, dir: 0, len: 0, dur: BALLOON.hover, towers: [] }); return 0; }
    // above the spot: the clock runs only while it has its wits about it
    if (!isFree(m)) return 0; m.timer += TICK; if (M.crew > 0 && m.timer >= BALLOON.warn + M.sent * BALLOON.gap) { M.crew--; goblin(w, m, m.plan.road, m.plan.rs, M.sent++, BALLOON.drop); }
    if (m.timer >= BALLOON.hover && M.crew <= 0) { m.phase = 3; m.plan = null; m.mode = 'return'; if (e.act === 'summon') e.act = ''; } return 0;
  },
  alt: (w, m, out) => (m.phase === 3 && !out && m.downT <= w.time && m.mode !== 'lamp' ? m.d.alt + BALLOON.high + Math.sin(w.time * 1.7 + m.ang) * 0.25 : null),
  felled(w, m) { spill(w, m); },
};
