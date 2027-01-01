/** For weak machines: the same water on a wider mesh. The colour and the lines of a stream are painted in its texture; the mesh only carries depth and slope. */
import type * as THREE from 'three';
import type { Stream } from '@/render/water';
import { detail, type Detail } from '@/core/detail';

/** keeps every `along`-th row and every `across`-th column of the surface (first and last always) */
export function coarse(s: Stream, along: number, across: number): void {
  const mesh = s.group.children.find((c) => c.name === 'stream-top') as THREE.Mesh | undefined, was = mesh?.geometry.index; if (!mesh || !was) return;
  const N = s.samples.length, W = mesh.geometry.attributes.position.count / N; if (!Number.isInteger(W)) return;
  const pick = (n: number, k: number): number[] => { const o: number[] = []; for (let i = 0; i < n - 1; i += k) o.push(i); o.push(n - 1); return o; }, R = pick(N, along), C = pick(W, across), flip = was.getX(1) !== 1, idx: number[] = [];
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < C.length; j++) { const a = R[i] * W + C[j], b = R[i] * W + C[j + 1], c = R[i + 1] * W + C[j], d = R[i + 1] * W + C[j + 1]; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  mesh.geometry.setIndex(idx);
}

/** How fine the modelled parts of a place are. At low a unit is 20 to 33 pixels, at medium 33 to 50: what strays less than a pixel from the true curve, and trinkets under four, may go. Call it before the parts are modelled and what it returns when they are built: the setting belongs to everybody. */
const PLAIN: Record<string, Partial<Detail>> = { low: { chord: 0.03, thin: 0.035, bevel: 0.09, speck: 0.13 }, medium: { chord: 0.018, thin: 0.02, bevel: 0.06, speck: 0.07 } };
export function plain(): () => void { const p = PLAIN[detail.name]; if (!p) return () => undefined; const { chord, thin, bevel, speck } = detail; Object.assign(detail, p); return () => { Object.assign(detail, { chord, thin, bevel, speck }); }; }
