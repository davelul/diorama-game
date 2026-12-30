/**
 * Ink and print, drawn once at start and handed to CSS as masks (so any colour can be poured through them):
 * --br brush bar · --br2 a drier one · --be brushed vertical edge · --ht halftone fading downward · --sl speed lines toward the middle · --sh level speed lines.
 * Also the two-tone fills every pictogram uses (`fill: url(#cel-y)` …): one hidden SVG in the page. A few milliseconds in total.
 */
import { Rng } from '@/core/rng';

const uri = (w: number, h: number, body: string, stretch = true): string => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${stretch ? ' preserveAspectRatio="none"' : ` width="${w}" height="${h}"`}>${body}</svg>`)}")`;
const n1 = (v: number): string => String(Math.round(v * 10) / 10);

/** A flat brush drawn left to right: bristles start together, run dry and part toward the end. */
function brush(r: Rng, w: number, h: number, dry: number, o: { lead?: number; tail?: number } = {}): string {
  const N = 26, th = h / N, lead = o.lead ?? 0.035, tail = o.tail ?? 0.16; let d = ''; const bow = r.range(-0.03, 0.03) * h; let run = r.next(), run2 = r.next();
  for (let i = 0; i < N; i++) {
    run += (r.next() - run) * 0.45; run2 += (r.next() - run2) * 0.5; const e = Math.abs(i / (N - 1) - 0.5) * 2, y = i * th; const x0 = run2 * lead * w + e * e * lead * w * 0.9, x1 = w - run * tail * w - e * e * tail * w * 0.5;
    const seg = (a: number, b: number, k: number): void => { const m = (a + b) / 2, t = th * 1.35 * k, yy = y + th / 2; d += `M${n1(a)} ${n1(yy)}Q${n1(a + 6)} ${n1(yy - t)} ${n1(m)} ${n1(yy - t + bow)}Q${n1(b - 8)} ${n1(yy - t)} ${n1(b)} ${n1(yy)}Q${n1(b - 8)} ${n1(yy + t)} ${n1(m)} ${n1(yy + t + bow)}Q${n1(a + 6)} ${n1(yy + t)} ${n1(a)} ${n1(yy)}Z`; };
    const gaps = r.next() < dry; if (!gaps) { seg(x0, x1, 1); continue; }
    const g0 = x0 + (x1 - x0) * r.range(0.45, 0.82), g1 = g0 + w * r.range(0.015, 0.07); seg(x0, g0, 1); if (g1 < x1 - w * 0.03) seg(g1, x1, 0.7);
  }
  return `<path d="${d}"/>`;
}
function halftone(cell: number, rows: number): string { let s = ''; for (let i = 0; i < rows; i++) { const rad = cell * 0.62 * Math.pow(1 - i / rows, 0.75); if (rad < 0.35) continue; const y = i * cell * 0.5, off = i % 2 ? cell / 2 : 0; for (const x of off ? [off] : [0, cell]) s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rad)}"/>`; } return s; }
function burst(r: Rng, n: number, r0: number): string { let d = ''; for (let i = 0; i < n; i++) { const a = (i + r.range(-0.4, 0.4)) / n * Math.PI * 2, w = r.range(0.002, 0.014) * (r.chance(0.2) ? 2.2 : 1), rr = r0 * r.range(0.9, 1.5); const p = (ang: number, k: number): string => `${n1(500 + Math.cos(ang) * k)} ${n1(500 + Math.sin(ang) * k)}`; d += `M${p(a, rr * 500)}L${p(a - w, 760)}L${p(a + w, 760)}Z`; } return `<path d="${d}"/>`; }
function streaks(r: Rng, n: number): string { let d = ''; for (let i = 0; i < n; i++) { const y = r.range(2, 198), l = r.range(180, 760), x = r.range(-80, 900), t = r.range(0.4, 2.6); d += `M${n1(x)} ${n1(y)}L${n1(x + l * 0.8)} ${n1(y - t)}L${n1(x + l)} ${n1(y)}L${n1(x + l * 0.8)} ${n1(y + t)}Z`; } return `<path d="${d}"/>`; }
/** tips of paint hanging over an edge */
function edge(r: Rng): string { let d = 'M0 0'; let x = 0; while (x < 1000) { const w = r.range(5, 26), l = r.range(4, 54) * (r.chance(0.25) ? 1 : 0.55); d += `Q${n1(x + w * 0.1)} ${n1(l)} ${n1(x + w * 0.5)} ${n1(l)}Q${n1(x + w * 0.9)} ${n1(l)} ${n1(x + w)} ${n1(r.range(0, 6))}`; x += w; } return `<path d="${d}L1000 0Z"/>`; }

/** flat colour and its shade, split along a hard diagonal: the light always comes from the upper left */
export const CEL: Record<string, [string, string]> = {
  y: ['#ffd24d', '#f3a326'], r: ['#ff7a66', '#e2473c'], b: ['#8fd3f2', '#5aa3dc'], g: ['#93d99a', '#4fae7b'], w: ['#ffffff', '#d7def4'], p: ['#c7a8f0', '#9575d6'], n: ['#d99b66', '#b06f42'], i: ['#4a5fb0', '#2f3f86'], k: ['#ffc6b8', '#f09a8e'], s: ['#c3cde0', '#8f9dbd'],
};
/** halftone fading downward, for --ht: the page's loading screen needs it before the rest is here */
export const halftoneMask = (): string => uri(12, 96, halftone(12, 16), false);
let done = false;
export function installPatterns(): void {
  if (done) return; done = true; const r = new Rng('ink'), root = document.documentElement.style, set = (n: string, v: string): void => root.setProperty(n, v);
  set('--br', uri(1000, 100, brush(r, 1000, 100, 0.28))); set('--br2', uri(1000, 100, brush(r, 1000, 100, 0.62, { lead: 0.05, tail: 0.3 })));
  set('--be', uri(100, 1000, `<g transform="translate(0 1000) rotate(-90)"><path d="M0 0H1000V52H0Z"/><g transform="translate(-40 40) scale(1.08 1)">${edge(r)}</g></g>`)); set('--ht', halftoneMask()); set('--sl', uri(1000, 1000, burst(r, 110, 0.72))); set('--sh', uri(1000, 200, streaks(r, 34)));
  const defs = document.createElement('div'); defs.setAttribute('aria-hidden', 'true'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(CEL).map(([k, [a, b]]) => `<linearGradient id="cel-${k}" x1=".12" y1=".05" x2=".88" y2=".95"><stop offset=".6" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/></linearGradient>`).join('')}<linearGradient id="cel-sh" x1=".12" y1=".05" x2=".88" y2=".95"><stop offset=".6" stop-color="#17224f" stop-opacity="0"/><stop offset=".6" stop-color="#17224f" stop-opacity=".24"/></linearGradient></defs></svg>`;
  document.body.prepend(defs);
}
