/**
 * Lower left: the Warden with the level round the portrait, the row of four abilities and the dash, and the blessings. Also the small row for a friend.
 * What the points are for is decided in `Raise` (no DOM), and `Tile` is one ability wherever it is drawn: here, or under a thumb (touch.ts).
 */
import { ELEMENTS, HF, SLOTS, type AbilityId, type AbilitySlot, type Command, type ElementId, type GameState, type Hero, type SimEvent } from '@/sim/types';
import { HEROES, charmStacks } from '@/content';
import { abilityOf, abilityText, type AbilityDef } from '@/content/heroes';
import { CUM, LEVELS, mayRank, suggest } from '@/content/growth';
import { shapeOf } from '@/content/shapes';
import { nearElement } from '@/content/towers';
import type { L } from '@/core/i18n';
import { damp } from '@/core/math';
import type { Action, By, InputManager } from '@/core/input';
import { aimUi } from '@/view/boards';
import type { Store } from '../store';
import { View, el, h, q, replay, setAttr, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon, playerSign } from '../icons';
import { elementPic, formPic, slotPic } from '../icons/abilities';
import { heroPic } from '../pictures';
import { thingIcon } from '../icons-things';
import { uiBus } from '../widgets';
import { capHtml } from './plate';

const isSlot = (a: string): a is AbilitySlot => (SLOTS as readonly string[]).includes(a);

// ---- what a point is for ---------------------------------------------------------------------------------------
/** What the row has to know of the moment to say what may be raised. */
export interface Moment {
  h: Hero; level: number; /** the great ability and the forms wait for it, and so do hints: nobody is coming */ calm: boolean;
  /** the very first run: one thing at a time */ first: boolean; wave: number; /** the cards after the first wave have been on the table */ dealt: boolean;
  /** the ring round a site is open: its digits come first */ ring: boolean;
}
/** Whether the cards after the first wave are behind this player. Read from the state, so that it is right from the first picture, also for somebody who comes back. */
export const dealt = (s: Pick<GameState, 'wave' | 'phase' | 'draft'>, h: Pick<Hero, 'charms'>): boolean => s.wave >= 2 || (s.wave >= 1 && s.phase !== 'wave' && !s.draft && h.charms.length > 0);
/** Seconds: how long B waits for an ability, how long the two forms stand in a wave, how long a stroke is believed before the host has said so. */
export const ASK = 3, FORMS = 8, GUESS = 1;
/**
 * From a point to a rank: B and then the ability, or a press on a plate; the two forms before the third rank; points that spend themselves.
 * It only ever sends `rank`; the host decides, and what it has not answered yet is shown as if it had said yes.
 */
export class Raise {
  /** seconds left of "Which ability?" */ asking = 0;
  /** the two forms of this one are on the table */ forms: AbilitySlot | '' = ''; private left = 0; private guess: { k: AbilitySlot; r: number; f: number; t: number }[] = []; private auto = 0; private shut = -1;
  /** what to say beside the row, and to whom something has just been given */ onSay: (k: AbilitySlot | '', text: L, n?: number) => void = () => {}; onRaise: (k: AbilitySlot, form: number) => void = () => {};
  constructor(private send: (c: Extract<Command, { t: 'rank' }>) => void) {}
  /** The Warden as they will be when the host has answered. */
  me(h: Hero): Hero { if (!this.guess.length) return h; const m = { ...h } as Hero; for (const g of this.guess) if (m[`${g.k}R`] < g.r) { m.points -= g.r - m[`${g.k}R`]; m[`${g.k}R`] = g.r; if (g.f) m[`${g.k}F`] = g.f; } return m; }
  /** The ones with a plate right now, and no others. */
  plates(m: Moment): AbilitySlot[] {
    const h = this.me(m.h); if (h.points <= 0 || (m.first && !m.dealt)) return []; if (m.first && m.wave < 4) { const k = suggest(h, m.level); return k ? [k] : []; } return SLOTS.filter((k) => mayRank(h, k, m.level) === 'ok');
  }
  /** The next rank of this one is the third, which is a choice between two. */
  twofold(h: Hero, k: AbilitySlot): boolean { return this.me(h)[`${k}R`] === 2; }
  /** B (or X on the pad). Says whether it had anything to do. */
  rank(m: Moment, pad: boolean): boolean {
    if (this.forms) { this.close(); return true; } if (this.asking > 0) { this.asking = 0; return true; } const p = this.plates(m); if (!p.length) return false;
    if (p.length === 1) this.raise(m, p[0], pad); else this.asking = ASK; return true;
  }
  /** An ability is pressed. True = it was for this, and nothing is cast. */
  slot(m: Moment, k: AbilitySlot, pad: boolean): boolean {
    if (this.forms && m.calm && (k === 'b' || k === 'c')) { this.choose(k === 'b' ? 1 : 2); return true; } if (this.asking <= 0) return false;
    if (this.plates(m).includes(k)) { this.asking = 0; this.raise(m, k, pad); } else { const why = mayRank(this.me(m.h), k, m.level); this.onSay(k, why === 'full' ? S.row.full : S.row.from, needs(this.me(m.h), k)); } return true;
  }
  /** One more rank for this one; before the third the two forms open instead, and nothing is spent until one is taken. */
  raise(m: Moment, k: AbilitySlot, pad = false): void {
    const h = this.me(m.h); if (mayRank(h, k, m.level) !== 'ok') return; this.asking = 0;
    if (h[`${k}R`] === 2) { if (!m.calm && (pad || m.first)) { this.onSay(k, S.row.calm); return; } this.forms = this.forms === k ? '' : k; this.left = FORMS; return; }
    this.give(k, h[`${k}R`] + 1, 0);
  }
  /** One of the two. */
  choose(form: 1 | 2): void { const k = this.forms; if (!k) return; this.forms = ''; this.give(k, 3, form); }
  private give(k: AbilitySlot, r: number, f: number): void { this.guess.push({ k, r, f, t: GUESS }); this.send(f ? { t: 'rank', slot: k, form: f as 1 | 2 } : { t: 'rank', slot: k }); this.onRaise(k, f); }
  /** Esc, B on the pad. True = there was something to put away. */
  close(): boolean { const was = !!this.forms || this.asking > 0; this.forms = ''; this.asking = 0; return was; }
  /** Somebody has come late: everything at once, in the usual order, and always the first of two forms. */
  spend(m: Moment): void { let h = { ...this.me(m.h) } as Hero; for (let i = 0; i < 16; i++) { const k = suggest(h, m.level); if (!k) return; const r = h[`${k}R`] + 1; this.give(k, r, r === 3 ? 1 : 0); h = { ...h, [`${k}R`]: r, points: h.points - 1 } as Hero; } }
  /** Was this stroke ours, already shown and already cheered for? */
  known(k: AbilitySlot, r: number): boolean { return this.guess.some((g) => g.k === k && g.r === r); }
  /** `self`: points spend themselves (settings.autoPoints). */
  update(m: Moment, dt: number, self: boolean): void {
    this.guess = this.guess.filter((g) => (g.t -= dt) > 0 && m.h[`${g.k}R`] < g.r); this.asking = Math.max(0, this.asking - dt); const h = this.me(m.h);
    if (this.forms && (h[`${this.forms}R`] !== 2 || h.points <= 0 || (!m.calm && m.first) || (!m.calm && (this.left -= dt) <= 0))) this.forms = ''; if (this.asking > 0 && !this.plates(m).length) this.asking = 0;
    if (!self || h.points <= 0) { this.auto = 0; return; } const k = suggest(h, m.level); if (!k) return;
    if (h[`${k}R`] === 2) { /* the forms one chooses oneself: they open once in every calm */ if (m.calm && this.shut !== m.wave && !m.ring && (!m.first || m.dealt)) { this.shut = m.wave; this.forms = k; } return; }
    if ((this.auto += dt) >= 0.6) { this.auto = 0; this.give(k, h[`${k}R`] + 1, 0); }
  }
}
/** The level this one waits for. */
export const needs = (h: Hero, k: AbilitySlot): number => { for (let n = 1; n <= LEVELS; n++) if (mayRank({ ...h, points: 1 } as Hero, k, n) === 'ok') return n; return 0; };

/** One sentence in two versions that differ in their numbers: pieces, each with what stands there now and what will. */
export function grown(now: string, then: string): { s: string; up?: string }[] {
  const a = now.split(' '), b = then.split(' '); if (a.length !== b.length) return [{ s: then }]; const out: { s: string; up?: string }[] = []; let run: string[] = [];
  a.forEach((w, i) => { if (w === b[i]) { run.push(w); return; } const tail = /[.,;:]*$/.exec(w)![0]; if (run.length) out.push({ s: run.join(' ') + ' ' }); out.push({ s: w.slice(0, w.length - tail.length), up: b[i].slice(0, b[i].length - tail.length) }); run = [tail]; }); if (run.length) out.push({ s: run.join(' ') }); return out;
}
/** What an ability does at this rank, what one rank more would change in it, and when that may be. */
function bubble(ab: AbilityDef, k: AbilitySlot, who: Hero, level: number): Node[] {
  const r = who[`${k}R`], f = who[`${k}F`], form = f ? ab.forms[f - 1] : null, why = mayRank({ ...who, points: 1 } as Hero, k, level), say = (x: number): string => t(abilityText(ab, Math.max(1, x))), sec = (x: number): string => String(ab.cd[Math.max(0, x - 1)]).replace('.', t({ en: '.', no: ',' })), more = r > 0 && r < 4 && why === 'ok', parts = more ? grown(say(r), say(r + 1)) : [{ s: say(r) } as { s: string; up?: string }], rest = k === 'r' ? S.row.charge : S.row.rest, cd = more ? grown(t(rest, { n: sec(r) }), t(rest, { n: sec(r + 1) })) : [{ s: t(rest, { n: sec(r) }) } as { s: string; up?: string }];
  const line = (p: { s: string; up?: string }[]): Node[] => p.flatMap((x): Node[] => (x.up === undefined ? [document.createTextNode(x.s)] : [h('s.was', null, x.s), h('b.will', null, x.up)]));
  return [h('div.abh', null, h('small', null, r ? t(S.row.step, { n: r }) : t(S.row.none)), h('h3', null, t(ab.name))), h('p', null, line(parts)), form ? h('p.abf', null, el(icon(formPic(form.id), 'sm')), h('span', null, h('b', null, t(form.name) + '. '), t(form.desc))) : null, h('p.abc', null, line(cd)),
    why === 'full' ? h('p.abn', null, t(S.row.full)) : why === 'level' ? h('p.abn.far', null, t(S.row.from, { n: needs(who, k) })) : r === 2 ? h('p.abn', null, `${t(S.row.nextForm)}: ${ab.forms.map((x) => t(x.name)).join(' · ')}`) : null].filter((x): x is HTMLElement => !!x);
}

// ---- one tile --------------------------------------------------------------------------------------------------
/** A tile that fills up while it recovers. */
export class AbilityDial {
  readonly root: HTMLButtonElement; protected sec: HTMLElement; protected kb: HTMLElement; private was = true;
  /** fire: down or up; real = false: the finger was taken away by the system */
  constructor(readonly action: Action, ico: string, label: string, cls: string, fire: (down: boolean, real: boolean, e?: PointerEvent) => void) {
    this.sec = h('b.num.sec'); this.kb = h('span.kb'); const up = (real: boolean) => (e: PointerEvent): void => { if (!this.root.classList.contains('down')) return; this.root.classList.remove('down'); fire(false, real, e); };
    this.root = h<HTMLButtonElement>('button.tile', { class: cls, 'aria-label': label, title: label, tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.root.setPointerCapture(e.pointerId); this.root.classList.add('down'); fire(true, true, e); }, pointerup: up(true), pointercancel: up(false), lostpointercapture: up(false), contextmenu: (e: Event) => e.preventDefault() } }, h('i.face', null, h('i.fillup')), el(ico), this.sec, this.kb);
  }
  icon(html: string, label: string, title = label): void { this.root.querySelector('.ico')!.replaceWith(el(html)); this.root.title = title; this.root.setAttribute('aria-label', label); }
  /** left 0..1 share still to go; secs for the numeral (0 hides it) */
  update(left: number, secs: number, usable: boolean): void {
    setVar(this.root, '--p', q(1 - left, 100)); const ready = left <= 0.001; if (ready && !this.was) replay(this.root, 'rang'); this.was = ready;
    setClass(this.root, 'cool', !ready); setClass(this.root, 'dead', !usable); setText(this.sec, secs > 0 && !ready ? Math.ceil(secs) : '');
  }
  key(g: string): void { setHtml(this.kb, g); }
}
/** a dash and a tile with more than one in store: the share and the seconds until the next one, and whether one may go now */
export const dashPart = (h: Pick<Hero, 'dashCd' | 'dashCdMax' | 'dashN'>): { left: number; secs: number; n: number } => { const n = Math.max(0, Math.round(h.dashN)), max = h.dashCdMax || 1, wait = h.dashCd > max ? h.dashCd - max : h.dashCd; return { left: n > 0 && h.dashCd <= 0 ? 0 : Math.min(1, Math.max(0, wait / max)), secs: n > 0 ? 0 : wait, n }; };
/** What the dial of an ability shows: the share still to go, the number in the middle, and whether it may be used. */
export function slotPart(h: Hero, k: AbilitySlot, most: number): { left: number; text: string; on: boolean } {
  if (h[`${k}R`] <= 0) return { left: 0, text: '', on: false }; if (k === 'r') { const c = h.rCharge; return { left: c >= 1 ? 0 : 1 - c, text: c > 0.9 && c < 1 ? `${Math.floor(c * 100)} %` : '', on: c >= 1 }; }
  const n = h[`${k}N`], cd = h[`${k}Cd`], on = most > 1 ? n > 0 : cd <= 0; return { left: cd > 0 && h[`${k}CdMax`] > 0 ? Math.min(1, cd / h[`${k}CdMax`]) : 0, text: on || cd <= 0.95 ? '' : String(Math.ceil(cd)), on };
}
/** The order in which the tiles of a Warden stand, left to right: as their keys lie. */
export class Tile extends AbilityDial {
  /** the tile with its plate and its words */ readonly box: HTMLElement; readonly plus: HTMLButtonElement; private say: HTMLElement; private ranks: HTMLElement[]; private gems: HTMLElement; private form: HTMLElement; private elm: HTMLElement; private turn: HTMLElement; private id = ''; private most = 1; private had = 0; private sayT = 0; private back: HTMLElement;
  constructor(readonly slot: AbilitySlot, cls: string, fire: (down: boolean, real: boolean, e?: PointerEvent) => void, raise: () => void) {
    super(slot, icon('steady'), slot.toUpperCase(), cls, fire); this.root.removeAttribute('title'); this.ranks = [0, 1, 2, 3].map(() => h('i')); this.gems = h('span.gems'); this.form = h('span.fpin'); this.elm = h('span.elm'); this.turn = h('span.turn', { html: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" pathLength="100"/></svg>' + icon('again') }); this.back = h('i.cross'); this.say = h('span.tsay', { role: 'status' });
    this.root.append(h('span.ranks', null, this.ranks), this.gems, this.form, this.elm, this.turn, this.back); this.plus = h<HTMLButtonElement>('button.plus', { tabindex: -1, 'data-k': `up-${slot}`, 'data-snd': 'none', on: { pointerdown: (e: Event) => { e.preventDefault(); e.stopPropagation(); raise(); } } }, h('i'), h('i')); this.plus.hidden = true;
    this.box = h('div.aslot', { class: `k-${slot}`, 'data-k': `ab-${slot}` }, this.root, this.plus, this.say);
  }
  /** who it is, when that has changed */
  private dress(h: Hero, ab: AbilityDef): void { if (ab.id === this.id) return; this.id = ab.id; this.most = 1; this.had = -1; this.icon(icon(slotPic(h.hero, this.slot)), t(ab.name), ''); this.root.removeAttribute('title'); }
  set(s: GameState, h: Hero, here: boolean, o: { plate: boolean; twofold: boolean; swell: boolean; asking: boolean; wait?: boolean; held?: boolean }, dt: number): void {
    const k = this.slot, ab = abilityOf(h.hero, k), r = h[`${k}R`], f = h[`${k}F`], F = f ? ab.forms[f - 1] : null, n = k === 'r' ? Math.floor(h.rCharge + 1e-6) : h[`${k}N`]; this.dress(h, ab); this.most = Math.max(this.most, n);
    const p = slotPart(h, k, this.most); this.update(p.left, 0, here && r > 0); setText(this.sec, p.text); setClass(this.root, 'pct', p.text.length > 2); setClass(this.root, 'cool', r > 0 && !p.on); setClass(this.root, 'charged', k === 'r' && r > 0 && h.rCharge >= 1); setClass(this.root, 'wait', !!o.wait); setClass(this.root, 'held', !!o.held);
    this.ranks.forEach((x, i) => setClass(x, 'on', i < r)); if (this.had >= 0 && r > this.had) this.cheer(r); this.had = r; setHtml(this.gems, this.most > 1 ? Array.from({ length: Math.min(3, this.most) }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('') : ''); setHtml(this.form, F && r >= 3 ? icon(formPic(F.id), 'sm') : '');
    const e: ElementId | '' = (() => { const x = F?.element ?? ab.element; return x === 'near' ? ELEMENTS[nearElement(s, h.x, h.z)] ?? '' : x; })(); setHtml(this.elm, e && r > 0 ? icon(elementPic(e), 'sm') : ''); const again = h.again === SLOTS.indexOf(k) + 1 && h.againT > 0; setClass(this.root, 'twice', again); if (again) { if (!this.span) this.span = h.againT; setVar(this.turn, '--t', q(h.againT / this.span, 60)); } else this.span = 0;
    setHidden(this.plus, !o.plate); setClass(this.plus, 'two', o.twofold); setClass(this.box, 'asked', o.asking && o.plate); setClass(this.box, 'unasked', o.asking && !o.plate); if (o.plate) setAttr(this.plus, 'aria-label', t(o.twofold ? S.row.form : S.row.raise, { name: t(ab.name) })); if (o.swell) replay(this.plus, 'swell'); if (this.sayT > 0 && (this.sayT -= dt) <= 0) setClass(this.say, 'on', false);
  } private span = 0;
  /** too soon, or nobody there; with a reason in words, for a moment */ nope(text = ''): void { replay(this.root, 'nope'); if (text) this.tell(text, 0.9); }
  tell(text: string, secs = 1.4): void { setText(this.say, text); setClass(this.say, 'on', true); this.sayT = secs; }
  /** one rank more: the tile is struck like a coin */ cheer(r: number): void { this.ranks.forEach((x, i) => { if (i === r - 1) replay(x, 'new'); }); replay(this.box, 'raised'); const b = h('span.burst', { 'aria-hidden': true }, Array.from({ length: 8 }, (_, i) => h('i', { style: { '--i': i } }))); this.box.append(b); setTimeout(() => b.remove(), 800); }
  cross(on: boolean): void { setClass(this.root, 'back', on); }
}

// ---- the row ---------------------------------------------------------------------------------------------------
export interface ClusterOptions { input: InputManager; slot: number; store: Store; send(c: Command): void; /** the ring round a site is open */ ring(): boolean; /** the tiles under a thumb, when there are any */ thumb?(): { tiles: readonly Tile[] } | null }
export class HeroCluster extends View {
  private face!: HTMLElement; private pic!: HTMLElement; private ring!: SVGPathElement; private lvl!: HTMLElement; private pts!: HTMLElement; private badge!: HTMLElement; private dash!: AbilityDial; private store2!: HTMLElement; private tiles!: Tile[]; private charms!: HTMLElement; private crow!: HTMLElement; private line!: HTMLElement; private lineT = 0; private said!: HTMLElement; private plates!: HTMLElement; private tip!: HTMLElement; private late!: HTMLElement; private undo!: HTMLButtonElement;
  private hero = ''; private many = false; private ck = ''; private xp = -1; private level = 0; private news: { big: string; small: string; secs: number; cls: string }[] = []; private newsT = 0; private boons = 0; private s: GameState | null = null; private calm = true; private swell = ''; private open = ''; private tipFor: AbilitySlot | '' = ''; private tipT = 0; private tipSig = ''; private born = 0; private took = -1; private last: AbilitySlot = 'a';
  readonly raise: Raise;
  constructor(private o: ClusterOptions) {
    super('cluster'); this.raise = new Raise((c) => o.send(c)); this.raise.onSay = (k, text, n) => { this.tile(k || 'a').tell(t(text, { n: n ?? 0 })); uiBus.sound('deny'); };
    this.raise.onRaise = (k, f) => { uiBus.sound('stamp'); if (!f || !this.s) return; const F = abilityOf(this.s.heroes[this.o.slot].hero, k).forms[f - 1]; this.news.push({ big: t(F.name), small: t(abilityOf(this.s.heroes[this.o.slot].hero, k).name), secs: 1.7, cls: 'is-form' }); };
  }
  protected build(): void {
    this.hero = ''; this.ck = ''; this.open = ''; this.tipSig = ''; this.news = []; this.newsT = 0; 
    this.pic = h('div.hpic'); this.lvl = h('b.num.hlvl', null, h('span')); this.pts = h('b.num.hpts'); this.badge = h('span.hauto', { html: icon('autohit'), title: t(S.row.auto), 'aria-label': t(S.row.auto) }); const svg = el('<svg class="lring" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 97H3V3H97V97H50"/><path class="g" pathLength="100" d="M50 97H3V3H97V97H50"/></svg>'); this.ring = svg.querySelector('.g')!;
    this.face = h('div.hface', { role: 'img' }, h('i.hrays'), this.pic, svg, this.badge, this.pts, this.lvl); this.tiles = SLOTS.map((k) => new Tile(k, `a${k}`, (d) => { if (d) this.offer(k); }, () => this.offer(k)));
    this.dash = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 'ad', (d, real) => this.o.input.virtual(0, 'dash', d, real)); this.store2 = h('span.gems'); this.dash.root.append(this.store2); this.dash.root.removeAttribute('title'); this.undo = h<HTMLButtonElement>('button.undo', { tabindex: -1, 'data-k': 'unrank', title: t(S.row.undo), 'aria-label': t(S.row.undo), html: icon('again'), on: { click: () => { this.took = this.s?.wave ?? -1; this.raise.close(); this.o.send({ t: 'unrank' }); uiBus.sound('dial'); } } }); this.undo.hidden = true;
    this.charms = h('ul.charmstrip', { 'aria-label': t(S.hud.charms) }); this.line = h('p.rline', { role: 'status' }); this.said = h('div.lsay', { role: 'status' }); this.said.hidden = true; this.plates = h('div.forms', { role: 'dialog', 'aria-label': t(S.row.form) }); this.plates.hidden = true; this.tip = h('div.abub.pnl.paper'); this.tip.hidden = true;
    this.late = h('div.late', null, h('span'), h('button', { tabindex: -1, 'data-k': 'spend', on: { click: () => { const m = this.moment(); if (m) this.raise.spend(m); this.late.hidden = true; } } }, t(S.row.spend))); this.late.hidden = true;
    this.crow = h('div.crow', null, this.face, this.tiles.map((x) => x.box), this.dash.root, this.undo); this.root.append(this.charms, this.crow, this.line, this.said, this.late, this.plates, this.tip);
    for (const x of this.tiles) { x.box.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'touch') return; this.tipFor = x.slot; this.tipT = 0; }); x.box.addEventListener('pointerleave', () => { if (this.tipFor === x.slot) this.tipFor = ''; }); }
  }
  private moment(): Moment | null { const s = this.s, x = s?.heroes[this.o.slot]; return s && x ? { h: x, level: s.level, calm: s.phase === 'build', first: this.o.store.profile.runs === 0, wave: s.wave, dealt: dealt(s, x), ring: this.o.ring() } : null; }
  /** where a hint about an ability points, and what shakes */ tile(k: AbilitySlot): Tile { const th = this.o.thumb?.(); return (th?.tiles ?? this.tiles)[SLOTS.indexOf(k)]; }
  get dashRoot(): HTMLElement { return this.dash.root; } get faceRoot(): HTMLElement { return this.face; } get formsRoot(): HTMLElement | null { return this.plates.hidden ? null : this.plates; }
  /** the plate a new player is shown: the suggested one, or the first there is */ get plus(): HTMLElement | null { const m = this.moment(), p = m ? this.raise.plates(m) : []; if (!m || !p.length) return null; const k = suggest(this.raise.me(m.h), m.level); return this.tile(k && p.includes(k) ? k : p[0]).plus; }
  /** a plate has been pressed, here or under the thumb */ offer(k: AbilitySlot): void { const m = this.moment(); if (m && this.raise.plates(m).includes(k)) this.raise.raise(m, k); }
  /** the plates with the two forms are up */ get choosing(): boolean { return !!this.raise.forms; }
  /** there is a point, and a plate to put it on */ get offers(): boolean { const m = this.moment(); return !!m && this.raise.plates(m).length > 0; }

  // ---- keys ----
  /** A press on its way to the aimer. True = it was about the row and goes no further. */
  press(a: Action, by: By): boolean {
    const m = this.moment(); if (!m || this.s?.draft || m.h.state !== 'alive') return false; const pad = by.source === 'pad', R = this.raise;
    if (a === 'rank') { const did = R.rank(m, pad); if (did) uiBus.sound('dial'); return true; } if (a === 'cancel') { const did = R.close(); if (did) uiBus.sound('close'); return did; }
    if ((a === 'slot1' || a === 'slot2') && R.forms && !m.ring) { R.choose(a === 'slot1' ? 1 : 2); return true; } if (!isSlot(a)) return false; this.last = a; if (R.slot(m, a, pad)) return true;
    return false;
  }
  /** Nothing came of it: no point in it yet, too soon, or nobody there. From the Aimer with its slot, or from the host for the one pressed last. */
  denied(why: string, k: AbilitySlot = this.last): void { const x = this.s?.heroes[this.o.slot]; if (!x) return; const T = this.tile(k); uiBus.sound('deny'); if (why === 'locked') T.nope(t(S.row.locked)); else if (why === 'target') T.nope(t(targetsTower(abilityOf(x.hero, k)) ? S.row.targetTower : S.row.target)); else T.nope(); }
  private no = -1; private hear(): void { const no = aimUi.more?.no; if (!no) return; if (this.no >= 0 && no.n > this.no) this.denied(no.why, no.slot); this.no = no.n; }
  say(text: string, secs = 1.6): void { setText(this.line, text); setClass(this.line, 'on', !!text); this.lineT = secs; }

  // ---- what has been won ----
  event(e: SimEvent): void {
    const s = this.s; if (e.e === 'levelup') { const k = ({ 3: 'l3', 5: 'l5', 8: 'l8', 12: 'l12' } as const)[e.level as 3]; this.news.push({ big: t(S.rise.level, { n: e.level }), small: k ? t(S.rise[k]) : '', secs: k ? 2.6 : 1.6, cls: k ? 'is-level is-great' : 'is-level' }); this.glow(); replay(this.lvl, 'rolled'); }
    else if (e.e === 'boon') { const x = s?.heroes[this.o.slot]; if (!x || x.rR <= 0) return; this.glow(); if (this.boons & (1 << e.why)) return; this.boons |= 1 << e.why; this.news.push({ big: t(S.rise.boon[e.why - 1]), small: '', secs: 1.2, cls: 'is-boon' }); }
    else if (e.e === 'rank' && e.by === this.o.slot && !this.raise.known(e.slot, e.rank)) uiBus.sound('stamp');
  }
  private glow(): void { replay(this.face, 'won'); }

  // ---- frame ----
  /** where the tiles are: ours, or the ones under the thumb */
  update(s: GameState, dt = 0): void {
    this.s = s; const x0 = s.heroes[this.o.slot]; if (!x0) return; const M = this.moment()!, here = x0.state === 'alive', i = this.o.input, many = s.heroes.length > 1, set = this.o.store.settings, dev = i.device(0), touch = dev === 'touch'; this.raise.update(M, dt, set.autoPoints); const x = this.raise.me(x0), plates = this.raise.plates(M), late = this.born === 0 && many && s.level >= 3 && x.points >= 2; this.born = 1;
    if (this.hero !== x.hero || this.many !== many) { this.hero = x.hero; this.many = many; this.pic.innerHTML = heroPic(x.hero) + (many ? playerSign(x.id) : ''); this.face.setAttribute('aria-label', t(HEROES[x.hero].name)); setVar(this.root, '--pc', `var(--p${x.color})`); }
    // the level: the ring follows slowly, and turns over when it is full
    const L = Math.max(1, s.level), to = L >= LEVELS ? 1 : Math.max(0, Math.min(1, (s.xp - CUM[L - 1]) / (CUM[L] - CUM[L - 1]))); if (this.xp < 0 || L !== this.level) { this.xp = this.xp < 0 ? to : 0; this.level = L; setText(this.lvl.firstElementChild!, L); } this.xp = damp(this.xp, to, 4, dt); setVar(this.ring as unknown as HTMLElement, '--x', q(this.xp, 200)); setClass(this.face, 'top', L >= LEVELS);
    setText(this.pts, x.points > 0 && plates.length ? x.points : ''); setAttr(this.pts, 'aria-label', x.points > 0 ? t(x.points === 1 ? S.row.point : S.row.points, { n: x.points }) : null); setClass(this.face, 'steady', here && !!(x.flags & HF.STEADY)); const au = set.autoAttack[dev]; setHidden(this.badge, !au);
    // the swell at the start of a calm, on the one that is suggested
    const calm = M.calm && !s.draft, hint = plates.length ? suggest(x, s.level) : null, swell = calm && !this.calm && !!hint ? hint : ''; this.calm = calm; this.swell = swell; const asking = this.raise.asking > 0, th = this.o.thumb?.();
    const draw = (T: Tile): void => { const k = T.slot, n = SLOTS.indexOf(k) + 1; T.set(s, x, here, { plate: plates.includes(k) && here, twofold: this.raise.twofold(x0, k), swell: this.swell === k, asking, wait: aimUi.slot === n && aimUi.state === 'wait', held: aimUi.slot === n && aimUi.state !== 'wait' }, dt); };
    if (touch && th) for (const T of th.tiles) draw(T); else for (const T of this.tiles) { draw(T); T.key(capHtml(i.glyph(0, T.slot))); } const d = dashPart(x); this.dash.update(d.left, d.secs > 0.95 ? d.secs : 0, here); setClass(this.dash.root, 'cool', d.n <= 0 && d.left > 0); this.dash.key(capHtml(i.glyph(0, 'dash'))); this.twice = Math.max(this.twice, d.n); setHtml(this.store2, this.twice > 1 ? Array.from({ length: this.twice }, (_, k) => `<i${k < d.n ? ' class="on"' : ''}></i>`).join('') : '');
    setClass(this.root, 'asking', asking); setClass(this.root, 'plated', plates.length > 0 && !touch); const now = asking ? t(S.row.which) : ''; if (now) { setText(this.line, now); setClass(this.line, 'on', true); this.lineT = 0.01; } else if (this.lineT > 0 && (this.lineT -= dt) <= 0) setClass(this.line, 'on', false);
    setHidden(this.undo, !(M.calm && !s.draft && this.o.store.profile.perks.includes('crown4') && this.took !== s.wave && x.aR + x.bR + x.cR + x.rR > 1));
    if (late) { this.late.hidden = false; setText(this.late.firstElementChild!, t(S.row.late, { n: s.level, m: x.points })); } else if (!this.late.hidden && x.points <= 0) this.late.hidden = true;
    this.hear(); this.choices(x, M); this.hover(s, x, dt); this.tellNews(dt); const ck = x.charms.join(); if (ck !== this.ck) { this.ck = ck; this.fill(x); }
  } private twice = 1;
  private tellNews(dt: number): void {
    if (this.newsT > 0 && (this.newsT -= dt) > 0) return; if (!this.said.hidden && !this.news.length) { this.said.hidden = true; return; } const n = this.news.shift(); if (!n) return; this.newsT = n.secs; this.said.className = `lsay ${n.cls}`; this.said.replaceChildren(h('b', null, n.big), n.small ? h('span', null, n.small) : ''); this.said.hidden = false; replay(this.said, 'in');
  }
  /** The two forms: a picture, a name and a line each, over the tile they belong to. */
  private choices(x: Hero, M: Moment): void {
    const k = this.raise.forms, dev = this.o.input.device(0), sig = k && !(M.ring && !M.calm) ? k + x.hero + dev + M.calm : ''; if (sig === this.open) return; this.open = sig; this.plates.hidden = !sig; setClass(this.root, 'forming', !!sig); if (!sig || !k) return;
    const ab = abilityOf(x.hero, k), i = this.o.input, key = (n: 1 | 2): string => (dev === 'pad' ? (M.calm ? capHtml(i.glyph(0, n === 1 ? 'b' : 'c')) : '') : dev === 'touch' ? '' : `<kbd class="key">${n}</kbd>`);
    this.plates.replaceChildren(h('p.fmh', null, h('small', null, t(ab.name)), h('b', null, t(S.row.form))), h('div.fmr', null, ab.forms.map((f, n) => h('button.fm', { tabindex: -1, 'data-k': `form-${n + 1}`, 'data-snd': 'none', on: { pointerdown: (e: Event) => { e.preventDefault(); this.raise.choose((n + 1) as 1 | 2); } } }, h('span.fmp', null, el(icon(slotPic(x.hero, k))), h('i', { html: icon(formPic(f.id)) })), h('span.fmt', null, h('b', null, t(f.name)), h('span', null, t(f.desc))), h('span.kb', { html: key((n + 1) as 1 | 2) })))));
    setVar(this.plates, '--at', SLOTS.indexOf(k)); replay(this.plates, 'in'); uiBus.sound('open');
  }
  private hover(s: GameState, x: Hero, dt: number): void {
    const k = this.tipFor; this.tipT = k && !this.raise.forms ? this.tipT + dt : 0; const on = !!k && this.tipT >= 0.5; setHidden(this.tip, !on); if (!on) return; const sig = `${k}|${x[`${k}R`]}|${x[`${k}F`]}|${s.level}|${x.hero}`; if (sig !== this.tipSig) { this.tipSig = sig; this.tip.replaceChildren(...bubble(abilityOf(x.hero, k), k, x, s.level)); setVar(this.tip, '--at', SLOTS.indexOf(k)); }
  }
  private fill(x: Hero): void {
    const st = charmStacks(x.charms), max = 9; this.charms.replaceChildren(...st.slice(0, max).map(({ def, n }) => h('li', { class: `r${def.rarity}`, title: `${t(def.name)}: ${t(def.desc)}`, 'aria-label': t(def.name) + (n > 1 ? ` ×${n}` : '') }, el(thingIcon(def.icon, 'sm')), n > 1 ? h('b.num', null, n) : null))); if (st.length > max) this.charms.append(h('li.more.num', null, `+${st.length - max}`));
  }
}
/** Does this one need a tower to go to, and not a monster? */
const targetsTower = (ab: AbilityDef): boolean => shapeOf(ab.id as AbilityId, 0, 1).shape === 'tower';

/** A friend, under the coins: who, and what they are up to right now. */
export class MateRow extends View {
  private name!: HTMLElement; private cam!: HTMLElement; private note!: HTMLElement; private key = '';
  constructor(readonly slot: number) { super('mate'); }
  protected build(): void { this.key = ''; this.cam = h('span.mface'); this.name = h('b.mname'); this.note = h('small.mp'); this.root.append(this.cam, h('span.mx', null, this.name, this.note), h('span.mok', { html: icon('check', 'sm'), 'aria-label': t(S.hud.ready) })); }
  update(s: GameState, ping?: number): void {
    const x = s.heroes[this.slot]; setHidden(this.root, !x || x.state === 'gone'); if (!x) return; const k = x.hero + x.name + x.color; if (k !== this.key) { this.key = k; this.cam.innerHTML = heroPic(x.hero); this.name.innerHTML = playerSign(x.id); this.name.append(x.name || t(HEROES[x.hero].name)); setVar(this.root, '--pc', `var(--p${x.color})`); }
    const ready = s.phase === 'build' && !!s.ready[this.slot] && !s.draft, charged = x.rR > 0 && x.rCharge >= 0.999; setClass(this.root, 'ready', ready); setClass(this.root, 'charged', charged);
    setText(this.note, ping && ping > 140 ? t(S.hud.ping, { n: Math.round(ping) }) : x.flags & HF.FREEING ? t(S.hud.mateFrees) : x.flags & HF.POURING ? t(S.hud.matePours) : charged ? t(abilityOf(x.hero, 'r').name) : '');
  }
}
