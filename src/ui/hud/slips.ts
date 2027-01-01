/** Slips along the right edge: what has just happened, and cards to read, two at a time. */
import type { EnemyId } from '@/sim/types';
import type { L } from '@/core/i18n';
import { BOSS_TIP, ENEMIES } from '@/content';
import { View, el, h, setText, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { pestArt } from '../pests-art';

export class Slips extends View {
  private list: { el: HTMLElement; t: number; key: string }[] = []; /** cards to read: two at a time and never beside a hint, the rest wait their turn */ private held = 0; private queue: { el: HTMLElement; t: number; key: string }[] = [];
  constructor() { super('slips'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.list = []; this.queue = []; }
  /** a card to read is up */ get reading(): boolean { return this.cards > 0; }
  private get cards(): number { let n = 0; for (const x of this.list) if (x.el.classList.contains('spec')) n++; return n; }
  add(key: string, node: HTMLElement, secs = 4): void { const same = this.list.find((x) => x.key === key); if (same) { same.t = secs; return; } if (this.list.length >= 4) this.drop(this.list[0]); this.list.push({ el: node, t: secs, key }); this.root.append(node); }
  text(key: string, ico: UiIcon, s: string, secs = 3.2, kind = ''): void { const same = this.list.find((x) => x.key === key)?.el; if (same) { /* the same matter, but perhaps better or worse news by now */ setText(same.lastElementChild as HTMLElement, s); same.className = `slip ${kind}`; same.firstElementChild?.replaceWith(el(icon(ico, 'sm'))); } this.add(key, h('div.slip', { class: kind }, el(icon(ico, 'sm')), h('span', null, s)), secs); }
  private card(key: string, art: string, small: L, title: string, text: string, secs: number): void { const has = (x: { key: string }): boolean => x.key === key; if (this.list.some(has) || this.queue.some(has)) return; this.queue.push({ key, t: secs, el: h('div.slip.spec.pnl.paper', null, h('div.pin', { html: art }), h('div', null, h('small', null, t(small)), h('b', null, title), h('span', null, text))) }); }
  specimen(id: EnemyId): void { const e = ENEMIES[id]; this.card('new' + id, pestArt(id), S.hud.firstSeen, t(e.name), t(e.trait), 7); }
  /** a boss two waves from now, and what to have ready */ omen(id: EnemyId): void { const tip = BOSS_TIP[id]; if (tip) this.card('omen' + id, pestArt(id), S.hud.omen, t(ENEMIES[id].name), t(tip), 9); }
  /** the works of the diorama, the first time they matter */ mechanism(id: string, name: string, desc: string): void { this.card('mech' + id, icon('mech'), S.mech.label, name, desc, 9); }
  private drop(x: { el: HTMLElement }): void { x.el.classList.add('out'); setTimeout(() => x.el.remove(), 200); this.list = this.list.filter((y) => y !== x); }
  /** `hold`: a hint is up, so new cards wait (but not for ever) */
  update(dt: number, hold = false): void {
    for (let i = this.list.length - 1; i >= 0; i--) { const x = this.list[i]; x.t -= dt; if (x.t <= 0) this.drop(x); }
    this.held = hold && this.queue.length ? this.held + dt : 0;
    if (this.queue.length && this.cards < 2 && (!hold || this.held > 14)) { this.held = 0; const x = this.queue.shift()!; this.add(x.key, x.el, x.t); }
  }
}
