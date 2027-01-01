/** The hand of cards: after a level, at a beacon, at the scales, before one goes. Alone the night waits; in company there is a clock and one sees who is still thinking. */
import { View, el, h, q, replay, setClass, setHidden, setText, setVar, t } from '@/ui/dom';
import { playerSign } from '@/ui/icons';
import { heroPic } from '@/ui/pictures';
import { button, uiBus } from '@/ui/widgets';
import type { Action } from '@/core/input';
import type { Choice, PassiveId, SwarmDraft, SwarmHero, WeaponId } from '../types';
import { MAX_PASSIVE, MAX_WEAPON, cardText, passiveName, playerName, rarityMark, relicName, tooEarly, weaponName } from './book';
import { choiceIcon, dropIcon, passiveIcon, relicIcon, sign, weaponIcon } from './icons';
import { N } from './strings';
import { pips } from './parts/bag';
import { isTouch, keyCap, listen, mine, numCap, type Ctx } from './parts/ctx';

/** One card. Used by the hand, the stall and the gallery. `foot` goes to the bottom, under the words. */
export function cardEl(c: Choice, x: SwarmHero | undefined, o: { i?: number; tag?: string; foot?: Node | null; side?: string; /** how far the night has come */ time?: number } = {}): HTMLButtonElement {
  const T = cardText(c, x), C = N.cards, P = T.pips, pals = T.pals.slice(0, c.kind === 'passive' ? 4 : 1), owned = pals.filter((p) => p.have), ready = c.kind === 'weapon' && c.level >= MAX_WEAPON && owned.length > 0;
  const lvl = c.fresh && (c.kind === 'weapon' || c.kind === 'passive') ? h('em.n-new', null, t(C.isNew)) : P.max ? h('em', null, t(C.levelTo, { n: P.now })) : null;
  /** what one owns grows by a number: that is read first */ const change = c.kind === 'passive' || (c.kind === 'weapon' && !c.fresh);
  return h<HTMLButtonElement>('button.n-card', { class: `q${c.rarity} k-${c.kind}${owned.length ? ' pal' : ''}`, tabindex: -1, 'aria-label': `${t(T.name)}. ${t(T.kind)}. ${t(T.desc)}`, style: { '--i': o.i ?? 0, '--hue': T.tint } },
    h('i.n-edge'), h('i.n-sheet'), h('span.n-pic', null, h('i.rays'), h('i.dots'), el(T.icon)), h('small.n-q', null, el(rarityMark(c.rarity)), t(C.rarity[c.rarity])),
    h('span.n-body', null, h('small.n-kind', null, h('span', null, o.side ?? t(T.kind)), lvl), h('b.n-name', null, t(T.name)), P.max ? pips2(P.have, P.now, P.max) : null, h('span.n-desc', { class: change ? 'chg' : '' }, heavy(t(T.desc))), T.note ? h('span.n-note', null, t(T.note)) : null, pals.length ? h('span.n-pals', { class: owned.length ? 'have' : '' }, h('small', null, ready ? (tooEarly(o.time ?? 1e9, x) ? t(C.readyAt, { t: tooEarly(o.time ?? 1e9, x) }) : t(C.ready)) : c.kind === 'passive' ? t(C.evolvesFor) : t(C.evolves)), h('span', null, pals.map((p) => h('i.n-pal', { class: p.have ? 'on' : '', title: `${t(p.name)} → ${t(p.into)}`, html: p.icon })), pals.length === 1 ? h('b', null, t(pals[0].name)) : owned.length === 1 ? h('b', null, t(owned[0].name)) : null)) : null, c.take ? takeEl(c, x) : null, o.foot ?? null),
    o.tag ? h('span.key.ck', null, o.tag) : null);
}
/** numbers in heavier type than the words around them */
export const heavy = (s: string): (string | HTMLElement)[] => s.split(/([+−-]?\d[\d\u00a0.,]*(?:[\u00a0 ]?(?:%|×))?)/).filter(Boolean).map((x) => (/^[+−-]?\d/.test(x) ? h('b', null, x.replace(/ (?=[%×])/, '\u00a0')) : x));
/** what the scales want for it */
function takeEl(c: Choice, x: SwarmHero | undefined): HTMLElement {
  const k = c.take!, C = N.cards, [ic, txt] = k.kind === 'health' ? [sign('heart', 'sm'), t(C.takeHealth, { n: Math.round(k.v * 100) })] : k.kind === 'gold' ? [dropIcon('coin', 'sm'), t(C.takeGold, { n: Math.round(k.v) })] : k.kind === 'weapon' ? [weaponIcon(k.id as WeaponId, !!x?.weapons.find((w) => w.id === k.id)?.evolved, 'sm'), t(k.v === 1 ? C.takeLevel : C.takeLevels, { name: t(weaponName(k.id as WeaponId)), n: k.v })] : [passiveIcon(k.id as PassiveId, 'sm'), t(k.v === 1 ? C.takeLevel : C.takeLevels, { name: t(passiveName(k.id as PassiveId)), n: k.v })];
  return h('span.n-take', null, el(ic), h('span', null, txt));
}
const pips2 = (have: number, now: number, max: number): HTMLElement => h('span.n-pips.lg', null, Array.from({ length: max }, (_, i) => h('i', { class: i < have ? 'on' : i === now - 1 ? 'nx' : '' })));

export class Hand extends View {
  private hand!: HTMLElement; private cards: HTMLElement[] = []; private list: Choice[] = []; private at = 0; private seq = -1; private key = ''; private picked = false; private banning = false; private grace = 0; private shown = false; private off: (() => void) | null = null;
  private title!: HTMLElement; private sub!: HTMLElement; private timer!: HTMLElement; private mates!: HTMLElement; private bag!: HTMLElement; private re!: HTMLButtonElement; private ban!: HTMLButtonElement; private skip!: HTMLButtonElement; private none!: HTMLElement; private mk = '';
  constructor(private c: Ctx) { super('n-hand'); this.root.hidden = true; }
  protected build(): void {
    const C = N.cards, b = (l: string, ic: string, on: () => void, cls: string): HTMLButtonElement => { const x = button(l, { kind: 'green', size: 'small', cls, on, snd: undefined }); x.tabIndex = -1; x.prepend(el(ic)); x.append(h('b.num.n-cnt'), h('span.kb')); return x; }; this.seq = -1; this.key = this.mk = '';
    this.title = h('h2'); this.sub = h('p.latin'); this.timer = h('i.dtimer', null, h('i')); this.hand = h('div.n-cards'); this.mates = h('div.dmates'); this.bag = h('div.n-carry'); this.none = h('p.n-none', { hidden: true }, t(C.none));
    this.re = b(t(C.reroll), sign('reroll', 'sm'), () => this.reroll(), 'n-re'); this.ban = b(t(C.banish), sign('banish', 'sm'), () => this.setBan(!this.banning), 'n-ban'); this.skip = b(t(C.skip), sign('skip', 'sm'), () => this.pass(), 'n-skip');
    this.root.append(h('i.dbg'), h('header.dhead', null, this.title, this.sub, this.timer), this.hand, this.none, h('div.dfoot', null, this.re, this.ban, this.skip), this.mates, this.bag);
  }
  protected override onDispose(): void { this.shut(); }
  get open(): boolean { return this.shown; }
  private shut(): void { this.off?.(); this.off = null; this.c.input?.stepping.delete(0); this.shown = false; this.seq = -1; this.key = ''; }
  private keys(a: Action, down: boolean, rep: boolean): boolean {
    if (!this.shown || a === 'pause') return false; if (a === 'cancel') { if (!this.banning) return false; if (down) this.setBan(false); return true; } if (!down) return a === 'interact' || a === 'confirm'; if (this.picked) return true; const n = this.cards.length;
    if (a === 'left' || a === 'prev' || a === 'up') this.hi((this.at + n - 1) % n); else if (a === 'right' || a === 'next' || a === 'down') this.hi((this.at + 1) % n); else if (rep) return true; else if (a === 'interact' || a === 'confirm') this.take(this.at); else if (a === 'r') this.reroll(); else if (a === 'q') this.pass(); else if (a === this.banKey) this.setBan(!this.banning); const m = /^slot(\d)$/.exec(a); if (m && this.list[Number(m[1]) - 1]) this.take(Number(m[1]) - 1); return true;
  }
  /** on a pad the cross is for choosing, so striking out sits on the trigger */ private get banKey(): Action { return this.c.input?.device(0) === 'pad' ? 'ping' : 'sell'; }
  private hi(i: number, quiet = false): void { this.at = i; this.cards.forEach((c, k) => setClass(c, 'hi', k === i)); if (!quiet) uiBus.sound('dial'); }
  private mark(i: number): void { this.picked = true; this.cards.forEach((c, k) => setClass(c, k === i ? 'taken' : 'gone', true)); this.setBan(false); this.tools(); }
  private take(i: number): void { if (this.grace > 0 || this.picked || !this.list[i]) return; this.hi(i, true); if (this.banning) { uiBus.sound('stamp'); replay(this.cards[i], 'struck'); this.c.send({ t: 'banish', seq: this.seq, i }); this.setBan(false); return; } uiBus.sound('tie'); this.mark(i); this.c.send({ t: 'pick', seq: this.seq, i }); }
  private reroll(): void { const x = mine(this.c); if (this.picked || this.grace > 0) return; if (!x || x.rerolls <= 0) { uiBus.sound('deny'); replay(this.re, 'nope'); return; } uiBus.sound('dial'); this.c.send({ t: 'reroll', seq: this.seq }); }
  private pass(): void { const x = mine(this.c); if (this.picked || this.grace > 0) return; if (!x || x.skips <= 0) { uiBus.sound('deny'); replay(this.skip, 'nope'); return; } uiBus.sound('close'); this.mark(-1); this.c.send({ t: 'skip', seq: this.seq }); }
  private setBan(on: boolean): void { const x = mine(this.c); if (on && (!x || x.banishes <= 0 || this.picked)) { uiBus.sound('deny'); replay(this.ban, 'nope'); return; } if (on === this.banning) return; this.banning = on; setClass(this.root, 'banning', on); setText(this.ban.querySelector('span')!, t(on ? N.cards.banishOff : N.cards.banish)); this.words(); if (on) uiBus.sound('switch'); }

  update(dt: number): void {
    const s = this.c.s, d = s.draft, me = mine(this.c), slot = this.c.slot, opts = d?.options[slot], show = !!d && !!me && s.phase === 'draft';
    if (show !== this.shown) { setHidden(this.root, !show); if (show) { this.shown = true; this.off = listen(this.c, (a, dn, r) => this.keys(a, dn, r)); this.c.input?.stepping.add(0); this.root.classList.toggle('is-touch', isTouch(this.c)); uiBus.sound('open'); } else { this.shut(); return; } } if (!show || !d || !me) return; this.grace -= dt;
    if (d.seq !== this.seq || this.key !== this.sig(opts)) { const fresh = d.seq !== this.seq; this.seq = d.seq; this.key = this.sig(opts); this.deal(d, me, fresh); } const pk = d.picked[slot]; if (pk !== null && pk !== undefined && !this.picked) this.mark(pk);
    this.company(d);
  }
  private sig(o: Choice[] | undefined): string { return o ? o.map((c) => c.kind + c.id + c.level).join() : ''; }
  private words(): void {
    const s = this.c.s, d = s.draft; if (!d) return; const C = N.cards, w = d.why, n = d.more; setText(this.title, this.banning ? t(C.banishing) : w === 'level' ? t(C.level, { n: s.level - n }) : t(w === 'lamp' ? C.lamp : w === 'cursed' ? C.cursed : w === 'boss' ? C.boss : w === 'scales' ? C.scales : w === 'stall' ? N.stall.title : C.start));
    setText(this.sub, w === 'level' ? (n > 1 ? `${t(C.choose)}. ${t(C.more, { n })}` : n === 1 ? `${t(C.choose)}. ${t(C.more1)}` : t(C.choose)) : t(w === 'lamp' ? C.lampSub : w === 'cursed' || w === 'boss' ? C.cursedSub : w === 'scales' ? C.scalesSub : w === 'stall' ? N.stall.sub : C.startSub));
  }
  private tools(): void {
    const x = mine(this.c)!, d = this.c.s.draft, lvl = !!d && d.why !== 'scales'; const set = (b: HTMLButtonElement, n: number, a: Action): void => { setHidden(b, n <= 0 || !lvl || !this.list.length); b.disabled = this.picked; setText(b.querySelector('.n-cnt')!, n); b.querySelector('.kb')!.innerHTML = keyCap(this.c, a); }; set(this.re, x.rerolls, 'r'); set(this.ban, x.banishes, this.banKey); set(this.skip, x.skips, 'q');
  }
  private deal(d: SwarmDraft, me: SwarmHero, fresh: boolean): void {
    this.list = d.options[this.c.slot] ?? []; this.picked = false; this.banning = false; setClass(this.root, 'banning', false); setText(this.ban.querySelector('span')!, t(N.cards.banish)); if (fresh) this.grace = 0.35; this.root.dataset.why = d.why; this.words();
    this.cards = this.list.map((c, i) => { const e = cardEl(c, me, { i, tag: numCap(this.c, i + 1), time: this.c.s.time }); e.addEventListener('pointerenter', (ev) => { if (!this.picked && ev.pointerType === 'mouse') this.hi(i, true); }); e.addEventListener('click', () => this.take(i)); return e; });
    this.hand.replaceChildren(...this.cards); setVar(this.hand, '--n', Math.max(3, this.cards.length)); setHidden(this.none, this.list.length > 0); this.hi(0, true); this.tools(); this.carry(me); this.mk = '';
  }
  /** what one carries, small, so that nobody has to remember it */
  private carry(x: SwarmHero): void {
    this.bag.replaceChildren(h('span.sr', null, t(N.cards.owned)), h('ul', null, x.weapons.map((w) => h('li', { class: w.evolved ? 'evo' : '', title: t(weaponName(w.id, w.evolved)), html: weaponIcon(w.id, w.evolved, 'sm') }, w.evolved ? h('i.n-gem') : pips(w.level, MAX_WEAPON)))), h('ul.ps', null, x.passives.map((p) => h('li', { title: t(passiveName(p.id)), html: passiveIcon(p.id, 'sm') }, pips(p.level, MAX_PASSIVE)))), x.relics.length ? h('ul.rs', null, x.relics.slice(0, 10).map((r) => h('li', { title: t(relicName(r)), html: relicIcon(r, 'sm') }))) : '');
  }
  private company(d: SwarmDraft): void {
    const s = this.c.s, others = s.heroes.filter((x) => x.state !== 'gone' && x.id !== this.c.slot && (d.options[x.id]?.length ?? 0) > 0), clock = d.t >= 0 && this.c.net; setHidden(this.timer, !clock); if (clock) { setVar(this.timer, '--p', q(d.t / 15, 240)); setClass(this.timer, 'soon', d.t < 5); }
    const k = others.map((x) => `${x.id}:${d.picked[x.id] ?? ''}`).join(); if (k === this.mk) return; this.mk = k; setHidden(this.mates, !others.length);
    this.mates.replaceChildren(...others.map((x) => { const p = d.picked[x.id], c = p !== null && p >= 0 ? d.options[x.id][p] : null; return h('div.dmate', { class: p !== null ? 'has' : '', style: { '--pc': `var(--p${x.color})` } }, h('span.mc', { html: heroPic(x.hero) }), h('span', null, h('b', null, el(playerSign(x.id)), playerName(x)), h('small', null, c ? t(cardText(c, x).name) : p === -1 ? t(N.cards.nothing) : t(N.cards.thinking))), c ? el(choiceIcon(c, 'sm')) : null); }));
  }
}
