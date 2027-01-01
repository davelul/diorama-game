/** The books of sounds (src/audio/dsp/books) and who has to wait: what every new row can count on. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Bank } from '@/audio/bank';
import { FREE, type SfxSpec } from '@/audio/dsp/books/kit';
import { limitOf, SFX } from '@/audio/dsp/sfx';
import { Effects, keys } from '@/audio/effects';
import { Mix } from '@/audio/mix';
import type { Music } from '@/audio/music';

const BOOKS = Object.entries(import.meta.glob('../src/audio/dsp/books/*.ts', { eager: true }) as Record<string, { book?: Record<string, SfxSpec> }>).flatMap(([f, m]) => (m.book ? [{ name: f.replace(/.*\/|\.ts/g, ''), book: m.book }] : []));
/** a sound card that plays nothing, its clock in our hands */
function desk(): { fx: Effects; clock: { currentTime: number }; started: number[] } {
  const clock = { currentTime: 1 }, started: number[] = [], none = (): void => undefined, param = (): object => ({ value: 1, setValueAtTime: none, linearRampToValueAtTime: none, setTargetAtTime: none, cancelScheduledValues: none });
  const node = (): object => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (n: unknown) => n, disconnect: none, start: (t: number) => { started.push(t); }, stop: none });
  const ctx = new Proxy(clock, { get: (t, k) => (k === 'currentTime' ? t.currentTime : k === 'sampleRate' ? 48000 : k === 'destination' ? node() : () => node()) }) as unknown as BaseAudioContext;
  const bank = { get: () => ({ buf: { duration: 10, sampleRate: 48000 } }), want: none, cancel: none, prune: none } as unknown as Bank; return { fx: new Effects(new Mix(ctx, bank), bank, {} as Music), clock, started };
}
/** a row of our own, for as long as the test lasts */
const row = (id: string, r: Partial<SfxSpec>): void => { (SFX as Record<string, SfxSpec>)[id] = { make: () => [new Float32Array(1)], n: 1, lufs: -20, ...r }; };

describe('books of sounds', () => {
  it('five of them, and no sound stands in two', () => { expect(BOOKS.map((b) => b.name).sort()).toEqual(['monsters', 'screen', 'things', 'towers', 'wardens']); const all = BOOKS.flatMap((b) => Object.keys(b.book)); expect(all.filter((k, i) => all.indexOf(k) !== i)).toEqual([]); expect(Object.keys(SFX).sort()).toEqual(all.sort()); });
  it('every row makes sense', () => { for (const [id, s] of Object.entries(SFX)) { expect(s.n, id).toBeGreaterThanOrEqual(1); expect(s.lufs, id).toBeLessThan(0); expect(keys(id), id).toHaveLength(s.n); const [gap, most] = limitOf(id); expect(Number.isNaN(gap), id).toBe(false); expect(most, id).toBeGreaterThanOrEqual(1); } });
});

describe('who has to wait', () => {
  afterEach(() => { delete (SFX as Record<string, SfxSpec>).test_row; vi.restoreAllMocks(); });
  it('a name nobody has recorded is silence and one warning', () => { const w = vi.spyOn(console, 'warn').mockImplementation(() => undefined), d = desk(); for (let i = 0; i < 5; i++) expect(d.fx.play('no_such_thing')).toBe(false); expect(d.started).toEqual([]); expect(keys('no_such_thing')).toEqual([]); expect(w).toHaveBeenCalledTimes(1); });
  it('a row without a limit: .08 s between two, three at once', () => { row('test_row', {}); expect(limitOf('test_row')).toEqual([0.08, 3]); const d = desk(), at = (t: number): boolean => { d.clock.currentTime = t; return d.fx.play('test_row'); }; expect([1, 1.05, 1.09, 1.2, 1.4].map(at)).toEqual([true, false, true, true, false]); });
  it('a limit of its own counts, and FREE is no limit', () => { row('test_row', { limit: [0.5, 1] }); const d = desk(); expect(d.fx.play('test_row')).toBe(true); d.clock.currentTime = 1.4; expect(d.fx.play('test_row')).toBe(false); row('test_row', { limit: FREE }); const e = desk(); for (let i = 0; i < 9; i++) expect(e.fx.play('test_row')).toBe(true); });
});
