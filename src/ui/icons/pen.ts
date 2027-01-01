/**
 * The pen that every pictogram is drawn with: an ink line on a 48×48 grid around flat colour (`f`) with a hard-edged shade, a few thin
 * inner lines (`k`) that disappear at small sizes, and solid marks (`s`). The line is currentColor; the colours are given per drawing
 * by a short code (`tint` beside `art`): one letter per filled shape, and after a bar one per solid mark. Letters: patterns.ts, CEL.
 * What has no code is white with ink marks. A file of icons exports `art`, and if it wants to `tint` and `grid` (the side of the view box
 * where it is not 48); src/ui/icons.ts finds it there.
 */
export const p = (d: string): string => `<path d="${d}"/>`;
export const f = (d: string): string => `<path class="f" d="${d}"/>`;
export const k = (d: string): string => `<path class="k" d="${d}"/>`;
export const s = (d: string): string => `<path class="s" d="${d}"/>`;
export const c = (x: number, y: number, r: number, cls = ''): string => `<circle${cls ? ` class="${cls}"` : ''} cx="${x}" cy="${y}" r="${r}"/>`;
/** closed shape with tone + outline */
export const b = (d: string): string => f(d) + p(d);
/** disc with tone + outline */
export const o = (x: number, y: number, r: number): string => c(x, y, r, 'f') + c(x, y, r);

const colour = (inner: string, code: string): string => { const [a, z] = code.split('|'); let i = 0, j = 0; const any = inner.includes('class="f"'); return inner.replace(/class="([fs])"/g, (_, t: string) => (t === 'f' ? `class="f c${a[Math.min(i++, a.length - 1)] ?? 'w'}"` : z ? `class="s ${z[Math.min(j++, z.length - 1)]}"` : any ? 'class="s d"' : 'class="s"')); };
/** every drawing passes through here; `code` as said above */
export const wrap = (inner: string, cls = '', code = 'w', vb = '0 0 48 48'): string => `<svg class="ico${inner.includes('class="f"') ? '' : ' ln'}${cls ? ' ' + cls : ''}" viewBox="${vb}" aria-hidden="true" focusable="false">${colour(inner, code)}</svg>`;

/** one file of icons */
export interface Sheet { art: Readonly<Record<string, string>>; tint?: Readonly<Record<string, string>>; grid?: Readonly<Record<string, number>> }
/** The drawing `key` from the first of these files that has it, or null. */
export function find(key: string, cls: string, ...sheets: readonly Sheet[]): string | null {
  for (const x of sheets) if (Object.hasOwn(x.art, key)) { const g = x.grid?.[key] ?? 48; return wrap(x.art[key], cls, x.tint?.[key], `0 0 ${g} ${g}`); }
  return null;
}
