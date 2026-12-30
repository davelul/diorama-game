/** A full page of the interface. The UI shows one at a time and gives it the keyboard. */
import { View, h, type Child } from '../dom';
import { icon } from '../icons';
import { t } from '../dom';
import { S } from '../strings';
import type { UI } from '../ui';

export abstract class Screen extends View {
  scopeOff: (() => void) | null = null;
  /** true: the game keeps receiving input behind it (loading) */ passive = false;
  private last: HTMLElement | null = null; /** its data-k: a page that was built anew while covered has another element there */ private lastK = '';
  constructor(protected ui: UI, cls: string) {
    super('screen ' + cls); this.root.setAttribute('role', 'dialog'); this.root.addEventListener('focusin', (e) => { this.last = e.target as HTMLElement; this.lastK = this.last.closest<HTMLElement>('[data-k]')?.dataset.k ?? ''; });
  }
  /** return true when handled; otherwise the visible back control is pressed */
  onBack(): boolean { return false; }
  /** shown again after a sub-screen closed */ onReturn(): void { /* optional */ }
  tick(_dt: number): void { /* optional */ }
  refocus(): void { if (this.last && this.root.contains(this.last)) this.last.focus({ preventScroll: true }); else { const again = this.lastK ? this.root.querySelector<HTMLElement>(`[data-k="${CSS.escape(this.lastK)}"]:not(:disabled)`) : null; if (again) again.focus({ preventScroll: true }); else this.ui.nav.focusFirst(); } }
  close(): void { this.ui.close(this); }
  /** Rebuilding keeps the focus on the control with the same data-k. */
  protected remember<T>(f: () => T): T { const k = (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>('[data-k]')?.dataset.k; const inside = this.root.contains(document.activeElement); const r = f(); if (inside && k) this.root.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); if (inside && !this.root.contains(document.activeElement)) this.ui.nav.focusFirst(); return r; }
  override rebuild(): void { this.remember(() => super.rebuild()); }
}
/** Back, a big title on a stroke of the brush, and something to the right. */
export function headRow(title: string, onBack: () => void, right: Child = null, sub?: string): HTMLElement {
  return h('header.head', null, h('button.backb', { 'data-back': true, 'data-snd': 'close', 'data-k': 'back', 'aria-label': t(S.common.back), title: t(S.common.back), html: icon('back'), on: { click: onBack } }), h('div.ht', null, h('h1', null, title), sub ? h('p.latin', null, sub) : null), h('div.hr', null, right));
}
