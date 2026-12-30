/** The charm draft: a hand of cards. What a charm would do together with the ones you own is written on it. Alone it waits for you; with friends there is a clock. */
import type { Command, GameState } from '@/sim/types';
import { CHARMS, HEROES, KIND_NAME, RARITY_NAME, RULES, TOWERS, charmCount, charmSummary } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign, towerIcon } from '../icons';
import { heroPic } from '../pictures';
import { thingIcon } from '../icons-things';
import { button, glyphHtml, uiBus } from '../widgets';
import { charmHue, partners } from '../charm-links';

export class DraftView extends View {
  private hand!: HTMLElement; private cards: HTMLElement[] = []; private ids: string[] = []; private at = 0; private key = ''; private re: HTMLButtonElement | null = null; private price: HTMLElement | null = null; private picked = false;
  private timer!: HTMLElement; private mates!: HTMLElement; private sub!: HTMLElement; private off: () => void; private s: GameState | null = null; private round = -1; private shown = false; private grace = 0;
  constructor(private o: { input: InputManager; slot: number; send(c: Command): void; perks(): readonly string[] }) { super('draft'); this.off = o.input.push((slot, a, down, rep) => slot === 0 && this.handle(a, down, rep)); }
  protected onDispose(): void { this.off(); this.o.input.stepping.delete(0); }
  protected build(): void {
    this.round = -1; this.key = ''; this.timer = h('i.dtimer', null, h('i')); this.mates = h('div.dmates'); this.hand = h('div.cards'); this.sub = h('p.latin'); this.price = h('b.num'); this.re = button(t(S.draft.reroll), { icon: 'reroll', kind: 'green', size: 'small', on: () => this.reroll(), cls: 'redraw' }); this.re.tabIndex = -1; this.re.append(h('span.cp', { html: icon('coin', 'sm') }), this.price, h('span.kb'));
    this.root.append(h('i.dbg'), h('header.dhead', null, h('h2', null, t(S.draft.title)), this.sub, this.timer), this.hand, h('div.dfoot', null, this.re, this.mates)); this.root.hidden = !this.shown;
  }
  private handle(a: string, down: boolean, rep: boolean): boolean {
    if (!this.shown || a === 'pause' || a === 'cancel') return false; if (!down) return a === 'interact' || a === 'confirm'; if (this.picked) return true;
    if (a === 'left' || a === 'prev' || a === 'up') this.hi(this.at - 1); else if (a === 'right' || a === 'next' || a === 'down') this.hi(this.at + 1); else if ((a === 'interact' || a === 'confirm') && !rep) { if (this.grace <= 0) this.pick(this.at); } else if (a === 'r' && !rep) this.reroll();
    const m = /^slot(\d)$/.exec(a); if (m && !rep && this.grace <= 0 && this.ids[Number(m[1]) - 1]) this.pick(Number(m[1]) - 1); return true;
  }
  private hi(i: number, quiet = false): void { const n = this.ids.length; if (!n) return; this.at = (i + n) % n; this.cards.forEach((c, k) => setClass(c, 'hi', k === this.at)); if (!quiet) uiBus.sound('dial'); }
  private mark(i: number): void { this.picked = true; this.cards.forEach((c, k) => setClass(c, k === i ? 'taken' : 'gone', true)); }
  private pick(i: number): void { const id = this.ids[i]; if (!id || this.picked) return; this.hi(i, true); this.mark(i); uiBus.sound('tie'); this.o.send({ t: 'charm', id }); }
  private reroll(): void { const s = this.s; if (!s?.draft || this.picked) return; const pr = s.draft.price?.[this.o.slot] ?? 0; if (pr < 0 || s.gold < pr) { uiBus.sound('deny'); if (this.re) replay(this.re, 'nope'); return; } this.o.send({ t: 'reroll' }); }

  update(s: GameState, dt: number): void {
    this.s = s; const d = s.draft, me = this.o.slot, show = !!d && !!d.options[me]?.length; if (show !== this.shown) { this.shown = show; if (show) this.o.input.stepping.add(0); else this.o.input.stepping.delete(0); setHidden(this.root, !show); if (show) { this.grace = 0.35; uiBus.sound('open'); } }
    if (!d || !show) { this.round = -1; return; } this.grace -= dt; if (d.round !== this.round) { this.round = d.round; this.key = ''; this.picked = false; setText(this.sub, t(d.options[me].length > 3 ? S.draft.sub4 : S.draft.sub)); }
    const ids = d.options[me], k = ids.join(); if (k !== this.key) { this.key = k; this.ids = ids; this.deal(s); } const pk = d.picked[me]; if (pk && !this.picked) this.mark(this.ids.indexOf(pk));
    const pr = d.price?.[me] ?? 0; setText(this.price!, pr < 0 ? t(S.draft.noReroll) : pr === 0 ? t(S.draft.free) : String(pr)); setClass(this.re!, 'poor', pr > s.gold); setClass(this.re!, 'bare', pr <= 0); this.re!.disabled = pr < 0 || this.picked;
    const others = s.heroes.filter((x) => x.state !== 'gone' && x.id !== me && d.options[x.id]?.length), clock = d.t >= 0 && others.length > 0; setHidden(this.timer, !clock); if (clock) { setVar(this.timer, '--p', q(d.t / RULES.draftTime, 300)); setClass(this.timer, 'soon', d.t < 6); }
    const mk = others.map((x) => `${x.id}${d.picked[x.id] ?? ''}`).join(); if (this.mates.dataset.k !== mk) { this.mates.dataset.k = mk; this.mates.replaceChildren(...others.map((x) => { const c = d.picked[x.id] ? CHARMS[d.picked[x.id]!] : null; return h('div.dmate', { class: c ? 'has' : '', style: { '--pc': `var(--p${x.color})` } }, h('span.mc', { html: heroPic(x.hero) }), h('span', null, h('b', null, el(playerSign(x.id)), x.name || t(HEROES[x.hero].name)), h('small', null, c ? t(c.name) : `${t(S.draft.choosing)}…`)), c ? el(thingIcon(c.icon, 'sm')) : null); })); }
  }
  private deal(s: GameState): void {
    const x = s.heroes[this.o.slot], own = x?.charms ?? []; this.at = 0;
    this.cards = this.ids.map((id, i) => {
      const c = CHARMS[id]; if (!c) return h('div'); const n = charmCount(own, id), key = this.o.input.number(0, i + 1), pals = partners(id, own), needs = c.kind === 'partner' || c.kind === 'tower' ? c.towers ?? [] : [], bars = (c.not ?? []).filter((o) => CHARMS[o]);
      const rows = x ? charmSummary(x.hero, own, this.o.perks(), id).filter((r) => r.next && !/^0( %)?$/.test(t(r.value))).slice(0, 2) : [], foot = c.evo ? t(S.draft.oneForm) : bars.length ? t(S.draft.bars, { names: bars.map((o) => t(CHARMS[o].name)).join(', ') }) : n > 0 ? t(S.draft.have, { n, max: c.max }) : c.max === 1 ? t(c.team || c.kind === 'partner' ? S.draft.uniqueTeam : S.draft.unique) : t(S.draft.fresh);
      return h('button.charm', { class: `r${c.rarity}`, tabindex: -1, 'aria-label': `${t(c.name)}. ${t(c.desc)}`, style: { '--i': i, '--hue': `var(--c-${charmHue(c)})` }, on: { pointerenter: () => { if (!this.picked) this.hi(i, true); }, click: () => { if (this.grace <= 0) this.pick(i); } } },
        h('span.cpic', null, h('i.rays'), h('i.dots'), el(thingIcon(c.icon))), h('small.crare', null, t(RARITY_NAME[c.rarity])), h('span.cbody', null, h('small.ckind', null, t(KIND_NAME[c.kind])), h('b.cname', null, t(c.name)), h('span.cdesc', null, t(c.desc)), rows.length ? h('span.cnum', null, rows.map((r) => h('span', { class: (r.better ?? 0) < 0 ? 'worse' : '' }, h('small', null, t(r.label)), h('span.num', null, t(r.value), h('i', { html: icon('next') }), h('b', null, t(r.next!)))))) : null, needs.length ? h('span.cneed', null, needs.map((w) => { const up = s.towers.some((q) => q.type === w); return h('span', { class: up ? 'up' : '' }, el(towerIcon(w, '', 'sm')), h('small', null, `${t(TOWERS[w].name)}: ${t(up ? S.draft.stands : S.draft.lacks)}`)); })) : null, ...pals.slice(0, needs.length || rows.length > 1 ? 1 : 2).map((p) => h('span.cpal', null, el(thingIcon(CHARMS[p.with]?.icon ?? 'button', 'sm')), h('span', null, h('b', null, `${t(CHARMS[p.with].name)}: `), t(p.text)))), h('span.cfoot', null, h('span', null, foot), c.max > 1 ? h('span.pips', null, Array.from({ length: c.max }, (_, k) => h('i', { class: k < n ? 'on' : k === n ? 'nx' : '' }))) : null)), key ? h('span.key.ck', null, key) : null);
    });
    this.re!.querySelector('.kb')!.innerHTML = glyphHtml(this.o.input.glyph(0, 'r')); this.hand.replaceChildren(...this.cards); this.hand.style.setProperty('--n', String(this.cards.length)); this.hi(0, true);
  }
}
