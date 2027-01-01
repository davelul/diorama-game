/** The Bell Shrine (towers.md 6.9): everybody near it keeps its time; one branch sings monsters to sleep. Awake, the Great Bell strikes, and for a while all towers that hear it work as in a race. */
import { TOWERS, wakeOf } from '@/content/towers';
import { wayOf } from '@/content/towers/def';
import { memory } from '../memory';
import { shakeLoose } from '../states';
import type { TowerId } from '../types';
import { Q, type TowerX, type World } from '../world';
import { liftRoof, near, pulse } from './core';
import type { ActSim, TowerSim } from './index';
import { hear } from './toybox';

const way = (i: 0 | 1): Readonly<Record<string, number>> => TOWERS.musicbox.ways[i].v;
/** Those that gain nothing from keeping time: they do not take the place of one that does. */
const DEAF: ReadonlySet<TowerId> = new Set(['pins', 'moneybox', 'musicbox', 'pylon', 'moonwell']);
/** Close Harmony: the two nearest, and for how large a board that holds. */
const mem = memory(() => ({ of: null as TowerX[] | null, n: 0, close: [] as TowerX[] }));
function close(w: World, x: TowerX): TowerX[] {
  const M = mem(x); if (M.of === w.towers && M.n === w.towers.length) return M.close; M.of = w.towers; M.n = w.towers.length; const d = (o: TowerX): number => (o.t.x - x.t.x) ** 2 + (o.t.z - x.t.z) ** 2;
  return (M.close = w.towers.filter((o) => o !== x && !DEAF.has(o.t.type)).sort((a, b) => d(a) - d(b) || a.t.id - b.t.id).slice(0, way(0).two));
}
const less = (): number => TOWERS.musicbox.ways[0].less?.others ?? 1;
const act: ActSim = {
  warn: 0.5,
  ready: (w, x, b) => (w.query(x.t.x, x.t.z, b.range, Q.towers).length ? { x: x.t.x, z: x.t.z, x2: x.t.x, z2: x.t.z, r: b.range } : null),
  go: (w, x, b) => {
    const V = wakeOf('musicbox', x.t.branch).v; pulse(w, x, b.range);
    for (const o of near(w, x, b.range)) { o.key = Math.max(o.keyT > w.time ? o.key : 0, V.faster); o.keyT = Math.max(o.keyT, w.time + V.t); liftRoof(w, o, V.roof, V.t); }
    for (const m of [...w.query(x.t.x, x.t.z, b.range, Q.yours)]) w.stun(m, V.stop, 'stun');
  },
  /** whoever sits on one of them has to get off */
  sig: (w, x, b) => { for (const o of near(w, x, b.range)) if (o.t.jam) shakeLoose(w, o); },
};
export const sim: TowerSim = {
  step: (w, x, b) => {
    const t0 = w.time, st = x.st; if (st.stun > 0 && x.cd <= 0) { const l = b.list().filter((m) => m.sleepT < t0 && !m.boss).sort((a, c) => w.remaining(a) - w.remaining(c)).slice(0, st.count); if (l.length) { x.cd = st.period; pulse(w, x, b.range); for (const m of l) w.stun(m, st.stun, 'sleep'); } else x.cd = 0.2; }
    else if (st.stun === 0 && x.tick % 60 === 0 && w.state.phase === 'wave') pulse(w, x, b.range);
  },
  aid: (w, x) => {
    if (!(x.st.rate > 0)) return; const ways = wayOf(x.t.craft); if (!(ways & 1)) { hear(w, x, 'music', x.st.bow); return; }
    const C = close(w, x), V = way(0), rest = ways === 3 ? 1 : less(); hear(w, x, 'music', x.st.bow, (o) => (C.includes(o) ? V.close : rest));
  },
  act,
};
