/** Scenes for the kit lab. Each fills the batch and returns a default camera [yaw, pitch, dist, x, y, z, fov]. */
import { Batch, box, lathe, log, rope, chain, stone, extrude, hexa, coil, ring, prism, tube, beam, sheet, type V2 } from '@/kit';

type Cam = [number, number, number, number?, number?, number?, number?];
export const SHOWS: Record<string, (b: Batch) => Cam> = {
  geo(b) {
    b.add(box(16, 0.3, 12, { bevel: 0.1 }), 'plaster', { at: [0, -0.15, 0], color: '#8d877c' });
    b.add(box(3, 0.12, 0.4, { wobble: 0.03 }), 'wood.paint', { at: [-5, 0.1, 3] }); b.add(box(3, 0.5, 0.5), 'wood', { at: [-5, 0.3, 1.8] }); b.add(log(3, 0.28), 'bark', { at: [-5, 0.3, 0.6] }); b.add(log(3, 0.26), 'log', { at: [-5, 0.3, -0.4] }); b.add(log(3, 0.2), 'birch', { at: [-5, 0.3, -1.4] });
    for (let k = 0; k < 8; k++) b.add(stone(0.9, 0.6, 0.6, { rng: b.rng, round: k / 7, detail: 2 + (k % 2) }), 'stone', { at: [-3.5 + k, 0.3, 4.6] });
    b.add(rope([-2, 2, 2], [1, 2, 2], 0.05, 0.6), 'rope'); b.add(chain([1.4, 2, 2], [4, 2, 2], { sag: 0.6 }), 'iron'); b.add(coil(), 'rope', { at: [0, 0, 3] });
    const st: V2[] = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.35 : 0.8; st.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(extrude(st, 0.3, { bevel: 0.05 }), 'gold', { at: [0, 0.8, 0] });
    b.add(hexa([[-0.5, 0, 0.3], [0.5, 0, 0.3], [0.3, 1.5, 0.3], [-0.3, 1.5, 0.3], [-0.5, 0, -0.3], [0.5, 0, -0.3], [0.3, 1.5, -0.3], [-0.3, 1.5, -0.3]].map((p) => p as [number, number, number]), { bevel: 0.06 }), 'sandstone', { at: [2, 0, 0] });
    b.add(prism([[0.5, 0], [0.25, 0.43], [-0.25, 0.43], [-0.5, 0], [-0.25, -0.43], [0.25, -0.43]], 1.8, { bevel: 0.05 }), 'basalt', { at: [3.6, 0, 0] }); b.add(ring(0.5, 0.1), 'brass', { at: [5, 0.1, 0] }); b.add(tube([[4, 0, 3], [4.5, 1, 3], [5.5, 1, 3.4], [6, 0.2, 3]], (t) => 0.18 * (1 - t * 0.7)), 'copper'); b.add(beam([-6, 0, -3], [-3, 2.4, -3], 0.3), 'wood.old');
    b.add(lathe([[0, 0], [0.5, 0], [0.6, 0.5], [0.3, 0.9], [0.35, 1.2], [0, 1.2]], 20), 'ceramic', { at: [0, 0, -3], color: '#4d7fa8' });
    b.add(sheet(10, 6, (u, v) => [u * 2, 2.6 - v * 1.3, -3], { sway: (u) => [0.12, 0, 0, u] }), 'linen', { at: [2.5, 0, 0], color: '#c9483a' }); b.add(box(0.12, 3, 0.12), 'wood', { at: [2.45, 1.5, -3] });
    return [15, 32, 26, 0, 0.8, 0, 30];
  },
};
