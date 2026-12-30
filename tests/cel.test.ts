/** The cel light in numbers: every level, every hour. What a painted colour becomes on screen must stay legible, luminous and tinted, whatever an AtmoKey says. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { AtmoKey } from '@/levels/types';
import { Atmosphere } from '@/render/atmo';
import { CEL_UNIFORMS as C, EXPOSURE, syncCel } from '@/render/cel';
import { DAY } from '@/render/presets';

const files = import.meta.glob('../src/levels/*/{light,hours,atmos}.ts', { eager: true }) as Record<string, Record<string, unknown>>;
const LEVELS: [string, AtmoKey[]][] = [['preset day', DAY()]];
for (const [f, m] of Object.entries(files)) for (const v of Object.values(m)) if (Array.isArray(v) && v[0] && typeof v[0] === 'object' && 'sunColor' in v[0] && 't' in v[0]) { LEVELS.push([f.split('/')[3], v as AtmoKey[]]); break; }

type V = [number, number, number];
const lum = (c: V): number => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, arr = (c: THREE.Color): V => [c.r, c.g, c.b], hex = (h: string): V => arr(new THREE.Color(h));
/** the paint curve of the develop pass without grade: linear in, display value out */
const paint = (c: V, X: number): V => { const l = lum(c) * X, q = c.map((v) => Math.max(0, l + (v * X - l) * 1.1)) as V, m = Math.max(...q), t = m > 0.66 ? 0.66 + 0.34 * (1 - Math.exp(-(m - 0.66) / 0.62)) : m; return q.map((v) => ((v * t) / Math.max(m, 1e-5)) ** 0.4545) as V; };
const sunny = (a: V): V => { const k = arr(C.uCelKey.value); return a.map((v, i) => v * k[i]) as V; };
const shady = (a: V): V => { const l = lum(a), s = arr(C.uCelShade.value), air = arr(C.uCelAir.value), k = 0.25 + 0.75 * Math.min(1, Math.max(0, (l - 0.02) / 0.14)); return a.map((v, i) => Math.max(0, l + (v - l) * 1.22) * s[i] + air[i] * k) as V; };
const GREY = hex('#808080'), WHITE = hex('#f2ece0'), GRASS = hex('#7fa63c'), rows: string[] = [];

describe('cel light', () => {
  it('finds the light of the levels', () => { expect(LEVELS.length).toBeGreaterThan(9); });
  for (const [name, keys] of LEVELS) it(`${name}: legible and coloured at every hour`, () => {
    const at = new Atmosphere(keys); at.set(keys); let last = -1;
    for (let d = 0; d <= 1.0001; d += 0.01) {
      const a = at.at(d); syncCel(a); const X = a.exposure * EXPOSURE, w = `${name} at ${d.toFixed(2)} (night ${a.night.toFixed(2)})`;
      const gs = paint(sunny(GREY), X), gd = paint(shady(GREY), X), ws = paint(sunny(WHITE), X), fs = paint(sunny(GRASS), X), fd = paint(shady(GRASS), X);
      if (globalThis.process?.env.CEL_TABLE && Math.round(d * 100) % 5 === 0) rows.push(`${w.padEnd(34)} grey ${lum(gs).toFixed(2)}/${lum(gd).toFixed(2)} white ${Math.max(...ws).toFixed(2)} grass ${lum(fs).toFixed(2)}/${lum(fd).toFixed(2)} shade tint r${(gd[0] / gd[1]).toFixed(2)} b${(gd[2] / gd[1]).toFixed(2)}`);
      expect(lum(gs), `${w}: grey in the light`).toBeGreaterThan(0.24); expect(lum(gd), `${w}: grey in the shade`).toBeGreaterThan(0.17);
      expect(lum(ws), `${w}: white keeps its drawing`).toBeLessThan(0.97);
      const r = lum(gd) / lum(gs); if (a.dip > 0.7) expect(r, `${w}: light and shade stay two tones`).toBeLessThan(0.86); expect(r, `${w}: shade is not a hole`).toBeGreaterThan(0.42);
      expect(gd[2] / Math.max(gd[0], 1e-3), `${w}: shade is cooler than the paint`).toBeGreaterThan(1.05);
      if (a.night < 0.05 && a.sunI > 3) expect(Math.max(...ws), `${w}: walls are bright by day`).toBeGreaterThan(0.85);
      const L = lum(gs); if (last >= 0) expect(Math.abs(L - last), `${w}: no flash`).toBeLessThan(0.26); last = L;
    }
  });
  it('prints a table on request (CEL_TABLE=1)', () => { if (rows.length) process.stdout.write(rows.join('\n') + '\n'); });
});
