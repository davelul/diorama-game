/** What a Warden can do, and the three kinds of weapon. */
import type { HeroId } from '@/sim/types';
import type { UiIcon } from '../icons';
import { rows } from './rows';
import { p, k, s, c, b } from './pen';

export const art = {
  dash: p('M28 10l12 14-12 14') + p('M16 13l9 11-9 11') + k('M5 17h9M3 24h13M5 31h9'),
  arrowrain: p('M12 5v22M24 9v27M36 5v22') + s('M8.500 25h7L12 33ZM20.500 34h7L24 43ZM32.500 25h7L36 33Z') + k('M9 8l3 3 3-3M21 12l3 3 3-3M33 8l3 3 3-3M4 39h11M33 39h11'),
  hunt: b('M24 43c-4-3-7-9-7-15l3-5h8l3 5c0 6-3 12-7 15Z') + p('M20 23c-6-1-10-4-11-9M9 14c-3-1-4-4-4-7M10.500 17c-3 1-5.500 0-7-2M15 20.500c-1-4 0-7 2-10') + p('M28 23c6-1 10-4 11-9M39 14c3-1 4-4 4-7M37.500 17c3 1 5.500 0 7-2M33 20.500c1-4 0-7-2-10') + c(21, 30, 1.3, 's') + c(27, 30, 1.3, 's'),
  punchbolt: p('M5 24h27') + s('M30 15.500 45 24 30 32.500 33 24Z') + p('M5 24l5-5M5 24l5 5M11 24l5-5M11 24l5 5') + k('M22 11c4 3 6 7 6 13s-2 10-6 13'),
  holdline: b('M7 41V19l4-3 4 3v22ZM20 41V19l4-3 4 3v22ZM33 41V19l4-3 4 3v22Z') + p('M8 10h6v4H8ZM21 10h6v4h-6ZM34 10h6v4h-6Z') + p('M4 41h40') + k('M9 24l4 8M13 24l-4 8M22 24l4 8M26 24l-4 8M35 24l4 8M39 24l-4 8'),
  strike: p('M6 42 26 22') + b('M26 22c-3-6 1-11 5-17 0 5 3 6 6 9 4 5 2 12-3 14-4 1.500-7-1-8-6Z') + k('M4 30l9-9M3 22l7-7M14 42l8-8') + s('M31 24c-1.500-3 .500-5 2-7 1.500 2 3 4 2 6.500-.800 1.800-3 2-4 .500Z'),
  bonfire: b('M24 5c7 8 10 11.500 10 17.500A10 10 0 0 1 24 33a10 10 0 0 1-10-10.500C14 16.500 17 13 24 5Z') + s('M24 18c3 3.500 4 5.500 4 8a4 4 0 0 1-8 0c0-2.500 1-4.500 4-8Z') + p('M8 42l32-9M8 33l32 9') + k('M5 24c0 4 1 6 3 8M43 24c0 4-1 6-3 8'),
  stitch: p('M39 9 21 27') + b('M21 27l-4.500 1.500L18 24 37 6.500a2.600 2.600 0 0 1 4 3.700Z') + p('M39 9c-12-4-26-2-29 6s8 8 8 13-9 4-11 9 6 7 12 4') + k('M25 38h5M33 38h5M41 38h3'),
  patchwork: b('M24 40C11 31 7 24.500 7 18.200 7 12.600 11 9 15.600 9c3.600 0 6.600 1.900 8.400 5.200C25.800 10.900 28.800 9 32.400 9 37 9 41 12.600 41 18.200 41 24.500 37 31 24 40Z') + b('M17 19h14v12H17Z') + k('M15 22h4M15 27h4M29 22h4M29 27h4M21 17v4M26 17v4M21 29v4M26 29v4'),
  steady: c(24, 24, 15) + c(24, 24, 7) + c(24, 24, 1.8, 's') + p('M24 4v9M24 35v9M4 24h9M35 24h9'),
  bow: p('M14 5c18 6 18 32 0 38') + p('M14 5 9 24l5 19') + p('M9 24h30') + s('M36 19.500 45 24l-9 4.500 2-4.500Z') + p('M9 24l-4-3M9 24l-4 3'),
  blade: b('M43 5 41 16 20 34l-6-6L32 7Z') + k('M37 11 18 30') + b('M9 25c5 2 12 9 14 14l-4 3C17 36 12 31 6 29Z') + b('M12 33l4 4-7 8-6-6Z'),
  quill: b('M44 4C27 4 16 13 14 28l-1 8 7-2C34 31 43 20 44 4Z') + p('M44 4 7 42') + k('M27 14l3 6M21 20l4 6M36 9l1 5') + s('M8 36c3.500 4 4 6 1.500 8.500-2.500 1.500-6 0-6-3 0-2 2-3 4.500-5.500Z'),
  goldseam: p('M3 36 13 25l4 6 9-13 4 6 8-10') + s('M34 9 46 4 41 17Z') + k('M4 24h9M9 16h13M22 40h13M18 34h9') + s('M25 33l1.500 3.500L30 38l-3.500 1.500L25 43l-1.500-3.500L20 38l3.500-1.500Z'),
  shards: b('M24 3l5 13-9 3Z') + b('M44 14l-9 11-5-8Z') + b('M44 36l-14-2 4-9Z') + b('M25 46l-5-13 9-2Z') + b('M4 35l9-11 5 8Z') + b('M4 13l14 2-4 9Z') + c(24, 24.5, 3.6, 's') + k('M10 6C6 9 4 11 3 15M38 43c4-3 6-5 7-9'),
  fullstop: s('M24 14c7 0 10 4.500 10 10s-4 10-10 10-10-4.500-10-10 3-10 10-10Z') + p('M24 3c13 0 21 9 21 21M24 45C11 45 3 36 3 24') + p('M40.500 20l4.500 4 2.500-5.500M7.500 28 3 24.500.8 29.500') + c(35, 38, 2, 's') + c(12.5, 10, 2, 's'),
  chapter: b('M5 5h18v16H5Z') + b('M25 15h18v17H25Z') + b('M6 26h16v16H6Z') + p('M10 17l4-8 4 8M30 19v9M38 19l-7 4.500 7 4.500M14 30v8M10 32l8 4M18 32l-8 4') + k('M31 4v7M38 3v8M29 36v7M37 36v5'),
} as const;
export const tint: Record<string, string> = {
  arrowrain: '|b', hunt: 'b', punchbolt: '|y', holdline: 'r', strike: 'y|r', bonfire: 'r|y', stitch: 's', patchwork: 'rb', steady: '|r', bow: '|y', blade: 'syn', quill: 'b|d', goldseam: '|y', shards: 'wbwbwb|y',
  fullstop: '|p', chapter: 'pip',
};

export const ABILITY_ICON: Record<HeroId, { q: UiIcon; r: UiIcon }> = rows({ linnea: { q: 'arrowrain', r: 'hunt' }, tinn: { q: 'punchbolt', r: 'holdline' }, flint: { q: 'strike', r: 'bonfire' }, naal: { q: 'stitch', r: 'patchwork' }, saga: { q: 'goldseam', r: 'shards' }, rune: { q: 'fullstop', r: 'chapter' } }, { q: 'steady', r: 'star' });
/** what they fight with, in three kinds */
export const ARMS: Record<HeroId, 'bow' | 'blade' | 'quill'> = rows({ linnea: 'bow', tinn: 'bow', flint: 'bow', naal: 'bow', saga: 'blade', rune: 'quill' }, 'bow');
