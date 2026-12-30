import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Floater, turn, type Floats } from '@/render/water/float';

/** a swell, seen the way the graphics card hands it over: 30 readings a second, in steps, with a little noise */
const swell = (t: number, x: number): number => 0.18 * Math.sin(t * 1.5 + x * 0.4);
const steps = (rate: number, uneven: boolean): number[] => Array.from({ length: Math.round(rate * 6) }, (_, i) => (uneven ? [0.4, 1.9, 0.7, 1.0, 1.3, 0.7][i % 6] : 1) / rate);

/** second difference of y, corrected for uneven frames, scaled to one frame of 60 */
function unrest(rate: number, uneven: boolean): number {
  let t = 0; const w: Floats = { level: 0, heightAt: (x) => { const k = Math.floor(t * 30); return swell(k / 30, x) + (k % 2 ? 0.004 : -0.004); } };
  const f = new Floater(w, new THREE.Object3D(), { x: 1, z: 2, span: 0.7 }), y: number[] = [], d = steps(rate, uneven); for (const dt of d) { t += dt; f.update(dt); y.push(f.o.position.y); }
  let worst = 0; for (let i = Math.round(rate); i < y.length; i++) { const a = (y[i] - y[i - 1]) / d[i], b = (y[i - 1] - y[i - 2]) / d[i - 1]; worst = Math.max(worst, Math.abs(a - b) / 60); } return worst;
}
describe('things on the water', () => {
  it('ride quietly at every refresh rate, also when frames are uneven', () => { for (const r of [60, 90, 120, 144, 165]) for (const u of [false, true]) expect(unrest(r, u), `${r} ${u}`).toBeLessThan(0.003); });
  it('follow the water', () => { let t = 0; const f = new Floater({ level: 0, heightAt: (x) => swell(t, x) }, new THREE.Object3D(), { x: 0, z: 0, span: 0.7 }); let off = 0; for (let i = 0; i < 1200; i++) { t += 1 / 120; f.update(1 / 120); if (i > 240) off = Math.max(off, Math.abs(f.y - swell(t, 0))); } expect(off).toBeLessThan(0.06); });
  it('ride the same at 30 and at 165', () => { const end = (r: number): number => { let t = 0; const f = new Floater({ level: 0, heightAt: (x) => swell(t, x) }, new THREE.Object3D(), { x: 0, z: 0 }); for (let i = 0; i < r * 5; i++) { t += 1 / r; f.update(1 / r); } return f.y; }; expect(Math.abs(end(30) - end(165))).toBeLessThan(0.012); });
  it('stay where they are when the water has gone', () => { let h: number | null = 0.4; const f = new Floater({ heightAt: () => h }, new THREE.Object3D(), { x: 0, z: 0, lift: -0.1 }); f.update(0); h = null; for (let i = 0; i < 60; i++) f.update(1 / 60); expect(f.o.position.y).toBeCloseTo(0.3); });
  it('turn the short way round', () => { const s = { x: 3.0, v: 0 }; let top = 0; for (let i = 0; i < 240; i++) { const a = s.x; turn(s, -3.0, 6, 1 / 120); top = Math.max(top, Math.abs(s.x - a)); } expect(s.x).toBeCloseTo(2 * Math.PI - 3, 3); expect(top).toBeLessThan(0.02); });
});
