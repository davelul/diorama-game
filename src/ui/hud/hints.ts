/** The first-run hints that point at what they mean. */
import type { GameState, TowerLevel } from '@/sim/types';
import { EF, HF } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { HEROES, lampCost, priceOf } from '@/content';
import { abilityOf } from '@/content/heroes';
import type { InputManager } from '@/core/input';
import type { Store } from '../store';
import { View, h, replay, setClass, setVar, t } from '../dom';
import { S } from '../strings';
import { glyphHtml, richText, uiBus } from '../widgets';
import { qWait } from '@/content/heroes/keys';
import type { Projected } from './radial';

type HintId = 'move' | 'plot' | 'build' | 'pour' | 'lamp' | 'ready' | 'melee' | 'coins' | 'steady' | 'ability' | 'jam' | 'thief' | 'dash' | 'upgrade' | 'lampup' | 'mech' | 'ult';
/** the way to a first wave: one after the other, and each stays until it is done */ const FIRST: HintId[] = ['move', 'plot', 'build', 'pour'];
const ORDER: HintId[] = ['move', 'plot', 'build', 'pour', 'lamp', 'ready', 'melee', 'coins', 'jam', 'thief', 'steady', 'ability', 'dash', 'upgrade', 'lampup', 'mech', 'ult'];
export interface HintPlaces { bell(): HTMLElement; tile(a: 'q' | 'r' | 'dash'): HTMLElement; /** a menu is open in the world */ busy(): boolean; /** a title card lies low on the left */ card(): boolean; /** a specimen card is up: only one thing to read at a time */ reading(): boolean; /** the foot of the price plate over a build site, on the screen */ tag(): { x: number; y: number; w: number; h: number } | null; /** round buttons for the right thumb are up */ thumb(): boolean; /** the notices at the gates and the signs for them: left, top, right, bottom of each */ notices(): readonly number[] }
/** First-run notes, one at a time, each beside the thing it is about. It appears when it becomes true and leaves when you have done it. */
export class Hints extends View {
  private cur: HintId | null = null; private txt!: HTMLElement; private card!: HTMLElement; private ring!: HTMLElement; private walked = 0; private steadyT = 0; private shownT = 0; private gap = 0.8; private kind = ''; private spot = 0; /** out of the way of something else to read: its clock stands still */ private waits = false; private under = false; /** the picture's width when it was measured */ private wide = 0; private w = 0; private hgt = 0;
  constructor(private o: { store: Store; input: InputManager; def: LevelDef; slot: number; places: HintPlaces; project(x: number, y: number, z: number): Projected }) { super('hints'); }
  protected build(): void {
    this.txt = h('p', { 'aria-live': 'polite' }); this.ring = h('i.hring'); this.card = h('div.hint.pnl.paper', null, this.txt, h('div.hb', null, h('button.hx', { tabindex: -1, on: { click: () => this.finish() } }, t(S.hints.dismiss)), h('button.hx.quiet', { tabindex: -1, on: { click: () => { this.o.store.set('hints', false); this.hide(); } } }, t(S.hints.skip))), h('i.tail'), h('i.hgo')); this.card.hidden = this.ring.hidden = true; this.root.append(this.ring, this.card); this.cur = null;
  }
  get up(): boolean { return this.cur !== null; }
  /** the mechanism being pointed out right now, or -1 */
  get mech(): number { return this.cur === 'mech' ? this.o.def.mechs.findIndex((m) => m.kind === 'interact') : -1; }
  private done(id: HintId): boolean { return this.o.store.seen('hint:' + id); }
  private finish(): void { if (this.cur) this.o.store.once('hint:' + this.cur); this.hide(); this.gap = 1.2; }
  /** it was up long enough to be read: done with */ private read(): boolean { if (!this.cur || this.shownT < 3 || FIRST.includes(this.cur)) return false; this.finish(); return true; }
  private hide(): void { this.cur = null; this.ring.hidden = true; if (!this.card.hidden) { this.card.classList.add('out'); setTimeout(() => { if (!this.cur) this.card.hidden = true; this.card.classList.remove('out'); }, 160); } }
  used(a: 'dash' | 'q' | 'r' | 'mech' | 'upgrade' | 'lampup'): void { const id: HintId = a === 'q' ? 'ability' : a === 'r' ? 'ult' : a; this.o.store.once('hint:' + id); if (this.cur === id) { this.hide(); this.gap = 1.2; } }

  update(s: GameState, dt: number): void {
    if (!this.o.store.settings.hints || s.draft || s.phase === 'victory' || s.phase === 'defeat') { if (this.cur && !this.read()) this.hide(); return; }
    const x = s.heroes[this.o.slot]; if (!x) return; this.walked += x.moving * dt; if (x.flags & HF.STEADY && s.phase === 'wave') this.steadyT += dt;
    const mine = s.towers.length > 0, near = x.nearPlot >= 0, want = near && !!s.plots?.[x.nearPlot]?.want, fight = s.phase === 'wave';
    const W: Record<HintId, [when: boolean, ok: boolean]> = {
      move: [true, this.walked > 0.4 || near || mine], plot: [!mine, near || mine], build: [!mine && near, want || mine], pour: [!mine && want, mine], lamp: [mine && s.wave <= 2, false], ready: [mine && s.phase === 'build' && (s.buildT > 5 || s.buildT < 0) && s.wave <= 2, fight],
      coins: [fight && s.pickups.reduce((n, p) => n + (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin') ? p.value : 0), 0) >= 12, false], jam: [s.towers.some((w) => w.disabledT > 2), false], thief: [s.enemies.some((e) => e.flags & EF.LOADED), false],
      melee: [fight && x.hero === 'saga', false], steady: [fight && s.waveLeft > 3 && x.hero !== 'saga', this.steadyT > 2.5], dash: [fight && s.wave >= 2, x.dashT > 0], ability: [fight && qWait(x) <= 0 && s.enemies.length >= 4, false], upgrade: [s.wave >= 2 && s.towers.some((w) => w.level < 3 && s.gold >= priceOf(s, this.o.slot, w.type, (w.level + 1) as TowerLevel, '')), s.towers.some((w) => w.level > 1)], lampup: [s.wave >= 3 && s.phase === 'build' && lampCost(s) > 0 && s.gold >= lampCost(s), (s.lamp?.level ?? 0) > 0],
      mech: [this.o.def.mechs.some((m) => m.kind === 'interact') && (x.nearMech >= 0 || s.wave >= 3), s.stats.mechs > 0], ult: [x.rCharge >= 1 && fight, false],
    };
    if (this.cur) {
      if (!this.waits) this.shownT += dt; const [when, ok] = W[this.cur];
      if (ok && (this.shownT > 2.5 || FIRST.includes(this.cur) || this.cur === 'ready')) { this.o.store.once('hint:' + this.cur); uiBus.sound('stamp'); this.hide(); this.gap = 0.6; }
      else if (!when && this.shownT > 2) { if (!this.read()) this.hide(); this.gap = 0.5; } else if (this.cur === 'lamp' ? this.shownT > 6 : this.shownT > 12 && this.cur !== 'ready' && !FIRST.includes(this.cur)) this.finish();
      if (this.cur) { if (this.o.input.device(0) !== this.kind) this.write(x.hero, s.buildT < 0); this.place(s); } return;
    }
    this.gap -= dt; if (this.gap > 0) return;
    for (const id of ORDER) { if (this.done(id) || (!FIRST.includes(id) && (this.o.places.card() || this.o.places.reading()))) continue; const [when, ok] = W[id]; if (ok) { this.o.store.once('hint:' + id); continue; } if (when) { this.cur = id; this.shownT = 0; this.write(x.hero, s.buildT < 0); this.card.hidden = false; this.card.classList.remove('out'); replay(this.card, 'in'); this.place(s); return; } if (FIRST.includes(id) && !mine) return; }
  }
  /** Beside its subject: `above` when the words should stand over it. A DOM place wins over the world. */
  private place(s: GameState): void {
    const id = this.cur!, x = s.heroes[this.o.slot], P = this.o.places, H = (a: number, b: number): number => this.o.def.height(a, b); const tile = id === 'ability' || id === 'ult' || id === 'dash', aside = P.busy() || (tile && P.card()); setClass(this.card, 'aside', aside); this.waits = aside; if (aside) { this.ring.hidden = true; return; }
    let at: { x: number; y: number } | null = null, below = false, ring = false, side = false, under = false; const w3 = (a: number, y: number, b: number): void => { const p = this.o.project(a, y, b); at = p.behind ? { x: innerWidth - p.x, y: innerHeight + 400 } : p; };
    if (id === 'ready') { const r = P.bell().getBoundingClientRect(); at = { x: r.left, y: r.top + r.height / 2 }; side = true; } else if (tile) { const r = P.tile(id === 'ability' ? 'q' : id === 'ult' ? 'r' : 'dash').getBoundingClientRect(); if (r.width) at = { x: r.left + r.width / 2, y: r.top - 6 }; }
    else if (id === 'plot') { let b = -1, bd = 1e9; this.o.def.plots.forEach((p, i) => { if (p.kind !== 'std' || s.towers.some((w) => w.plot === i)) return; const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = i; } }); const p = this.o.def.plots[b]; if (p) { w3(p.x, H(p.x, p.z) + 0.6, p.z); ring = true; } }
    else if (id === 'build' || id === 'pour') { const p = this.o.def.plots[x.nearPlot]; if (p) { w3(p.x, H(p.x, p.z), p.z); below = true; } } else if (id === 'lamp' || id === 'lampup') { const l = this.o.def.lamp; w3(l.x, l.y + 2, l.z); ring = true; }
    else if (id === 'coins') { let b: (typeof s.pickups)[number] | null = null, bd = 1e9; for (const p of s.pickups) if (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin')) { const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = p; } } if (b) { w3(b.x, H(b.x, b.z) + 0.6, b.z); ring = true; } }
    else if (id === 'jam') { const w = s.towers.find((y) => y.disabledT > 0); if (w) w3(w.x, H(w.x, w.z) + 4, w.z); } else if (id === 'thief') { const e = s.enemies.find((y) => y.flags & EF.LOADED); if (e) w3(e.x, H(e.x, e.z) + 2.4, e.z); }
    else if (id === 'upgrade') { const w = s.towers.filter((y) => y.level < 3).sort((a, b) => a.level - b.level)[0]; if (w) w3(w.x, H(w.x, w.z) + 3.4, w.z); } else if (id === 'mech') { const d = this.o.def.mechs[this.mech]; if (d) w3(d.x, H(d.x, d.z) + 4.6, d.z); } else { w3(x.x, H(x.x, x.z), x.z); below = true; }
    const vw = innerWidth, vh = innerHeight; if (this.shownT < 0.4 || !this.w || this.wide !== vw) { this.wide = vw; this.w = this.card.offsetWidth; this.hgt = this.card.offsetHeight; } const w = this.w, hh = this.hgt, rem = parseFloat(document.documentElement.style.fontSize) || 16, A = at as { x: number; y: number } | null;
    let cx = A ? A.x - w / 2 : (vw - w) / 2, cy = A ? A.y - hh - 1.4 * rem : vh - hh - 2 * rem, spot = 0; if (A && side) {
      cx = A.x - w - 1.5 * rem; cy = A.y - hh / 2; const T = P.tag(); if (T && T.x + T.w / 2 > cx - 8 && T.x - T.w / 2 < cx + w && T.y > cy - 8 && T.y - T.h < cy + hh + 8) this.under = true;
      if (this.under) { /* a plate is in the way: under the box instead, and it stays there */ const r = P.bell().getBoundingClientRect(); A.x = r.left + r.width / 2; A.y = r.bottom; side = false; under = true; cx = Math.min(vw - w - rem, A.x - w / 2); cy = r.bottom + 1.75 * rem; }
    } const off = !A || A.x < 0 || A.x > vw || A.y < 0 || A.y > vh;
    if (!side && !under && !tile) {
      // four places around the subject (below or above first, then the other, right, left); the one that covers least wins, and it is kept as long as nothing better turns up
      const p = this.o.project(x.x, H(x.x, x.z) + 0.9, x.z), hx = p.behind ? -1e4 : p.x, hy = p.y, tag = P.tag(), thumb = P.thumb(), keys = (thumb ? 10 : 23) * rem, beside = !!A && Math.abs(hx - A.x) < 7 * rem && Math.abs(hy - A.y) < hh; let best = 1e9;
      const X = (k: number): number => Math.max(rem, Math.min(vw - w - rem, !A ? cx : k < 2 ? A.x - w / 2 : k === 2 ? (beside ? Math.max(A.x, hx) : A.x) + 2.75 * rem : (beside ? Math.min(A.x, hx) : A.x) - 2.75 * rem - w)), Y = (k: number): number => Math.max(rem, Math.min(vh - hh - rem, !A ? cy : k > 1 ? Math.max(A.y - hh / 2, tag && Math.abs(tag.x - A.x) < 9 * rem && tag.y < A.y + rem ? tag.y + 0.5 * rem : 0) : (k === 0) === below ? A.y + 3 * rem : A.y - hh - 1.4 * rem));
      const over = (a: number, b: number, x0: number, y0: number, x1: number, y1: number): number => (a < x1 && a + w > x0 && b < y1 && b + hh > y0 ? 1 : 0);
      const notes = P.notices(), onNotes = (a: number, b: number): number => { let n = 0; for (let i = 0; i < notes.length; i += 4) n += over(a, b, notes[i], notes[i + 1], notes[i + 2], notes[i + 3]); return n; };
      const cost = (k: number): number => { const a = X(k), b = Y(k); return 2 * onNotes(a, b) + 3 * (over(a, b, 0, 0, 21 * rem, 8.5 * rem) + over(a, b, vw - 19 * rem, 0, vw, 15 * rem) + over(a, b, 0, vh - 7 * rem, keys, vh) + (thumb ? over(a, b, vw - 11.75 * rem, vh - 11.25 * rem, vw, vh) : 0)) + 2 * over(a, b, hx - 1.25 * rem, hy - 2 * rem, hx + 1.25 * rem, hy + 1.25 * rem) + (tag ? 2 * over(a, b, tag.x - 9.5 * rem, tag.y - 2.5 * rem, tag.x + 9.5 * rem, tag.y + 0.25 * rem) : 0) + (A && !off ? 2 * over(a, b, A.x - 0.75 * rem, A.y - 0.5 * rem, A.x + 0.75 * rem, A.y + 0.5 * rem) : 0) + (k ? 0.1 * k : 0) - (k === this.spot && this.shownT > 0.1 ? 0.5 : 0); };
      for (let k = 0; k < 4; k++) { const c = cost(k); if (c < best) { best = c; spot = k; } } this.spot = spot; cx = X(spot); cy = Y(spot);
      if (best > 2.4) { if (cx + w > vw - 19 * rem && cy < 15 * rem) cy = 15 * rem; if (cx < 21 * rem && cy < 8.5 * rem) cy = 8.5 * rem; if (cx < keys && cy + hh > vh - 7 * rem) cy = vh - 7 * rem - hh; if (thumb && cx + w > vw - 11.75 * rem && cy + hh > vh - 11.25 * rem) { if (vh - 11.25 * rem - hh > (cx + w > vw - 19 * rem ? 15 : 1) * rem) cy = vh - 11.25 * rem - hh; else cx = vw - 11.75 * rem - w; } }   // nothing free: at least never over the Lamp's number, the bell or the buttons
    } else { cx = Math.max(rem, Math.min(vw - w - rem, cx)); cy = Math.max(rem, Math.min(vh - hh - rem, cy)); }
    below = under || (!!A && !side && !tile && spot < 2 && cy > A.y); const left = spot === 3 && !off, right = spot === 2 && !off;
    this.card.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px)`; setClass(this.card, 'below', below); setClass(this.card, 'side', side || left); setClass(this.card, 'rside', right); if ((left || right) && A) setVar(this.card, '--ty', `${Math.round(Math.max(1.2 * rem, Math.min(hh - 1.2 * rem, A.y - cy)))}px`); else if (side) setVar(this.card, '--ty', '50%'); setClass(this.card, 'loose', off); setClass(this.card, 'away', off && !!A); if (off && A) setVar(this.card, '--go', `${Math.round((Math.atan2(A.x - cx - w / 2, cy + hh / 2 - A.y) * 180) / Math.PI)}deg`); if (A) setVar(this.card, '--tx', `${Math.round(Math.max(1.4 * rem, Math.min(w - 1.4 * rem, A.x - cx)))}px`);
    this.ring.hidden = !ring || off; if (ring && A) this.ring.style.translate = `${Math.round(A.x)}px ${Math.round(A.y)}px`;   // not `transform`: the ring's own `scale` would move it
  }
  private write(hero: keyof typeof HEROES, waits: boolean): void {
    const i = this.o.input, H = HEROES[hero], T = S.hints; this.kind = i.device(0); const touch = this.kind === 'touch'; const g = (a: Parameters<InputManager['glyph']>[1]): string => glyphHtml(i.glyph(0, a)), nm = (s: string, k: string): string => `${k} <b>${s}</b>`;
    const table: Record<HintId, L> = { move: touch ? T.moveTouch : T.move, plot: T.plot, build: touch ? T.buildTouch : T.build, pour: touch ? T.pourTouch : T.pour, lamp: T.lamp, ready: waits ? (touch ? T.firstTouch : T.first) : touch ? T.readyTouch : T.ready, coins: T.coins, jam: T.jam, thief: T.thief, melee: T.melee, steady: T.steady, dash: touch ? T.dashTouch : T.dash, ability: T.ability, upgrade: T.upgrade, lampup: T.lampup, mech: touch ? T.mechTouch : T.mech, ult: T.ult };
    const move = this.kind === 'pad' ? `<b>${t(S.actions.stickL)}</b>` : g('up') + g('left') + g('down') + g('right'); this.txt.replaceChildren(richText(t(table[this.cur!]), { move, interact: g('interact'), ready: g('ready'), dash: g('dash'), q: nm(t(abilityOf(hero, H.echo).name), g('q')), r: nm(t(abilityOf(hero, 'r').name), g('r')) })); this.w = 0;
  }
}
