/**
 * The name on the box. Our own letters, cut from straight edges like paper: the first I is a candle, and two slivers of light run
 * across the word the way they do on glass. `logo()` returns inline SVG; colours come from CSS (--lg-face, --lg-shade, --lg-line).
 */
type P = [number, number][];
const L: { x: number; o: P[]; hole?: P[] }[] = [
  { x: 0, o: [[[-34, -34], [16, -34], [52, 62], [78, -10], [116, -10], [68, 112], [34, 112]]] },   // V, taller than the rest, its arm thrown back
  { x: 122, o: [[[0, 24], [30, 18], [30, 100], [0, 100]]] },                                         // I, the candle
  { x: 164, o: [[[4, 0], [90, 0], [84, 27], [59, 27], [59, 100], [29, 100], [29, 27], [-2, 27]]] },   // T
  { x: 256, o: [[[0, 0], [58, 0], [80, 18], [80, 46], [64, 60], [92, 100], [57, 100], [36, 66], [30, 66], [30, 100], [0, 100]]], hole: [[[30, 23], [50, 23], [50, 44], [30, 44]]] },
  { x: 360, o: [[[0, 0], [30, 0], [30, 100], [0, 100]]] },
  { x: 403, o: [[[0, 0], [29, 0], [59, 50], [59, 0], [89, 0], [89, 100], [60, 100], [30, 50], [30, 100], [0, 100]]] },
  { x: 505, o: [[[0, 0], [82, 0], [75, 26], [30, 26], [30, 38], [66, 38], [60, 61], [30, 61], [30, 75], [112, 75], [96, 112], [0, 112], [0, 100]]] },   // E, with a foot
];
const path = (ps: P[], x: number): string => ps.map((p) => 'M' + p.map(([a, b]) => `${a + x} ${b}`).join('L') + 'Z').join('');
const FLAME = 'M137 11C121-2 119-16 133-39 137-24 152-20 151-3 150 5 145 9 137 11Z', CORE = 'M138 9C130 3 129-5 136-17 138-9 145-7 145 1 145 6 142 8 138 9Z';
let uid = 0;
export function logo(cls = ''): string {
  const id = `lg${++uid}`, d = L.map((l) => path(l.o, l.x) + (l.hole ? path(l.hole, l.x) : '')).join('');
  return `<svg class="logo ${cls}" viewBox="-52 -58 704 196" role="img" aria-label="Vitrine"><defs><clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="300" y1="-34" x2="293" y2="112"><stop offset=".68" stop-color="var(--lg-face, #fffdf6)"/><stop offset=".68" stop-color="var(--lg-shade, #b9c9f3)"/></linearGradient></defs>
<g transform="skewX(-8) translate(12 0)" fill-rule="evenodd"><path class="lg-back" d="${d}"/><path class="lg-back" d="${FLAME}"/><path d="${d}" fill="url(#${id}g)"/><path clip-path="url(#${id})" d="M252-60 168 160h30L282-60ZM292-60 208 160h9L301-60ZM560-60 476 160h22L582-60ZM592-60 508 160h7L599-60Z" fill="#8fd9f7"/><path d="${FLAME}" fill="#ffc93c"/><path d="${CORE}" fill="#ff5c4d"/></g></svg>`;
}
/** The same as a picture that stands on its own, for canvases. */
export const logoUrl = (w: number): string => `data:image/svg+xml,${encodeURIComponent(logo().replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${Math.round((w * 196) / 704)}" `).replace(/class="lg-back"/g, 'fill="#0c1330" stroke="#0c1330" stroke-width="20" stroke-linejoin="round"').replace(/var\(--[a-z-]+, (#[0-9a-f]+)\)/g, '$1'))}`;
