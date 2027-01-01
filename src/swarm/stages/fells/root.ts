/** How the Frost Fells hang in the sky: like an iceberg. A long ridge under the water line of the world, deepest in the west, that climbs step by step toward the glacier in the east. Where the lake comes to the edge it has frozen on its way down. */
import type { IslandOpts } from '@/kit/island';
import type { V3 } from '@/kit';
import { calmTurf, quiet, rootTone, sculpt, stand, takeVines, under } from '../kit/isle';
import { HALF, ICE_Y, height, lakeD } from './land';
import { STRANDS } from './strands';
import { SPILL } from './wild';

const VEINS: [number, number][] = [[-44, 60], [4, 60], [60, -6], [-60, 4]];
/** two small falls that have frozen on their way down from the glacier: where on the edge [x, z, outward x, outward z, how wide], and, once the island stands, their strands on the rock */
const LEAKS: [number, number, number, number, number][] = [[37.5, -56, 0, -1, 5.5], [56, -36, 1, 0, 4.5]];
export const ROOT: IslandOpts = {
  base: -5.5, depth: 42, look: 'snow', crystal: 'frost', trees: ['#7c9ccc', '#eaf4ff'], turf: ['#c8d8f2', '#ffffff'], bloom: '#9ad8ff', falls: false, grown: (x, z) => (lakeD(x, z) > -1 ? 0 : 1),
  outcrops: [{ x: SPILL[0] - 5, z: 60, w: 13, out: 5.4, drop: -0.6, crystal: 3.4, lean: 1 }, { x: SPILL[1] + 6, z: 60, w: 10, out: 4.4, drop: 0.2, lean: -1 }, { x: -14, z: 60, w: 9, out: 3.2, drop: 0.5 }, { x: -38, z: 60, w: 15, out: 6.2, drop: 0.3, spire: 6, lean: -1 }, { x: 60, z: 30, w: 12, out: 5, drop: 0.5, lean: 1, spire: 5 }, { x: 60, z: 6, w: 8, out: 2.8, drop: 0.8 }, { x: 8, z: -60, w: 12, out: 4.8, drop: 0.6, spire: 7, lean: 1 }, { x: -20, z: -60, w: 15, out: 6.4, drop: 0.3, crystal: 4, lean: -1 }, { x: -46, z: -60, w: 9, out: 3.4, drop: 0.5, spire: 4.6 }, { x: -60, z: -38, w: 12, out: 5, drop: 0.5, lean: 1, crystal: 2.6 }, { x: -60, z: -10, w: 14, out: 6, drop: 0.4, spire: 5.4, lean: -1 }, { x: -60, z: 18, w: 9, out: 3.2, drop: 0.7 }],
  peaks: under([{ x: -20, z: 23, h: 46, r: 32 }, { x: 8, z: 15, h: 35, r: 23 }, { x: 30, z: 4, h: 25, r: 18 }, { x: 40, z: -28, h: 19, r: 13 }, { x: -38, z: -26, h: 22, r: 15 }], 'ice'), veins: VEINS,
  islets: [{ x: HALF + 12, y: -5, z: -34, r: 5.4, crystal: true, chain: true }, { x: -HALF - 11, y: -4, z: 32, r: 4.6, crystal: true, kind: 'bare', chain: true }, { x: 4, y: -13, z: HALF + 13, r: 4.6, kind: 'arch' }, { x: -HALF - 22, y: -14, z: -30, r: 6.4, kind: 'twin', tower: 5, roof: '#5a78d8' }, { x: 40, y: -6, z: -HALF - 15, r: 6.4, tower: 6, roof: '#5a78d8' }, { x: HALF + 22, y: -17, z: 26, r: 5.4, crystal: true }],
  dress: (k) => {
    sculpt(k, 0.62, [{ x: -20, z: 54, r: 30, k: 2.0 }, { x: 10, z: 54, r: 18, k: 1.35 }, { x: -54, z: 24, r: 24, k: 1.3 }, { x: 54, z: -34, r: 16, k: 1.35 }, { x: 54, z: 10, r: 18, k: 0.5 }, { x: 48, z: 52, r: 16, k: 0.42 }, { x: -32, z: -54, r: 20, k: 1.5 }, { x: 4, z: -54, r: 20, k: 1.02 }, { x: 28, z: -54, r: 13, k: 1.3 }], VEINS);
    for (let i = 0; i < 26; i++) { const x = SPILL[0] + ((i + 0.5) / 26) * (SPILL[1] - SPILL[0]), l = k.rng.range(0.9, 3.2); k.crystals.one([x, ICE_Y - 0.9, HALF + k.rng.range(0.9, 2.2)], [k.rng.range(-0.05, 0.05), -1, k.rng.range(0, 0.1)], l * 0.085 + 0.05, l, 0, 0.7); } stand(k, [-54.2, height(-54, 53.4) - 0.3, 54.0], 3.2); calmTurf(k, 0.2); quiet(k, 0.74, 0.7); rootTone(k, '#8f92c4', '#6a6fb0');
    for (const [[x, y, z], ox, oz, l] of takeVines(k)) { const n = k.rng.int(1, 3); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.34 + k.rng.range(-0.08, 0.08), h = Math.min(2.4, 0.4 + l * k.rng.range(0.25, 0.6)) * (i ? 0.6 : 1); k.crystals.one([x - oz * u + ox * 0.02, y + 0.3, z + ox * u + oz * 0.02], [k.rng.range(-0.04, 0.04), -1, k.rng.range(-0.04, 0.04)], h * 0.075 + 0.05, h, 0, 0.5); } }
    STRANDS.length = 0; for (const [x, z, ox, oz, w] of LEAKS) for (let i = 0; i < 9; i++) { const u = ((i + 0.5) / 9 - 0.5) * w + k.rng.range(-0.15, 0.15), px = x - oz * u, pz = z + ox * u, l = (5 + 9 * Math.cos((u / w) * 2.6)) * k.rng.range(0.55, 1.1), P: V3[] = [[px - ox * 0.5, 0.35, pz - oz * 0.5], [px + ox * 0.9, 0.2, pz + oz * 0.9]]; let out = 1.2; for (const y of [-0.7, -2.0, -3.8, -6, -8.6, -11.5]) { if (-y > l) break; const h = k.rocks.touch([px + ox * 5.6, y, pz + oz * 5.6], [-ox, 0, -oz], 7), o = h ? (h[0] - px) * ox + (h[2] - pz) * oz + 0.22 : out - 0.5; out = Math.max(out - 0.7, o); P.push([px + ox * out, y, pz + oz * out]); } STRANDS.push(P); }
  },
};
