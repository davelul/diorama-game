/** Minimal DOM toolkit: element builder, change-only writers, views that rebuild on language change, and a springy count-up. */
import { onLang, tr, type L } from '@/core/i18n';

export type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, unknown> & { on?: Record<string, (e: any) => void>; html?: string };

/** h('button.plate.big', { on: { click }, 'aria-label': 'x' }, child…). `html` inserts trusted markup (our own SVG). */
export function h<T extends HTMLElement = HTMLElement>(spec: string, attrs?: Attrs | null, ...kids: Child[]): T {
  const [tag, ...cls] = spec.split('.'); const el = document.createElement(tag || 'div') as unknown as T;
  if (cls.length) el.className = cls.join(' ');
  if (tag === 'button') (el as unknown as HTMLButtonElement).type = 'button';
  if (attrs) for (const k in attrs) {
    const v = attrs[k]; if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const ev in attrs.on) el.addEventListener(ev, attrs.on[ev]);
    else if (k === 'html') el.insertAdjacentHTML('beforeend', v as string);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'style' && typeof v === 'object') for (const p in v as object) el.style.setProperty(p, String((v as any)[p]));
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids); return el;
}
export function add(el: Element, kids: Child[]): void { for (const c of kids) { if (Array.isArray(c)) add(el, c); else if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c)); } }
/** Parse trusted markup into one element. */
export function el<T extends Element = HTMLElement>(html: string): T { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as unknown as T; }
/** the words in the player's language; a number and its % or ms never part at the end of a line */
export const t: typeof tr = (s, vars) => { const o = tr(s, vars); return o.includes(' %') || o.includes(' ms') ? o.replace(/(\d) (%|ms\b)/g, '$1\u00a0$2') : o; };
/** Text of an L in both languages, for places where the string is needed as data. */
export const L2 = (en: string, no: string): L => ({ en, no });

// ---- change-only writers (HUD runs every frame; the DOM must not hear about it unless something changed) ----
type Memo = HTMLElement & { __m?: Record<string, unknown> };
const memo = (e: Element): Record<string, unknown> => ((e as unknown as Memo).__m ??= {});
export function setText(e: Element, v: string | number): void { const m = memo(e); if (m.t !== v) { m.t = v; e.textContent = String(v); } }
export function setHtml(e: Element, v: string): void { const m = memo(e); if (m.h !== v) { m.h = v; e.innerHTML = v; } }
export function setClass(e: Element, c: string, on: boolean): void { const m = memo(e), k = 'c' + c; if (m[k] !== on) { m[k] = on; e.classList.toggle(c, on); } }
export function setVar(e: Element, name: string, v: string | number): void { const m = memo(e); if (m[name] !== v) { m[name] = v; (e as unknown as HTMLElement).style.setProperty(name, String(v)); } }
export function setAttr(e: Element, name: string, v: string | null): void { const m = memo(e), k = 'a' + name; if (m[k] !== v) { m[k] = v; if (v === null) e.removeAttribute(name); else e.setAttribute(name, v); } }
export function setHidden(e: Element, hidden: boolean): void { const m = memo(e); if (m.hid !== hidden) { m.hid = hidden; (e as HTMLElement).hidden = hidden; } }
/** Restart a CSS animation class. */
export function replay(e: Element, cls: string): void { e.classList.remove(cls); void (e as HTMLElement).offsetWidth; e.classList.add(cls); }
/** 0..1 quantised so tiny changes do not repaint. */
export const q = (v: number, steps = 120): number => Math.round(Math.max(0, Math.min(1, v)) * steps) / steps;

/** Something mountable. Subclasses fill `root` in `build()`, which runs again whenever the language changes. */
export abstract class View {
  readonly root: HTMLElement;
  private offLang: (() => void) | null = null;
  protected alive = false;
  constructor(cls: string, tag = 'div') { this.root = document.createElement(tag); this.root.className = cls; }
  protected abstract build(): void;
  mount(parent: Element): this {
    if (!this.alive) { this.alive = true; this.build(); this.offLang = onLang(() => this.rebuild()); }
    parent.append(this.root); this.onMount(); return this;
  }
  rebuild(): void { if (!this.alive) return; this.root.replaceChildren(); this.build(); }
  dispose(): void { if (!this.alive) return; this.alive = false; this.offLang?.(); this.offLang = null; this.onDispose(); this.root.remove(); }
  protected onMount(): void { /* optional */ }
  protected onDispose(): void { /* optional */ }
}

/** Number that chases its target quickly and then settles, so a shower of coins reads as a run of ticks. */
export class CountUp {
  private shown = NaN;
  value = 0;
  constructor(private el: HTMLElement, private fmt: (n: number) => string = (n) => String(n)) {}
  set(v: number, dt: number): void {
    if (Number.isNaN(this.shown)) this.shown = v;
    this.value = v; const d = v - this.shown;
    if (Math.abs(d) < 0.6) this.shown = v; else this.shown += d * (1 - Math.exp(-11 * dt)) + Math.sign(d) * Math.min(Math.abs(d), 8 * dt);
    setText(this.el, this.fmt(Math.round(this.shown)));
  }
  snap(): void { this.shown = NaN; }
}
export const reducedMotion = (): boolean => document.documentElement.classList.contains('v-calm');
export const mmss = (s: number): string => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const pad2 = (n: number): string => String(n).padStart(2, '0');
const roman: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const toRoman = (n: number): string => { let o = ''; for (const [v, s] of roman) while (n >= v) { o += s; n -= v; } return o; };
