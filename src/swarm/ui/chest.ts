/** A chest opens: the lid flies, one, three or five things shoot up out of it and turn over one after another, gold rains into the corner. 2.5 seconds, and any key takes you to the end of it. */
import { View, el, h, replay, setClass, setHidden, setText, t } from '@/ui/dom';
import { uiBus } from '@/ui/widgets';
import type { ChestShow } from '../types';
import { cardText, playerName, rarityMark } from './book';
import { choiceIcon, dropIcon } from './icons';
import { N } from './strings';
import { keyCap, listen, mine, type Ctx } from './parts/ctx';

const LID = `<svg class="n-box" viewBox="0 0 120 108" aria-hidden="true"><g class="lidb"><path class="o" d="M10 52C8 20 26 6 60 6s52 14 50 46Z" fill="var(--w1)"/><path class="o" d="M18 52C17 27 32 15 60 15s43 12 42 37Z" fill="#5a2f22"/><path d="M60 15c28 0 43 12 42 37H74C76 33 72 22 60 15Z" fill="#17224f" opacity=".25"/></g><path class="in" d="M8 50h104v14H8Z"/><g class="lid"><path class="o" d="M6 56C6 26 24 16 60 16s54 10 54 40Z" fill="var(--w1)"/><path class="sh" d="M60 16c36 0 54 10 54 40H78C80 36 74 22 60 16Z"/><path class="o" d="M22 21h12v35H22ZM86 21h12v35H86Z" fill="var(--w2)"/></g><path class="o" d="M6 56h108v46H6Z" fill="var(--w1)"/><path class="sh" d="M70 56h44v46H50Z"/><path class="o" d="M22 56h12v46H22ZM86 56h12v46H86Z" fill="var(--w2)"/><path class="o" d="M50 50h20v24H50Z" fill="var(--w3)"/><circle cx="60" cy="60" r="3.500" fill="#17224f"/><path d="M60 60v7" stroke="#17224f" stroke-width="3.500" stroke-linecap="round"/></svg>`;
export class ChestStage extends View {
  private seq = -1; private t = 0; private dur = 2.5; private off: (() => void) | null = null; private shown = false; private slots: HTMLElement[] = []; private open = 0; private gold!: HTMLElement; private go!: HTMLElement; private count = 0; private ended = false; private sent = false;
  constructor(private c: Ctx) { super('n-chest'); this.root.hidden = true; }
  protected build(): void { this.seq = -1; }
  protected override onDispose(): void { this.off?.(); this.off = null; }
  get up(): boolean { return this.shown; }
  private next(): void { if (!this.ended) { this.t = this.dur; uiBus.sound('press'); return; } if (this.sent) return; this.sent = true; uiBus.sound('press'); this.c.send({ t: 'close', seq: this.seq }); }
  update(dt: number): void {
    const s = this.c.s, b = s.chest, show = !!b && s.phase === 'chest'; if (show !== this.shown) { this.shown = show; setHidden(this.root, !show); this.off?.(); this.off = null; if (show) this.off = listen(this.c, (a, d, r) => { if (a === 'pause') return false; if (d && !r && ['interact', 'confirm', 'cancel', 'dash', 'slot1'].includes(a)) this.next(); return true; }); } if (!show || !b) { this.seq = -1; return; }
    if (b.seq !== this.seq) this.fill(b); this.t += dt; const k = this.t / this.dur, n = this.slots.length; setClass(this.root, 'open', k > 0.12); while (this.open < n && k > 0.24 + (this.open / Math.max(1, n)) * 0.6) { const e = this.slots[this.open++]; setClass(e, 'on', true); uiBus.sound(this.open === n ? 'stamp' : 'dial'); }
    const g = Math.round(b.gold * Math.min(1, Math.max(0, (k - 0.2) / 0.75))); if (g !== this.count) { this.count = g; setText(this.gold, `+${g}`); } if (k >= 1 && !this.ended) { this.ended = true; setClass(this.root, 'done', true); if (n > 1) replay(this.root, 'all'); }
  }
  private fill(b: ChestShow): void {
    const x = this.c.s.heroes[b.by], n = b.prizes.length, own = b.by === this.c.slot; this.seq = b.seq; this.t = this.open = this.count = 0; this.ended = this.sent = false; this.dur = Math.max(1.4, b.dur || 2.5); this.root.className = `n-chest n${n}`; this.gold = h('b.num', null, '+0');
    this.slots = b.prizes.map((c, i) => { const T = cardText(c, own ? mine(this.c) : x); return h('li', { class: `q${c.rarity} k-${c.kind}`, style: { '--i': i, '--hue': T.tint, '--x': String(i - (n - 1) / 2) } }, h('span.n-coin', null, h('i.n-back'), h('i.n-front', { html: choiceIcon(c) })), h('small', null, el(rarityMark(c.rarity)), t(T.kind), T.pips.max && !c.fresh ? ` ${c.level}` : ''), h('b', null, t(T.name)), h('p', null, t(T.desc))); });
    this.go = h('button.btn.brass', { tabindex: -1, on: { click: () => this.next() } }, h('span', null, t(N.chest.go)), h('span', { html: keyCap(this.c, 'interact') }));
    this.root.replaceChildren(h('i.dbg'), h('i.n-shine'), h('header', null, h('h2', null, own ? t(N.chest.title) : t(N.chest.other, { name: x ? playerName(x) : '' })), h('p.latin', null, t(n >= 5 ? N.chest.five : n >= 3 ? N.chest.three : N.chest.one))), h('ul.n-prizes', null, this.slots), h('div.n-boxw', { html: LID }), h('div.n-gold', null, el(dropIcon('coin')), this.gold), this.go); uiBus.sound('open');
    this.root.onclick = (e) => { if (!(e.target as Element).closest('button')) this.next(); };
  }
}
