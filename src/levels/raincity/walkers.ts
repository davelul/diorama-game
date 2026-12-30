/** People who go for a walk because it rains. Up along the houses, back along the kerb; where they are is a function of the time alone. */
import type { Batch } from '@/kit';
import { pavement } from './plan';
import { person, umbrella } from './parts';

/** x from, x to, z, pace, where on the round, coat, umbrella */
const WALKS: [number, number, number, number, number, Parameters<typeof person>[1], string][] = [
  [-24.5, -9.0, -20.0, 0.62, 0.1, { coat: '#3a4a7a', hat: '#22263c' }, '#ff6a50'],
  [-22.0, -7.5, -20.0, 0.54, 0.62, { coat: '#8a3a56', hair: '#2a1c22', scarf: '#f2c24a' }, '#ffc23c'],
  [13.8, 23.4, -19.35, 0.58, 0.3, { coat: '#2f6f6a', hair: '#7a4326' }, '#ff8a4a'],
  [0.6, 18.6, 25.0, 0.66, 0.45, { coat: '#e8b83a', hat: '#e8b83a', h: 1.2 }, '#36b8ae'],
];
const R = 0.2;
export function walkers(b: Batch): void {
  WALKS.forEach(([x0, x1, z, pace, from, who, silk], i) => {
    const len = x1 - x0, round = 2 * len + 2 * Math.PI * R, gait = (pace / 0.62) * Math.PI * 2;
    b.node('walker' + i, [x0, pavement(x0, z), z], 0, (n) => { person(n, who); n.at([0.17, 0.62, 0.14], [0.08, 0, -0.08], () => umbrella(n, silk, { r: 0.74, h: 0.86 })); }, (o, t) => {
      let s = ((t * pace) / round + from) % 1 * round, x, q, a: number;
      if (s < len) { x = x0 + s; q = z - R; a = Math.PI / 2; } else if ((s -= len) < Math.PI * R) { const k = s / R; x = x1 + Math.sin(k) * R; q = z - Math.cos(k) * R; a = Math.PI / 2 - k; } else if ((s -= Math.PI * R) < len) { x = x1 - s; q = z + R; a = -Math.PI / 2; } else { const k = (s - len) / R; x = x0 - Math.sin(k) * R; q = z + Math.cos(k) * R; a = -Math.PI / 2 - k; }
      const w = Math.sin(t * gait * 0.5); o.position.set(x, pavement(x, q) + 0.045 * w * w, q); o.rotation.set(0, a, 0.05 * w);
    });
  });
}
