/**
 * The emblem of every island, by its id: it stands on the drawn island until the painted picture is there. And the signs of the map and the
 * front page, which are not in the common file: `sign('comet')`.
 */
import { p, k, s, c, b, o, wrap } from './pen';

const STAR4 = (x: number, y: number, r: number): string => { const n = (v: number): string => String(Math.round(v * 10) / 10), q = r * 0.26; return `M${n(x)} ${n(y - r)}L${n(x + q)} ${n(y - q)} ${n(x + r)} ${n(y)} ${n(x + q)} ${n(y + q)} ${n(x)} ${n(y + r)} ${n(x - q)} ${n(y + q)} ${n(x - r)} ${n(y)} ${n(x - q)} ${n(y - q)}Z`; };
export const art: Record<string, string> = {
  /** a beacon, two rays of light and the sea */
  cove: b('M32 14 46 8v14Z') + b('M16 14 2 8v14Z') + b('M17.500 42 20 18h8l2.500 24Z') + b('M19 18v-8h10v8Z') + b('M17 10l7-6 7 6Z') + k('M19.500 26h9M18.700 34h10.800') + p('M4 43c4-3 7 2 11 0s7 2 11 0 7 2 11 0 5 1 7 0'),
  mill: b('M14 43 18 22h13l4 21Z') + b('M16 22l8.500-9 8.500 9Z') + b('M24 20 21 5l5-1ZM26 18l15-3 1 5ZM25 21l3 15-5 1ZM23 20 8 23 7 18Z') + o(24.5, 20, 2.6) + p('M22 43v-7h5v7') + k('M19 30h11'),
  stave: b('M10 42V33h28v9Z') + b('M6 33l8-9h20l8 9Z') + b('M15 24l4-7h10l4 7Z') + b('M21 17l3-14 3 14Z') + p('M15 24l-4-4 1-3M33 24l4-4-1-3M6 33l-3-3M42 33l3-3') + s('M21.500 42v-5a2.500 2.500 0 0 1 5 0v5Z') + k('M12 29h24'),
  aurora: b('M4 6c7-5 11 5 19 1s12 3 21-2v11c-8 5-12-3-20 1S12 12 4 17Z') + b('M3 42 16 20l7 10 6-8 16 20Z') + p('M12 27l4 3 3-4M26 27l3 3 3-3') + k('M9 7v8M17 9v7M26 7v9M35 7v8') + p('M3 42h42'),
  garden: o(33, 14, 8.5) + b('M5 20c8 3 20 3 28 0l2 5H3Z') + b('M9 25h4v18H9ZM25 25h4v18h-4Z') + p('M7 31h24') + p('M3 43h42') + p('M39 43c0-7 3-9 5-12') + k('M31 10a4 4 0 0 1 4-1'),
  temple: b('M5 18 24 7l19 11Z') + b('M10 20h5v15h-5ZM21.500 20h5v15h-5ZM33 20h5v15h-5Z') + b('M4 36c5-3 8 2 12 0s8 2 12 0 11 1 16 0v7H4Z') + c(24, 14, 1.8, 's') + k('M8 40c4-2 6 1 9 0s7 1 10 0 6 1 9 0'),
  oasis: b('M10 29h28l-3 14H13Z') + b('M8 24h32v5H8Z') + p('M13 24V12M35 24V12') + b('M9 12 24 4l15 8Z') + s(STAR4(24, 19, 5.5)) + k('M13 36h22M20 29v7M28 36v7'),
  raincity: b('M7 20a7 7 0 0 1 7-9 9 9 0 0 1 17-2 7.500 7.500 0 0 1 10 11Z') + b('M7 43V28h9v15ZM32 43V26h9v17Z') + b('M16 43V23h16v20Z') + s('M20 28h3v4h-3ZM26 28h3v4h-3ZM20 35h3v4h-3ZM35 31h3v4h-3ZM10 33h3v4h-3Z') + p('M5 43h38'),
  forge: b('M3 42 16 18h16l13 24Z') + b('M16 18c2 4 5 1 6 6s-2 9 2 12 4-7 2-10 3-5 6-8Z') + b('M19 14c-2-5 2-6 2-11 4 3 9 6 6 11Z') + k('M12 32l4 4M35 30l-3 5'),
  aquarium: b('M5 30C5 16 13 7 24 7s19 9 19 23Z') + b('M4 30h40c-2 8-9 13-20 13S6 38 4 30Z') + p('M15 30V20M15 25l-4-4M15 23l4-3M33 30V17M33 25l4-4M33 22l-4-4') + b('M20 15c3-3 7-3 9 0-2 3-6 3-9 0ZM20 15l-3-2v4Z') + k('M9 35c8 4 22 4 30 0'),
  clouds: b('M10 22h28l-7 10-7 10-7-10Z') + b('M9 22c4-4 26-4 30 0l-3 3H12Z') + b('M19 18a4 4 0 0 1 4-5 4 4 0 0 1 7 1 3 3 0 0 1-1 5H20Z') + p('M21 19v3M27 19v3') + b('M3 40c0-4 5-5 7-2 2-2 6 0 5 3H3ZM33 41c0-4 5-5 7-2 2-2 6 0 5 3H33Z'),
  workshop: b('M6 26h36c-1 5-5 7-11 7l1 10H16l1-10C11 33 7 31 6 26Z') + s(STAR4(24, 13, 11)) + p('M6 26h36') + k('M12 30h22M19 37h10') + p('M8 12v6M40 12v6M5 15h6M37 15h6'),
};
/** the code of colours, see pen.ts */
const tint: Record<string, string> = { cove: 'yywyr', mill: 'wrny', stave: 'nnrr', aurora: 'gb', garden: 'yrr', temple: 'ysb', oasis: 'wbr|y', raincity: 'sbpr|y', forge: 'pry', aquarium: 'bgy', clouds: 'pgww', workshop: 's|y' };
export const emblem = (id: string, cls = ''): string => wrap(art[id] ?? art.clouds, cls, tint[id]);

const TOWER = 'M15 42V22h-3v-9h5v4h4.500v-4h5v4H31v-4h5v9h-3v20Z';
const signs = {
  /** the island of the day: a comet */
  comet: b('M19 24 43 5 30 26Z') + b('M21 29 46 22 27 35Z') + o(17, 31, 10) + s(STAR4(17, 31, 7)),
  /** seven stars and the line between them */
  sky: p('M8 36 17 25 28 28 34 16 43 20M34 16 27 7') + [[8, 36, 5], [17, 25, 4.5], [28, 28, 6.5], [34, 16, 5], [43, 20, 3.5], [27, 7, 3.5]].map(([x, y, r]) => b(STAR4(x, y, r + 2))).join(''),
  armoury: b(TOWER) + s('M21.500 42v-7a2.500 2.500 0 0 1 5 0v7ZM21.500 26h5v4h-5Z') + k('M15 22h18'),
  /** an open book that something has had its claws in */
  bestiary: b('M24 12c-4-3-9-4-18-4v30c9 0 14 1 18 4 4-3 9-4 18-4V8c-9 0-14 1-18 4Z') + p('M24 12v30') + s('M29 15c4 3 7 8 8 15-4-3-7-8-8-15ZM33.500 13.500c3 3 5 7 5.500 12-3-3-5-7-5.500-12ZM28 22c2 2 4 5 5 9-3-2-5-5-5-9Z') + k('M10 15c4 .2 7 .8 10 2M10 21c4 .2 7 .8 10 2M10 27c4 .2 7 .8 10 2'),
  /** a crest with a star in it */
  feats: b('M9 7h30v14c0 11-6 17-15 21C15 38 9 32 9 21Z') + s(STAR4(24, 21, 11)) + k('M13 11h22'),
  /** four plates held like cards */
  hand: b('M6 18l9-5 9 20-9 5Z') + b('M15 11l10-2 4 22-10 2Z') + b('M25 9l10 2-4 22-10-2Z') + b('M33 13l9 5-9 20-9-5Z') + k('M28 15l5 1M27 20l5 1'),
  dust: b(STAR4(21, 22, 17)) + o(39, 11, 3.4) + o(40, 35, 4) + o(8, 39, 3),
  isle: b('M8 20h32l-6 11-4 3-6 11-6-11-5-3Z') + b('M6 20c3-5 33-5 36 0l-4 4H10Z') + b('M20 16c-4-4 1-10 5-9 5-1 8 6 3 9Z') + p('M24 16v4'),
  /** a gate in a wall, and the same in a cloud */
  gate: b('M7 42V17C7 9 14 5 24 5s17 4 17 12v25Z') + s('M15 42V23c0-5 4-8 9-8s9 3 9 8v19Z') + k('M10 20h4M34 20h4M10 30h4M34 30h4'),
  airgate: p('M7 20h7M4 29h9M10 38h8') + b('M43 12c-10-4-19-1-23 9 4-1 7-1 9 0-5 0-9 3-11 8 4-1 8-2 11 0-3 1-5 3-7 6 11 2 21-6 21-23Z') + k('M29 21c3-3 6-5 10-6M29 29c3-2 6-4 9-7'),
  /** the round stone one stands at */
  wonder: o(24, 24, 18) + c(24, 24, 11.5) + s(STAR4(24, 24, 9)) + p('M24 6v4M24 38v4M6 24h4M38 24h4M11.300 11.300l2.800 2.800M33.900 33.900l2.800 2.800M36.700 11.300l-2.800 2.800M14.100 33.900l-2.800 2.800'),
  waves: p('M5 15c5 0 6-5 10-5s5 5 9 5 5-5 9-5 5 5 10 5M5 27c5 0 6-5 10-5s5 5 9 5 5-5 9-5 5 5 10 5M5 39c5 0 6-5 10-5s5 5 9 5 5-5 9-5 5 5 10 5'),
} as const;
export type Sign = keyof typeof signs;
const hue: Record<string, string> = { comet: 'bby|w', sky: 'y', armoury: 's|d', bestiary: 'w|r', feats: 'b|y', hand: 'rybg', dust: 'yyby', isle: 'pgg', gate: 's|d', airgate: 'r', wonder: 's|y' };
/** `icon()` for the signs that are only here */
export const sign = (x: Sign, cls = ''): string => wrap(signs[x], cls, hue[x]);
export const SIGNS = Object.keys(signs) as Sign[];
