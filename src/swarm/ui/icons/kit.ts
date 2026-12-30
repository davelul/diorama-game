/**
 * The pen for the pictures of Night Swarm. Same hand as src/ui/icons.ts (an ink line on a 48 × 48 grid around flat colour with one hard shade), with more colours and a light on the glass.
 * Letters for colours: y gold · o orange · r red · m rose · p lilac · v violet · i ink blue · b light blue · t teal · g green · n wood · e cream · k skin/pink · s steel · w white · d dark.
 * `K` lines and `G` lights are for large sizes only and vanish in `.sm`.
 */
export type Col = 'y' | 'o' | 'r' | 'm' | 'p' | 'v' | 'i' | 'b' | 't' | 'g' | 'n' | 'e' | 'k' | 's' | 'w' | 'd';
/** the two tones of the colours that src/ui/patterns.ts does not have */
export const MORE: Partial<Record<Col, [string, string]>> = { o: ['#ffb45a', '#ee7a2b'], m: ['#ffa6c4', '#e2658f'], v: ['#8f78e6', '#5a43b4'], t: ['#7ee6d2', '#33a69c'], e: ['#fff0c9', '#e6c98c'], d: ['#43508f', '#232d60'] };
const n = (v: number): string => String(Math.round(v * 100) / 100);
/** filled and outlined */ export const P = (c: Col, d: string, x = ''): string => `<path class="c${c}" d="${d}"${x}/>`;
export const C = (c: Col, x: number, y: number, r: number): string => `<circle class="c${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
export const E = (c: Col, x: number, y: number, rx: number, ry: number, a = 0): string => `<ellipse class="c${c}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"${a ? ` transform="rotate(${a} ${n(x)} ${n(y)})"` : ''}/>`;
/** ink line */ export const L = (d: string, w = 0): string => `<path d="${d}"${w ? ` stroke-width="${n(w)}"` : ''}/>`;
/** thin line inside a shape */ export const K = (d: string): string => `<path class="k" d="${d}"/>`;
/** solid, no outline */ export const S = (c: Col, d: string, o = 1): string => `<path class="q q${c}" d="${d}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const D = (c: Col, x: number, y: number, r: number): string => `<circle class="q q${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
/** light on glass and lacquer */ export const G = (d: string, w = 1.7): string => `<path class="gl" d="${d}" stroke-width="${w}"/>`;
/** a cord, a limb, a wire: colour with ink on both sides */ export const U = (c: Col, d: string, w = 2.4, k = 4.6): string => `<path d="${d}" stroke-width="${n(w + k)}"/><path class="u u${c}" d="${d}" stroke-width="${n(w)}"/>`;
export const A = (deg: number, s: string, x = 24, y = 24): string => `<g transform="rotate(${n(deg)} ${n(x)} ${n(y)})">${s}</g>`;
export const M = (x: number, y: number, k: number, s: string): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${s}</g>`;
export const many = (k: number, f: (i: number) => string): string => Array.from({ length: k }, (_, i) => f(i)).join('');
/** 0° is up, clockwise */ export const at = (x: number, y: number, r: number, deg: number): [number, number] => [x + Math.sin(deg * Math.PI / 180) * r, y - Math.cos(deg * Math.PI / 180) * r];
export const star = (x: number, y: number, R: number, r: number, k = 5, a = 0): string => 'M' + Array.from({ length: k * 2 }, (_, i) => at(x, y, i % 2 ? r : R, a + i * 180 / k).map(n).join(' ')).join('L') + 'Z';
/** a glint with four points and hollow sides */ export const glint = (x: number, y: number, r: number): string => `M${n(x)} ${n(y - r)}Q${n(x + r * 0.14)} ${n(y - r * 0.14)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.14)} ${n(y + r * 0.14)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.14)} ${n(y + r * 0.14)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.14)} ${n(y - r * 0.14)} ${n(x)} ${n(y - r)}Z`;
export const flame = (x: number, y: number, h: number, w: number): string => `M${n(x)} ${n(y - h)}C${n(x + w * 0.35)} ${n(y - h * 0.62)} ${n(x + w)} ${n(y - h * 0.5)} ${n(x + w)} ${n(y - w * 0.95)}A${n(w)} ${n(w)} 0 0 1 ${n(x - w)} ${n(y - w * 0.95)}C${n(x - w)} ${n(y - h * 0.5)} ${n(x - w * 0.35)} ${n(y - h * 0.62)} ${n(x)} ${n(y - h)}Z`;
export const bolt = (x: number, y: number, k = 1): string => `M${n(x + 3 * k)} ${n(y - 9 * k)}L${n(x - 6 * k)} ${n(y + 2 * k)}h${n(4.5 * k)}L${n(x - 3.5 * k)} ${n(y + 10 * k)}L${n(x + 6.5 * k)} ${n(y - 2 * k)}h${n(-4.8 * k)}Z`;
/** a button, the money of the house */ export const btn = (c: Col, x: number, y: number, r: number): string => C(c, x, y, r) + `<circle class="k" cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.7)}"/>` + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => D('d', x + a * r * 0.24, y + b * r * 0.24, Math.max(0.9, r * 0.13))).join('');
export const wrap = (s: string, cls = ''): string => `<svg class="ico nico${cls ? ' ' + cls : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${s}</svg>`;
let done = false;
/** the extra colours, once per page (as installPatterns in src/ui/patterns.ts) */
export function installInks(): void {
  if (done) return; done = true; const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(MORE).map(([k, [a, b]]) => `<linearGradient id="cel-${k}" x1=".12" y1=".05" x2=".88" y2=".95"><stop offset=".6" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`; document.body.prepend(d);
}
