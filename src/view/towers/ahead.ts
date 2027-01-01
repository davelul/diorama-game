/**
 * Towers are made before they are needed, never in the frame they are bought in (contracts.md, B9). A design takes some milliseconds and its smaller models some more, so there is one such job a frame at most and then a rest in proportion to it:
 * while loading the own hand at levels 1 to 3 (`firstJobs`); then, in the first calm, the hands of friends; then both branches of whatever stands at level 2 or more; then the awakened form of whatever stands at level 4. What somebody asks for by name (`soon`) goes before all that.
 * Somebody faster than that sees the level below until the design is there (`nearest`).
 */
import { holds } from '@/content/hand';
import { towersBuilt } from '@/content/towers';
import { BRANCH_LEVEL, type GameState, type TowerId } from '@/sim/types';
import { design, hasDesign, slim, slimmed, type Variant } from './rig';

type Want = readonly [TowerId, Variant];
const rush: Want[] = [], queue: Want[] = [];
/** games that run. Without one nobody makes anything ahead: `soon` makes it on the spot. With one the queue for menus, which asks nobody what is needed, holds still */
let games = 0;
const ready = (t: TowerId, v: Variant): boolean => hasDesign(t, v) && slimmed(t, v);
/** one job: a design, or the smaller models of one that is there. False = nothing to do here */
function work([t, v]: Want): boolean { if (!hasDesign(t, v)) { design(t, v); return true; } if (!slimmed(t, v)) { slim(design(t, v)); return true; } return false; }
/** Is it there? If not it is the next to be made. */
export function soon(t: TowerId, v: Variant): boolean { if (hasDesign(t, v)) return true; if (!games) { design(t, v); return true; } if (!rush.some((q) => q[0] === t && q[1] === v)) rush.push([t, v]); return false; }
/** the nearest one below that is there, or null: then there is nothing for it but to make it on the spot */
export function nearest(t: TowerId, v: Variant): Variant | null { for (let q: number = v; q > 0; q = q > 5 ? q - 2 : q > 3 ? 3 : q - 1) if (hasDesign(t, q as Variant)) return q as Variant; return null; }

const handOf = (s: GameState, i: number): readonly TowerId[] => { const bits = s.heroes[i]?.hand; return bits === undefined ? s.unlocked ?? [] : towersBuilt().filter((t) => holds(bits, t)); };
/** what ought to be there by now, in the order of need */
function* plan(s: GameState, me: number, calm: boolean): Generator<Want> {
  const three = function* (i: number): Generator<Want> { const h = handOf(s, i); for (let v = 1; v < 4; v++) for (const t of h) yield [t, v as Variant]; };
  yield* three(me); if (calm) for (let i = 0; i < s.heroes.length; i++) if (i !== me) yield* three(i);
  for (const t of s.towers) if (t.level >= 2 && t.level < BRANCH_LEVEL) { yield [t.type, 4]; yield [t.type, 5]; } for (const t of s.towers) if (t.level === BRANCH_LEVEL) yield [t.type, t.branch === 'b' ? 7 : 6];
}
/** For the loading page: everything the own hand needs first, and what stands already, job by job, so that the page can be painted in between. */
export function firstJobs(s: GameState, me: number): (() => void)[] {
  const out: (() => void)[] = [], add = (w: Want): void => { if (!ready(w[0], w[1])) out.push(() => { while (work(w)); }); }; for (const t of s.towers) add([t.type, (t.level < BRANCH_LEVEL ? t.level : (t.level > BRANCH_LEVEL ? 6 : 4) + +(t.branch === 'b')) as Variant]); for (const t of handOf(s, me)) for (let v = 1; v < 4; v++) add([t, v as Variant]); return out;
}

/** rest after a job, in times its length; and how often to look for new ones when nothing is missing, seconds */
const REST = 5, LOOK = 0.4;
export class Ahead {
  constructor() { games++; queue.length = 0; } private rest = 0; /** how many jobs it has done, and how long the longest took, ms: for the laboratory and the tests */ done = 0; worst = 0;
  /** once a frame */
  tick(s: GameState, me: number, dt: number): void {
    this.rest -= dt; if (this.rest > 0 && !rush.length) return; while (rush.length && ready(rush[0][0], rush[0][1])) rush.shift(); let w: Want | undefined = rush[0];
    if (!w) for (const q of plan(s, me, s.phase !== 'wave')) if (!ready(q[0], q[1])) { w = q; break; } if (!w) { this.rest = LOOK; return; }
    const t0 = performance.now(); work(w); const ms = performance.now() - t0; this.done++; this.worst = Math.max(this.worst, ms); this.rest = (ms / 1000) * REST;
  }
  dispose(): void { games = Math.max(0, games - 1); rush.length = 0; }
}

// ---------------------------------------------------------------- the same for menus, where there is no game to follow
let idle = false;
const later = (f: () => void): void => { const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 120); };
function pump(): void { let q = queue.shift(); while (q && hasDesign(q[0], q[1])) q = queue.shift(); if (!q) { idle = false; return; } design(q[0], q[1]); later(pump); }
/** Model designs in idle moments. Everything is cached for the session. A game does not need it (`Ahead` does the same by need), only pages that show towers. */
export function prewarmTowers(types: readonly TowerId[] = towersBuilt(), upto: Variant = 5): void { if (games) return; for (let v = 1; v <= upto; v++) for (const t of types) if (!hasDesign(t, v as Variant)) queue.push([t, v as Variant]); if (!idle && queue.length) { idle = true; later(pump); } }
