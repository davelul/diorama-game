/** Budgets for the figures on the players' side, and the toy wreck physics. Canvas painting is stubbed: only geometry and bones are looked at. */
import { beforeAll, describe, expect, it } from 'vitest';

beforeAll(() => {
  const px = { data: new Uint8ClampedArray(4 * 512 * 512), width: 512, height: 512 }, grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? () => px : typeof k === 'string' && k.startsWith('create') ? () => grad : () => undefined), set: () => true });
  (globalThis as unknown as { Path2D: unknown }).Path2D ??= class { moveTo(): void { /* nothing is drawn */ } lineTo(): void { /* nor here */ } closePath(): void { /* nor here */ } };
  (globalThis as unknown as { document: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
});

describe('figures', () => {
  it('keeps heroes in a run within 9000 triangles without charms, 11000 with all of them, and their silhouettes within 2600', async () => {
    const { makeHero } = await import('@/view/heroes'), { heroes, HeroFigure } = await import('@/view/figures');
    for (const h of ['linnea', 'tinn', 'flint', 'naal'] as const) { const f = makeHero(h, '#c23a26'), g = new HeroFigure(heroes[h], '#c23a26'); console.log(h, g.geometry.index!.count / 3, 'charms', f.geometry.index!.count / 3, 'low', f.low!.index!.count / 3); expect(g.geometry.index!.count / 3, h).toBeLessThanOrEqual(9000); expect(f.geometry.index!.count / 3, h + ' with charms').toBeLessThanOrEqual(11000); expect(f.low!.index!.count / 3, h + ' low').toBeLessThan(2600); }
  }, 60000);
  it('moves the same at 60 and at 165 pictures a second', async () => {
    const { heroes, HeroFigure } = await import('@/view/figures'), { Act } = await import('@/view/figures/act');
    for (const h of ['linnea', 'tinn', 'flint', 'naal'] as const) {
      const run = (hz: number): number[] => { const f = new HeroFigure(heroes[h], '#c23a26'), a = new Act(f); let t = 0; const go = (T: number, p: 'idle' | 'run'): void => { for (const e = t + T; t < e - 1e-6; t += 1 / hz) { a.step(1 / hz, p); f.object.position.z += a.i.dist; } }; go(0.5, 'idle'); go(1, 'run'); go(0.35, 'idle'); return f.rig.pos.flatMap((p) => [p.x, p.y, p.z]); };
      const a = run(60), b = run(165); let worst = 0; for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i])); console.log(h, 'worst difference', worst.toFixed(4)); expect(worst, h).toBeLessThan(0.09);
    }
  }, 60000);
  it('soldiers fall into pieces that lie down on the ground and are gone within four seconds', async () => {
    const { Troop } = await import('@/view/figures/troops'); let s = 5; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const k of ['tin', 'drummer', 'guard', 'nutcracker'] as const) {
      const t = new Troop(k), row = t.take(); expect(t.tris, k).toBeLessThan(k === 'nutcracker' ? 2300 : 2000);
      t.pose({ t: 1, phase: 0, mv: 0, guard: 1, atk: 9, seed: 0.4, born: 9 }); const w = t.shatter(0, -1, 1.1, rnd); let n = 0;
      while (t.settle(w, 1 / 60, () => 0)) { n++; expect(n, k).toBeLessThan(240); if (n === 120) for (const p of w.pieces) { expect(Math.abs(1 - 2 * (p.q.x ** 2 + p.q.z ** 2)), k).toBeLessThan(0.45); expect(p.p.length(), k).toBeLessThan(4); expect(p.p.y, k).toBeGreaterThan(-0.4); } }
      t.release(row); expect(t.mesh.count, k).toBe(0); expect(t.take()).toBe(row); expect(t.mesh.count, k).toBe(row + 1);
    }
  }, 60000);
});
