/**
 * The pen for the pictures of the Night Horde. Same hand as src/ui/icons.ts (an ink line on a 48 × 48 grid around flat colour with one hard shade), with more colours and a light on the glass.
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
/** a line of colour without ink: what glows, what is cut into stone */ export const T = (c: Col, d: string, w = 1.8): string => `<path class="u u${c}" d="${d}" stroke-width="${n(w)}"/>`;
/** a coin: a hole in the middle and four notches around it */ export const coin = (c: Col, x: number, y: number, r: number): string => C(c, x, y, r) + `<circle class="k" cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.8)}"/>` + C('d', x, y, r * 0.25) + many(4, (i) => A(i * 90 + 45, K(`M${n(x)} ${n(y - r * 0.64)}v${n(r * 0.24)}`), x, y));
/** six signs of the old alphabet, about 12 high around the middle */ const RUNES = ['M0-6V6M0-6l4 4M0-2l4 4', 'M-3-6V6M3-6V6M-3-2 3 2', 'M0-6V6M-4-2 0-6 4-2', 'M-3.5-6 3.5 6M3.5-6-3.5 6', 'M-2.5-6V6M-2.5-4 3-.5-2.5 3', 'M0-6V6M-3.5-1l7-4'];
export const rune = (i: number, x: number, y: number, k: number, c: Col | '' = ''): string => M(x, y, k, c ? T(c, RUNES[i % 6], 2 / k) : L(RUNES[i % 6], 2 / k));
/** a cloud, 47 wide */ export const cloud = (x: number, y: number, k: number, c: Col = 'w'): string => M(x, y, k, P(c, 'M-13.5 13c-7 0-9-9-3-12-1-6 7-9 10-5 2-8 14-9 17-1 5-3 11 1 9 7 6 2 4 11-3 11Z'));
/** a rough stone, 24 wide */ export const rock = (x: number, y: number, k: number, c: Col = 's'): string => M(x, y, k, P(c, 'M-12 4-9-6-2-10 7-8 12 0 10 8-3 10Z') + K('M-4-5-7 2M3-3l4 5'));
/** one of them: horned, big-eyed, in a hurry; 26 wide */ export const imp = (x: number, y: number, k: number, c: Col = 'v', eye: Col = 'y'): string => M(x, y, k, P(c, 'M-9-5C-14-7-16-11-15-15c5 0 9 2 11 5ZM9-5c5-2 7-6 6-10-5 0-9 2-11 5Z') + P(c, 'M-12 8c-2-11 2-19 12-19s14 8 12 19c-5 5-19 5-24 0Z') + E(eye, -4.7, -1.5, 3, 3.6, 12) + E(eye, 4.7, -1.5, 3, 3.6, -12) + D('d', -4, -1, 1.3) + D('d', 4, -1, 1.3) + L('M-5.5 5.6c3 2 8 2 11 0', 1.6) + S('w', 'M-4.6 6.2h2.6l-.9 3ZM2 6.2h2.6l-1.7 3Z'));
/** boots as they are worn up here, toe to the right */ export const boot = (c: Col, x: number, y: number, k: number): string => M(x, y, k, P(c, 'M-10-17H3c0 8 1 13 5 15 6 2 10 4 10 10H-12c-1-8 2-15 2-25Z') + P('e', 'M-12-20H5v6h-17Z') + P('n', 'M-13 7h32v5h-32Z') + K('M-3-10c3 1 4 1 6 0M-2-4c3 1 5 1 7-1') + G('M-7-9c0 5-1 9-1 12'));
/** a wing, root at the lower right */ export const wing = (x: number, y: number, k: number, c: Col = 'w'): string => M(x, y, k, P(c, 'M0 0C-7 1-12-1-15-5c3 0 5 0 7-1-5-1-9-4-10-9 4 1 7 1 9 0-4-2-7-6-7-10C-7-21 2-15 5-6Z') + K('M-7-6c3 1 6 1 8 0M-8-15c3 2 6 4 8 5'));
/** a cloudberry */ export const berry = (x: number, y: number, r: number): string => C('o', x, y, r) + [[-0.4, -0.3], [0.25, -0.5], [0.5, 0.15], [-0.1, 0.15], [-0.5, 0.35], [0.15, 0.6]].map(([a, b]) => D('y', x + a * r, y + b * r, r * 0.2)).join('');
/** a splinter of the Hearth's crystal, standing */ export const shard = (c: Col, x: number, y: number, h: number, w: number, a = 0): string => A(a, P(c, `M${n(x)} ${n(y - h)}l${n(w)} ${n(h * 0.62)}-${n(w * 0.7)} ${n(h * 1.1)}h-${n(w * 0.6)}l-${n(w * 0.7)}-${n(h * 1.1)}Z`) + S('w', `M${n(x)} ${n(y - h * 0.82)}l-${n(w * 0.68)} ${n(h * 0.46)} ${n(w * 0.5)} ${n(h * 0.86)}Z`, 0.5), x, y);
export const wrap = (s: string, cls = ''): string => `<svg class="ico nico${cls ? ' ' + cls : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${s}</svg>`;
let done = false;
/** the extra colours, once per page (as installPatterns in src/ui/patterns.ts) */
export function installInks(): void {
  if (done) return; done = true; const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(MORE).map(([k, [a, b]]) => `<linearGradient id="cel-${k}" x1=".12" y1=".05" x2=".88" y2=".95"><stop offset=".6" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`; document.body.prepend(d);
}
