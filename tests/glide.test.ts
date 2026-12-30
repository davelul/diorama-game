import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Glide } from '@/render/post/glide';

const H = 1080, FOV = 30, Z = 40, PX = (2 * Z * Math.tan(FOV * Math.PI / 360)) / H;   // units per pixel at the focus
const camera = (): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 500); c.position.set(0, 30, 26); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; };
const slide = (g: Glide, c: THREE.PerspectiveCamera, px: number, sec: number, hz: number): number[] => { const out: number[] = []; for (let i = 0; i < Math.round(sec * hz); i++) { c.position.x += px * PX; c.updateMatrixWorld(); out.push(g.update(c, Z, H, 1 / hz)); } return out; };

describe('Glide', () => {
  for (const hz of [30, 60, 144, 165]) it(`${hz} Hz: crisp at rest, calm within a tenth of a second, crisp again after nearly half a second, no jump`, () => {
    const g = new Glide(), c = camera(); expect(Math.max(...slide(g, c, 0, 0.5, hz))).toBe(0);
    const up = slide(g, c, 0.2, 0.12, hz); expect(up.at(-1)).toBeGreaterThan(0.9); const down = slide(g, c, 0, 0.45, hz); expect(down.at(-1)).toBeLessThan(0.06); expect(down[Math.round(0.1 * hz) - 1]).toBeGreaterThan(0.3);
    for (const a of [up, down]) for (let i = 1; i < a.length; i++) if (hz > 30) expect(Math.abs(a[i] - a[i - 1])).toBeLessThan(0.36);
    expect(slide(g, c, 0, 2, hz).at(-1)).toBe(0);
  });
  it('a very slow glide sits in between, turning and zooming count as movement', () => {
    const g = new Glide(), c = camera(), x = slide(g, c, 0.07, 1, 60).at(-1)!; expect(x).toBeGreaterThan(0.15); expect(x).toBeLessThan(0.85);
    const t = new Glide(), d = camera(); t.update(d, Z, H, 1 / 60); for (let i = 0; i < 12; i++) { d.rotateY(0.0005); d.updateMatrixWorld(); t.update(d, Z, H, 1 / 60); } expect(t.x).toBeGreaterThan(0.9);
    const u = new Glide(), e = camera(); u.update(e, Z, H, 1 / 60); for (let i = 0; i < 12; i++) { e.translateZ(-0.05); e.updateMatrixWorld(); u.update(e, Z, H, 1 / 60); } expect(u.x).toBeGreaterThan(0.9);
  });
  it('a cut to another picture stays crisp', () => { const g = new Glide(), c = camera(); g.update(c, Z, H, 1 / 60); c.position.set(20, 5, -14); c.lookAt(0, 2, 0); c.updateMatrixWorld(); expect(g.update(c, 21, H, 1 / 30)).toBe(0); expect(g.update(c, 21, H, 1 / 30)).toBe(0); });
});
