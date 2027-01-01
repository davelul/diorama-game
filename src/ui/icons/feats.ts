/** Feats, by the `icon` field in src/content/achievements.ts. What is not here stands among the signs all pages share (common.ts). */
import { p, k, s, c, b, o } from './pen';

const g4 = (x: number, y: number, r: number): string => { const q = r * 0.16; return `M${x} ${y - r}Q${x + q} ${y - q} ${x + r} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - r} ${y}Q${x - q} ${y - q} ${x} ${y - r}Z`; };
/** a small island in the air, its turf at y */
const isle = (x: number, y: number, w: number): string => b(`M${x - w * 0.86} ${y}C${x - w * 0.7} ${y + w * 0.7} ${x - w * 0.2} ${y + w * 0.8} ${x - w * 0.1} ${y + w * 1.25}C${x + w * 0.3} ${y + w * 0.9} ${x + w * 0.7} ${y + w * 0.6} ${x + w * 0.86} ${y}Z`) + b(`M${x - w} ${y}c${w * 0.2}-${w * 0.42} ${w * 1.8}-${w * 0.42} ${w * 2} 0c-${w * 0.2} ${w * 0.3}-${w * 1.8} ${w * 0.3}-${w * 2} 0Z`);

export const art: Record<string, string> = {
  glass: b('M24 3 41 8v15c0 11-7 18-17 22C14 41 7 34 7 23V8Z') + b(g4(24, 23, 13)) + k('M12 12v11c0 7 3 12 7 15'),
  candle: b('M6 40c0-6 8-10 18-10s18 4 18 10c0 5-36 5-36 0Z') + b('M24 9c6 7 9 11 9 16a9 9 0 0 1-18 0c0-5 3-9 9-16Z') + s('M24 19c3 4 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3 4-7Z') + k('M12 38l6 2M30 37l5 3') + p('M8 20l2 4M40 20l-2 4'),
  shelf: isle(24, 27, 17) + b(g4(24, 13, 11)) + p('M8 11v.1M40 9v.1M43 17v.1') + k('M19 36l3 4'),
  cabinet: isle(12, 31, 9) + isle(36, 31, 9) + isle(24, 20, 9) + s(g4(24, 8, 7)) + s(g4(9, 17, 4.5)) + s(g4(40, 16, 4.5)),
  broom: b('M14 22C10 18 5 15 2 15c0 8 5 13 11 14ZM34 22c4-4 9-7 12-7 0 8-5 13-11 14Z') + b('M24 7c8 0 12 6 12 14 0 11-6 20-12 20S12 32 12 21c0-8 4-14 12-14Z') + b('M13 15C12 7 18 3 24 3s12 4 11 12c-6-3-16-3-22 0Z') + s('M16 22l6 2-2 3c-3 0-4-2-4-5ZM32 22l-6 2 2 3c3 0 4-2 4-5Z') + p('M18 34c3-2 9-2 12 0') + s('M20 33l2 4 1.500-4ZM26 33l2 4 1.500-4Z') + k('M24 25l-1 5h2'),
  figures: o(12, 14, 4.5) + o(24, 11, 5) + o(36, 14, 4.5) + b('M5 42V31c0-7 14-7 14 0v11ZM29 42V31c0-7 14-7 14 0v11Z') + b('M16 42V27c0-8 16-8 16 0v15Z') + k('M24 25v14'),
  pin: b('M8 6h22l9 9v28H8Z') + p('M30 6v9h9') + p('M14 20h10M14 27h7') + b('M44 15C34 17 26 26 23 38c8-3 17-11 21-23Z') + p('M41 20 20 43') + k('M30 30l6-1'),
  book: b('M24 12C18 7 10 7 3 9v30c7-2 15-2 21 3 6-5 14-5 21-3V9c-7-2-15-2-21 3Z') + p('M24 12v30') + s(g4(34.5, 23, 7)) + k('M9 16c3 0 6 0 9 2M9 23c3 0 6 0 9 2M9 30c3 0 6 0 9 2'),
  dustpan: b('M6 5h7l25 27-5 5L6 12Z') + b('M42 5h-7L10 32l5 5 27-25Z') + p('M28 40 41 27M20 40 7 27') + p('M36 35l7 8M12 35l-7 8'),
  plot: b('M4 35c0-9 40-9 40 0s-40 9-40 0Z') + b('M17 35V19h-3v-9h5v4h3v-4h4v4h3v-4h5v9h-3v16c-4 2-10 2-14 0Z') + p('M21 36v-6c0-4 6-4 6 0v6') + k('M14 19h20M21 24h3'),
  coins: b('M5 33v4c0 6 18 6 18 0v-4') + b('M5 27v5c0 6 18 6 18 0v-5') + b('M5 26c0-6 18-6 18 0s-18 6-18 0Z') + o(33, 19, 11) + c(33, 19, 6.5, 'k') + b('M25 37v4c0 6 18 6 18 0v-4') + b('M25 36c0-6 18-6 18 0s-18 6-18 0Z') + s(g4(33, 19, 5)),
  lever: b('M12 43 9 17 20 5l13 2 7 15-2 21Z') + p('M4 43h40') + p('M25 25c0-3 5-3 5 1s-6 6-9 3-3-10 3-12 12 2 12 9') + k('M14 19l7-8') + s('M12 43c0-4 4-5 6-3 2-3 6-2 7 3Z') + p('M5 12l4 2M44 13l-4 2'),
  friends: o(16, 13, 6) + o(33, 13, 6) + b('M4 41c0-9 4-15 12-15 4 0 6 2 8 5 2-3 5-5 9-5 8 0 12 6 12 15Z') + s('M24 40l-4.500-4.200c-2.500-2.500 1.500-6 4.500-2.800 3-3.200 7 .300 4.500 2.800Z'),
  feather: b('M3 9c17-6 36 0 42 15-5-1-8-1-10 1 1 2 2 4 1 7-4-3-7-4-10-3 1 2 1 4 0 7C15 33 4 24 3 9Z') + k('M8 13c11 1 20 5 27 12M11 21c6 1 11 4 16 8') + p('M6 44 43 4'),
  hammer: b('M18 15 22 11 44 37 38 43Z') + b('M4 18 19 3l8 2 1 6L13 26l-7-1Z') + k('M10 18l9-9') + p('M6 43h20M10 36h9'),
  bow: p('M14 5 9 24l5 19') + b('M14 5c17 3 26 11 26 19s-9 16-26 19c12-6 19-12 19-19S26 11 14 5Z') + p('M7 24h34') + s('M36 19l10 5-10 5 2-5Z'),
};
export const tint: Record<string, string> = {
  glass: 'by', candle: 'nr|y', shelf: 'ngy', cabinet: 'ngngng|y', broom: 'ggr', figures: 'kkkbr', pin: 'wb', book: 'r|y', dustpan: 'ss', plot: 'gs', coins: 'yyyyyy|w', lever: 's|g', friends: 'kkb|r', feather: 'p', hammer: 'ns', bow: 'n|r',
};
