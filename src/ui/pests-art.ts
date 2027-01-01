/**
 * The pests as ink drawings, seen from above like a pinned specimen (96×96). `w` shapes are flat colour with a hard-edged shade
 * laid over them; the shade is left out where drawings are small, and CSS fattens the line there.
 */
import { perPest } from '@/content/standins';
import type { EnemyId } from '@/sim/types';
import { draw } from './icons';

const { p, f, k, s, c } = draw;
const w = (d: string): string => `<path class="w" d="${d}"/><path class="sh" d="${d}"/>`;
const wc = (x: number, y: number, r: number): string => `<circle class="w" cx="${x}" cy="${y}" r="${r}"/><circle class="sh" cx="${x}" cy="${y}" r="${r}"/>`;
/** mirror the right half onto the left */
const m = (x: string): string => `${x}<g transform="matrix(-1 0 0 1 96 0)">${x}</g>`;
/** half contour that starts and ends on the axis: wash + outline without a seam */
const hb = (d: string): string => w(d + 'Z') + p(d);
const legs = (...d: string[]): string => `<path class="l" d="${d.join('')}"/>`;
const disc = (x: number, y: number, r: number): string => wc(x, y, r) + c(x, y, r);

/** A wobbling fluffy outline. */
const fluff = (cx: number, cy: number, r: number, n: number, amp: number): string => {
  let d = ''; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, a0 = ((i - 0.5) / n) * Math.PI * 2, rr = r + amp * Math.sin(i * 2.4), ro = r + amp * 2.1 + amp * Math.cos(i * 1.7); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; d += i ? `Q${(cx + Math.cos(a0) * ro).toFixed(1)} ${(cy + Math.sin(a0) * ro).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`; }
  return d + 'Z';
};
const spokes = (cx: number, cy: number, r0: number, r1: number, n: number, bend = 0.3): string => { let d = ''; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.sin(i * 3.1) * 0.2, q = r1 * (0.8 + 0.25 * Math.sin(i * 5.3)); d += `M${(cx + Math.cos(a) * r0).toFixed(1)} ${(cy + Math.sin(a) * r0).toFixed(1)}Q${(cx + Math.cos(a + bend) * (r0 + q) * 0.55).toFixed(1)} ${(cy + Math.sin(a + bend) * (r0 + q) * 0.55).toFixed(1)} ${(cx + Math.cos(a + bend * 0.4) * q).toFixed(1)} ${(cy + Math.sin(a + bend * 0.4) * q).toFixed(1)}`; } return d; };

const centipede = (): string => {
  const pt = (t: number): [number, number, number] => { const y = 14 + t * 68, x = 48 + Math.sin(t * 5.6 + 0.2) * 13; const dx = Math.cos(t * 5.6 + 0.2) * 13 * 5.6, dy = 68; return [x, y, Math.atan2(dy, dx)]; };
  let body = '', leg = ''; const N = 15;
  for (let i = 0; i < N; i++) {
    const [x, y, a] = pt(i / (N - 1)); const r = i === 0 ? 5.6 : 5.2 - i * 0.12; const nx = -Math.sin(a), ny = Math.cos(a);
    for (const sd of [-1, 1]) { const bx = x + nx * r * sd, by = y + ny * r * sd; const L = 9 + Math.sin(i * 1.3 + sd) * 1.6; const kx = bx + nx * L * 0.6 * sd - Math.cos(a) * 2.5, ky = by + ny * L * 0.6 * sd - Math.sin(a) * 2.5; leg += `M${bx.toFixed(1)} ${by.toFixed(1)}Q${kx.toFixed(1)} ${ky.toFixed(1)} ${(bx + nx * L * sd + Math.cos(a) * 3.5).toFixed(1)} ${(by + ny * L * sd + Math.sin(a) * 3.5).toFixed(1)}`; }
    body = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI - 90).toFixed(1)})"><ellipse class="w" rx="${r}" ry="3.700"/><ellipse rx="${r.toFixed(1)}" ry="3.700"/><path class="k" d="M-${(r * 0.5).toFixed(1)} -1.500v3"/></g>` + body;
  }
  return legs(leg) + p('M50 12C46 4 38 2 30 5M56 11c4-6 11-8 18-5M50 82c-2 5-6 9-11 10M54 82c1 5 4 9 9 10') + body;
};

const ART: Record<EnemyId, string> = perPest({
  silverfish: p('M48 77v16') + m(p('M52 21C57 9 69 5 82 11M50 77c3 8 9 13 18 14') + legs('M59 36l10 3 4 6M60 43l9 5 3 7M58 51l8 6 2 7') + hb('M48 19C57 19 62 26 62 35C62 52 55 66 50.500 78H48') + k('M48 31c5 0 10 .8 13.500 2M48 37c5 0 10 .9 14 2.300M48 43c5 0 9.500 1 13 2.300M48 49c4 0 8.500 1 12 2.300M48 55c4 0 7.500 .8 10 2M48 61c3 0 6 .7 8 1.700M48 67c2 0 4.500 .5 6 1.300') + c(54, 25, 1.4, 's')),
  beetle: m(p('M53 18c4-6 9-7 13-4') + c(67.5, 15, 2.6, 's') + legs('M69 40l9-6 3-8M74 58l11-2 6 4M70 72l10 6 3 9') + hb('M48 13C54 13 57 17 57 24H48') + hb('M48 22C59 22 67 29 70 41C62 37 55 36 48 36') + hb('M48 36C63 34 75 45 75 59C75 75 63 86 48 86') + s('M53 45c5-4 12-2 16 3-4 4-13 3-16-3ZM51 60c4-4 9 1 13-2s7-2 9 1c-1 5-7 6-11 5s-9 3-11-4ZM51 75c5-3 9-2 14-1-3 5-9 7-14 5Z') + k('M53 27c5 1 9 3 13 8M52 31c4 .5 8 2 11 4M56 53l12 2M54 70l14-1') + c(53, 17, 1.2, 's')) + p('M48 36v50'),
  dustbunny: w(fluff(48, 54, 26, 17, 2.4)) + p(fluff(48, 54, 26, 17, 2.4)) + p('M38 31C31 20 30 9 35 6c5-2 9 8 9 22M58 31c7-11 8-22 3-25-5-2-9 8-9 22') + k(spokes(48, 54, 8, 24, 26) + spokes(48, 54, 27, 37, 18, 0.5) + 'M36 10c0 6 2 12 4 17M60 10c0 6-2 12-4 17') + c(40, 48, 3, 's') + c(56, 48, 3, 's') + p('M46 57l2 2 2-2M48 59v3'),
  dustling: w(fluff(48, 52, 17, 12, 2)) + p(fluff(48, 52, 17, 12, 2)) + p('M42 36c-4-6-5-12-2-14 3-1 6 5 6 12M54 36c4-6 5-12 2-14-3-1-6 5-6 12') + k(spokes(48, 52, 5, 15, 16) + spokes(48, 52, 19, 27, 12, 0.5)) + c(43, 49, 2.4, 's') + c(53, 49, 2.4, 's'),
  moth: m(p('M50 25C56 13 66 7 78 7') + hb('M48 44C62 45 80 50 83 59C80 71 60 72 48 60') + hb('M48 35C58 25 78 15 92 17C92 30 74 46 48 47') + k('M52 37C64 31 78 24 90 20M54 41c12-3 24-9 34-17M58 52c8 1 16 4 22 8M56 57c7 2 13 4 19 7M92 17c2 3 2 6 0 9M89 27l4 2M85 33l4 3M79 38l3 4M83 59l4 2M80 64l3 3M75 68l2 4') + c(72, 28, 2.2, 's') + legs('M52 40l6-6')) + m(hb('M48 21C53 21 55 25 54 30C56 36 55 42 53 48C54 58 52 70 48 78') + k('M48 52c2 0 4-.4 5-1M48 58c2 0 4-.4 5-1M48 64c2 0 3-.4 4-1M48 70c1 0 2-.3 3-.8') + c(51.5, 25, 1.7, 's')),
  pillbug: m(p('M54 17l10-6 2-7') + legs('M71 38l7-3 3-6M74 47l8 0 4-4M74 56l8 3 5-1M71 65l7 5 5 1M65 74l5 6 4 2') + hb('M48 14C56 14 61 17 63 22H48') + hb('M48 20C65 20 75 34 75 50C75 70 63 84 48 84') + p('M48 30c9 0 18 2 23.500 6M48 38c10 0 20 2.500 25.500 7M48 46c10 0 21 3 27 7.500M48 54c10 0 20 3 26 7.500M48 62c9 0 17 2.500 22.500 6.500M48 70c7 0 13 2 18 5M48 77c4 0 8 1 11 3') + k('M62 26l5 4M66 38l5 3M67 46l5 3M66 54l5 3M63 62l5 3M52 24v5M54 33v4M54 41v4M54 49v4M54 57v4M53 65v4') + c(56, 18, 1.2, 's')),
  ant: m(p('M52 17l12-7 8-8') + legs('M54 41l14-8 4-13M55 46l18 1 10 8M53 51l13 12 3 16') + p('M51 11c2-3 1-6-2-7') + hb('M48 10C56 10 60 15 59 21C58 27 53 30 48 30') + hb('M48 31C54 31 56 36 55.500 42C55 49 52 53 48 54') + disc(48, 57, 2.6) + hb('M48 60C60 60 66 68 64 77C62 86 55 91 48 91') + k('M49 67c6 0 11 .7 15 2M49 74c6 0 11 .8 15 2M49 81c5 0 9 .5 13 1.500M50 36l4 1M50 41l5 1M50 46l4 1') + c(55, 17, 1.6, 's')),
  earwig: m(p('M51 13C58 4 68 3 76 9') + legs('M55 33l11-5 5-7M57 41l13 1 6 6M56 48l11 7 3 9') + hb('M48 11C54 11 57 15 56 20C55 24 52 26 48 26') + hb('M48 26C55 26 57 30 56.500 36H48') + hb('M48 36C57 36 59 41 58 47H48') + hb('M48 47H57C60 55 60 64 56 72H48') + p('M52 72C62 76 62 88 50 94C55 87 55 81 49 76') + s('M52 72C62 76 62 88 50 94C55 87 55 81 49 76Z') + k('M48 53c4 0 8 .4 10.500 1M48 59c4 0 8 .4 11 1M48 65c4 0 8 .4 10 1M51 39v6M54 39v6M51 29v5') + c(53.5, 16, 1.3, 's')) + p('M48 36v11'),
  larva: m(p('M51 10l5-5') + legs('M54 20l8-3 2-5M54 25l9 0 3-4') + hb('M48 8C54 8 56 12 55 17H48') + hb('M48 17C54 17 55 22 54 29H48') + hb('M48 28C58 27 63 34 63 45C64 60 62 76 56 90H48') + p('M48 40c6 0 11 1 15 2.500M48 52c6 0 11 1 15.500 2.500M48 64c5 0 10 1 14.500 2.500M48 76c4 0 8 1 11.500 2.500') + k('M51 32l3 6M56 33l3 6M51 44l3 6M56 45l3 6M60 46l2 5M51 56l3 6M56 57l3 6M60 58l2 5M51 68l3 6M56 69l2 6M51 80l2 7M55 81l1 6M63 36l5-3M65 50l5-1M65 62l5 1M62 78l5 3') + c(52, 13, 1.2, 's')),
  woodworm: m(p('M52 14c4-6 9-7 13-5') + c(66, 9.5, 2.2, 's') + legs('M60 34l9-5 3-7M61 48l11 0 5 5M60 64l9 6 2 8') + hb('M48 12C60 12 64 22 62 33H48') + hb('M48 33H61C64 48 64 68 60 78C57 85 53 88 48 88') + k('M51.500 36v48M55 36v45M58.500 37v38M51 17c4 1 7 4 9 8M50 21c4 1 6 3 8 6') + c(56, 20, 1.2, 's')) + p('M48 33v55'),
  weevil: m(p('M50 12l10 1 6-7') + c(66.5, 5, 2.2, 's') + legs('M62 38l10-7 3-9M69 54l12-2 6 5M65 72l9 7 2 9') + hb('M48 4C51 4 51.500 7 51 12L52 23H48') + hb('M48 21C56 21 60 26 60 33H48') + hb('M48 33C64 32 72 45 71 59C70 76 60 88 48 88') + k('M52 37c1 16 1 32 0 47M56 37c3 14 3 30 1 45M60 39c5 12 5 26 2 38M64 42c5 9 5 20 3 29') + c(53.5, 24.5, 1.7, 's')) + p('M48 33v55'),
  mold: w('M10 78C12 62 24 54 34 56C40 44 58 44 63 56C75 53 85 64 87 78Z') + p('M10 78C12 62 24 54 34 56C40 44 58 44 63 56C75 53 85 64 87 78Z') + p('M48 48V22M34 56 27 32M63 56l8-26M22 62 13 45M76 60l8-17') + disc(48, 16, 7) + disc(26, 26, 6) + disc(73, 24, 6.5) + disc(11.5, 40, 4.6) + disc(86, 38, 4.8) + c(40, 65, 2.8, 's') + c(56, 65, 2.8, 's') + k('M44 13l3 3M50 19l-3-3M52 13l-3 2M23 23l3 3M29 28l-3-2M70 21l3 3M77 26l-4-2M18 76c2-6 6-10 11-12M26 77c1-4 3-7 6-9M70 64c5 2 8 6 10 12M66 68c3 2 5 5 6 9M36 10l-3-3M60 9l3-3M38 22l-3 1M59 23l3 2') + c(36, 6, 1.2, 's') + c(62, 34, 1.4, 's') + c(38, 36, 1.3, 's') + c(91, 24, 1.2, 's') + c(7, 28, 1.2, 's'),
  hornet: m(p('M52 14l9-6 9 0') + legs('M55 40l11-6 5-9M56 48l14 6 4 11') + hb('M48 38C64 40 80 48 86 60C80 68 62 60 48 47') + hb('M48 34C62 24 82 20 93 27C90 40 68 46 48 44') + k('M54 38c12-5 24-9 36-10M56 41c11-1 22-4 31-9M70 30l6 8M80 27l4 7M56 48c9 2 18 6 27 11')) + m(hb('M48 11C57 11 62 16 60 22C58 27 53 29 48 29') + hb('M48 29C56 29 59 36 57 43C55 49 52 51 48 51') + hb('M48 53C60 52 64 60 62 69C60 79 54 87 48 94') + s('M48 58c6 0 11 .5 15 2v5c-4-2-9-2.500-15-2.500ZM48 68c6 0 10 .5 14 2l-2 5c-3-1.500-7-2-12-2ZM48 79c4 0 7 .4 9.500 1.200L54 86c-2-1-4-1.300-6-1.300Z') + k('M50 33l5 3M50 38l6 2M50 43l5 1') + s('M57 15c3 2 3 6 0 9-2-2-2-7 0-9Z')),
  stag: m(p('M53 24C62 20 68 12 63 3C71 8 74 17 68 25C65 28 60 30 55 30M66 12l-6 1') + s('M53 24C62 20 68 12 63 3C71 8 74 17 68 25C65 28 60 30 55 30Z') + legs('M66 45l12-6 5-9M69 58l13 1 6 7M65 72l10 8 1 10') + hb('M48 21C57 20 62 24 62 32H48') + hb('M48 32H64C69 36 70 41 69 46H48') + hb('M48 46H68C71 60 68 78 48 91') + k('M52 50c1 13 1 26 0 38M57 50c2 11 2 22 0 34M62 50c2 9 2 18 0 27M51 35v8M56 35v8M61 35v8M53 24l5 5M51 25l4 5') + c(59, 27, 1.4, 's')) + p('M48 46v45'),
  spiderling: m(legs('M53 42C60 30 66 28 72 34M54 46c8-7 17-6 21 2M54 50c8 0 15 5 16 14M52 53c5 4 9 11 8 20') + hb('M48 36C55 36 57 42 55 48C53 51 51 52 48 52') + hb('M48 52C58 52 62 59 60 66C58 73 53 76 48 76') + k('M50 57l6 3M50 62l7 1M50 67l6 0') + c(51, 40, 1.4, 's')),
  spider: m(legs('M54 34C62 18 70 10 78 8L84 22M56 38C68 26 80 24 88 30L92 46M56 43c12-2 22 4 28 14l-2 16M53 47c8 6 14 16 15 28l-7 14') + p('M51 27c2-3 2-6 0-8') + hb('M48 26C57 25 60 32 58 40C56 46 53 49 48 49') + hb('M48 49C64 48 71 58 69 69C67 81 57 88 48 88') + s('M48 54l6 4-3 5 6 3-4 5 5 3-4 5 2 3-8 2Z') + k('M60 53c5 5 7 13 5 20M64 56c3 5 4 11 2 17M50 35l5 3M50 40l5 1') + c(50.5, 30, 1.3, 's') + c(53.7, 31.5, 1.3, 's')),
  centipede: centipede(),
  mouse: p('M48 83c1 8 9 11 18 8s16-4 21 2') + m(p('M53 16l15-4M54 19l15 0M53 21l14 5') + disc(63, 28, 9) + c(63, 28, 5, 'k') + legs('M62 50l9-3M61 78l10 4') + hb('M48 7C53 9 59 20 59 31C67 40 71 52 70 63C69 77 60 84 48 84') + k('M52 40c5 3 8 8 9 14M52 48c4 3 6 7 7 12M52 56c3 3 5 6 6 10M66 52c2 6 2 12 0 18M63 74c-3 4-7 6-12 7M52 28l4 5M51 34l4 4') + c(54, 20, 2, 's')) + s('M45.500 9.500c0-3 5-3 5 0 0 1.500-1.500 2.500-2.500 2.500s-2.500-1-2.500-2.500Z'),
  hawkmoth: m(p('M51 18C57 9 63 7 69 8l-3 4c-5 0-9 3-13 8') + hb('M48 44C62 44 78 50 80 60C77 74 60 74 48 60') + hb('M48 27C62 20 82 10 94 12C93 32 78 50 48 48') + p('M60 24c6 4 9 10 8 18M74 18c5 5 6 13 3 21M58 63c6 0 13-2 19-7M56 57c7 0 14-2 20-6') + s('M78 17c5 0 10-1 14-3-1 6-3 11-6 15-1-5-4-9-8-12Z') + k('M54 28c10-3 20-7 30-12M56 33c10-1 21-5 31-11M57 38c9 0 18-3 27-8M57 43c7 0 14-2 20-5') + c(67, 30, 1.8, 's')) + m(hb('M48 15C54 15 57 19 56 24C60 30 60 40 56 46H48') + hb('M48 46H57C59 60 55 78 48 88') + s('M48 52h9l0 4h-9ZM48 60h8.500l-.8 4H48ZM48 68h7l-1.200 4H48ZM48 76h4.500l-1.700 4H48Z') + c(53, 20, 1.5, 's')) + `<g class="skull"><path class="w2" d="M48 28c-5 0-7 3-7 7 0 3 1.500 4.500 3 5.500V44h8v-3.500c1.500-1 3-2.500 3-5.500 0-4-2-7-7-7Z"/><path d="M48 28c-5 0-7 3-7 7 0 3 1.500 4.500 3 5.500V44h8v-3.500c1.500-1 3-2.500 3-5.500 0-4-2-7-7-7Z"/>${c(45, 35, 1.8, 's')}${c(51, 35, 1.8, 's')}</g>`,
});
/** Watercolour tint per species. */
export const PEST_WASH: Record<EnemyId, string> = perPest({
  silverfish: '#9fc6dc', beetle: '#e8a13c', dustbunny: '#b9b4c9', dustling: '#cdc8da', moth: '#f2cd6b', pillbug: '#7d95bf', ant: '#d1573c', earwig: '#c96a2e', larva: '#b9cf78', woodworm: '#b57842',
  weevil: '#6fb068', mold: '#86cdb4', hornet: '#ffc22e', stag: '#8d4a5e', spiderling: '#a58ac2', spider: '#7a5da8', centipede: '#ef6a43', mouse: '#c9b2a4', hawkmoth: '#e58f3a',
});
/** `small` for wave previews and list rows, otherwise the full plate. */
export const pestArt = (id: EnemyId, small = false): string => `<svg class="ico pest${small ? ' sm' : ''}" style="--wash:${PEST_WASH[id]}" viewBox="${id === 'spiderling' && small ? '18 18 60 64' : id === 'dustling' && small ? '18 14 60 64' : '0 0 96 96'}" aria-hidden="true" focusable="false">${ART[id]}</svg>`;
void f;
