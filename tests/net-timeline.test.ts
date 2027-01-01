/** What a guest sees between two pictures of the host's world. */
import { describe, expect, it } from 'vitest';
import { buildFrame, frameToState, type Frame } from '@/net/codec';
import { Timeline } from '@/net/timeline';
import type { GameState } from '@/sim/types';
import { bigState } from './net-util';

const TICK_MS = 1000 / 30;
/** Pictures every third tick of one monster that is at `at(tick)`, played back at 60 frames a second: the tick and every x that was drawn, ends of each pair included. */
function film(at: (tick: number) => number, ticks = 90, speed = 2): { tick: number; x: number; px: number; drawn: number }[] {
  const s = bigState(1, 1), t0 = s.tick, m = s.enemies[0]; m.z = m.pz = 0; m.dir = m.pdir = Math.PI / 2; m.speed = speed; let prev: Frame | null = null, line: Timeline | null = null, seq = 0; const seen: { tick: number; x: number; px: number; drawn: number }[] = [], ms = (k: number): number => k * TICK_MS;
  for (let f = 0; f < ticks * 2; f++) {
    const now = ms(f / 2), k = f >> 1; if (f % 6 === 0) { s.tick = t0 + k; s.time += TICK_MS * 3 / 1000; m.px = at(k - 1); m.x = at(k); const fr = prev = buildFrame(s, ++seq, now, 0, prev); line ??= new Timeline(frameToState(fr) as GameState); line.push(fr, now + 20); }
    line!.advance(now + 20); const e = line!.state.enemies[0]; if (f > 20 && e) seen.push({ tick: line!.tick - t0, x: e.x, px: e.px, drawn: e.px + (e.x - e.px) * line!.alpha });
  }
  return seen;
}
describe('the timeline', () => {
  it('a monster that is put fifteen units on is there at once: nothing is ever drawn on the way', () => {
    for (const d of [15, -15, 6.5]) {
      const jump = 46, v = 2 / 30, at = (k: number): number => k * v - 5 + (k >= jump ? d : 0), seen = film(at); expect(seen.length).toBeGreaterThan(100); let before = 0, after = 0;
      for (const q of seen) for (const x of [q.x, q.px, q.drawn]) { const a = Math.abs(x - ((x - (-5 + q.tick * v)) * Math.sign(d) > Math.abs(d) / 2 ? -5 + q.tick * v + d : -5 + q.tick * v)); expect(a, `${d}: ${x} at ${q.tick}`).toBeLessThan(0.3); if (Math.abs(x - (-5 + q.tick * v)) < 0.3) before++; else after++; }
      expect(before).toBeGreaterThan(30); expect(after).toBeGreaterThan(30);
    }
  });
  it('one that is only pushed slides as it always did', () => {
    const at = (k: number): number => (k < 45 ? 0 : 4), seen = film(at, 90, 0); expect(seen.some((q) => q.drawn > 0.5 && q.drawn < 3.5)).toBe(true); expect(seen[seen.length - 1].x).toBeCloseTo(4, 1);
  });
});
