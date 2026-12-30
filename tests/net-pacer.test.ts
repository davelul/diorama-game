import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import { FramePacer } from '@/game/pacer';

/** What the screen does and what the browser says about it. */
function screen(hz: number, o: { round?: number; noise?: number; skip?: number; seed?: number }, frames = 4000): { given: number[]; shown: number[] } {
  const p = 1000 / hz, rng = new Rng(o.seed ?? 1), given: number[] = [], shown: number[] = []; let k = 0;
  for (let i = 0; i < frames; i++) { k += rng.chance(o.skip ?? 0) ? rng.int(2, 3) : 1; const t = 5000 + k * p; let g = t + (rng.next() * 2 - 1) * (o.noise ?? 0); if (o.round) g = Math.round(g / o.round) * o.round; given.push(g); shown.push(t); }
  return { given, shown };
}
/** Trembling: how far something moving at one unit a second is from an even glide, as spread of its speed in %. */
function tremble(step: (t: number) => number, s: ReturnType<typeof screen>): { speed: number; drift: number } {
  let x = 0; const v: number[] = [], at: number[] = []; s.given.forEach((g, i) => { x += step(g); at.push(x - s.shown[i] / 1000); if (i > 200) v.push((at[i] - at[i - 1]) * 1000 / (s.shown[i] - s.shown[i - 1])); });
  return { speed: 100 * Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length), drift: 1000 * Math.max(...at.slice(200).map((a) => Math.abs(a - at[200]))) };
}
const raw = (): ((t: number) => number) => { let l = -1; return (t) => { const d = l < 0 ? 0 : (t - l) / 1000; l = t; return d; }; };

describe('frame pacer', () => {
  for (const hz of [60, 75, 90, 120, 144, 165]) it(`${hz} Hz: times rounded to 1 ms, shaken, with dropped frames, come out even`, () => {
    for (const o of [{ round: 1 }, { round: 1, noise: 0.4 }, { round: 1, skip: 0.1 }, { noise: 0.5, skip: 0.3 }, {}]) {
      const s = screen(hz, o), a = tremble(raw(), s), p = new FramePacer(), b = tremble((t) => p.step(t), s);
      expect(b.speed, JSON.stringify(o)).toBeLessThan(Math.max(0.5, a.speed * 0.16)); expect(b.drift).toBeLessThan(1000 / hz + 2);
    }
  });
  it('a screen without a fixed period gets the plain truth', () => {
    const rng = new Rng(3), p = new FramePacer(); let t = 0, sum = 0; for (let i = 0; i < 3000; i++) { const d = rng.range(6.9, 16); t += d; const got = p.step(t) * 1000; if (i > 60) { sum += Math.abs(got - d); } } expect(sum / 2940).toBeLessThan(0.6);
  });
  it('keeps the time over minutes, and through a stay in the background', () => {
    const p = new FramePacer(), s = screen(59.94, { round: 1, skip: 0.02 }, 20000); let x = 0; s.given.forEach((t, i) => { const d = p.step(t); if (i) x += d; }); expect(Math.abs(x - (s.given.at(-1)! - s.given[0]) / 1000)).toBeLessThan(0.02);
    const t = s.given.at(-1)!; expect(p.step(t + 9000)).toBeCloseTo(9, 3); expect(p.step(t + 9016.7)).toBeLessThan(0.02);
  });
  it('a slow machine that manages every second or third picture still moves evenly', () => { const s = screen(120, { round: 1, skip: 0.7 }), a = tremble(raw(), s), p = new FramePacer(), b = tremble((t) => p.step(t), s); expect(b.speed).toBeLessThan(a.speed * 0.3); });
});
