/** Focus navigation for keyboard and gamepad: moves to the nearest control in a direction, by geometry, inside the top-most screen. */
import { uiBus } from './widgets';

const SEL = 'button:not(:disabled):not([hidden]),input:not(:disabled),textarea,[tabindex="0"]';
type Dir = 'up' | 'down' | 'left' | 'right';

export class FocusNav {
  /** where focus may go; the last pushed scope wins */
  private scopes: HTMLElement[] = [];
  constructor(private ui: HTMLElement) {
    ui.addEventListener('pointerdown', () => ui.classList.remove('v-nav'), true);
    // keys belong to a field while one writes in it, all but the way out
    ui.addEventListener('keydown', (e) => {
      const f = e.target; const d = f instanceof HTMLInputElement && f.type === 'text' && /^Arrow(Up|Down)$/.test(e.key) ? (e.key === 'ArrowUp' ? 'up' : 'down') : f instanceof HTMLTextAreaElement && e.key === 'Escape' ? 'down' : null;
      if (d && !e.isComposing) { e.preventDefault(); this.move(d); }
    });
  }
  get scope(): HTMLElement | null { return this.scopes[this.scopes.length - 1] ?? null; }
  push(el: HTMLElement): () => void { this.scopes.push(el); return () => { const i = this.scopes.lastIndexOf(el); if (i >= 0) this.scopes.splice(i, 1); }; }
  private list(): HTMLElement[] {
    const s = this.scope; if (!s) return [];
    return [...s.querySelectorAll<HTMLElement>(SEL)].filter((e) => { if (e.closest('[hidden],[inert]')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  }
  private current(): HTMLElement | null { const a = document.activeElement as HTMLElement | null; return a && this.scope?.contains(a) ? a : null; }
  focusFirst(): void { const s = this.scope; if (!s) return; const a = s.querySelector<HTMLElement>('[data-auto]:not(:disabled)') ?? this.list()[0]; a?.focus({ preventScroll: true }); }
  move(d: Dir): void {
    this.ui.classList.add('v-nav'); const cur = this.current(); if (!cur) { this.focusFirst(); return; }
    // sliders take left/right themselves
    if (cur instanceof HTMLInputElement && cur.type === 'range' && (d === 'left' || d === 'right')) { const st = Number(cur.step) || 0.05; cur.value = String(Number(cur.value) + (d === 'right' ? st : -st)); cur.dispatchEvent(new Event('input', { bubbles: true })); uiBus.sound('tick'); return; }
    // sideways is spoken for, so sliders laid out in columns are walked in reading order
    if (cur instanceof HTMLInputElement && cur.type === 'range') { const l = this.list(), n = l[l.indexOf(cur) + (d === 'down' ? 1 : -1)]; if (n instanceof HTMLInputElement && n.type === 'range') { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); uiBus.sound('hover'); return; } }
    // a control may say who its neighbour is (data-right="data-k of the neighbour"); a long text or list that has the focus is read first and left at its end
    const to = cur.getAttribute('data-' + d), next = to ? this.list().find((e) => e.dataset.k === to) : null; if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', inline: 'nearest' }); uiBus.sound('hover'); return; }
    if (cur.matches('.scroll') && (d === 'up' ? cur.scrollTop > 2 : d === 'down' && cur.scrollTop + cur.clientHeight < cur.scrollHeight - 2)) { cur.scrollBy({ top: (d === 'up' ? -0.6 : 0.6) * cur.clientHeight, behavior: 'smooth' }); return; }
    const a = cur.getBoundingClientRect(); const ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, bs = Infinity;
    for (const e of this.list()) {
      if (e === cur) continue; const b = e.getBoundingClientRect(); const bx = b.left + b.width / 2, by = b.top + b.height / 2; let main: number, off: number;
      if (d === 'left' || d === 'right') { main = d === 'right' ? b.left - a.right : a.left - b.right; if ((d === 'right' ? bx - ax : ax - bx) <= 2) continue; off = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom)); const o = Math.abs(by - ay); const s = Math.max(0, main) + off * 3 + o * 0.35; if (s < bs) { bs = s; best = e; } }
      else { main = d === 'down' ? b.top - a.bottom : a.top - b.bottom; if ((d === 'down' ? by - ay : ay - by) <= 2) continue; off = Math.max(0, Math.max(a.left - b.right, b.left - a.right)); const o = Math.abs(bx - ax); const s = Math.max(0, main) * 1 + off * 2 + o * 0.25; if (s < bs) { bs = s; best = e; } }
    }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); uiBus.sound('hover'); }
  }
  private holding: HTMLElement | null = null;
  /** Confirm was let go. */
  release(): void { this.holding?.dispatchEvent(new CustomEvent('v-hold', { detail: false })); this.holding = null; }
  confirm(): void {
    this.ui.classList.add('v-nav'); const c = this.current(); if (!c) { this.focusFirst(); return; }
    if (c.classList.contains('holdable')) { this.holding = c; c.dispatchEvent(new CustomEvent('v-hold', { detail: true })); return; }
    if (c instanceof HTMLInputElement && c.type !== 'range') { c.focus(); return; }
    c.click();
  }
  /** Presses the visible back control of the current scope. */
  back(): boolean { const b = [...(this.scope?.querySelectorAll<HTMLElement>('[data-back]') ?? [])].filter((e) => !e.closest('[hidden]')).pop(); b?.click(); return !!b; }
  /** Shoulder buttons / Tab: cycles the scope's tab strip if it has one, else walks the controls in order. */
  tab(step: 1 | -1): void {
    this.ui.classList.add('v-nav'); const tabs = [...(this.scope?.querySelectorAll<HTMLElement>('[role=tab]') ?? [])];
    if (tabs.length && this.fromPad) { const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'); tabs[(i + step + tabs.length) % tabs.length].click(); return; }
    const l = this.list(); if (!l.length) return; const c = this.current(); const i = c ? l.indexOf(c) : -1; l[(i + step + l.length) % l.length].focus();
  }
  fromPad = false;
}
