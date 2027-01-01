/**
 * Whose fire is it. What is ours burns gold with a white or blue heart; orange and red belong to what hurts us (danger.ts), and to nothing else.
 * The drawings are those of the tower game in our colours, and shorter: here a hundred blows land where one did there.
 */
import { BLOW, P as TOWER, T, isHard, type PEST } from '@/view/fx/recipes';
import { col } from '@/view/fx/common';
import type { Core } from '@/view/fx/core';

export const P = {
  ...TOWER,
  flame: { ...TOWER.flame, color: '#ffe65a', color2: '#f4b400', life: [0.32, 0.55] },
  flare: { ...TOWER.flare, color: '#fff3b0', color2: '#ffcb1f' },
  spark: { ...TOWER.spark, color: '#fff3b4', color2: '#ffc81e' },
  finespark: { ...TOWER.finespark, color: '#fffbe0', color2: '#ffd23c' },
  ember: { ...TOWER.ember, color: '#ffe98a', color2: '#ffc01e' },
  star: { ...TOWER.star, color: '#fff2a8', color2: '#ffc21a' },
  crit: { ...TOWER.crit, color: '#ffec8a', color2: '#3f5cff', life: [0.26, 0.3], size: [0.8, 0.95] },
  thud: { ...TOWER.thud, color: '#fffbe6', color2: '#ffcf3c' },
  halo: { ...TOWER.halo, color2: '#ffc93c' },
  soot: { ...TOWER.soot, glow: 0, life: [0.35, 0.6], color: '#b0a6ba', color2: '#7d748c' },
  smoke: { ...TOWER.smoke, life: [0.35, 0.65], color: '#c4bccb', color2: '#8f879c' },
} as const;

const COLD = [col('#e6f0ff'), col('#2f62ff')], ICE = [col('#eaf8ff'), col('#2f8fe8')], NEEDLE = [col('#fffbe0'), col('#f0b030')], THORN = [col('#f0ffd8'), col('#5f9a3c')], RAVEN = [col('#e8e0ff'), col('#7a5ae0')], STARS = [col('#ffffff'), col('#8fb4ff')], HAIL = [col('#ffffff'), col('#7ab8f4')];
/** one clear star where a blow lands; `few` = only that. BLOW says which way it goes. */
export function star(c: Core, src: string, x: number, y: number, z: number, crit: boolean, r: (typeof PEST)[keyof typeof PEST] | undefined, few: boolean, hard: boolean): void {
  const s = 0.85 + Math.min(0.4, (r?.size ?? 1) * 0.14), q = few ? 0.8 : 1, { x: bx, y: by, z: bz } = BLOW, blow = c.sprites;
  if (crit) { const cc = src === 'spark' ? COLD : src === 'frost' ? ICE : null; blow.emit(P.crit, x, y, z, bx, by, bz, s * q, cc?.[0], cc?.[1]); if (!few) { blow.emit(P.rays, x, y, z, bx, by, bz, s * 0.85); c.flash(x, y + 0.2, z, '#ffeab0', 3, 4, 0.12); } return; }
  switch (src) {
    case 'spark': blow.emit(P.zap, x, y, z, bx, by, bz, s * q); if (!few) c.puff(P.cold, 2, x, y, z, 5, 3, 0.05); break;
    case 'frost': blow.emit(P.ice6, x, y, z, bx, by, bz, s * q); if (!few) c.puff(P.rime, 1, x, y, z, 1.4, 1.6, 0.15, 0.9); break;
    case 'fire': if (Math.random() < 0.35) c.puff(P.flame, 1, x, y + 0.1, z, 0.2, 0.6, 0.2, 0.7 * q); break;
    case 'beam': if (Math.random() < 0.4) blow.emit(P.star, x, y, z, bx, by, bz, 0.6 * s * q); break;
    case 'blast': case 'mech': blow.emit(P.thud, x, y, z, bx, by, bz, (src === 'mech' ? 1.15 : 1) * s * q); if (!few && r?.chips) c.toss(T.chip, 1, x, y, z, 2.6, 3.6, col(r.chip), col(r.chip2), 0.7 * s); break;
    case 'melee': blow.emit(P.slash, x, y, z, bx, by, bz, s * q); if (!few) blow.emit(hard ? P.clang : P.star, x, y, z, bx, by, bz, 0.6 * s); break;
    case 'needle': case 'thorn': case 'raven': case 'hail': { const cc = src === 'needle' ? NEEDLE : src === 'thorn' ? THORN : src === 'raven' ? RAVEN : HAIL; blow.emit(P.star, x, y, z, bx, by, bz, 0.78 * s * q, cc[0], cc[1]); break; }
    case 'back': blow.emit(P.crit, x, y, z, bx, by, bz, 0.8 * s * q, STARS[0], STARS[1]); break; // from behind: a white star with four long rays
    default: blow.emit(hard ? P.clang : P.star, x, y, z, bx, by, bz, 0.9 * s * q); if (!few && r?.chips && Math.random() < 0.5) c.toss(T.chip, 1, x, y, z, 2.2, 3, col(r.chip), col(r.chip2), 0.62 * s);
  }
}
export { BLOW, isHard };
