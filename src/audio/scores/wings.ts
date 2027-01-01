/**
 * One layer more for the sky. While something with wings is out the island plays it too: short runs and trills, high up, a little to one side,
 * on whatever is lightest in its own orchestra. Before a wave that flies it is there already, softer. Nothing else in the score moves for it.
 */
import type { InstId } from '../dsp/instruments';
import type { Part, Score } from './types';

/** Runs of chord tones, [unit of the bar they begin on, tones]; a negative unit counts from the end. Four bars, and it never comes in on the one twice running. */
const FLIGHT = (bar: number): [number, string][][] => [[[bar / 2, '0 1 2 3 2 3 2 3']], [[1, '3 2 1 0'], [-2, '1 2 3 4']], [[Math.ceil(bar / 2) - 1, '2 3 2 3 2 1']], [[0, '0 1 2 3 4 3 2 1']]];
export function wings<S extends Score>(s: S, inst: InstId, g: number, pan = 0.3): S {
  // a beat of a small wing is a tenth of a second: slow pieces are cut into four, quick ones into two
  const per = 30 / s.bpm > 0.35 ? 4 : 2, pat = FLIGHT(s.bar).map((runs) => { const row = Array<string>(s.bar * per).fill('-'); for (const [u, run] of runs) run.split(' ').forEach((tok, i) => { const at = Math.round((u < 0 ? s.bar + u : u) * per) + i; if (at < row.length) row[at] = tok; }); return row.join(' '); }).join(' | ');
  const part: Part = { id: 'wings', role: 'arp', inst, n: 3, lo: 74, hi: 88, pat, cell: 1 / per, ring: 1.15 / per, vel: 0.8, pan, send: 0.55, when: { air: g } };
  return { ...s, parts: [...s.parts, part] };
}
