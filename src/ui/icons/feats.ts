/** Distinctions, by the `icon` field in src/content/achievements.ts. */
import { p, k, s, c, b, o } from './pen';

export const art: Record<string, string> = {
  glass: b('M10 6h28v36H10Z') + p('M10 6h28v36H10Z') + k('M16 20l10-10M16 28 33 11M22 34l12-12') + p('M30 37l3-3'),
  wick: b('M14 34h20v8H14Z') + b('M21 19h6v15h-6Z') + b('M24 3c5 5 6 8 6 10.500a6 6 0 0 1-12 0C18 11 19 8 24 3Z') + p('M21 23l6 3M21 28l6 3') + k('M18 38h12') + p('M36 14l7-6M36 14l8 2') + o(45, 6, 2) + o(46, 17, 2),
  reflector: b('M7 6c17 3 17 33 0 36Z') + b('M21 18h7v12h-7Z') + p('M33 24h12M32 16l11-7M32 32l11 7') + k('M10 11c8 6 8 20 0 26') + p('M7 24h12'),
  greatlens: b('M24 3c9 0 15 9 15 21s-6 21-15 21S9 36 9 24 15 3 24 3Z') + b('M24 15c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9Z') + p('M24 9c7 0 11 6 11 15s-4 15-11 15-11-6-11-15 4-15 11-15Z') + k('M20 21c1-2 2-3 4-3') + p('M2 24h4M42 24h4'),
  candle: b('M17 22h14v18H17Z') + p('M11 40h26c0 4-26 4-26 0ZM24 22v-4') + b('M24 5c4 4 5 6 5 8.500a5 5 0 0 1-10 0C19 11 20 9 24 5Z') + p('M17 26c2 0 2 5 4 5s1-4 3-4') + k('M28 25v12'),
  shelf: p('M4 41h40M4 24h40') + b('M8 11h6v13H8ZM16 7h5v17h-5ZM24 13l6-2 4 12-6 2Z') + b('M9 32h12v9H9ZM28 28h8v13h-8Z') + p('M8 41v4M40 41v4') + k('M11 14v7M32 31v7'),
  broom: p('M39 4 25 23') + b('M20 18l12 9c-2 9-8 15-16 17L4 35c7-2 13-8 16-17Z') + k('M21 23 11 37M25 26l-9 16M18 22 8 34M29 28l-7 11') + p('M18 21l12 9'),
  figures: o(12, 14, 4.5) + o(24, 11, 5) + o(36, 14, 4.5) + b('M5 42V31c0-7 14-7 14 0v11ZM29 42V31c0-7 14-7 14 0v11Z') + b('M16 42V27c0-8 16-8 16 0v15Z') + k('M24 25v14'),
  dustpan: b('M6 26h28l6 14H12Z') + p('M20 26V9M17 5h6v6h-6Z') + k('M14 30l3 7M20 30l3 7M26 30l3 7') + c(40, 26, 1.5, 's') + c(44, 32, 1.3, 's') + c(39, 18, 1.2, 's'),
  plot: b('M6 30 24 21l18 9-18 9Z') + p('M6 30v5l18 9 18-9v-5') + p('M24 25V7') + b('M24 7c6-3 9 2 14-1v10c-5 3-8-2-14 1Z') + k('M16 30l8-4 8 4-8 4Z'),
  toolbox: b('M5 21h38v20H5Z') + p('M16 21v-5c0-5 16-5 16 0v5M5 29h15M28 29h15M20 26h8v7h-8Z') + k('M9 32v6M39 32v6'),
  coins: b('M7 30h18v5H7ZM7 35h18v6H7ZM7 24h18v6H7Z') + b('M27 35h15v6H27Z') + o(33, 19, 8) + c(33, 19, 4, 'k') + p('M9 18h14v6'),
  lever: b('M8 34h32v8H8Z') + p('M20 34 33 11') + o(34.5, 8, 5) + p('M14 34c0-8 20-8 20 0') + k('M13 38h22'),
  friends: o(16, 13, 6) + o(33, 13, 6) + b('M4 41c0-9 4-15 12-15 4 0 6 2 8 5 2-3 5-5 9-5 8 0 12 6 12 15Z') + s('M24 40l-4.500-4.200c-2.500-2.500 1.500-6 4.500-2.800 3-3.200 7 .300 4.500 2.800Z'),
};
export const tint: Record<string, string> = {
  glass: 'b', wick: 'nwy', reflector: 'sy', greatlens: 'by', candle: 'wy', shelf: 'rbyg', broom: 'y', figures: 'kkkbr', dustpan: 's', plot: 'gr', toolbox: 'r', coins: 'y', lever: 'sr', friends: 'kkb|r',
};
