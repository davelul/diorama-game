/**
 * The awakening of a tower (towers.md, 2.2): nine tenths of a second in which everything holds its breath and the light is drawn in from eight units around, and then it is up. And the blow of its great moment: a flash, and a ring that runs out as far as the blow reaches.
 * All of it in the two draw calls of fx.ts. Everything here is a function of time, so nothing has to be remembered but the moment it began.
 */
import * as THREE from 'three';
import type { LightPool } from '@/render/lights';
import { vfxSettings } from '../fx/common';
import { Q, R, type TowerFx } from './fx';
import { clamp01, ease } from './toys/common';

type P = { x: number; y: number; z: number };
/** seconds of silence, and how long the burst after it is seen */
export const SILENCE = 0.9, BLOOM = 0.9;
const FAR = 8, TAU = Math.PI * 2, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

/** u 0 → 1: strands of light from all round, that swing in and vanish in its middle; a ring on the ground draws together with them */
export function gather(fx: TowerFx, o: P, h: number, u: number, c: THREE.Color, pale: THREE.Color, t: number): void {
  const mid = o.y + h * 0.55, n = 22; for (let i = 0; i < n; i++) {
    const off = ((i * 0.618) % 1) * 0.34, q = clamp01((u - off) / 0.62); if (q <= 0 || q >= 1) continue; const e = q * q * (2.2 - 1.2 * q), r0 = FAR * (0.72 + 0.28 * ((i * 0.37) % 1)), r = r0 * (1 - e) + 0.25, tail = Math.min(r0, r + 0.5 + 2.6 * q * (1 - q) * 2), a = i * 2.4 + e * 1.1, a2 = i * 2.4 + Math.max(0, e - 0.16) * 1.1, y = (rr: number): number => o.y + 0.25 + 0.5 * ((i * 0.71) % 1) + (mid - o.y) * Math.pow(1 - Math.min(1, rr / r0), 1.3);
    _a.set(o.x + Math.sin(a2) * tail, y(tail), o.z + Math.cos(a2) * tail); _b.set(o.x + Math.sin(a) * r, y(r), o.z + Math.cos(a) * r); _c.addVectors(_a, _b).multiplyScalar(0.5); _c.y += 0.12; fx.ribbon(R.BEAM, _a, _b, _c, 0.008, 0.055 + 0.05 * q, i % 3 ? c : pale, Math.min(1, q * 8), i * 0.31); fx.sprite(Q.SPARK, _b, 0.3 + 0.16 * q, i % 3 ? c : pale, 1, 0, t * 5 + i, 0.3);
  }
  const k = ease(u); _a.set(o.x, o.y + 0.07, o.z); fx.sprite(Q.RING, _a, FAR * (1 - k) + 1.7 * k, c, 0.35 + 0.6 * k, 0, 0, 0.02 + 0.07 * k); const k2 = ease(clamp01((u - 0.25) / 0.75)); if (u > 0.25) fx.sprite(Q.RING, _a, FAR * (1 - k2) + 1.5 * k2, pale, 0.9 * k2, 0.3, 0, 0.02 + 0.03 * k2);
  _a.set(o.x, mid, o.z); const g = u * u; for (let i = 0; i < 3; i++) fx.sprite(Q.GLOW, _a, (2.6 - i * 0.7) * g, i > 1 ? pale : c, 0.5 * g, 0, 0, 0.9 + i * 0.05);
}
/** s seconds after it has come up */
export function bloom(fx: TowerFx, lights: LightPool, o: P, h: number, s: number, c: THREE.Color, pale: THREE.Color): void {
  if (s >= BLOOM) return; const u = s / BLOOM, hot = clamp01(1 - s / 0.28); _a.set(o.x, o.y + h * 0.6, o.z); /* a star of one blink, smaller than the tower: what matters is who stands there when it is gone */ if (s < 0.1) fx.sprite(Q.BURST, _a, h * (0.3 + 1.3 * s), pale, 1, 0.3, 0, 1.6); if (s < 0.2) fx.sprite(Q.FLARE, _a, h * (0.5 + 0.9 * s), c, 1 - s / 0.2, 0, 0.2, 1.7);
  const ring = (d: number, far: number, w: number, k: THREE.Color): void => { const q = clamp01((s - d) / 0.55), e = 1 - (1 - q) * (1 - q); if (q <= 0 || q >= 1) return; _b.set(o.x, o.y + 0.09, o.z); fx.sprite(Q.RING, _b, 1.4 + far * e, k, 1 - q * q, d, 0, w * (1 - q) + 0.02); }; ring(0, 6.6, 0.3, c); ring(0.09, 4.6, 0.18, pale);
  for (let i = 0; i < 9; i++) { const a = i * (TAU / 9) + 0.3, q = clamp01(s / (0.5 + 0.3 * ((i * 0.37) % 1))), y = h * (i % 2 ? 0.8 : 1.25) * (1 - (1 - q) * (1 - q)), low = y * clamp01(q * 1.5 - 0.4), d = 1.5 + 0.5 * q; if (q >= 1) continue; _b.set(o.x + Math.sin(a) * d, o.y + low, o.z + Math.cos(a) * d); _c.copy(_b); _c.y = o.y + y; fx.ribbon(R.BEAM, _b, _c, null, 0.09 * (1 - q), 0.012, i % 2 ? pale : c, 1 - q * 0.4, i * 0.7); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.8 + 4.2 * (1 - Math.exp(-3.4 * s)) * (0.6 + 0.4 * ((i * 0.53) % 1)), y = h * 0.6 + (2.2 + 1.6 * ((i * 0.31) % 1)) * s * 2 - 4.5 * s * s * 1.6; if (y < 0) continue; _b.set(o.x + Math.sin(a) * d, o.y + y, o.z + Math.cos(a) * d); fx.sprite(Q.SPARK, _b, 0.42 * (1 - u), i % 3 ? c : pale, 1, 0, s * 7 + i, 0.3); }
  if (hot > 0) lights.flash(o.x, o.y + h * 0.7, o.z, c, (vfxSettings.reduceFlashes ? 24 : 95) * hot * hot, 14, 4);
}
/** s seconds after the blow of a great moment: what every kind has in common. The rest is its own */
export function struck(fx: TowerFx, lights: LightPool, o: P, at: P, s: number, c: THREE.Color, pale: THREE.Color): void {
  if (s >= 0.5) return; const q = s / 0.5, e = 1 - (1 - q) * (1 - q); _b.set(o.x, o.y + 0.08, o.z); fx.sprite(Q.RING, _b, 1.7 + 2.6 * e, c, 1 - q, 0, 0, 0.2 * (1 - q) + 0.02); if (s < 0.12) fx.sprite(Q.BURST, at, 1.3 + 5 * s, pale, 1, 0.6, 0, 1.2); lights.flash(at.x, at.y, at.z, c, (vfxSettings.reduceFlashes ? 14 : 44) * (1 - q) * (1 - q), 10, 3);
}
