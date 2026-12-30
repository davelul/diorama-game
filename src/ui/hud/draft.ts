/** The charm draft: specimen labels lowered on strings. Rarity is craft: paper, brass, enamel. Two local players get a column each. */
import type { Command, GameState } from '@/sim/types';
import { CHARMS, HEROES, RARITY_NAME, RULES, charmCount } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon } from '../icons';
import { thingIcon } from '../icons-things';
import { button, glyphHtml, uiBus } from '../widgets';

interface Player { inSlot: number; slot: number; el: HTMLElement; cards: HTMLElement[]; ids: string[]; hi: number; key: string; re: HTMLButtonElement | null; price: HTMLElement | null; picked: boolean }
export class DraftView extends View {
  private pl: Player[] = []; private timer!: HTMLElement; private mates!: HTMLElement; private off: () => void; private s: GameState | null = null; private round = -1; private shown = false; private grace = 0;
  constructor(private o: { input: InputManager; players: { inSlot: number; slot: number }[]; send(slot: number, c: Command): void }) { super('draft'); this.off = o.input.push((slot, a, down, rep) => this.handle(slot, a, down, rep)); }
  protected onDispose(): void { this.off(); this.step(false); }
  private step(on: boolean): void { for (const p of this.o.players) if (on) this.o.input.stepping.add(p.inSlot); else this.o.input.stepping.delete(p.inSlot); }
  protected build(): void {
    this.round = -1; this.timer = h('i.dtimer'); this.mates = h('div.dmates'); const many = this.o.players.length > 1;
    this.pl = this.o.players.map((p) => ({ ...p, el: h('div.dhand'), cards: [], ids: [], hi: 0, key: '', re: null, price: null, picked: false }));
    this.root.append(h('header.dhead', null, h('h2', null, t(S.draft.title)), h('p', null, t(S.draft.sub)), this.timer), h('div.dtable', { class: many ? 'many' : '' }, this.pl.map((p) => p.el)), this.mates); this.root.hidden = !this.shown;
  }
  private handle(slot: number, a: string, down: boolean, rep: boolean): boolean {
    if (!this.shown) return false; const p = this.pl.find((x) => x.inSlot === slot); if (!p) return false;
    if (a === 'pause' || a === 'cancel') return false; if (!down) return a === 'interact' || a === 'confirm'; if (p.picked) return a !== 'cancel';
    if (a === 'left' || a === 'prev') this.hi(p, p.hi - 1); else if (a === 'right' || a === 'next') this.hi(p, p.hi + 1);
    else if (this.pl.length > 1 && a === 'up') this.hi(p, p.hi - 1); else if (this.pl.length > 1 && a === 'down') this.hi(p, p.hi + 1);
    else if ((a === 'interact' || a === 'confirm') && !rep) { if (this.grace <= 0) this.pick(p, p.hi); } else if (a === 'r' && !rep) this.reroll(p);
    const m = /^slot(\d)$/.exec(a); if (m && !rep && this.grace <= 0 && p.ids[Number(m[1]) - 1]) this.pick(p, Number(m[1]) - 1);
    return true;
  }
  private hi(p: Player, i: number, quiet = false): void { const n = p.ids.length; if (!n) return; p.hi = (i + n) % n; p.cards.forEach((c, k) => setClass(c, 'hi', k === p.hi)); if (!quiet) uiBus.sound('dial'); }
  private pick(p: Player, i: number): void { const id = p.ids[i]; if (!id || p.picked) return; p.picked = true; this.hi(p, i, true); p.cards.forEach((c, k) => setClass(c, k === i ? 'taken' : 'gone', true)); uiBus.sound('tie'); this.o.send(p.slot, { t: 'charm', id }); }
  private reroll(p: Player): void { const s = this.s; if (!s?.draft || p.picked) return; const pr = s.draft.price?.[p.slot] ?? 0; if (pr < 0 || s.gold < pr) { uiBus.sound('deny'); if (p.re) replay(p.re, 'nope'); return; } this.o.send(p.slot, { t: 'reroll' }); }

  update(s: GameState, dt: number): void {
    this.s = s; const d = s.draft; const show = !!d && this.pl.some((p) => d.options[p.slot]?.length);
    if (show !== this.shown) { this.shown = show; this.step(show); setHidden(this.root, !show); if (show) { this.grace = 0.35; uiBus.sound('open'); } }
    if (!d || !show) { this.round = -1; return; } this.grace -= dt;
    if (d.round !== this.round) { this.round = d.round; for (const p of this.pl) { p.key = ''; p.picked = false; } const first = this.pl[0]; const n = d.options[first.slot]?.length ?? 3; setText(this.root.querySelector('.dhead p')!, t(n > 3 ? S.draft.sub4 : S.draft.sub)); }
    for (const p of this.pl) {
      const ids = d.options[p.slot] ?? [], k = ids.join(); if (k !== p.key) { p.key = k; p.ids = ids; this.deal(p, s); }
      const pk = d.picked[p.slot]; if (pk && !p.picked) { const i = p.ids.indexOf(pk); p.picked = true; p.cards.forEach((c, j) => setClass(c, j === i ? 'taken' : 'gone', true)); }
      const pr = d.price?.[p.slot] ?? 0; if (p.re && p.price) { setText(p.price, pr < 0 ? t(S.draft.noReroll) : pr === 0 ? t(S.draft.free) : String(pr)); setClass(p.re, 'poor', pr > s.gold); p.re.disabled = pr < 0 || p.picked; }
    }
    setVar(this.timer, '--p', q(d.t / RULES.draftTime, 300)); setClass(this.timer, 'soon', d.t < 6);
    const others = s.heroes.filter((x) => x.state !== 'gone' && !this.pl.some((p) => p.slot === x.id) && d.options[x.id]?.length); const mk = others.map((x) => `${x.id}${d.picked[x.id] ?? ''}`).join();
    if (this.mates.dataset.k !== mk) { this.mates.dataset.k = mk; this.mates.replaceChildren(...others.map((x) => { const c = d.picked[x.id] ? CHARMS[d.picked[x.id]!] : null; return h('div.dmate', { style: { '--pc': `var(--p${x.color})` } }, h('span.port.mc', { html: heroIcon(x.hero, 'sm') }), h('span', null, h('b', null, x.name || t(HEROES[x.hero].name)), h('small', null, c ? t(c.name) : `${t(S.draft.choosing)}…`)), c ? el(thingIcon(c.icon, 'sm')) : null); })); }
  }
  private deal(p: Player, s: GameState): void {
    const me = s.heroes[p.slot]; const many = this.pl.length > 1; p.hi = 0;
    p.cards = p.ids.map((id, i) => {
      const c = CHARMS[id]; const n = charmCount(me?.charms ?? [], id), key = this.o.input.number(p.inSlot, i + 1); if (!c) return h('div');
      return h('button.charm', { class: `r${c.rarity}`, tabindex: -1, 'aria-label': `${t(c.name)}. ${t(c.desc)}`, style: { '--i': i, '--sw': `${[-1.4, 0.9, -0.7, 1.3][i % 4]}deg` }, on: { pointerenter: () => { if (!p.picked) this.hi(p, i); }, click: () => { if (this.grace <= 0) this.pick(p, i); } } },
        h('i.string'), h('div.card', null, h('i.eyelet'), h('div.cwin', { html: thingIcon(c.icon) }), h('div.ctext', null, h('small.crare', null, t(RARITY_NAME[c.rarity])), h('h3', null, t(c.name)), h('p', null, t(c.desc)), h('footer', null, h('span', null, n > 0 ? t(S.draft.have, { n, max: c.max }) : c.max === 1 ? t(S.draft.unique) : t(S.draft.fresh)), c.max > 1 ? h('span.pips', null, Array.from({ length: c.max }, (_, k) => h('i', { class: k < n ? 'on' : '' }))) : null)), key ? h('span.ck.num', null, key) : null));
    });
    p.price = h('b.num'); p.re = button(t(S.draft.reroll), { icon: 'reroll', kind: 'green', size: 'small', on: () => this.reroll(p), cls: 'redraw' }); p.re.tabIndex = -1; p.re.append(h('span.cp', { html: icon('coin', 'sm') }), p.price); const kb = h('span.kb'); setHtml(kb, glyphHtml(this.o.input.glyph(p.inSlot, 'r'))); p.re.append(kb);
    p.el.replaceChildren(many ? h('div.dwho', { style: { '--pc': `var(--p${me?.color ?? 0})` } }, h('span.port.mc', { html: heroIcon(me?.hero ?? 'linnea', 'sm') }), h('b', null, me?.name || t(S.common.player, { n: p.inSlot + 1 }))) : h('span'), h('div.cards', null, p.cards), p.re); this.hi(p, 0, true);
  }
}
