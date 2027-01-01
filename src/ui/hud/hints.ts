/** The notes that point at what they mean. Which one is up, and when: SLIPS and the Notebook in slips.ts. Here it is written, set beside its subject and kept out of the way. */
import { EF, TOWER_IDS, type AbilitySlot, type Enemy, type GameState, type Hero, type SimEvent } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { ENEMIES, HEROES, clearedCount } from '@/content';
import { REACTION_NAME } from '@/content/charms';
import { abilityOf } from '@/content/heroes';
import type { InputManager } from '@/core/input';
import type { Store } from '../store';
import { View, h, replay, setClass, setVar, t } from '../dom';
import { S } from '../strings';
import { richText, uiBus } from '../widgets';
import { capHtml } from './plate';
import { IN_HAND, Notebook, type Facts, type SlipId } from './slips';
import type { Projected } from './radial';
import { THUMB_LOW } from './touch';

export interface HintPlaces {
  bell(): HTMLElement; tile(a: AbilitySlot | 'dash'): HTMLElement; /** the plate to press with a point in the hand */ plus(): HTMLElement | null; /** the two forms, while they are up */ forms(): HTMLElement | null; /** what says that the weapon fires by itself */ auto(): HTMLElement | null; /** the round one for the other thumb */ stick(): HTMLElement | null;
  /** a menu is open in the world */ busy(): boolean; /** a title card lies low on the left */ card(): boolean; /** a specimen card is up: only one thing to read at a time */ reading(): boolean; /** the foot of the price plate over a build site, on the screen */ tag(): { x: number; y: number; w: number; h: number } | null; /** round buttons for the thumbs are up */ thumb(): boolean; /** the notices at the gates and the signs for them: left, top, right, bottom of each */ notices(): readonly number[];
}
export class Hints extends View {
  /** which one is up, and why */ readonly book: Notebook; private txt!: HTMLElement; private card!: HTMLElement; private ring!: HTMLElement; private shownT = 0; private kind = ''; private spot = 0; /** out of the way of something else to read: its clock stands still */ private waits = false; private held = false; private under = false; /** the picture's width when it was measured */ private wide = 0; private w = 0; private hgt = 0; private up0: SlipId | '' = ''; /** the monster it stands at */ private who = 0; private react = 0;
  constructor(private o: { store: Store; input: InputManager; def: LevelDef; slot: number; places: HintPlaces; project(x: number, y: number, z: number): Projected; /** what only the screen knows */ facts(): Omit<Facts, 'quiet' | 'waits'> }) {
    super('hints'); const p = o.store.profile; this.book = new Notebook({ shelf: o.store, runs: p.runs, isles: clearedCount(p), def: o.def, slot: o.slot });
  }
  protected build(): void {
    this.txt = h('p', { 'aria-live': 'polite' }); this.ring = h('i.hring'); this.card = h('div.hint.pnl.paper', null, this.txt, h('div.hb', null, h('button.hx', { tabindex: -1, on: { click: () => this.book.finish() } }, t(S.hints.dismiss)), h('button.hx.quiet', { tabindex: -1, on: { click: () => this.o.store.set('hints', false) } }, t(S.hints.skip))), h('i.tail'), h('i.hgo')); this.card.hidden = this.ring.hidden = true; this.root.append(this.ring, this.card); this.up0 = '';
  }
  private get cur(): SlipId | '' { return this.up0; }
  get up(): boolean { return this.up0 !== ''; }
  /** the wonder being pointed out right now, or -1 */
  get mech(): number { return this.up0 === 'mech' ? this.o.def.mechs.findIndex((m) => m.kind === 'interact') : -1; }
  event(e: SimEvent): void { if (e.e === 'react') this.react = e.k; this.book.event(e); }
  private hide(): void { this.up0 = ''; this.ring.hidden = true; if (!this.card.hidden) { this.card.classList.add('out'); setTimeout(() => { if (!this.up0) this.card.hidden = true; this.card.classList.remove('out'); }, 160); } }

  update(s: GameState, dt: number): void {
    const x = s.heroes[this.o.slot], P = this.o.places; if (!x) return; if (!this.o.store.settings.hints) { if (this.up0) this.hide(); return; }
    const k = this.o.input.device(0), f = this.o.facts(); this.held = f.held > 0.15; const was = this.book.cur; this.book.update(s, x, { ...f, quiet: !!s.draft || ((P.card() || P.reading()) && !this.up0), waits: this.waits }, dt, this.o.store.settings.autoAttack[k]);
    const id = this.book.cur; if (id !== this.up0) { if (!id) { if (this.o.store.seen('hint:' + was) && this.shownT > 0.5) uiBus.sound('stamp'); this.hide(); return; } this.up0 = id; this.shownT = 0; this.w = 0; this.spot = 0; this.under = false; this.write(x, s); this.card.hidden = false; this.card.classList.remove('out'); replay(this.card, 'in'); }
    if (!this.up0) return; if (k !== this.kind) this.write(x, s); this.shownT += dt; this.place(s);
  }
  /** Beside its subject: `above` when the words should stand over it. A DOM place wins over the world. */
  private place(s: GameState): void {
    const id = this.cur as SlipId, x = s.heroes[this.o.slot], P = this.o.places, H = (a: number, b: number): number => this.o.def.height(a, b), thumb = P.thumb(); const spotOf = (): HTMLElement | null => (id === 'cast' ? P.tile('a') : id === 'great' ? P.tile('r') : id === 'dash' ? P.tile('dash') : id === 'point' ? P.plus() : id === 'form' ? P.forms() : id === 'alone' ? P.auto() : id === 'aim' && thumb ? P.stick() : null), el = spotOf(), tile = !!el, round = tile && thumb && id !== 'form' /* one of the round ones: nothing may lie over its neighbours */, aside = P.busy() || (tile && P.card()) || (this.held && !IN_HAND.includes(id)); setClass(this.card, 'aside', aside); this.waits = aside; if (aside) { this.ring.hidden = true; return; }
    let at: { x: number; y: number } | null = null, below = false, ring = false, side = false, under = false; const w3 = (a: number, y: number, b: number): void => { const p = this.o.project(a, y, b); at = p.behind ? { x: innerWidth - p.x, y: innerHeight + 400 } : p; };
    if (id === 'ready') { const r = P.bell().getBoundingClientRect(); at = { x: r.left, y: r.top + r.height / 2 }; side = true; } else if (el) { const r = el.getBoundingClientRect(); if (r.width) { at = { x: r.left + r.width / 2, y: round ? r.top + r.height / 2 : r.top - 6 }; ring = round; } }
    else if (id === 'plot') { let b = -1, bd = 1e9; this.o.def.plots.forEach((p, i) => { if (p.kind !== 'std' || s.towers.some((w) => w.plot === i)) return; const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = i; } }); const p = this.o.def.plots[b]; if (p) { w3(p.x, H(p.x, p.z) + 0.6, p.z); ring = true; } }
    else if (id === 'build' || id === 'pour') { const p = this.o.def.plots[x.nearPlot]; if (p) { w3(p.x, H(p.x, p.z), p.z); below = true; } } else if (id === 'lamp' || id === 'lampup') { const l = this.o.def.lamp; w3(l.x, l.y + 2, l.z); ring = true; }
    else if (id === 'coins') { let b: (typeof s.pickups)[number] | null = null, bd = 1e9; for (const p of s.pickups) if (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin')) { const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = p; } } if (b) { w3(b.x, H(b.x, b.z) + 0.6, b.z); ring = true; } }
    else if (id === 'jam') { const w = s.towers.find((y) => y.disabledT > 0); if (w) w3(w.x, H(w.x, w.z) + 4, w.z); } else if (id === 'thief') { const e = s.enemies.find((y) => y.flags & EF.LOADED); if (e) w3(e.x, H(e.x, e.z) + 2.4, e.z); }
    else if (id === 'upgrade' || id === 'taste') { const w = (id === 'taste' ? s.towers.filter((y) => y.level === 4 && x.craft[TOWER_IDS.indexOf(y.type)] === 'w') : s.towers.filter((y) => y.level < 3)).sort((a, b) => a.level - b.level)[0]; if (w) w3(w.x, H(w.x, w.z) + 3.4, w.z); }
    else if (id === 'flyer' || id === 'low' || id === 'sky' || id === 'mark1') { let b: Enemy | null = null, bd = 1e9; for (const e of s.enemies) { if (e.flags & EF.INSIDE || !(id === 'mark1' ? e.mark > 0 : ENEMIES[e.type].tags.includes('air') && (id !== 'low' || e.flags & EF.LOW))) continue; const d = Math.hypot(e.x - x.x, e.z - x.z) - (e.id === this.who ? 3 : 0); if (d < bd) { bd = d; b = e; } } this.who = b?.id ?? 0; if (b) w3(b.x, H(b.x, b.z) + b.alt + 1.6, b.z); else { w3(x.x, H(x.x, x.z), x.z); below = true; } } else if (id === 'mech') { const d = this.o.def.mechs[this.mech]; if (d) w3(d.x, H(d.x, d.z) + 4.6, d.z); } else { w3(x.x, H(x.x, x.z), x.z); below = true; }
    const vw = innerWidth, vh = innerHeight; if (this.shownT < 0.4 || !this.w || this.wide !== vw) { this.wide = vw; this.w = this.card.offsetWidth; this.hgt = this.card.offsetHeight; } const w = this.w, hh = this.hgt, rem = parseFloat(document.documentElement.style.fontSize) || 16, A = at as { x: number; y: number } | null;
    let cx = A ? A.x - w / 2 : (vw - w) / 2, cy = A ? A.y - hh - 1.4 * rem : vh - hh - 2 * rem, spot = 0; if (A && side) {
      cx = A.x - w - 1.5 * rem; cy = A.y - hh / 2; const T = P.tag(); if (T && T.x + T.w / 2 > cx - 8 && T.x - T.w / 2 < cx + w && T.y > cy - 8 && T.y - T.h < cy + hh + 8) this.under = true;
      if (this.under) { /* a plate is in the way: under the box instead, and it stays there */ const r = P.bell().getBoundingClientRect(); A.x = r.left + r.width / 2; A.y = r.bottom; side = false; under = true; cx = Math.min(vw - w - rem, A.x - w / 2); cy = r.bottom + 1.75 * rem; }
    } const off = !A || A.x < 0 || A.x > vw || A.y < 0 || A.y > vh;
    if (!side && !under && !tile) {
      // four places around the subject (below or above first, then the other, right, left); the one that covers least wins, and it is kept as long as nothing better turns up
      const p = this.o.project(x.x, H(x.x, x.z) + 0.9, x.z), hx = p.behind ? -1e4 : p.x, hy = p.y, tag = P.tag(), swap = thumb && this.o.input.mirror, keys = (thumb ? 10 : 27) * rem, TW = 22 * rem, TH = 18 * rem, beside = !!A && Math.abs(hx - A.x) < 7 * rem && Math.abs(hy - A.y) < hh; let best = 1e9;
      const X = (k: number): number => Math.max(rem, Math.min(vw - w - rem, !A ? cx : k < 2 ? A.x - w / 2 : k === 2 ? (beside ? Math.max(A.x, hx) : A.x) + 2.75 * rem : (beside ? Math.min(A.x, hx) : A.x) - 2.75 * rem - w)), Y = (k: number): number => Math.max(rem, Math.min(vh - hh - rem, !A ? cy : k > 1 ? Math.max(A.y - hh / 2, tag && Math.abs(tag.x - A.x) < 9 * rem && tag.y < A.y + rem ? tag.y + 0.5 * rem : 0) : (k === 0) === below ? A.y + 3 * rem : A.y - hh - 1.4 * rem));
      const over = (a: number, b: number, x0: number, y0: number, x1: number, y1: number): number => (a < x1 && a + w > x0 && b < y1 && b + hh > y0 ? 1 : 0);
      const notes = P.notices(), onNotes = (a: number, b: number): number => { let n = 0; for (let i = 0; i < notes.length; i += 4) n += over(a, b, notes[i], notes[i + 1], notes[i + 2], notes[i + 3]); return n; };
      const cost = (k: number): number => { const a = X(k), b = Y(k); return 2 * onNotes(a, b) + 3 * (over(a, b, 0, 0, 21 * rem, 8.5 * rem) + over(a, b, vw - 19 * rem, 0, vw, 15 * rem) + (swap ? over(a, b, vw - keys, vh - 8 * rem, vw, vh) : over(a, b, 0, vh - 8 * rem, keys, vh)) + (thumb ? (swap ? over(a, b, 0, vh - TH, TW, vh) : over(a, b, vw - TW, vh - TH, vw, vh)) : 0)) + 2 * over(a, b, hx - 1.25 * rem, hy - 2 * rem, hx + 1.25 * rem, hy + 1.25 * rem) + (tag ? 2 * over(a, b, tag.x - 9.5 * rem, tag.y - 2.5 * rem, tag.x + 9.5 * rem, tag.y + 0.25 * rem) : 0) + (A && !off ? 2 * over(a, b, A.x - 0.75 * rem, A.y - 0.5 * rem, A.x + 0.75 * rem, A.y + 0.5 * rem) : 0) + (k ? 0.1 * k : 0) - (k === this.spot && this.shownT > 0.1 ? 0.5 : 0); };
      for (let k = 0; k < 4; k++) { const c = cost(k); if (c < best) { best = c; spot = k; } } this.spot = spot; cx = X(spot); cy = Y(spot);
      if (best > 2.4) { if (cx + w > vw - 19 * rem && cy < 15 * rem) cy = 15 * rem; if (cx < 21 * rem && cy < 8.5 * rem) cy = 8.5 * rem; if (!thumb && cx < keys && cy + hh > vh - 8 * rem) cy = vh - 8 * rem - hh; if (thumb && (swap ? cx < TW : cx + w > vw - TW) && cy + hh > vh - TH) { if (vh - TH - hh > (cx + w > vw - 19 * rem ? 15 : 1) * rem) cy = vh - TH - hh; else cx = swap ? Math.min(vw - w - rem, TW) : Math.max(rem, vw - TW - w); } }   // nothing free: at least never over the Lamp's number, the bell or the buttons
    } else if (round && A) {
      // beside the whole arc, or over it where there is no room beside it; the ring says which one is meant
      const k = (vh <= 430 || vh > vw ? THUMB_LOW : 1) * rem, swap = this.o.input.mirror, wide = (P.tag() ? 21.75 : 17.25) * k, free = vw - wide - w > 2 * rem; spot = free ? (swap ? 2 : 3) : 0; cx = free ? (swap ? wide + rem : vw - wide - w - rem) : Math.max(rem, Math.min(vw - w - rem, A.x - w / 2)); cy = free ? Math.max(rem, Math.min(vh - hh - rem, A.y - hh / 2)) : Math.max(rem, vh - 18.75 * k - hh);
    } else { cx = Math.max(rem, Math.min(vw - w - rem, cx)); cy = Math.max(rem, Math.min(vh - hh - rem, cy)); }
    below = under || (!!A && !side && !tile && spot < 2 && cy > A.y); const left = spot === 3 && !off, right = spot === 2 && !off;
    this.card.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px)`; setClass(this.card, 'below', below); setClass(this.card, 'side', side || left); setClass(this.card, 'rside', right); if ((left || right) && A) setVar(this.card, '--ty', `${Math.round(Math.max(1.2 * rem, Math.min(hh - 1.2 * rem, A.y - cy)))}px`); else if (side) setVar(this.card, '--ty', '50%'); setClass(this.card, 'loose', off); setClass(this.card, 'away', off && !!A); if (off && A) setVar(this.card, '--go', `${Math.round((Math.atan2(A.x - cx - w / 2, cy + hh / 2 - A.y) * 180) / Math.PI)}deg`); if (A) setVar(this.card, '--tx', `${Math.round(Math.max(1.4 * rem, Math.min(w - 1.4 * rem, A.x - cx)))}px`);
    this.ring.hidden = !ring || off; if (ring && A) this.ring.style.translate = `${Math.round(A.x)}px ${Math.round(A.y)}px`;   // not `transform`: the ring's own `scale` would move it
  }
  private write(x: Hero, s: GameState): void {
    const i = this.o.input, T = S.hints, id = this.up0 as SlipId, now = this.o.store.settings.castMode === 'now', first = this.o.store.profile.runs === 0; this.kind = i.device(0); const touch = this.kind === 'touch', pad = this.kind === 'pad', g = (a: Parameters<InputManager['glyph']>[1]): string => capHtml(i.glyph(0, a)), nm = (k: AbilitySlot): string => `${g(k)} <b>${t(abilityOf(x.hero, k).name)}</b>`, R = REACTION_NAME[this.react];
    const table: Record<SlipId, L> = {
      move2: touch ? (i.mirror ? T.move2Swap : T.move2Touch) : T.move2, aim: touch ? T.aimTouch : pad ? T.aimPad : T.aim, grip: T.grip, plot: T.plot, build: touch ? T.buildTouch : T.build, pour: touch ? T.pourTouch : T.pour, ready: s.buildT < 0 ? (touch ? T.firstTouch : T.first) : touch ? T.readyTouch : T.ready,
      cast: touch ? T.castTouch : now ? T.castNow : T.cast, point: touch ? T.pointTouch : first ? T.pointFirst : T.point, flyer: T.flyer, jam: T.jam, great: touch ? T.greatTouch : T.great, form: T.form, lampup: T.lampup, upgrade: T.upgrade, lamp: T.lamp, thief: T.thief, mech: touch ? T.mechTouch : T.mech, taste: S.wake.tasteOnce, mark1: T.mark1, react1: T.react1, melee: x.hero === 'saga' ? T.melee : T.close, steady: T.steady, coins: T.coins, dash: touch ? T.dashTouch : T.dash, low: T.low, sky: T.sky, drop: T.drop, alone: touch ? T.aloneTouch : T.alone, mono1: T.mono1, react6: T.react6, oldE: T.oldE,
    };
    const move = pad ? `<b>${t(S.actions.stickL)}</b>` : g('up') + g('left') + g('down') + g('right'), right = capHtml({ kind: 'mouse', label: 'R' }), a = i.glyph(0, 'a'), drop = this.kind === 'kbm' && !(a.kind === 'mouse' && a.label === 'R') ? right : g('cancel'), line = t(table[id]), el = (e?: keyof typeof S.element, start = false): string => { const s = e ? t(S.element[e]) : ''; return start ? s : s.toLowerCase(); }, en = t({ en: '1', no: '' }) === '1';
    this.txt.replaceChildren(richText(line, { move, drop, attack: g('attack'), interact: g('interact'), ready: g('ready'), dash: g('dash'), rank: g('rank'), auto: g('auto'), a: id === 'react1' ? el(R?.a, en) : nm('a'), b: el(R?.b), r: nm('r'), kind: R ? t(R.name) : '', name: t(HEROES[x.hero].name) })); this.w = 0;
  }
}
