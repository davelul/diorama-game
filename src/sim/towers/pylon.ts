/**
 * The Ley Pylon (towers.md 6.22): does nothing by itself. Towers near it reach further, react sooner, and those without an element of their own borrow the one the player has chosen. Of several pylons the strongest counts, and for the element the nearer. Awake, Ley Lines run from it to the others.
 */
import { elementOf, hasSig, TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { memory } from '../memory';
import { shakeLoose } from '../states';
import { TOP_LEVEL, type TowerId } from '../types';
import { TICK, type TowerX, type World } from '../world';
import { along } from './core';
import type { ActSim, TowerSim } from './index';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.pylon.ways[i].v;
/** Those that can carry an element they do not have. */
const BORROW: ReadonlySet<TowerId> = new Set(['watch', 'thimble', 'lens', 'toybox', 'titan', 'falcon', 'souls', 'portal']);
/** wait: seconds until another element works; look: ticks between two looks at who stands near it; beat: seconds of each element, for those that do not strike in blows (a beam, soldiers) */
const LEND = { wait: 1, look: 5, beat: 0.5 };
/** Thorns reach as far as they are long, and pylons do not feed each other. */
const deaf = (o: TowerX): boolean => o.t.type === 'pins' || o.t.type === 'pylon';

/** For a pylon: who is connected, in the order of how far they are, and who of them borrows; until when that holds, and for which board. The element that works, the one the player wants, and from when on. Seconds it has waited with its lines for somebody. */
const mem = memory(() => ({ of: null as TowerX[] | null, n: 0, until: -1, near: [] as TowerX[], far: [] as number[], lent: [] as TowerX[], el: 0, want: -1, at: 0, waited: 0 }));
/** For a tower: what it has from pylons in this tick and had in the one before, and how near the one is whose element it carries. How long it has been stuck while it was connected. Which of the two elements it is at. */
const got = memory(() => ({ tick: -9, reach: 0, was: 0, hit: 0, d: 1e9, stuckAt: -9, stuck: 0, shot: -9, odd: false }));

/** How much further pylons let this one be heard: for bells and wells, whose reach is not that of a weapon. What stood in the tick before counts, whoever of the two comes first. */
export function stretch(w: World, x: TowerX): number { const G = got(x), d = w.state.tick - G.tick; return 1 + (d === 0 ? G.was : d === 1 ? G.reach : 0); }

function links(w: World, x: TowerX): ReturnType<typeof mem> {
  const M = mem(x), t = x.t; if (M.of === w.towers && M.n === w.towers.length && w.state.tick < M.until) return M; M.of = w.towers; M.n = w.towers.length; M.until = w.state.tick + LEND.look;
  const d2 = (o: TowerX): number => (o.t.x - t.x) ** 2 + (o.t.z - t.z) ** 2, all = w.towers.filter((o) => o !== x && !deaf(o)).sort((a, b) => d2(a) - d2(b) || a.t.id - b.t.id), r2 = x.range * x.range, n = all.filter((o) => d2(o) < r2).length, wire = (wayOf(t.craft) & 1) > 0 ? way(0).wire : 0;
  M.near = all.slice(0, n + wire); M.far = M.near.map(d2); const count = x.st.count + (t.level >= TOP_LEVEL ? wakeOf('pylon', t.branch).v.more : 0), bare = M.near.filter((o) => BORROW.has(o.t.type) && !own(o));
  // whoever is on the long wire borrows as well, over and above the others
  const inside = bare.filter((o) => M.near.indexOf(o) < n); M.lent = [...inside.slice(0, count), ...bare.filter((o) => M.near.indexOf(o) >= n)]; return M;
}
/** An element of its own, whatever it has borrowed. */
const bareTower = { type: 'watch' as TowerId, branch: '' as TowerX['t']['branch'], level: 1 as TowerX['t']['level'], lent: 0 };
function own(o: TowerX): string { bareTower.type = o.t.type; bareTower.branch = o.t.branch; bareTower.level = o.t.level; return elementOf(bareTower); }
/** The element that works right now: 1 to 4. */
function element(w: World, x: TowerX): number { const M = mem(x), m = x.t.mode & 3; if (M.want !== m) { M.at = M.want < 0 ? w.time : w.time + LEND.wait; M.want = m; } if (w.time >= M.at) M.el = m + 1; return M.el || m + 1; }

const act: ActSim = {
  warn: 0.5,
  /** for somebody who stands between, but not for ever */
  ready: (w, x) => {
    const M = links(w, x), V = wakeOf('pylon', x.t.branch).v, t = x.t, n = Math.min(V.lines, M.near.length); if (!n) return null; M.waited += 3 * TICK;
    let there = M.waited >= V.wait; for (let i = 0; i < n && !there; i++) there = along(w, t.x, t.z, M.near[i].t.x, M.near[i].t.z, V.r).length > 0; if (!there) return null; M.waited = 0;
    return { x: t.x, z: t.z, x2: M.near[0].t.x, z2: M.near[0].t.z, r: Math.sqrt(M.far[n - 1]) };
  },
  go: (w, x, b) => {
    const M = links(w, x), V = wakeOf('pylon', x.t.branch).v, t = x.t, el = element(w, x), lines = M.near.slice(0, V.lines).map((o) => ({ x: o.t.x, z: o.t.z })); x.t.shotT = w.time;
    for (const o of M.near.slice(0, V.lines)) { w.emit({ e: 'tower', k: 'ley', id: t.id, x: t.x, z: t.z, x2: o.t.x, z2: o.t.z, r: V.r }); const H = o.hard; if (!H || H.t <= w.time || H.k <= V.harder) o.hard = { k: V.harder, t: w.time + V.hold }; }
    const beat = (): void => w.mute(() => w.with({ el }, () => { for (const l of lines) for (const m of along(w, t.x, t.z, l.x, l.z, V.r)) if (!m.dead) w.damage(m, V.dmg * b.D, 'beam', b.by, V.through); }));
    for (let i = 0; i < V.beats; i++) { const at = (i * V.t) / (V.beats - 1); if (at > 0) w.after(at, beat); else beat(); }
  },
};
export const sim: TowerSim = {
  step: () => { /* it is all in aid */ },
  aid: (w, x) => {
    const M = links(w, x), st = x.st, tick = w.state.tick, el = element(w, x), hum = (wayOf(x.t.craft) & 2) > 0 ? way(1).t : 0, turns = x.t.level >= TOP_LEVEL && hasSig(x.t.craft);
    for (let i = 0; i < M.near.length; i++) {
      const o = M.near[i], G = got(o); if (G.tick !== tick) { G.was = G.tick === tick - 1 ? G.reach : 0; G.tick = tick; G.reach = G.hit = 0; G.d = 1e9; }
      if (st.bonus > G.reach) { o.reach *= (1 + st.bonus) / (1 + G.reach); G.reach = st.bonus; } if (st.hit > G.hit) { o.hit *= (1 + st.hit) / (1 + G.hit); G.hit = st.hit; } o.quick = Math.max(o.quick, st.quick);
      if (hum && G.stuckAt !== tick) { G.stuck = o.t.disabledT > 0 ? (G.stuckAt === tick - 1 ? G.stuck : 0) + TICK : 0; G.stuckAt = tick; if (G.stuck >= hum - 1e-6) { shakeLoose(w, o); G.stuck = 0; } }
      if (!M.lent.includes(o) || M.far[i] >= G.d) continue; G.d = M.far[i];
      if (turns) { if (o.t.type === 'lens' || o.t.type === 'toybox') G.odd = Math.floor(w.time / LEND.beat) % 2 > 0; else if (o.t.shotT !== G.shot) { G.shot = o.t.shotT; G.odd = !G.odd; } }
      o.t.lent = turns && G.odd ? (el % 4) + 1 : el;
    }
  },
  fresh: (_w, x) => { mem(x).until = -1; },
  calm: (_w, x) => { mem(x).waited = 0; },
  act,
};
