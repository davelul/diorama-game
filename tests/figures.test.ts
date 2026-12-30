/** Budgets for the figures on the players' side, and the toy wreck physics. Canvas painting is stubbed: only geometry and bones are looked at. */
import { beforeAll, describe, expect, it } from 'vitest';

beforeAll(() => {
  const px = { data: new Uint8ClampedArray(4 * 512 * 512), width: 512, height: 512 }, grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? () => px : typeof k === 'string' && k.startsWith('create') ? () => grad : () => undefined), set: () => true });
  (globalThis as unknown as { document: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
});

describe('figures', () => {
  it('keeps heroes in a run within the 25k triangle budget, their shadow copies within 11k', async () => {
    const { makeHero } = await import('@/view/heroes');
    for (const h of ['linnea', 'tinn', 'flint', 'naal'] as const) { const f = makeHero(h, '#c23a26'); expect(f.geometry.index!.count / 3, h).toBeLessThanOrEqual(25000); expect(f.low!.index!.count / 3, h + ' low').toBeLessThan(11000); }
  }, 60000);
  it('soldiers fall into pieces that lie down on the ground and are gone within four seconds', async () => {
    const { Troop } = await import('@/view/figures/troops'); let s = 5; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const k of ['tin', 'drummer', 'guard', 'nutcracker'] as const) {
      const t = new Troop(k), row = t.take(); expect(t.tris, k).toBeLessThan(k === 'nutcracker' ? 15000 : 8000);
      t.pose({ t: 1, phase: 0, mv: 0, guard: 1, atk: 9, seed: 0.4, born: 9 }); const w = t.shatter(0, -1, 1.1, rnd); let n = 0;
      while (t.settle(w, 1 / 60, () => 0)) { n++; expect(n, k).toBeLessThan(240); if (n === 120) for (const p of w.pieces) { expect(Math.abs(1 - 2 * (p.q.x ** 2 + p.q.z ** 2)), k).toBeLessThan(0.45); expect(p.p.length(), k).toBeLessThan(4); expect(p.p.y, k).toBeGreaterThan(-0.4); } }
      t.release(row); expect(t.mesh.count, k).toBe(0); expect(t.take()).toBe(row); expect(t.mesh.count, k).toBe(row + 1);
    }
  }, 60000);
});
