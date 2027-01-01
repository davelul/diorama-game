/** A plate over something in the world. It stays in the picture, clear of the corner panels, and never covers the figure in your hands: over the thing itself if that is free, else over the head, under the feet or beside. */
import type { Glyph } from '@/core/input';
import { S } from '../strings';
import { t } from '../dom';
import { glyphHtml } from '../widgets';
import type { Projected } from './radial';

const MOUSE_PART: Record<string, string> = { L: 'M6 10V9a6 6 0 0 1 6-6v7Z', R: 'M12 3a6 6 0 0 1 6 6v1h-6Z', M: 'M10.300 5h3.400v5h-3.400Z' };
/** A cap as it is on the thing in the hand: a key, a button of the pad, or a mouse with the button that is meant filled in. */
export function capHtml(g: Glyph): string {
  if (g.kind !== 'mouse') return glyphHtml(g); const part = MOUSE_PART[g.label];
  return `<span class="key mouse" role="img" aria-label="${t(S.row.mouse[g.label as 'L'] ?? S.row.mouse.X)}"><svg viewBox="4.5 1.5 15 21" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="6"/>${part ? `<path class="on" d="${part}"/>` : ''}<path d="M6 10h12M12 3v7"/></svg>${part ? '' : `<b>${g.label}</b>`}</span>`;
}

/** a figure from its boots to the arrow over its head, units */ const TALL = 3.3, M = 8;
export interface PlateWorld { project(x: number, y: number, z: number): Projected; ground(x: number, z: number): number; /** the panels in the corners */ panels(): readonly DOMRect[] }
/** How high and how low a card between `a` and `b` may reach without lying over a panel in a corner. */
export function free(panels: readonly DOMRect[], a: number, b: number, H: number, gap: number): [number, number] {
  let lo = gap, hi = H - gap; for (const p of panels) if (p.right > a && p.left < b && p.bottom - p.top < H * 0.8) { if (p.top > H / 2) hi = Math.min(hi, p.top - gap); else lo = Math.max(lo, p.bottom + gap); } return [lo, hi];
}
export class Plate {
  /** middle of the lower edge and size, CSS px */ readonly at = { x: 0, y: 0, w: 0, h: 0 };
  private dx = 0; private dy = 0; private w = 0; private h = 0; private measure = 0; private fresh = true; private pick = 0; private px = 0; private py = 0;
  constructor(private el: HTMLElement, private o: PlateWorld) {}
  /** not shown: the next time it appears where it belongs, without gliding in */
  rest(): void { this.fresh = true; this.pick = 0; }
  place(x: number, y: number, hero: { x: number; z: number } | undefined, dt: number): void {
    if (this.fresh || (this.measure -= dt) <= 0) { this.measure = 0.25; this.w = this.el.offsetWidth; this.h = this.el.offsetHeight; }
    let l = 0, r = 0, t = 0, b = 0, seen = false; const hw = this.w / 2, hh = this.h;
    if (hero) { const g = this.o.ground(hero.x, hero.z), feet = this.o.project(hero.x, g, hero.z), head = this.o.project(hero.x, g + TALL, hero.z), half = (feet.y - head.y) * 0.24; seen = !feet.behind; l = feet.x - half; r = feet.x + half; t = head.y; b = feet.y; }
    let n = 0; if (seen) for (; n < 5; n++) {
      const slack = n < this.pick ? 14 : 4; /* a better place must be clearly free before it moves there */
      if (n < 3) this.fit(x, n === 0 ? y : n === 1 ? t - 6 : b + 8 + hh); else this.fit(n === 3 ? r + 8 + hw : l - 8 - hw, y);
      if (!this.hits(l - slack, t - slack, r + slack, b + slack)) break;
    }
    if (n === 5 || !seen) { n = 0; this.fit(x, y); } this.pick = n;
    const s = this.fresh ? 1 : 1 - Math.exp(-16 * dt); this.dx += (this.px - x - this.dx) * s; this.dy += (this.py - y - this.dy) * s; this.fresh = false;
    this.at.x = Math.round(x + this.dx); this.at.y = Math.round(y + this.dy); this.at.w = this.w; this.at.h = this.h; this.el.style.transform = `translate(-50%, -100%) translate(${this.at.x}px, ${this.at.y}px)`;
  }
  private hits(l: number, t: number, r: number, b: number): boolean { const hw = this.w / 2; return this.px + hw > l && this.px - hw < r && this.py > t && this.py - this.h < b; }
  /** the nearest place inside the picture and beside the panels */
  private fit(x: number, y: number): void {
    const W = innerWidth, H = innerHeight, hw = this.w / 2, hh = this.h; this.px = Math.max(hw + M, Math.min(W - hw - M, x)); this.py = Math.max(hh + M, Math.min(H - M, y));
    for (const p of this.o.panels()) if (this.hits(p.left - M, p.top - M, p.right + M, p.bottom + M)) {
      const nx = p.left > W / 2 ? p.left - hw - M : p.right + hw + M, ny = p.top > H / 2 ? p.top - M : p.bottom + hh + M;
      if (Math.abs(nx - this.px) < Math.abs(ny - this.py) && nx > hw && nx < W - hw) this.px = nx; else this.py = ny;
    }
  }
}
