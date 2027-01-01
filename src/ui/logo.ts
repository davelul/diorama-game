/**
 * The name: SKYHEARTH, in our own letters, cut from straight edges like paper and slanted. They float: some end in a point, the way the islands do underneath. On the crossbar of the first H burns the star in its golden flame,
 * every letter has a hem of gold below and facets of ice at its foot. `logo()` returns inline SVG (menu, loading page), `logoUrl(w)` the same as a picture of its own (posters), `mark()` only the cradle and its star (icons, seals).
 * Colours come from CSS (--lg-face, --lg-shade, --lg-gold) and have defaults. The box is 3.6 : 1, whoever places it may count on that.
 */
type P = [number, number][];
const L: { x: number; o: P; hole?: P }[] = [
  { x: 0, o: [[8, 0], [72, -8], [63, 23], [31, 27], [31, 43], [64, 58], [72, 72], [72, 112], [55, 133], [-8, 142], [1, 110], [40, 106], [40, 90], [7, 75], [0, 61], [0, 15]] },   // S
  { x: 79, o: [[0, 1], [29, -2], [29, 47], [50, -4], [83, -7], [54, 58], [98, 158], [59, 136], [36, 86], [29, 97], [29, 132], [0, 136]] },   // K, a leg thrown out under the Y
  { x: 173, o: [[-9, -6], [23, -9], [41, 43], [57, -10], [90, -13], [56, 74], [56, 126], [40, 163], [27, 127], [27, 75]] },   // Y hangs in the air like an island
  { x: 271, o: [[0, 2], [30, -6], [30, 62], [80, 60], [80, -12], [110, -20], [110, 134], [80, 130], [80, 87], [30, 89], [30, 131], [0, 136]] },   // H: a plain H before anything else (bar at the middle, open under it, air on both sides of the flame), or the name reads as SKYWEARTH
  { x: 389, o: [[0, 1], [64, -5], [57, 22], [29, 24], [29, 52], [53, 50], [47, 75], [29, 76], [29, 105], [65, 102], [55, 133], [0, 136]] },   // E
  { x: 458, o: [[30, -3], [60, -7], [90, 134], [59, 131], [54, 106], [33, 107], [28, 133], [-4, 137]], hole: [[43, 36], [50, 82], [36, 82]] },   // A
  { x: 560, o: [[0, 1], [52, -4], [75, 15], [75, 54], [60, 70], [91, 156], [56, 134], [36, 81], [29, 82], [29, 132], [0, 136]], hole: [[29, 25], [43, 24], [47, 28], [47, 49], [43, 55], [29, 56]] },   // R
  { x: 659, o: [[-13, -1], [80, -10], [72, 21], [52, 23], [52, 124], [37, 161], [24, 125], [24, 26], [-20, 30]] },   // T, the second root
  { x: 745, o: [[0, 0], [29, -4], [29, 50], [52, 49], [52, -14], [84, -40], [84, 133], [68, 158], [53, 134], [53, 76], [29, 77], [29, 131], [0, 136]] },   // H, taller than the rest
];
const line = (p: P, x = 0): string => 'M' + p.map(([a, b]) => `${a + x} ${b}`).join('L') + 'Z';
/** star of four points (up, side, waist) round x,y */
const star = (x: number, y: number, u: number, s: number, w: number): string => line([[0, -u], [w, -w * 1.15], [s, 0], [w, w * 1.15], [0, u], [-w, w * 1.15], [-s, 0], [-w, -w * 1.15]].map(([a, b]) => [Math.round((a + x) * 10) / 10, Math.round((b + y) * 10) / 10])), HX = 271 + 55, HY = 24;
/** the slender flame of the H: its foot at y = 36 stands on the crossbar, 36 wide in a gap of 50 */
const WICK = 'M0 36C-11 31-17 19-15 5-14-6-18-14-19-25-11-21-8-15-7-9-7-29 1-45 7-64 8-48 12-39 13-28 15-33 16-37 16-43 22-29 21-14 18-1 17 17 11 31 0 36Z', WICK2 = 'M0 33C-7 27-10 17-9 7-8-3-10-7-11-13-6-10-4-6-3-1-2-15 2-26 5-36 6-24 8-17 9-9 12 2 10 22 0 33Z';
/** the same fire, broad, for the sign */
const FLAME = 'M0 50C-20 38-25 18-24-2-23-22-31-34-36-50-22-42-15-34-13-26-12-50-4-66 8-86 8-66 14-56 18-44 21-52 22-58 21-66 33-50 36-34 31-16 26 4 27 32 0 50Z';
const INK = '#0c1330', BACK = `fill="${INK}" stroke="${INK}" stroke-width="20" stroke-linejoin="round"`;
/** facets along the feet of the letters: two tones of ice, one broken line across the whole word */
const ICE = 'M-40 96 22 84 58 101 104 86 150 104 196 82 236 100 290 90 336 104 392 84 430 99 478 88 530 104 574 86 618 100 664 84 708 102 760 86 810 103 900 90V190H-40Z', DEEP = 'M-40 124 30 112 70 127 128 110 176 130 232 116 300 126 352 114 410 128 470 114 540 130 600 116 650 132 720 114 800 128 900 116V190H-40Z';
/** the star itself: blue glass with a white heart, always on gold */
const spark = (x: number, y: number, u: number, s: number, w: number, ink = 4): string => `<path d="${star(x, y, u, s, w)}" fill="#1f86ff" stroke="${INK}" stroke-width="${ink}" stroke-linejoin="round" paint-order="stroke"/><path d="${star(x, y, u * 0.74, s * 0.72, w * 0.74)}" fill="#fff"/>`;
const lick = (x: number, y: number): string => `translate(${x} ${y - 7}) scale(1.14 1.2)`, fire = (x: number, y: number): string => `<g transform="${lick(x, y)}"><path d="${WICK}" fill="var(--lg-gold, #ffbf2e)"/><path d="${WICK2}" fill="#fff0b4"/></g>${spark(x, y - 5, 37, 18, 6)}`;
let uid = 0;
export function logo(cls = ''): string {
  const id = `lg${++uid}`, d = L.map((l) => line(l.o, l.x) + (l.hole ? line(l.hole, l.x) : '')).join('');
  return `<svg class="logo ${cls}" viewBox="-44 -78 916 254" role="img" aria-label="Skyhearth"><defs><clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath></defs>
<g transform="skewX(-9) translate(10 0)" fill-rule="evenodd"><path class="lg-back" d="${d}"/><path class="lg-back" transform="${lick(HX, HY)}" d="${WICK}"/><path class="lg-back" d="${star(821, -37, 27, 19, 5)}"/><path d="${d}" transform="translate(-2 7)" fill="var(--lg-gold, #ffbf2e)" stroke="var(--lg-gold, #ffbf2e)" stroke-width="2" stroke-linejoin="round"/><path d="${d}" fill="var(--lg-face, #fffdf6)"/><g clip-path="url(#${id})"><path d="${ICE}" fill="var(--lg-shade, #bcd0fb)"/><path d="${DEEP}" fill="#86a8f2"/></g>${fire(HX, HY)}<path d="${star(821, -37, 27, 19, 5)}" fill="#fff"/></g></svg>`;
}
/** the sign of the Hearth on icons, seals and buttons: the star on its golden sun, in the cradle seen from the front. 24 pixels and up */
const MOON = 'M-66 -26C-78 14-62 58 0 72 62 58 78 14 66 -26 66 6 46 38 0 44-46 38-66 6-66 -26Z';
const sign = (s: number): string => `<g transform="scale(${s})"><g ${BACK.replace('"20"', '"14"')}><path d="${MOON}"/><path transform="translate(0 -14)" d="${FLAME}"/><circle cy="-6" r="42"/></g><path transform="translate(0 -14)" d="${FLAME}" fill="#ffbf2e"/><circle cy="-6" r="42" fill="#fff0b4"/><circle cy="-6" r="35" fill="#ffc53a"/><path d="${MOON}" fill="#fffdf6"/><path d="M-69 2C-68 34-50 58 0 72 50 58 68 34 69 2 62 34 44 54 0 62-44 54-62 34-69 2Z" fill="#9db6f4"/>${spark(0, -6, 50, 38, 12, 6)}</g>`;
export function mark(cls = ''): string { return `<svg class="logomark ${cls}" viewBox="-96 -110 192 192" role="img" aria-label="Skyhearth">${sign(1)}</svg>`; }
/** The same as a picture that stands on its own, for canvases. */
export const logoUrl = (w: number): string => `data:image/svg+xml,${encodeURIComponent(logo().replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${Math.round((w * 254) / 916)}" `).replace(/class="lg-back"/g, BACK).replace(/var\(--[a-z-]+, (#[0-9a-f]+)\)/g, '$1'))}`;
