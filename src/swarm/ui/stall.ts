/** The magpie's stall: a few things for gold. Only whoever stands there sees it; the others are told. */
import { View, el, h, replay, setClass, setHidden, setText, t } from '@/ui/dom';
import { button, uiBus } from '@/ui/widgets';
import type { Action } from '@/core/input';
import type { ShopState } from '../types';
import { cardEl } from './cards';
import { big, playerName } from './book';
import { dropIcon, shrineIcon } from './icons';
import { N } from './strings';
import { keyCap, listen, mine, numCap, type Ctx } from './parts/ctx';

/** Somebody else is shopping, or has a chest: a line at the lower edge, so that nobody wonders why the night waits. */
export class Waiting extends View {
  private k = ''; private b!: HTMLElement; constructor(private c: Ctx) { super('n-wait'); this.root.hidden = true; } protected build(): void { this.k = ''; this.b = h('b'); this.root.append(el(shrineIcon('stall', 'sm')), this.b); }
  update(): boolean { const s = this.c.s, by = s.shop && s.shop.by !== this.c.slot && s.phase !== 'play' ? s.shop.by : -1, x = s.heroes[by], k = x ? playerName(x) : ''; if (k !== this.k) { this.k = k; setHidden(this.root, !k); if (k) setText(this.b, t(N.stall.other, { name: k })); } return !!k; }
}
export class Stall extends View {
  private seq = -1; private key = ''; private shown = false; private off: (() => void) | null = null; private cards: HTMLElement[] = []; private at = 0; private purse!: HTMLElement; private row!: HTMLElement; private grace = 0; private o: ShopState | null = null;
  constructor(private c: Ctx) { super('n-hand n-stall'); this.root.hidden = true; }
  protected build(): void { this.seq = -1; this.key = ''; this.purse = h('b.num'); this.row = h('div.n-cards'); const b = button(t(N.stall.close), { kind: 'brass', on: () => this.leave() }); b.tabIndex = -1; b.append(h('span.kb', { html: keyCap(this.c, 'cancel') })); this.root.append(h('i.dbg'), h('header.dhead', null, h('span.n-mag', { html: shrineIcon('stall') }), h('h2', null, t(N.stall.title)), h('p.latin', null, t(N.stall.sub))), this.row, h('div.dfoot', null, h('span.n-purse', null, el(dropIcon('coin')), this.purse), b)); }
  protected override onDispose(): void { this.off?.(); this.off = null; this.c.input?.stepping.delete(0); }
  get up(): boolean { return this.shown; }
  private leave(): void { uiBus.sound('close'); this.c.send({ t: 'close', seq: this.seq }); }
  private hi(i: number, quiet = false): void { this.at = i; this.cards.forEach((c, k) => setClass(c, 'hi', k === i)); if (!quiet) uiBus.sound('dial'); }
  private keys(a: Action, down: boolean, rep: boolean): boolean { const n = this.cards.length; if (a === 'pause') return false; if (!down || rep) return true; if (a === 'cancel') this.leave(); else if (!n) return true; else if (a === 'left' || a === 'prev' || a === 'up') this.hi((this.at + n - 1) % n); else if (a === 'right' || a === 'next' || a === 'down') this.hi((this.at + 1) % n); else if (a === 'interact' || a === 'confirm') this.buy(this.at); const m = /^slot(\d)$/.exec(a); if (m) this.buy(Number(m[1]) - 1); return true; }
  private buy(i: number): void { const c = this.o?.offers[i], x = mine(this.c); if (!c || !x || this.grace > 0) return; this.hi(i, true); const e = this.cards[i]; if (e.classList.contains('sold') || (c.price ?? 0) < 0) return; if ((c.price ?? 0) > x.gold) { uiBus.sound('deny'); replay(e, 'nope'); return; } uiBus.sound('coin'); this.c.send({ t: 'buy', seq: this.seq, i }); }
  update(dt: number): void {
    const p = this.c.s.shop, me = mine(this.c), show = !!p && !!me && p.by === this.c.slot; if (show !== this.shown) { this.shown = show; setHidden(this.root, !show); this.off?.(); this.off = null; if (show) { this.grace = 0.35; this.off = listen(this.c, (a, d, r) => this.keys(a, d, r)); this.c.input?.stepping.add(0); uiBus.sound('open'); } else this.c.input?.stepping.delete(0); } if (!show || !p || !me) { this.key = ''; return; }
    this.grace -= dt; this.o = p; setText(this.purse, big(me.gold)); const k = p.seq + p.offers.map((c) => c.kind + c.id + c.level).join(); if (k !== this.key) { this.key = k; this.seq = p.seq; this.cards = p.offers.map((c, i) => { const e = cardEl(c, me, { i, tag: numCap(this.c, i + 1), time: this.c.s.time, foot: h('span.n-price.num', null, el(dropIcon('coin', 'sm')), String(Math.max(0, c.price ?? 0))) }); e.dataset.sold = t(N.stall.sold); e.addEventListener('pointerenter', () => this.hi(i, true)); e.addEventListener('click', () => this.buy(i)); return e; }); this.row.replaceChildren(...this.cards); this.row.style.setProperty('--n', String(Math.max(3, this.cards.length))); this.hi(0, true); }
    p.offers.forEach((c, i) => { setClass(this.cards[i], 'poor', (c.price ?? 0) > me.gold); setClass(this.cards[i], 'sold', (c.price ?? 0) < 0); });
  }
}
