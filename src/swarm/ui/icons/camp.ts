/** The view from the camp fire: a moon that grows with the mornings one has seen, the cloud sea, and the six islands cut out of the sky. Drawn with the pen of the icons, so that it is sharp on every screen and weighs nothing. */
import type { StageId } from '../../types';
import { A, C, E, G, K, L, P, S, flame, glint, many } from './kit';

/** won 0..10: how much of it is lit */
export function bigMoon(won: number): string {
  const k = Math.min(1, Math.max(0.04, won / 10)), rx = (Math.abs(1 - 2 * k) * 92).toFixed(1), inn = k < 0.5 ? 0 : 1;
  const spots = [[72, 62, 15], [118, 88, 9], [88, 122, 20], [132, 134, 12], [52, 98, 8], [110, 44, 7], [146, 96, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<svg class="nd-bigmoon" viewBox="0 0 200 200" aria-hidden="true"><circle class="bd" cx="100" cy="100" r="96"/><path class="bl" d="M100 8a92 92 0 0 1 0 184A${rx} 92 0 0 ${inn} 100 8Z"/><g class="bs">${spots}</g></svg>`;
}
const svg = (cls: string, box: string, s: string, fit = 'xMidYMax slice'): string => `<svg class="ico nico ${cls}" viewBox="0 0 ${box}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${s}</svg>`;
/** stars: always the same ones */
export const starArt = (): string => svg('nd-stars', '1000 420', many(46, (i) => { const x = (i * 377 + 61) % 1000, y = (i * 211 + 17) % 330, r = i % 9 === 0 ? 7 : i % 4 === 0 ? 2.1 : 1.3; return r > 5 ? S('w', glint(x, y, r), 0.9) : `<circle class="q qw" cx="${x}" cy="${y}" r="${r}" opacity="${i % 3 ? 0.55 : 0.9}"/>`; }), 'xMidYMid slice');
const puffs = (y: number, n: number, r: number, off: number): string => `M-20 200V${y}` + many(n, (i) => { const w = 1040 / n, k = r * (0.72 + ((i * 7 + off) % 5) * 0.13); return `a${(w / 2).toFixed(1)} ${k.toFixed(1)} 0 0 1 ${w.toFixed(1)} ${((i + off) % 3 - 1) * 5}`; }) + 'V200Z';
/** the cloud sea the islands hang over, in two flat tones */
export const cloudArt = (back = false): string => svg(back ? 'nd-cl back' : 'nd-cl', '1000 200', back ? `<path class="c1" d="${puffs(80, 9, 46, 2)}"/>` : `<path class="c2" d="${puffs(92, 7, 52, 1)}"/><path class="c3" d="${puffs(132, 11, 34, 3)}"/>`);
/** the rim of our own little island: the fire, the knapsack against its stone, and the slab with the quests chalked on it */
export function rimArt(): string {
  const grass = many(40, (i) => { const x = 12 + i * 25.4, y = 118 + Math.sin(i * 0.5) * 7; return `<path class="bl2" d="M${x} ${y + 10}l${4 + (i % 3)} ${-14 - (i % 4) * 3} 5 ${14 + (i % 4) * 3}Z"/>`; });
  const fire = `<g class="glow"><ellipse cx="306" cy="112" rx="150" ry="52"/><ellipse class="g2" cx="306" cy="110" rx="84" ry="32"/></g>` + A(12, P('n', 'M272 110h66v10h-66Z'), 306, 116) + A(-12, P('n', 'M272 110h66v10h-66Z'), 306, 116) + P('o', flame(306, 116, 66, 20)) + S('y', flame(307, 114, 40, 11.500)) + S('w', flame(306, 112, 20, 5.500)) + many(6, (i) => E(i % 2 ? 's' : 'd', 262 + i * 18, 124 + Math.abs(2.5 - i) * -2, 10, 6.5));
  const sack = P('s', 'M150 128c-4-34 10-58 34-60 22-2 36 22 34 60Z') + P('g', 'M196 126c-5-22 0-42 18-44s26 18 22 44Z') + P('n', 'M194 92c6-14 32-18 42-2 3 8-4 15-12 15-10 1-26 2-30-13Z') + K('M215 104v20') + P('y', 'M210 100h9v8h-9Z') + P('n', 'M200 112h12v12h-12ZM222 111h12v12h-12Z') + G('M200 92c5-6 12-9 20-8');
  const slab = P('i', 'M668 128l8-64 26-10 38 4 12 70Z') + K('M690 74l8-1M704 72l26 1M688 88l8-1M702 87l30 1M686 102l8 0M700 101l22 1') + G('M686 75l3 4 6-8M684 89l3 4 6-8') + L('M676 64l26-10 38 4');
  return svg('nd-rim', '1000 200', `<path class="bk" d="M-10 200V124C120 104 240 122 340 116S560 126 690 116s220 4 330-4V200Z"/>` + grass + slab + sack + fire);
}

/** the knapsack open on its flat stone: what is packed stands between the back of it and the front, 360 × 160 */
export const sackArt = (front: boolean): string => `<svg class="ico nico nd-sk" viewBox="0 0 360 160" aria-hidden="true" focusable="false">${front
  ? P('g', 'M92 74c20 12 156 12 176 0l12 62c-10 12-190 12-200 0Z') + S('w', 'M100 86c10 5 30 8 44 9l-4 48c-20-1-40-3-52-7Z', 0.14) + P('n', 'M88 70c20 14 164 14 184 0l3 14c-24 13-166 13-190 0Z') + K('M94 80c26 10 146 10 172 0M98 126c30 6 134 6 164 0') + P('n', 'M118 92h16v34h-16ZM226 92h16v34h-16Z') + P('y', 'M114 104h24v12h-24ZM222 104h24v12h-24Z') + S('d', 'M120 107h12v6h-12ZM228 107h12v6h-12Z', 0.8) + P('n', 'M152 104h56v28c-8 6-48 6-56 0Z') + P('n', 'M150 100h60v10c-10 8-50 8-60 0Z') + C('y', 180, 112, 4) + G('M104 92c-3 12-6 24-7 34') + K('M158 128c12 3 32 3 44 0')
  : `<ellipse class="q qo" cx="70" cy="118" rx="68" ry="40" opacity=".2"/><ellipse class="q qy" cx="54" cy="124" rx="40" ry="24" opacity=".24"/>` + P('s', 'M22 138l30-12h256l34 14-12 14H40Z') + K('M58 146h54M210 148h80M140 134h60') + P('n', 'M96 70C76 58 44 62 30 84c-8 14-4 30 6 34 14-10 30-14 52-10Z') + K('M44 104c6-16 20-24 42-24') + P('n', 'M264 70c20-12 52-8 66 14 8 14 4 30-6 34-14-10-30-14-52-10Z') + K('M316 104c-6-16-20-24-42-24') + P('d', 'M92 72c12-22 164-22 176 0-12 16-164 16-176 0Z') + S('n', 'M100 70c20-14 140-14 160 0-22-7-138-7-160 0Z')}</svg>`;
/** rim of the land, the lit side of the rock, the shaded one, and what shines in the cracks */
const ROCK: Record<StageId, [string, string, string, string]> = {
  meadow: ['#63b36c', '#9a8fd0', '#5f54a0', '#8cd4fa'], pines: ['#2f8a68', '#7d86c0', '#474f92', '#7ee6d2'], fells: ['#f4f8ff', '#9fc2ea', '#5a7cb8', '#8cd4fa'],
  dunes: ['#f6c27a', '#d99a78', '#94577a', '#ffdf6b'], cinders: ['#7a4654', '#7d4c62', '#472a46', '#ff9d3b'], attic: ['#e9dcff', '#b9aae6', '#7464b4', '#ffdf6b'],
};
/** everything of an island under its picture: the rim of turf and the root that hangs down into the sky */
export function isleArt(id: StageId): string {
  const [rim, lit, shade, glow] = ROCK[id] ?? ROCK.meadow;
  return `<svg class="nd-root" viewBox="0 0 100 78" aria-hidden="true" focusable="false"><path fill="${lit}" d="M6 31 94 31 88 43 76 48 71 59 60 61 53 76 45 65 35 62 29 50 14 44Z"/><path fill="${shade}" d="M58 31 94 31 88 43 76 48 71 59 60 61 53 76 50 58 60 46Z"/><path class="ln" d="M29 50l10-8M35 62l8-12 2 15M60 46l11 13M76 48l-9-7M14 44l9-6"/><path fill="${glow}" class="cr" d="M41 52l3-8 3 8-3 7ZM66 50l2-6 2.500 6-2.500 5ZM24 45l2-5 2 5-2 4Z"/><path class="ol" d="M6 31 94 31 88 43 76 48 71 59 60 61 53 76 45 65 35 62 29 50 14 44Z"/><path fill="${rim}" class="ol" d="M3 24 11 11 26 5 45 1.500 62 2 80 6 92 13 97.500 25 92 35 77 43 57 48.500 40 49 20 44 7 35Z"/></svg>`;
}
