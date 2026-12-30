/** Physical controls: brass buttons, radio strips, knife switches, rails, stars, key caps. */
import type { Glyph } from '@/core/input';
import { t as tr, el, h, type Child } from './dom';
import { S } from './strings';
import { icon, type UiIcon } from './icons';

/** The app hooks its audio here; ids: hover, press, stamp, dial, open, close, deny, coin, type, tie. */
export type UiSound = 'hover' | 'press' | 'stamp' | 'dial' | 'open' | 'close' | 'deny' | 'coin' | 'type' | 'tie' | 'switch' | 'tick';
export const uiBus = { sound: (_: UiSound): void => { /* set by UI */ } };

export interface BtnOpts { icon?: UiIcon; kind?: 'brass' | 'green' | 'red' | 'ghost'; size?: 'small' | 'big'; on?: () => void; disabled?: boolean; title?: string; cls?: string; back?: boolean; auto?: boolean; snd?: UiSound }
export function button(label: string | null, o: BtnOpts = {}): HTMLButtonElement {
  const b = h<HTMLButtonElement>(`button.btn.${o.kind ?? 'green'}${o.size ? '.' + o.size : ''}${label === null ? '.icon' : ''}`, { class: o.cls, disabled: o.disabled, 'aria-label': label === null ? o.title : undefined, title: label === null ? o.title : undefined, 'data-back': o.back || undefined, 'data-auto': o.auto || undefined, 'data-snd': o.snd ?? 'press', on: { click: () => o.on?.() } }, o.icon ? el(icon(o.icon)) : null, label === null ? null : h('span', null, label));
  return b;
}
/** A button that needs a moment's pressure: destructive or costly things. */
export function holdButton(label: string, o: BtnOpts & { ms?: number }): HTMLButtonElement {
  const b = button(label, { ...o, on: undefined }); b.classList.add('holdable'); b.removeAttribute('data-snd'); let t0 = 0, raf = 0; const ms = o.ms ?? 700;
  const stop = (): void => { cancelAnimationFrame(raf); t0 = 0; b.style.setProperty('--hold', '0'); };
  const run = (): void => { const p = (performance.now() - t0) / ms; b.style.setProperty('--hold', String(Math.min(1, p))); if (p >= 1) { stop(); uiBus.sound('stamp'); o.on?.(); } else raf = requestAnimationFrame(run); };
  const start = (): void => { if (t0) return; t0 = performance.now(); raf = requestAnimationFrame(run); };
  b.addEventListener('pointerdown', start); for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(e, stop);
  b.addEventListener('v-hold', ((e: CustomEvent) => (e.detail ? start() : stop())) as EventListener);     // keyboard / pad via FocusNav
  return b;
}
export function seg<T extends string>(o: { label: string; options: { v: T; text: string; icon?: string; disabled?: boolean; title?: string }[]; value: T; on: (v: T) => void; wide?: boolean }): HTMLElement {
  const root = h('div.seg', { role: 'radiogroup', 'aria-label': o.label, class: o.wide ? 'wide' : '' });
  const pick = (v: T): void => { for (const b of root.children) b.setAttribute('aria-checked', String((b as HTMLElement).dataset.v === v)); };
  for (const x of o.options) root.append(h('button', { role: 'radio', 'data-v': x.v, 'aria-checked': String(x.v === o.value), disabled: x.disabled, title: x.title, 'data-snd': 'switch', on: { click: () => { pick(x.v); o.on(x.v); } } }, x.icon ? el(x.icon) : null, x.text));
  return root;
}
export function toggle(o: { label: string; value: boolean; on: (v: boolean) => void }): HTMLButtonElement {
  const b = h<HTMLButtonElement>('button.switch', { role: 'switch', 'aria-checked': String(o.value), 'aria-label': o.label, 'data-snd': 'switch', on: { click: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); o.on(v); } } });
  return b;
}
export function slider(o: { label: string; value: number; min?: number; max?: number; step?: number; on: (v: number) => void; fmt?: (v: number) => string }): HTMLElement {
  const min = o.min ?? 0, max = o.max ?? 1, fmt = o.fmt ?? ((v) => `${Math.round(v * 100)}`);
  const out = h('output.num', null, fmt(o.value));
  const i = h<HTMLInputElement>('input.slider', { type: 'range', min, max, step: o.step ?? 0.05, value: o.value, 'aria-label': o.label, on: { input: () => { const v = Number(i.value); i.style.setProperty('--v', `${((v - min) / (max - min)) * 100}%`); out.textContent = fmt(v); o.on(v); } } });
  i.style.setProperty('--v', `${((o.value - min) / (max - min)) * 100}%`);
  return h('div.railed', null, i, out);
}
export function starsEl(n: number, max = 3, cls = ''): HTMLElement {
  return h('span.stars', { class: cls, role: 'img', 'aria-label': tr(S.common.starsN, { n }) }, Array.from({ length: max }, (_, i) => el(icon(i < n ? 'starSolid' : 'star', i < n ? '' : 'no sm'))));
}
const PS: Record<string, string> = { cross: '<path d="M4 4l16 16M20 4 4 20"/>', circle: '<circle cx="12" cy="12" r="8.500"/>', square: '<path d="M4 4h16v16H4Z"/>', triangle: '<path d="M12 4 21 20H3Z"/>' };
export function glyphHtml(g: Glyph): string {
  if (!g.label) return g.kind === 'touch' ? '' : '';
  if (g.kind === 'pad') { const face = (g.button ?? 0) < 4; return PS[g.label] ? `<span class="key pad"><svg viewBox="0 0 24 24">${PS[g.label]}</svg></span>` : `<span class="key pad${face ? '' : ' wide'}">${g.label}</span>`; }
  return `<kbd class="key">${g.label.replace('<', '&lt;')}</kbd>`;
}
export const keyEl = (g: Glyph): HTMLElement | null => { const x = glyphHtml(g); return x ? el(x) : null; };
/** "Press {interact}" → text with real key caps in it. */
export function richText(s: string, parts: Record<string, string>): DocumentFragment {
  const f = document.createDocumentFragment(); let i = 0;
  s.replace(/\{(\w+)\}/g, (m, k: string, at: number) => { f.append(s.slice(i, at)); if (parts[k] !== undefined) { const t = document.createElement('template'); t.innerHTML = parts[k]; f.append(t.content); } else f.append(m); i = at + m.length; return m; });
  f.append(s.slice(i)); return f;
}
/** Paper label tied with string. The string is a real SVG thread, and the whole thing swings from its knot. */
export function tag(cls: string, ...kids: Child[]): HTMLElement { return h('div.tag.paper', { class: cls }, h('i.eyelet'), ...kids); }
