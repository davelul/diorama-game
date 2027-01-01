/** The pictures of the loading screen, as inline SVG: flat colour, one shade cut on the diagonal, an ink line. Drawn for 1000 × 860 (the sky), 300 × 470 (the Hearth), 100 × 80 (the dragon). Nothing is stored that can be worked out: the page waits for every byte of this. */
import { PLACES, way } from './places';
const INK = 'stroke="#0c1330" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';
const P = (d: string, fill: string, ink = true): string => `<path d="${d}" fill="${fill}" ${ink ? INK : ''}/>`;
/** always the same chance, or the sky would be another one every time */
const dice = (s: number) => (): number => (s = (s * 16807) % 2147483647) / 2147483647;
/** where the islands hang in the sky: this much of it, from there */
export const ROOM = { x: 92, y: 140, w: 816, h: 600 };

/** Heaps of cloud along a line, left to right: round heads on a flat foot that nobody sees. */
function bank(y: number, seed: number, r0: number, r1: number, fill: string, shade = ''): string {
  const d = dice(seed); let x = -1500, p = `M${x} 1400V${y}`, q = p; while (x < 2200) { const r = Math.round(r0 + (r1 - r0) * d()), up = Math.round((d() - 0.5) * r0), w = Math.round(r * 1.8); p += `a${r} ${r} 0 0 1 ${w} ${up}`; q += `a${r} ${r} 0 0 1 ${w} ${up}`; x += w; }
  return `<path d="${p}V1400Z" fill="${fill}"/>${shade ? `<path d="${q}V1400Z" fill="${shade}" transform="translate(18 ${Math.round(r0 * 0.42)})"/>` : ''}`;
}
/** seventy small stars, a few of them with arms, and the small ones that go out now and then */
function stars(n: number, seed: number, big: number): string {
  const d = dice(seed); let p = ''; for (let i = 0; i < n; i++) { const x = Math.round(-500 + 1900 * d()), y = Math.round(-180 + 800 * d() ** 1.3), r = i < big ? 7 + Math.round(6 * d()) : 2 + Math.round(2 * d()), w = i < big ? 1.6 : r / 2; p += `M${x} ${y - r}l${w} ${r - w} ${r - w} ${w}-${r - w} ${w}-${w} ${r - w}-${w}-${r - w}-${r - w}-${w} ${r - w}-${w}Z`; } return p;
}
const all = Object.values(PLACES);
/** The night above the clouds. `.d-way` are the eleven paths from one island to the next. */
export const SKY_ART = `<svg viewBox="0 0 1000 860"><defs><symbol id="d-isle" viewBox="0 0 100 88" overflow="visible"><path d="M1 40 9 36 14 37C13 31 17 27 21 29 21 24 28 22 30 27 34 26 37 31 35 35L44 34V20L42 20 47 11 52 20 50 20V33L58 34C60 28 66 24 72 27 78 23 85 28 83 33 88 32 91 36 89 38L99 41 95 47 88 50 86 58 78 57 74 68 65 65 60 78 53 73 48 88 41 74 35 78 30 64 21 66 17 54 8 52Z"/></symbol></defs>
<path d="M-520 470-300 300-60 262 130 96 330 84 520-60 760-90 1010-260H1400L1130-60 960-20 780 150 560 170 420 300 200 330 40 470-210 480-360 590Z" fill="#1f3076"/><path d="M-260 400-40 330 170 168 380 150 560 20 800-20 1060-190H1180L940-40 760 90 540 120 400 240 190 268 20 400-180 420Z" fill="#283d8c"/>
<path d="${stars(58, 77, 7)}" fill="#dfe8ff"/><path class="d-wink" d="${stars(12, 4242, 5)}" fill="#fffdf6"/>
${bank(800, 31, 60, 130, '#33499d', '#2a3f8c')}
<g fill="none" stroke="#a8e6ff" stroke-width="4" stroke-linecap="round">${all.slice(1).map((b, i) => `<path class="d-way" data-i="${i + 1}" d="${way(all[i], b, ROOM.w / 100, ROOM.h / 100, ROOM.x, ROOM.y)}"/>`).join('')}</g></svg>`;
/** … and what rolls by in front of it */
export const CLOUD_ART = `<svg viewBox="0 0 1000 860"><g class="d-drift">${bank(858, 9, 70, 150, '#6f86dd', '#5a6fc0')}</g></svg>`;
/** one side of the clouds one flies through on the way in */
export const VEIL_ART = `<svg viewBox="0 0 500 1000" preserveAspectRatio="none"><path d="M-400-100H330a84 84 0 0 1 52 150 96 96 0 0 1 20 176 110 110 0 0 1 24 206 92 92 0 0 1-22 172 104 104 0 0 1-30 190 80 80 0 0 1-70 306H-400Z" fill="#c9d8fb"/><path d="M-400-100H262a84 84 0 0 1 52 150 96 96 0 0 1 20 176 110 110 0 0 1 24 206 92 92 0 0 1-22 172 104 104 0 0 1-30 190 80 80 0 0 1-70 306H-400Z" fill="#fffdf6"/></svg>`;

/** four points, ring by ring: up, side, waist */
const star = (u: number, s: number, w: number): string => `M0-${u} ${w}-${w * 1.1} ${s} 0 ${w} ${w * 1.1} 0 ${u}-${w} ${w * 1.1}-${s} 0-${w}-${w * 1.1}Z`;
const CLAW = 'M150 372C92 366 46 318 34 246 26 196 34 142 60 92 62 152 72 196 96 232 116 262 138 282 150 292Z', FAR = 'M150 330C112 320 92 282 92 236 92 214 96 196 104 178 112 218 128 246 150 262Z';
const both = (x: string): string => `${x}<g transform="matrix(-1 0 0 1 300 0)">${x}</g>`;
/** The Hearth: a star in front of its sun, in four claws on a stone. `.d-flame` grows with the progress, `.d-pane` is the light round it. */
export const HEARTH_ART = `<svg viewBox="0 0 300 470"><g class="d-pane"><circle cx="150" cy="176" r="250" fill="#ffbe3e" opacity=".16"/><circle cx="150" cy="176" r="182" fill="#ffd76a" opacity=".22"/></g>
${both(P(FAR, '#8f9bd0'))}
<g class="d-flame"><g transform="translate(150 176)">${P('M0-188C16-142 42-132 52-112 58-130 60-140 58-156 92-122 100-84 92-52 106-60 112-70 116-84 128-34 108 34 62 68 24 92-24 92-62 68-108 34-128-34-116-84-112-70-106-60-92-52-102-90-92-128-62-162-62-142-58-126-50-112-36-130-14-150 0-188Z', '#ff9f2e')}<path d="M0-140C14-108 34-98 42-78 50-88 54-96 56-108 76-82 82-58 78-34 84-38 90-44 94-54 98-18 84 24 50 50 20 68-20 68-50 50-84 24-98-18-94-54-90-44-84-38-78-34-82-58-76-82-56-108-54-96-50-88-42-78-34-98-14-108 0-140Z" fill="#ffc93c"/><circle r="74" fill="#fff0b4"/><circle r="62" fill="#ffdb5e"/><path d="${star(118, 92, 27)}" fill="#1f86ff" ${INK}/><path d="M0-118 27-29.700 92 0 0 0ZM0 118-27 29.700-92 0 0 0Z" fill="#8fdcff"/><path d="${star(86, 64, 20)}" fill="#fff"/></g></g>
${both(`${P(CLAW, '#f1edf4')}<path d="M150 372C92 366 46 318 34 246 31 226 30 206 32 186 46 262 92 322 150 330Z" fill="#b9c0e6"/><path d="M52 236 62 262 80 284" fill="none" stroke="#31408c" stroke-width="7" stroke-linecap="round"/>`)}
${P('M112 318H188L206 366H94Z', '#e9b64e')}${P('M70 362H230L246 404H54Z', '#f1edf4')}<path d="M62 384H238L244 400H56Z" fill="#b9c0e6"/><path d="M150 330 164 346 150 362 136 346Z" fill="#8fdcff" ${INK}/>
${P('M30 404H270L286 458H14Z', '#dcdff2')}<path d="M22 432H278L284 454H16Z" fill="#9aa4d6"/><path d="M78 418V442M118 418V442M182 418V442M222 418V442" stroke="#31408c" stroke-width="6" stroke-linecap="round"/></svg>`;

/** A small dragon that would like to sit there. Only its outline, and one eye. */
export const DRAKE_ART = `<svg viewBox="0 0 100 80"><g fill="#0c1330" stroke="#0c1330" stroke-width="2" stroke-linejoin="round"><path class="d-wing" d="M48 40C50 24 44 10 30 2 33 12 30 17 24 20 30 22 30 27 26 31 33 30 37 33 37 39Z" opacity=".75"/><path d="M4 50C12 58 22 58 32 50 38 45 46 43 54 44 62 45 68 42 72 35L70 28 76 31 78 24 82 31C90 32 96 36 98 41 92 43 87 43 83 42 79 53 68 60 56 60L58 66 52 61 46 60 46 67 41 60C32 64 18 66 8 57L0 60Z"/><path class="d-wing" d="M58 46C62 28 56 12 42 2 46 14 42 20 35 24 42 26 42 32 37 37 46 36 50 40 50 46Z" stroke="#4a5fb0"/></g><circle class="d-eye" cx="85" cy="36" r="2.400" fill="#ffc93c"/></svg>`;
