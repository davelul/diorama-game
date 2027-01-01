/**
 * The cursor over the stage while a run is on. A cursor of the browser's own, never an element that follows the mouse: that would trail a frame behind the hand.
 * The drawings are made here, paper with ink round it like everything else, and put in once as a style sheet; the stage wears the class (ui/pointer.ts). Pages keep the cursor they have.
 */
export type Cursor = 'aim' | 'lock' | 'fire' | 'cast' | 'none' | 'hand' | 'grab' | 'off';

const INK = '#0c1330', PAPER = '#fffdf6', C = 16;
/** ink first and wider, paper on top of it */
const both = (d: string, w = 2, edge = 3): string => `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${INK}" stroke-width="${w + edge}"/><path d="${d}" stroke="${PAPER}" stroke-width="${w}"/></g>`;
const dot = (r = 1.5): string => `<circle cx="${C}" cy="${C}" r="${r + 1.5}" fill="${INK}"/><circle cx="${C}" cy="${C}" r="${r}" fill="${PAPER}"/>`;
/** four strokes round the middle, from so far to so far, turned by so many degrees */
const four = (from: number, to: number, turn = 0): string => both([0, 1, 2, 3].map((i) => { const a = ((i * 90 + turn) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), f = (v: number): string => (C + v).toFixed(2); return `M${f(s * from)} ${f(-c * from)}L${f(s * to)} ${f(-c * to)}`; }).join(''));
const ring = (r: number): string => `M${C - r} ${C}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const DRAWN: Partial<Record<Cursor, string>> = {
  /** open cross: the weapon points there */ aim: four(5, 11) + dot(),
  /** it has somebody: the strokes turn and close in */ lock: four(3.5, 9.5, 45) + dot(1),
  /** it opens while it is fired */ fire: four(7, 13) + dot(),
  /** an ability is in the hand: the ground does the talking */ cast: both(ring(7)) + dot(),
  /** and nobody is there to take it */ none: both(ring(7) + `M${C - 4.95} ${C + 4.95}L${C + 4.95} ${C - 4.95}`),
};
const art = (body: string, px: number): string => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">${body}</svg>`)}")`;
/** the plain one first: a browser that cannot choose between two sizes takes that */
const rule = (k: Cursor, body: string): string => `.cur-${k}{cursor:${art(body, 32)} ${C} ${C},crosshair;cursor:image-set(${art(body, 32)} 1x,${art(body, 64)} 2x) ${C} ${C},crosshair}`;
export const cursorSheet = (): string => Object.entries(DRAWN).map(([k, b]) => rule(k as Cursor, b)).join('\n') + '\n.cur-hand{cursor:pointer}.cur-grab{cursor:grabbing}.cur-off,.cur-off *{cursor:none!important}';

let laid = false;
/** The class of a cursor; the sheet is laid in the first time somebody asks. */
export function cursorClass(k: Cursor): string { if (!laid && typeof document !== 'undefined') { laid = true; const s = document.createElement('style'); s.textContent = cursorSheet(); document.head.append(s); } return `cur-${k}`; }
