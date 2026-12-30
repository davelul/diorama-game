import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/rng';
import type { Engine } from '@/render/engine';
import { U } from '@/render/shared';
import * as THREE from 'three';
import type { LevelDef } from '@/levels/types';
import { LandField } from '@/kit/terrain/field';
import { contact } from '@/kit/terrain/contact';
import { buildTerrainGeometry } from '@/kit/terrain/mesh';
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

describe('things stand on the ground', () => {
  const def = { id: 'patch', bounds: { type: 'rect', hx: 8, hz: 8, r: 0 }, paths: [], plots: [], height: () => 0 } as unknown as LevelDef, flat = new LandField(def, () => 0);
  const post = (x: number, y: number, z: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.8), new THREE.MeshStandardMaterial()); m.position.set(x, y, z); return m; };
  it('a thing has a dark foot, and only there', () => {
    const root = new THREE.Group(); root.add(post(0, 0.5, 0)); const sky = contact(flat, root, new Set()), at = (x: number, z: number): number => flat.grid(sky, x, z);
    expect(at(0.7, 0)).toBeLessThan(0.75); expect(at(0, -0.7)).toBeLessThan(0.75); expect(at(4, 0)).toBeGreaterThan(0.98); expect(at(0.7, 0)).toBeLessThan(at(1.5, 0));
  });
  it('what flies, and what says so, leaves none', () => {
    const root = new THREE.Group(), walker = post(-4, 0.5, 0); walker.userData.noContact = true; root.add(walker, post(4, 4, 0)); const sky = contact(flat, root, new Set());
    expect(flat.grid(sky, -3.3, 0)).toBeGreaterThan(0.98); expect(flat.grid(sky, 4, 0)).toBeGreaterThan(0.98);
  });
  it('the mesh is truer where water ends, for a handful of triangles', () => {
    const g = (x: number, z: number): number => 0.05 * (x + 0.6 * Math.sin(z * 0.9)), f = new LandField({ ...def, height: g } as LevelDef, g), n = (s?: number): number => buildTerrainGeometry(f, () => 0, 0.25, 0.04, undefined, s).index!.count / 3;
    expect(n(0)).toBeGreaterThan(n() * 1.1); expect(n(0)).toBeLessThan(64 * 64 * 2);
  });
});
