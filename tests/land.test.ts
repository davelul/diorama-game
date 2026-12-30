import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import type { Engine } from '@/render/engine';
import { U } from '@/render/shared';
import type { LandField } from '@/kit/terrain/field';
import { tuft, blossoms, type Shape } from '@/kit/grass/tufts';
import { meadowUniforms, tread, treadOf } from '@/kit/grass/tread';

type Hook = (r: unknown, dt: number) => void;
const bench = (): { t: ReturnType<typeof treadOf>; run(hz: number, s: number): void } => {
  const hooks = new Set<Hook>(), engine = { quality: { name: 'medium' }, preRender: hooks } as unknown as Engine, f = { nx: 160, nz: 160, x0: -10, z0: -10, height: () => 0 } as unknown as LandField, t = treadOf(engine, f);
  return { t, run(hz, s) { for (let i = 0; i < Math.round(hz * s); i++) for (const h of hooks) h(null, 1 / hz); } };
};
const pressed = (t: ReturnType<typeof treadOf>): number => { const d = t.tex.image.data as Uint8Array; let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128)); return m / 127; };

describe('meadow', () => {
  it('trails rise at the same pace on every screen and end flat', () => {
    const left = [60, 144, 165].map((hz) => { const b = bench(); tread(0, 0, 0, 0.8); b.run(hz, 1); return pressed(b.t); });
    for (const v of left) expect(Math.abs(v - left[0])).toBeLessThan(0.02); expect(left[0]).toBeGreaterThan(0.3); expect(left[0]).toBeLessThan(0.7);
    const b = bench(); tread(0, 0, 0, 0.8); b.run(60, 12); expect(pressed(b.t)).toBe(0);
  });
  it('nothing on another storey presses the grass', () => { const b = bench(); tread(0, 3, 0, 0.8); b.run(60, 0.05); expect(pressed(b.t)).toBe(0); });
  it('gust fronts come equally far at every refresh rate and never jump when the wind turns up', () => {
    const go = (hz: number): number => { const b = bench(), v = meadowUniforms(b.t).uFlow.value as { x: number; y: number }, x = v.x, y = v.y; b.run(hz, 2); return Math.hypot(v.x - x, v.y - y); };
    expect(Math.abs(go(60) - go(165))).toBeLessThan(0.05);
    const b = bench(), v = meadowUniforms(b.t).uFlow.value as { x: number }; b.run(60, 1); const was = U.uWind.value.z, x = v.x; U.uWind.value.z = 1.4; b.run(60, 1 / 60); U.uWind.value.z = was; expect(Math.abs(v.x - x)).toBeLessThan(0.2);
  });
  it('a tuft stays cheap', () => {
    const k: Shape = { blades: 5, w: 0.06, lean: [0.3, 0.9], spread: 0.16, heads: 'none', headShare: 0, var: 0.3, crop: false };
    expect(tuft(k, new Rng(1), 2).tris).toBe(15); expect(tuft(k, new Rng(1), 3).tris).toBe(25);
    expect(tuft({ ...k, blades: 4, heads: 'wheat', headShare: 0.75, crop: true }, new Rng(1), 2).tris).toBeLessThan(66); expect(blossoms(3, 0.1, new Rng(1), true).tris).toBeLessThan(70);
  });
});
