/** What a pest's face does: mood from its state, blinking, glancing about. Models may overrule it in pose(). */
import { clamp, clamp01, damp } from '@/core/math';
import type { PestView } from './types';
import { chomp, fract } from './anim';
import { EYES } from './shader';

export function face(v: PestView, dt: number): void {
  const t = v.clock, k = v.fresh ? 1e3 : 1; let eyes: number = EYES.open, angry = 0.12 * v.elite, wide = 1, mouth = 0;
  if (v.death >= 0) eyes = v.death < 0.09 ? EYES.hurt : EYES.cross; else if (v.stun > 0.4) eyes = EYES.dizzy; else if (v.sleep > 0.5) eyes = EYES.asleep; else if (v.dazzle > 0.4 || v.hurt > 0.42) eyes = EYES.hurt; else if (v.loot > 0.4 || (v.act === 'steal' && v.actW > 0.3)) eyes = EYES.star;
  if (v.attack > 0.3 || (v.act && v.act !== 'steal' && v.act !== 'eat')) angry += 0.55; if (v.hurry > 0.5) { angry += 0.3; wide = 0.8; } angry = Math.max(angry, v.phase * 0.6); if (v.frozen > 0.3) { wide = 0.55; angry = 0; } if (v.confuse > 0.4) wide = 0.7;
  if (v.act === 'windup') wide = 0.6; if (v.act === 'roar' || v.act === 'charge') mouth = v.actW; if (v.attack > 0.02) mouth = Math.max(mouth, v.attack * clamp01(-chomp(v) * 1.4)); if (v.burn > 0.3) { wide = 0.6; mouth = Math.max(mouth, 0.7); } if (v.frozen > 0.3) mouth = 0.3; if (v.death >= 0) mouth = 1;
  v.eyes = eyes; v.angry = damp(v.angry, clamp01(angry), 12 * k, dt); v.pupil = damp(v.pupil, wide, 14 * k, dt); v.mouth = damp(v.mouth, mouth, 18 * k, dt);
  // blink: a double one now and then, each its own rhythm
  const period = 2.6 + 2.4 * v.seed, b = fract(t / period + v.seed * 7) * period, once = (x: number): number => (x > 0 && x < 0.17 ? Math.sin((x / 0.17) * Math.PI) : 0); v.blink = v.frozen > 0.3 ? 0 : clamp01(Math.max(once(b), v.seed > 0.5 ? once(b - 0.26) : 0) * 1.25);
  // look where it is going, and sometimes at you
  const g = fract(t * 0.23 + v.seed * 3), you = g > 0.72 ? 1 : 0, c = Math.cos(v.yaw), s = Math.sin(v.yaw); const lx = you ? clamp(-s * 0.9, -0.8, 0.8) : clamp(v.turn * 0.35, -0.8, 0.8) + 0.35 * Math.sin(Math.floor(t * 0.9 + v.seed * 5) * 2.4), ly = you ? 0.55 : -0.12 + 0.2 * Math.sin(Math.floor(t * 0.7 + v.seed * 9) * 1.7); void c;
  v.lookX = damp(v.lookX, lx, 13 * k, dt); v.lookY = damp(v.lookY, ly, 13 * k, dt);
}
