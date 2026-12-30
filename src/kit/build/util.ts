import * as THREE from 'three';
import type { Batch } from '../batch';
import type { V3 } from '../geo';

/** Every kit function accepts these. The model is built around its own origin (documented per function), then placed. */
export interface Place { at?: V3; rot?: V3 | number }
export const place = (b: Batch, o: Place, fn: () => void): void => { if (o.at || o.rot !== undefined) b.at(o.at ?? [0, 0, 0], o.rot ?? 0, fn); else fn(); };
export type Color = THREE.ColorRepresentation;
const c0 = new THREE.Color(), c1 = new THREE.Color();
/** mix two colours, t 0..1 */
export const mixc = (a: Color, b: Color, t: number): string => '#' + c0.set(a).lerp(c1.set(b), t).getHexString();
/** darken (<1) or lighten (>1) */
export const shade = (a: Color, k: number): string => { c0.set(a).multiplyScalar(k); c0.r = Math.min(1, c0.r); c0.g = Math.min(1, c0.g); c0.b = Math.min(1, c0.b); return '#' + c0.getHexString(); };
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: V3): V3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** ground height for props that follow terrain: explicit option, else the batch's, else flat */
export const groundOf = (b: Batch, g?: (x: number, z: number) => number): ((x: number, z: number) => number) => { if (g) return g; const f = b.opts.ground; if (!f) return () => 0; const inv = b.matrix.invert(), m = b.matrix; const v = new THREE.Vector3(); return (x, z) => { v.set(x, 0, z).applyMatrix4(m); v.y = f(v.x, v.z); return v.applyMatrix4(inv).y; }; };
/** walk along a polyline: evenly spaced samples with yaw */
export function walk(pts: [number, number][], step: number): { x: number; z: number; yaw: number; s: number; t: number }[] {
  const L: number[] = [0]; for (let k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const tot = L[L.length - 1], n = Math.max(1, Math.round(tot / step)); const out = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = (i / n) * tot; while (k < L.length - 2 && L[k + 1] < s) k++; const f = (s - L[k]) / (L[k + 1] - L[k] || 1), a = pts[k], c = pts[k + 1] ?? a; out.push({ x: a[0] + (c[0] - a[0]) * f, z: a[1] + (c[1] - a[1]) * f, yaw: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), s, t: i / n }); } return out;
}
