/** The 45 stars of the constellations by id (src/content/workbench.ts): what each of them gives, as a picture. Below them the seven figures themselves, in the coordinates of the map, and the grain of stardust. */
import type { FigureId } from '@/content/workbench';
import { p, k, s, c, b, o } from './pen';

const both = (x: string): string => `${x}<g transform="matrix(-1 0 0 1 48 0)">${x}</g>`;
const star = (x: number, y: number, r: number): string => `M${x} ${y - r}l${r * 0.27} ${r * 0.73} ${r * 0.73} ${r * 0.27}-${r * 0.73} ${r * 0.27}L${x} ${y + r}l-${r * 0.27}-${r * 0.73}-${r * 0.73}-${r * 0.27} ${r * 0.73}-${r * 0.27}Z`;
const five = (x: number, y: number, r: number): string => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; d += `${i ? 'L' : 'M'}${Math.round((x + q * Math.sin(a)) * 10) / 10} ${Math.round((y - q * Math.cos(a)) * 10) / 10}`; } return d + 'Z'; };
const bolt = (x: number, y: number, q = 1): string => `M${x + 3 * q} ${y}L${x - 5 * q} ${y + 9.5 * q}H${x - 0.4 * q}L${x - 3 * q} ${y + 17 * q} ${x + 6 * q} ${y + 6.5 * q}H${x + q}L${x + 6 * q} ${y}Z`;
const coin = (x: number, y: number, r = 8): string => o(x, y, r) + k(`M${x - r * 0.4} ${y - r * 0.35}c${r * 0.2}-${r * 0.2} ${r * 0.4}-${r * 0.25} ${r * 0.65}-${r * 0.25}`) + p(`M${x} ${y - r * 0.35}v${r * 0.7}`);
const coins = (x: number, y: number, n: number): string => Array.from({ length: n }, (_, i) => { const t = y - i * 5.5; return b(`M${x - 8} ${t}v4.500c0 4.500 16 4.500 16 0V${t}Z`) + `<ellipse class="f" cx="${x}" cy="${t}" rx="8" ry="3.500"/><ellipse cx="${x}" cy="${t}" rx="8" ry="3.500"/>`; }).join('');
const tower = (x: number, y: number, q = 1): string => b(`M${x - 8 * q} ${y}l${1.5 * q}-${16 * q}h-${2.5 * q}v-${7 * q}h${4 * q}v${3 * q}h${3 * q}v-${3 * q}h${4 * q}v${3 * q}h${3 * q}v-${3 * q}h${4 * q}v${7 * q}h-${2.5 * q}l${1.5 * q} ${16 * q}Z`) + b(`M${x - 2.5 * q} ${y}v-${5 * q}a${2.5 * q} ${2.5 * q} 0 0 1 ${5 * q} 0v${5 * q}Z`);
const gem = (x: number, y: number, q = 1): string => b(`M${x} ${y - 19 * q}l${10 * q} ${13 * q}-${3 * q} ${20 * q}h-${14 * q}l-${3 * q}-${20 * q}Z`) + k(`M${x - 10 * q} ${y - 6 * q}l${10 * q} ${5 * q} ${10 * q}-${5 * q}M${x} ${y - q}v${14 * q}`);
const stand = b('M9 42h30l-3 5H12Z') + b('M12 42c1-4 4-6 12-6s11 2 12 6Z');
const card = (x: number, y: number, a = 0, q = 1): string => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${q})">${b('M-9-13h18a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H-9a2 2 0 0 1-2-2v-22a2 2 0 0 1 2-2Z')}</g>`;
const bow = b('M14 4c16 3 24 14 24 20S30 41 14 44c6-5 11-11 11-20S20 9 14 4Z') + p('M14 4v40');
const arrow = (x: number, y: number, len: number, a = 0): string => `<g transform="translate(${x} ${y}) rotate(${a})">${p(`M0 0h-${len}M-${len} 0l-3-3M-${len} 0l-3 3M-${len - 4} 0l-3-3M-${len - 4} 0l-3 3`)}${b('M8 0-1-5v10Z')}</g>`;
const owl = b('M9 20C8 12 9 7 11 4l7 4h12l7-4c2 3 3 8 2 16 2 8 1 15-3 20-3 4-7 5-12 5s-9-1-12-5c-4-5-5-12-3-20Z') + both(o(16.8, 18, 6) + c(17.4, 18, 2.5, 's')) + b('M21.500 21h5L24 27Z') + k('M17 33c1 1.500 2.500 1.500 3.500 0M22.300 33c1 1.500 2.500 1.500 3.500 0M27.500 33c1 1.500 2.500 1.500 3.500 0M19.500 38c1 1.500 2.500 1.500 3.500 0M25 38c1 1.500 2.500 1.500 3.500 0');

export const art: Record<string, string> = {
  // the Bow: how one strikes
  bow1: bow + b('M18 18h12c3 0 4 2 3 4 2 1 2 3 0 4 1 2 0 4-2 4 0 2-1 3-3 3h-8c-5 0-7-4-7-8 0-4 2-7 5-7Z') + p('M22 22h11M22 26h11M22 30h9'),
  bow2: `<g transform="translate(-9 0)">${bow}</g>` + arrow(38, 24, 32) + k('M28 14h8M28 34h8'),
  bow3: o(24, 24, 19) + c(24, 24, 12, 'k') + b(star(24, 24, 11)) + p('M24 2v6M24 40v6M2 24h6M40 24h6'),
  bow4: o(24, 25, 18.5) + p('M24 1.500h0M19 2h10M24 2v4') + p('M24 13v12l7 5') + k('M12 20c2-5 5-7 9-8') + c(24, 25, 2, 's'),
  bow5: b('M24 42C10 33 4 26 4 17 4 10 9 6 15 6c4 0 7 2 9 5 2-3 5-5 9-5 6 0 11 4 11 11 0 9-6 16-20 25Z') + k('M9 17c0-4 2-6 6-6') + p('M25 11l-5 8 7 5-6 8 3 5'),
  bow6: b('M10 45 8 19l9-14 14-2 8 13-2 29Z') + k('M17 5l1 8-10 6') + both('') + s('M24 12c5 5 7 8 7 13 0 4-3 7-7 7s-7-3-7-7c0-2 1-4 3-6 0 2 1 3 2 4 0-4 0-7 2-11Z') + p('M18 38h12'),
  bow7: [0, 1, 2, 3].map((i) => b(`M${4 + i * 10.5} 44V${34 - i * 8}h8V44Z`)).join('') + p('M4 22 32 3M25 3h7v7'),
  // the Wolf: how one moves
  wolf1: b('M14 4h13v20c0 3 3 5 7 6 6 2 9 4 9 9v4H10c0-5 1-9 2-14 1-6 2-15 2-25Z') + b('M10 41h33v4H10Z') + p('M14 11h13') + b('M14 16C9 11 5 10 1 11c0 5 2 9 6 11-2 1-3 2-4 2 2 4 6 5 10 4Z') + k('M20 26c3 0 5 1 7 3'),
  wolf2: b('M4 23C6 10 17 3 29 6l2-5 12 11-15 7 1-5C20 12 14 16 13 23Z') + b('M44 25C42 38 31 45 19 42l-2 5L5 36l15-7-1 5c9 2 15-2 16-9Z'),
  wolf3: b('M8 6h10v18a6 6 0 0 0 12 0V6h10v18a16 16 0 0 1-32 0Z') + b('M8 6h10v8H8ZM30 6h10v8H30Z') + coin(24, 24, 5) + k('M13 30c2 4 5 6 9 6'),
  wolf4: tower(31, 28, 0.9) + b('M4 30c4-3 8-2 12 1h9c4 0 4 6 0 6h-7 8l12-7c4-2 7 2 4 5L29 45H14l-10-3Z') + k('M8 35l4 1'),
  wolf5: b('M28 3c8 4 13 12 12 22-1 11-9 19-20 20 6-6 9-12 9-20s-2-15-9-20c3-2 6-3 8-2Z') + p('M3 14h12M1 24h17M5 34h12') + k('M34 16c2 4 2 9 1 13'),
  wolf6: b('M5 6l9 7c6-3 14-3 20 0l9-7c2 8 2 14-1 20L32 38l-5 7h-6l-5-7L6 26C3 20 3 14 5 6Z') + k('M9 13l4 4M39 13l-4 4') + b('M24 24l6 9-3 7h-6l-3-7Z') + s('M14 21l7 3-5 2ZM34 21l-7 3 5 2Z') + s('M21 37h6l-3 4Z'),
  // the Crown: one's abilities
  crown1: both(p('M14 30 7 27M11 20 5 14M18 12 15 5')) + b(five(24, 26, 15)) + k('M24 15v9l-9 3') + p('M8 45h32'),
  crown2: b('M5 9c7-4 14-3 19 1 5-4 12-5 19-1v30c-7-3-14-3-19 1-5-4-12-4-19-1Z') + p('M24 10v30') + k('M10 16c3-1 6-1 9 .500M10 23c3-1 6-1 9 .500M10 30c3-1 6-1 9 .500') + b('M31 15h5v5h5v5h-5v5h-5v-5h-5v-5h5Z'),
  crown3: o(28, 26, 17) + p('M28 9V4M23 3.500h10M41 12l3-3') + b('M28 26V14a12 12 0 0 1 11.500 15.500Z') + c(28, 26, 2, 's') + p('M2 18h7M1 26h6M3 34h7'),
  crown4: b('M5 21C8 9 20 2 32 7l3-6 8 15-16 2 3-6C22 9 15 13 14 21Z') + b('M43 27c-3 12-15 19-27 14l-3 6L5 32l16-2-3 6c8 3 15-1 16-9Z') + s(star(24, 24, 5)),
  crown5: b('M6 10 24 4l18 6v13c0 11-7 18-18 22C13 41 6 34 6 23Z') + k('M11 14l10-4') + p('M15 24a9 9 0 1 0 4-7.500') + b('M20 10l1 9-8-3Z'),
  crown6: b('M5 43 30 18l5 5L10 48H5Z'.replace('48', '45')) + b('M30 2l16 16-9 4-11-11Z') + b('M43 43 18 18l-5 5 25 22h5Z') + b('M18 2 2 18l9 4 11-11Z'),
  crown7: b(five(16, 29, 15)) + b(five(34, 17, 14)) + k('M16 18v8M34 7v7'),
  // the Hammer: towers
  hammer1: b('M5 39h38v7H5Z') + tower(24, 39, 1) + b('M40 20C40 8 31 2 21 3l1-3-10 7 9 6 1-4c7-1 11 4 11 11Z'.replace('l1-3', 'l0-3')) + k('M10 42h6'),
  hammer2: b('M4 30h19v14H4ZM25 30h19v14H25ZM14 15h20v14H14Z') + k('M8 35h6M29 35h6M18 20h7') + b('M33 3l11 11-4 4L29 7Z') + p('M36 11 26 20'),
  hammer3: b('M6 14h9v32H6ZM19.500 10h9v36h-9ZM33 14h9v32h-9Z') + b('M3 22h42v6H3ZM3 34h42v6H3Z') + b('M6 14l4.500-8 4.500 8ZM19.500 10 24 2l4.500 8ZM33 14l4.500-8 4.500 8Z'),
  hammer4: [0, 1, 2].map((r) => [0, 1, 2].map((q) => (r === 2 && q === 2 ? '' : b(`M${4 + q * 14} ${4 + r * 14}h11v11H${4 + q * 14}Z`))).join('')).join('') + b(five(38, 38, 10)),
  hammer5: b('M8 6h27c4 0 6 3 6 6s-2 5-5 5h-3v22c0 4-2 6-5 6H6c-4 0-5-7 0-7h3V11C9 9 8.500 7 8 6Z') + k('M14 14h13M14 20h13M14 26h9') + b(star(25, 33, 8)) + p('M33 17H14'),
  hammer6: both(b('M3 44V20l4-10 5 5 5-5 4 10v24Z') + b('M3 31h18v6H3Z') + s(star(12, 24, 4))),
  hammer7: tower(14, 44, 0.95) + tower(34, 44, 0.95) + p('M14 15C17 7 31 7 34 15') + b('M24 3c2-3 7-2 7 2 0 3-4 6-7 8-3-2-7-5-7-8 0-4 5-5 7-2Z'),
  // the Ship: gold
  ship1: b('M7 22h34v20H7Z') + b('M7 22c0-9 5-12 17-12s17 3 17 12Z') + p('M15 11v31M33 11v31') + b('M20 20h8v9h-8Z') + c(24, 24, 1.6, 's') + k('M10 18c1-3 2-4 4-5'),
  ship2: b('M3 26h42L39 43H10Z') + p('M6 33h36') + coins(15, 21, 3) + coins(33, 21, 2) + coins(24, 23, 2),
  ship3: p('M17 4v36') + b('M19 5c13 2 20 10 21 25H19Z') + b('M15 12C9 15 6 22 5 30h10Z') + b('M3 34h40c-2 7-7 11-14 11H16C9 45 5 41 3 34Z') + k('M23 12c5 2 9 6 11 12M9 38h6'),
  ship4: b('M12 18C5 26 4 45 17 45h14c13 0 12-19 5-27Z') + b('M12 18c2-3 7-4 12-4s10 1 12 4c-6 2-18 2-24 0Z') + b('M15 14 11 5l7 2 6-4 6 4 7-2-4 9c-5-1.500-13-1.500-18 0Z') + k('M12 28c-1 4-1 8 1 11') + coin(25, 32, 7),
  ship5: b('M5 31 24 23l19 8v7l-19 8-19-8Z') + p('M5 31l19 8 19-8M24 39v7') + b('M14 24 24 20l10 4v-9l-10-5-10 5Z') + p('M14 15l10 4 10-4M24 19v6') + b(star(38, 9, 7)),
  ship6: p('M24 46V25') + b('M24 33C14 33 9 29 8 21c9 0 15 4 16 12ZM24 28c0-9 5-13 15-13 0 8-5 13-15 13Z') + coin(24, 10, 8.5) + b('M12 42h24v5H12Z'),
  // the Flame: the Hearth
  flame1: gem(24, 22, 1.1) + stand + k('M18 12l-3 5') + both(p('M9 14l-4-2M8 26H3')),
  flame2: gem(24, 18, 0.85) + b('M4 27c5-1 8 2 10 6l10 4 10-4c2-4 5-7 10-6 0 9-5 18-20 18S4 36 4 27Z') + k('M12 35c3 4 7 5 12 5'),
  flame3: gem(24, 22, 1.1) + stand + b('M33 1h7v6h6v7h-6v6h-7v-6h-6V7h6Z'),
  flame4: gem(24, 19, 0.8) + p('M6 30c-5 6 4 14 18 14s23-8 18-14') + p('M13 30c-3 4 3 7 11 7s14-3 11-7') + both(p('M9 20H3M12 9 7 5')),
  flame5: gem(24, 26, 1) + stand + b(bolt(9, 3, 1.25)) + b(bolt(37, 3, 1.25)),
  flame6: b('M25 9c8 8 12 13 12 21 0 9-5 15-13 15s-13-6-13-14c0-5 2-8 5-11 0 3 2 5 3 6 0-6 2-11 6-17Z') + b('M24 29c4 4 6 7 6 10 0 4-3 6-6 6s-6-2-6-6c0-3 2-6 6-10Z') + coin(37, 9, 7) + coin(11, 8, 5.5),
  // the Owl: blessings
  owl1: card(16, 24, -8) + card(32, 25, 8) + b('M9 11C14 4 23 2 31 5l1-4 8 8-11 4 1-4c-6-2-12 0-16 5Z') + p('M32 19v3M29 25c0-4 6-4 6 0 0 2-3 2-3 5M32 33.500v0'),
  owl2: b('M7 45C7 26 16 8 41 3c3 17-4 33-24 36Z') + p('M5 46C12 32 20 21 33 12') + k('M16 30l-1-8M22 23l0-8M20 31l9 0M26 23l8-1'),
  owl3: card(24, 25, 0, 1.35) + b('M31 1h8v20l-4-4-4 4Z') + k('M15 16h8') + s(star(24, 28, 7)),
  owl4: [-27, -9, 9, 27].map((a, i) => card(11 + i * 8.7, 24 + Math.abs(a) * 0.17, a * 0.75, 0.95)).join('') + p('M6 44h36'),
  owl5: card(17, 21, -12, 1.15) + card(31, 22, 10, 1.15) + b('M6 32c5-2 9 0 12 3h12c3-3 7-5 12-3-2 8-8 13-18 13S8 40 6 32Z') + k('M18 38h12'),
  owl6: owl + b('M14 7l2-7 5 4 3-4 3 4 5-4 2 7Z'),
  // the grain that towers are learned with
  dust: b('M21 3c2 10 6 14 16 17-10 3-14 7-16 17-2-10-6-14-16-17C15 17 19 13 21 3Z') + b('M38 27c1 5 3 7 8 8.500-5 1.500-7 3.500-8 8.500-1-5-3-7-8-8.500 5-1.500 7-3.500 8-8.500Z') + b('M37 3c.600 3 2 4.500 5 5-3 .700-4.400 2-5 5-.600-3-2-4.300-5-5 3-.500 4.400-2 5-5Z') + k('M20 11c-1 4-3 7-7 9'),
};
export const tint: Record<string, string> = {
  bow1: 'nk', bow2: 'ns', bow3: 'wr', bow4: 'w', bow5: 'r', bow6: 's|r', bow7: 'byyr', wolf1: 'nib', wolf2: 'bg', wolf3: 'rsy', wolf4: 'snk', wolf5: 'b', wolf6: 'sw|dd', crown1: 'y', crown2: 'wp', crown3: 'wp', crown4: 'pb|y', crown5: 'bp', crown6: 'nsns', crown7: 'py',
  hammer1: 'gsny', hammer2: 'sssn', hammer3: 'nnnnnr', hammer4: 'ssssssssy', hammer5: 'wp', hammer6: 'rw|yy', hammer7: 'snsnr', ship1: 'nny', ship2: 'ny', ship3: 'wrn', ship4: 'nwny', ship5: 'gsy', ship6: 'gyn', flame1: 'bs', flame2: 'bk', flame3: 'bssg', flame4: 'b', flame5: 'bssy', flame6: 'ryy',
  owl1: 'wwg', owl2: 'y', owl3: 'wr|y', owl4: 'wgyb', owl5: 'yyk', owl6: 'nwwyyy|dd', dust: 'pyw',
};
/** The seven figures on the map (1000 × 1000, the same places as the stars): thin lines, drawn once behind everything. */
export const FIGURE_ART: Readonly<Record<FigureId, string>> = {
  // drawn bow, the string from tip to tip and an arrow across it
  bow: 'M58 232C80 130 190 52 312 92c14 5 22 14 18 26M58 232c-8 30 0 62 20 84 12 14 30 18 40 10M330 118C306 132 292 120 268 124 176 138 118 210 112 288c-2 20 10 34 6 46M322 122 112 330M388 388 168 168M168 168l-40-8M168 168l-6-42M388 388l-34-4M388 388l-4-32M372 372l-34-4M372 372l-4-32',
  // running, its head to the left, the tail toward the middle
  wolf: 'M36 566c8-30 30-52 58-58l6-34 26 24c50-6 90-32 138-34 40-2 74 14 100 42 12-8 30-10 44-2-10 22-30 34-54 34-16 30-52 48-92 54-30 42-70 54-112 48l-14-24 34 4c24 2 46-8 60-26-30 4-60 0-84-14-30 24-62 34-96 30l-20-16 42-4c14-8 24-18 30-30-22 8-46 12-66 6ZM84 540l8-4',
  crown: 'M384 318 370 126l52 62 14-142 64 110 64-110 14 142 52-62-14 192c-70 24-162 24-232 0ZM392 282c64 22 152 22 216 0M500 156v40M436 46l-6-18M564 46l6-18',
  hammer: 'M752 46c60-20 130 6 186 78 22 30 34 68 36 110-40-8-78-28-106-58l-50 54-62-62c8-44-4-86-4-122ZM756 168l62 62M812 178 650 352c-12 14-32 16-42 4-12-12-8-30 6-42l164-160M780 96c34 4 66 20 92 46',
  ship: 'M640 486c60 44 180 60 322 22-10 62-50 112-110 130-62 16-136-8-174-62-20-28-32-58-38-90ZM788 490V372M788 384c46 14 82 44 96 88-32 12-64 16-96 12ZM780 396c-36 20-58 50-66 84 22 4 44 6 66 4M788 372l34 10-34 12M660 540c90 40 190 44 290 8',
  flame: 'M500 604c34 42 96 92 104 180 8 84-36 172-104 190-68-18-112-106-104-190 4-50 30-84 54-106 2 26 12 44 28 54-6-52 2-92 22-128ZM500 786c30 30 48 62 48 98 0 40-22 70-48 84-26-14-48-44-48-84 0-36 18-68 48-98Z',
  owl: 'M248 640c30 18 84 18 116-2 16 40 10 86-8 116 24 58 16 118-26 158-40 30-104 32-146 4-50-34-64-92-46-150-12-50 50-90 110-126ZM262 690a24 24 0 1 0 2 0M344 688a22 22 0 1 0 2 0M300 716l8 22 10-20M136 766c40 20 56 70 42 130M356 754c-34 24-42 70-28 130M220 940l-10 34M262 944v34M140 968c60 14 130 14 190 0',
};
