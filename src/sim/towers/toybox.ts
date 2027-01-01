/** The Knights' Hall (towers.md 6.8): sends soldiers out to the nearest road, three or four knights, one in full plate, or a whole company with a drummer who hurries everybody near the hall. Awake, riders go up the road against the current. */
import { RULES } from '@/content/rules';
import { TOWERS, towerStats, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { clamp } from '@/core/math';
import { memory } from '../memory';
import { addSoldier, type SoldierSim } from '../soldiers';
import { Q, TICK, type SoldierX, type TowerX, type World } from '../world';
import type { ActSim, TowerSim } from './index';
import { stretch } from './pylon';
import { shove } from './wind';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.toybox.ways[i].v;
/** Outriders never stand nearer the mouth of the gate than this. */
const MOUTH = 1;
/** Where they stand: on the road by the hall, or some steps further up it. */
function post(w: World, x: TowerX): number { const r = x.rally; if (!r) return 0; return (wayOf(x.t.craft) & 2) > 0 ? Math.min(r.s, Math.max(w.paths[r.path].gate + MOUTH, r.s - way(1).n)) : r.s; }
/** Shield Wall: which of its grips they have made longer already. */
const gripped = memory(() => ({ n: -1 }));
function hang(x: TowerX): void { for (const s of x.soldiers) { const m = s.target; if (!m || m.held !== s.s) continue; const G = gripped(m); if (G.n === m.grips) continue; G.n = m.grips; m.grip -= way(0).t * RULES.grip.tired ** m.grips; } }

// ---------- the riders ----------
/** Units that riders take one and the same monster back in all, from whichever hall: two rides in full. With a hall for each of four players and a little frost nobody would ever get past them. */
const KNOCKS = 6;
/** Where this one stops, and whether it leaves a knight behind. */
const ride = memory(() => ({ to: 0, leaves: false }));
/** Where they set off, and how far they get. */
function course(w: World, x: TowerX): { path: number; from: number; to: number } | null { const r = x.rally; if (!r) return null; const p = w.paths[r.path], V = wakeOf('toybox', x.t.branch).v, from = Math.min(p.length, post(w, x) + V.from); return { path: r.path, from, to: Math.max(p.gate, from - V.road) }; }
const rider: SoldierSim = {
  think: (w, x) => {
    const s = x.s, r = x.run, R = ride(x), T = x.src; if (!r || !T || !('t' in T)) { s.hp = 0; return; } if (r.wait > 0) { r.wait -= TICK; return; }
    const V = wakeOf('toybox', T.t.branch).v; r.s = Math.max(R.to, r.s - V.pace * TICK); const p = r.path.at(r.s, 0); s.x = p.x; s.z = p.z; s.dir = Math.atan2(-p.tx, -p.tz); s.moving = 1;
    w.mute(() => { for (const m of [...w.query(s.x, s.z, r.width, Q.heroes)]) { if (r.hits.has(m.e.id) || w.isAir(m)) continue; r.hits.add(m.e.id); s.shotT = w.time; w.stun(m, r.stun, 'stun'); shove(w, m, V.back, KNOCKS); w.damage(m, x.dmg, 'melee', x.by, V.through); } });
    if (r.s > R.to) return; s.hp = 0; if (!R.leaves) return;
    const K = towerStats('toybox', 3); addSoldier(w, 'tin', s.x, s.z, s.x, s.z, K.hp * w.team.barrier, { owner: 100 + T.t.id, by: 100 + T.t.id, dmg: x.dmg * (K.dmg / V.dmg), period: K.period, ap: K.ap, src: T, slot: -1, ttl: V.t });
  },
};
const act: ActSim = {
  warn: 0.6,
  /** anybody on the ground where they will ride, whichever road it has come by: where two of them lie on the same stones, both are in the way */
  ready: (w, x) => {
    const c = course(w, x); if (!c) return null; const p = w.paths[c.path], half = wakeOf('toybox', x.t.branch).v.half; let there = false; for (let s = c.from; !there && s > c.to - half; s -= half) { const q = p.at(Math.max(c.to, s)); for (const m of w.spot(q.x, q.z, half, Q.towers)) if (!w.isAir(m) && !w.safe(m)) { there = true; break; } } if (!there) return null;
    const a = p.at(c.from), x1 = a.x, z1 = a.z, b = p.at(c.to); return { x: x1, z: z1, x2: b.x, z2: b.z, r: half };
  },
  go: (w, x, b) => {
    const c = course(w, x); if (!c) return; const p = w.paths[c.path], V = wakeOf('toybox', x.t.branch).v, a = p.at(c.from), q = p.at(c.to), sent: SoldierX[] = []; x.t.shotT = w.time;
    for (let i = 0; i < V.riders; i++) { const s = addSoldier(w, 'rider', a.x, a.z, q.x, q.z, 1, { owner: b.by, by: b.by, dmg: V.dmg * b.D, src: x, slot: -1, run: { path: p, s: c.from, hits: new Set<number>(), width: V.half, stun: V.stop, wait: i * V.apart, rime: false } }); ride(s).to = c.to; sent.push(s); } riding(x).last = sent;
  },
  sig: (_w, x) => { for (const s of riding(x).last) ride(s).leaves = true; },
};
/** The three that have just set off. */
const riding = memory(() => ({ last: [] as SoldierX[] }));

export const sim: TowerSim = {
  step: (w, x, { D }) => {
    const st = x.st, t = x.t, r = x.rally, nut = t.branch === 'a'; if (!r) return; x.soldiers = x.soldiers.filter((s) => s.s.hp > 0); for (const s of x.soldiers) s.dmg = st.dmg * D; if (x.respawn > 0) x.respawn -= TICK * x.rate; if (wayOf(t.craft) & 1) hang(x);
    if (x.soldiers.length < st.count && x.respawn <= 0) {
      const i = [0, 1, 2, 3, 4, 5].find((k) => !x.soldiers.some((s) => s.slot === k)) ?? 0; const p = w.paths[r.path], drum = t.branch === 'b' && i === 0; const c = p.at(clamp(post(w, x) + (drum ? 1.8 : i > 2 ? 1.1 : 0), 0, p.length), nut || drum ? 0 : (((i % 3) + (i > 2 ? 0.5 : 0)) - 1) * 1.05);
      const sx = addSoldier(w, nut ? 'nutcracker' : drum ? 'drummer' : 'tin', t.x, t.z, c.x, c.z, st.hp * w.team.barrier, { owner: 100 + t.id, by: 100 + t.id, dmg: st.dmg * D, period: st.period, cleave: nut ? st.radius : 0, ap: st.ap, src: x, slot: i }); x.soldiers.push(sx);
      if (x.muster > 0) x.muster--; x.respawn = x.muster > 0 || w.state.phase === 'build' ? 0.5 : nut ? 14 : 5; t.shotT = w.time;
    } else if (x.soldiers.length >= st.count) x.respawn = Math.max(x.respawn, nut ? 14 : 5);
  },
  /** the drummer, while he is on his feet */
  aid: (w, x) => { if (x.st.rate > 0 && x.soldiers.some((q) => q.s.hp > 0 && q.s.kind === 'drummer')) hear(w, x, 'drum', x.st.rate); },
  fresh: (w, x) => { for (const s of w.soldiers) if (s.src === x) s.s.hp = 0; x.soldiers = []; x.respawn = 0; x.muster = x.st.count; },
  act, soldiers: { rider },
};
/** Whoever is within earshot: towers work faster, and Wardens attack faster by `bow`. Of several the strongest counts. `part`: some hear it better than others. */
export function hear(w: World, b: TowerX, kind: 'drum' | 'music', bow: number, part?: (o: TowerX) => number): void {
  const st = b.st, r2 = (b.range * stretch(w, b)) ** 2; for (const x of w.towers) if (x !== b && (x.t.x - b.t.x) ** 2 + (x.t.z - b.t.z) ** 2 < r2) x[kind] = Math.max(x[kind], st.rate * (part ? part(x) : 1));
  for (const h of w.heroes) if (h.h.state === 'alive' && (h.h.x - b.t.x) ** 2 + (h.h.z - b.t.z) ** 2 < r2) h.aura = Math.max(h.aura, bow);
}
