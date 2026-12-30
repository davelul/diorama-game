/** Small things of value, drawn once and instanced: the coin (poured on sites, dropped by pests), the drop of lamp oil, the charged bead. Same paint as the towers. */
import * as THREE from 'three';
import { detail } from '@/core/detail';
import { Make, circle, star } from '../towers/make';
import { gloss, glow, metal } from '../towers/paint';
import { TAU } from '../towers/toys/common';

export type Trinket = 'coin' | 'oil' | 'spark';
const GOLD = metal('#ffc53d', 0.86), RIM = glow('#ff8a14', 0.05, 0.4), FACE = glow('#ffbe2e', 0.07, 0.35), AMBER = glow('#ff9d1a', 0.085, 0.3), BLUE = glow('#3f8cff', 0.09, 0.3), cache = new Map<string, THREE.BufferGeometry>();
/** all about 1 unit in radius; coin and bead stand upright facing +Z, the drop stands on its cap's axis */
export function trinket(k: Trinket): THREE.BufferGeometry {
  const key = k + detail.name, hit = cache.get(key); if (hit) return hit; const b = new Make('trinket-' + k); b.vary = 0;
  if (k === 'coin') { b.at([0, 0, -0.17], () => b.lathe(GOLD, [[0.72, 0.07], [0.76, 0], [0.92, 0], [1, 0.08], [1, 0.26], [0.92, 0.34], [0.76, 0.34], [0.72, 0.27]], 0, 0, 0, { seg: 18 }), [Math.PI / 2, 0, 0]); for (const s of [1, -1]) b.at([0, 0, s * 0.105], () => b.ext(FACE, circle(0.75, 18), 0.03, { b: 0 }), [0, s > 0 ? 0 : Math.PI, 0]); for (const s of [1, -1]) b.at([0, 0, s * 0.13], () => b.ext(RIM, star(5, 0.56, 0.27), 0.12, { b: 0 }), [0, s > 0 ? 0 : Math.PI, 0]); }
  else if (k === 'oil') { b.lathe(AMBER, [[0, -0.95], [0.42, -0.86], [0.7, -0.5], [0.72, -0.16], [0.52, 0.24], [0.26, 0.56], [0.2, 0.7]], 0, 0, 0, { seg: 14, edge: false }); b.lathe(glow('#fff0a0', 0.3, 0.9), [[0, -0.5], [0.24, -0.34], [0.2, -0.1], [0, 0.2]], 0, 0, 0.56, { seg: 7, edge: false }); b.lathe(GOLD, [[0.18, 0.62], [0.32, 0.62], [0.32, 0.78], [0.18, 0.9], [0, 0.94]], 0, 0, 0, { seg: 12 }); b.at([0, 1.06, 0], () => b.at([0, 0, 0], () => b.torus(GOLD, 0.15, 0.055, 0, 0, 0, { seg: 10 }), [Math.PI / 2, 0, 0])); }
  else { b.ball(BLUE, 0.62, 0, 0, 0, { seg: 14 }); b.at([0, 0, 0], () => { b.torus(GOLD, 0.86, 0.08, 0, 0, 0, { seg: 18 }); for (let i = 0; i < 4; i++) b.at([Math.sin((i / 4) * TAU) * 0.86, 0, Math.cos((i / 4) * TAU) * 0.86], () => b.ext(glow('#bfe4ff', 0.4, 0.8), star(4, 0.26, 0.1), 0.08, { b: 0 }), [0, (i / 4) * TAU, 0]); }, [0.4, 0, 0.3]); b.at([0, 0, 0.6], () => b.ext(glow('#eaf6ff', 0.4, 0.9), [[0.08, 0.32], [-0.2, -0.03], [-0.02, -0.03], [-0.1, -0.34], [0.2, 0.06], [0.03, 0.06]], 0.06, { b: 0 })); }
  const g = b.finish().solid; g.userData.shared = true; for (const a of ['skinIndex', 'skinWeight']) g.deleteAttribute(a); cache.set(key, g); return g;
}
