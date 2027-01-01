/**
 * What tells of the sky (docs/round4/monsters.md, 12.1): one set of signs for everything that has to do with the air, wherever it is: the wave card, the arrow at the edge, the ring, the books and the map.
 * The shape is the wing, its opposite the foot on a line. The colour, `--air` in style/sky.css, belongs to nobody else. Both are to be known at 14 px.
 */
import { tr } from '@/core/i18n';
import { BRANCH_LEVEL, type Tower } from '@/sim/types';
import { reachesAir, TOWERS } from '@/content/towers';
import { words } from '../words/sky';
import { b, c, k, p, wrap } from './pen';

/** one raised wing, three feathers, the edge in front without a break */
const WING = 'M7 41C5 25 12 11 28 6.500c5-1.400 10-1.800 14.500-1.100-.8 5-3.800 8.900-8.400 11.400 2.900.3 5.500 0 7.800-.9-1.200 5.500-5 9.400-10.700 11.200 2.300.5 4.500.3 6.600-.500C34.500 34.500 24.500 39.500 7 41Z';
const FOOT = 'M17 6h12.500v17.500c6.500.6 12 3.700 13 11.500H14.500c-.3-9 2.500-19 2.500-29Z';
export const art = {
  wing: b(WING) + k('M33 17c-7 2-13 6-17 13M30 27c-6 .8-10 3-13 6'),
  ground: b(FOOT) + p('M5 42.500h38') + k('M17 13h12M31 24c-3 0-5 2-6 5'),
  /** both: a wing over the line */
  skyground: `<g transform="translate(3.500 -3.500) scale(.92)">${b(WING)}${k('M33 17c-7 2-13 6-17 13')}</g>` + p('M5 43h38'),
  /** something reaches them: an arrow up into the wing's disc · nothing does: the same arrow stops at a bar */
  reach: p('M24 42V16M14 25l10-10 10 10') + c(24, 7, 3.4, 's'),
  noreach: p('M24 43V25M15 32l9-9 9 9') + p('M7 12.500h34') + c(24, 5, 2.6, 's'),
  /** the pattern: a pair of chevrons the way they fly */
  flyway: p('M9 24 24 11l15 13M9 38l15-13 15 13'),
} as const;
export const tint: Record<string, string> = { wing: 'a', ground: 's', skyground: 'a' };

/** Wing, foot or both: what this tower reaches. Used by the ring, the hand, the map, the books and the room alike, so that it looks the same everywhere. '' = it reaches nobody, it helps the others. */
export function airBadge(tower: Pick<Tower, 'type' | 'branch' | 'level'>): string {
  const d = TOWERS[tower.type], air = reachesAir(tower), ground = (tower.level >= BRANCH_LEVEL && tower.branch ? d[tower.branch].ground : undefined) ?? d.ground; if (!air && !ground) return '';
  const what = air && ground ? 'both' : air ? 'air' : 'ground', key = air && ground ? 'skyground' : air ? 'wing' : 'ground';
  return `<i class="airb a-${what}" role="img" aria-label="${tr(words.air[what])}" title="${tr(words.air[what])}">${wrap(art[key], 'sm', tint[key])}</i>`;
}
