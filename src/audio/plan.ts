/** What a score needs baked, in order of first use: found by performing it silently once, in the worker. */
import { Arranger, type Situation } from './arranger';
import { PERC } from './dsp/perc';
import { noteKey } from './dsp/render';
import type { Score } from './scores';

export interface Plan { first: string[]; calm: string[]; rest: string[] }
export function planFor(score: Score): Plan {
  const seen = new Set<string>(), first: string[] = [], calm: string[] = [], rest: string[] = []; let into = first; const add = (k: string): void => { if (!seen.has(k)) { seen.add(k); into.push(k); } };
  const run = (sit: Situation, bars: number, seed: number): void => { const a = new Arranger(score, seed); for (let i = 0; i < bars; i++) { if (i === 3 && into === first) into = calm; const b = a.next(sit); for (const n of b.notes) add(noteKey(n.inst, n.midi)); for (const h of b.hits) for (let v = 0; v < PERC[h.perc].n; v++) add(`p:${h.perc}:${v}`); } };
  run(score.id.includes('@') ? { mode: 'wave', intensity: 0.05, night: 0 } : { mode: 'build', intensity: 0, night: 0 }, 110, 1); into = rest;
  if (score.id.includes('@')) run({ mode: 'wave', intensity: 1, night: 0 }, 150, 2);
  else if (score.id !== 'menu') { run({ mode: 'wave', intensity: 0.3, night: 0 }, 24, 2); run({ mode: 'wave', intensity: 0.3, night: 0, air: 1 }, 24, 2); run({ mode: 'wave', intensity: 1, night: 1, air: 1 }, 140, 3); run({ mode: 'draft', intensity: 0, night: 0.5 }, 12, 4); run({ mode: 'boss', intensity: 1, night: 1 }, 60, 5); }
  return { first, calm, rest };
}
