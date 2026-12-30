/** The Lamp: the one number everybody feels (upper left), and the offer to improve it when you stand beside it. */
import type { Command, GameState } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { LAMP_STEPS, lampCost } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { thingIcon } from '../icons-things';
import { glyphHtml, uiBus } from '../widgets';
import type { Projected } from './radial';
import { Plate, type PlateWorld } from './plate';

export const LANTERN = `<svg class="lantern" viewBox="0 0 72 88" aria-hidden="true"><path class="o" d="M24 14c0-14 24-14 24 0" fill="none"/><path class="o c1" d="M16 26 24 13h24l8 13Z"/><path class="o c2" d="M18 26h36l5 40H13Z"/><g class="flm"><path class="fl" d="M36 30c8 9 11 14 11 20a11 11 0 0 1-22 0c0-6 3-11 11-20Z"/><path class="fl2" d="M36 43c4 4.500 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 1.500-5.500 5.500-10Z"/></g><path class="gl" d="M23 30l-3 28M28 30l-2 12"/><path class="o c1" d="M10 66h52l3 14H7Z"/><path class="sh" d="M50 13h-2l8 13h-9l-5-13ZM47 66h15l3 14H49Z"/></svg>`;

export class LampBox extends View {
  private n!: HTMLElement; private d!: HTMLElement; private pips!: HTMLElement; private up!: HTMLElement; private last = -1; private dT = 0; private dSum = 0; private key = '';
  constructor() { super('lampbox'); this.root.setAttribute('role', 'meter'); }
  protected build(): void {
    this.last = -1; this.key = ''; this.n = h('b.num.lnum'); this.d = h('b.num.ld'); this.pips = h('span.lpips'); this.up = h('span.lup', { html: icon('up', 'sm'), title: t(S.lamp.can) }); this.root.setAttribute('aria-label', t(S.hud.lamp));
    this.root.append(h('div.lart', { html: LANTERN }), h('div.lrow', null, this.n, h('span.lside', null, h('small', null, t(S.hud.lamp), this.up), this.pips)), h('div.lbar', null, h('i.g'), h('i.s')), this.d);
  }
  update(s: GameState, dt: number): void {
    const f = s.lampHp / s.lampMaxHp, n = Math.ceil(s.lampHp); setVar(this.root, '--hp', q(f, 200)); setVar(this.root, '--sh', q((s.lampShield ?? 0) / s.lampMaxHp, 100)); setText(this.n, n); setClass(this.root, 'low', f <= 0.3); setClass(this.root, 'mid', f > 0.3 && f <= 0.6);
    this.root.setAttribute('aria-valuenow', String(n)); const ch = this.last < 0 ? 0 : s.lampHp - this.last; this.last = s.lampHp;
    if (Math.abs(ch) >= 0.4) { this.dSum = this.dT > 0 && Math.sign(ch) === Math.sign(this.dSum) ? this.dSum + ch : ch; this.dT = 1.2; setText(this.d, `${this.dSum < 0 ? '−' : '+'}${Math.max(1, Math.round(Math.abs(this.dSum)))}`); setClass(this.d, 'plus', this.dSum > 0); replay(this.d, 'on'); replay(this.root, this.dSum < 0 ? 'hurt' : 'mend'); }
    this.dT -= dt; const lv = s.lamp?.level ?? 0, k = `${lv}${s.lamp?.spare ? 's' : ''}`; if (k !== this.key) { this.key = k; this.pips.replaceChildren(...LAMP_STEPS.map((_, i) => h('i', { class: i < lv ? 'on' : '' })), s.lamp?.spare ? el(icon('flame', 'sm')) : ''); }
    const c = lampCost(s); setClass(this.up, 'on', c > 0 && s.gold >= c - (s.lamp?.poured ?? 0));
  }
}

const HOLD_UI = 0.12;
/** Stand at the Lamp: a tag over it, and between waves a card with what the next step does. Hold to pour, like everything else. */
export class LampMenu extends View {
  private tag!: HTMLButtonElement; private key!: HTMLElement; private how!: HTMLElement; private title!: HTMLElement; private sub!: HTMLElement; private card!: HTMLElement; private held = -1; private stop = false; private s: GameState | null = null; private lvl = -1; private sig = ''; private off: () => void; private nearT = 0; private seat!: Plate;
  /** the card about the next step is up */ get reading(): boolean { return !this.card.hidden; }
  constructor(private o: { input: InputManager; slot: number; def: LevelDef; send(c: Command): void; world: PlateWorld; project(x: number, y: number, z: number): Projected; payAtOnce(): boolean }) { super('lampui'); this.off = o.input.push((slot, a, down, rep) => slot === 0 && a === 'interact' && this.press(down, rep)); }
  protected onDispose(): void { this.off(); }
  protected build(): void {
    this.sig = ''; this.key = h('span.kb'); this.how = h('span.how'); this.title = h('b'); this.sub = h('span.num'); const f = (d: boolean) => (e: PointerEvent): void => { e.preventDefault(); if (d) this.tag.setPointerCapture(e.pointerId); this.press(d, false); };
    this.tag = h<HTMLButtonElement>('button.plottag.lamptag', { tabindex: -1, on: { pointerdown: f(true), pointerup: f(false), pointercancel: f(false) } }, h('i.fillbar'), h('span.tico', { html: icon('lamp', 'sm') }), this.how, this.key, h('span.tt', null, this.title, this.sub)); this.card = h('div.rinfo.pnl.paper.lampcard'); this.root.append(this.tag, this.card); this.seat = new Plate(this.tag, this.o.world); this.tag.hidden = this.card.hidden = true;
  }
  private get near(): boolean { const s = this.s, x = s?.heroes[this.o.slot]; return !!s && !!x && x.state === 'alive' && !!x.nearLamp && x.nearPlot < 0 && x.nearMech < 0 && !s.draft && s.phase !== 'victory' && s.phase !== 'defeat'; }
  private press(down: boolean, rep: boolean): boolean {
    if (!down) { const was = this.held >= 0; this.held = -1; this.stop = false; return was; } const s = this.s; if (!this.near || !s) return false; if (rep) return true; const cost = lampCost(s); if (!cost) return false;
    if (this.o.payAtOnce()) { if (s.gold >= cost - s.lamp.poured) { this.o.send({ t: 'lamp' }); uiBus.sound('coin'); } else { uiBus.sound('deny'); replay(this.tag, 'nope'); } return true; }
    if (s.gold <= 0) { uiBus.sound('deny'); replay(this.tag, 'nope'); } this.held = 0; return true;
  }
  /** goes into MoveInput.pour */
  get pour(): boolean { return this.held >= HOLD_UI && !this.stop && this.near && !this.o.payAtOnce(); }
  update(s: GameState, dt: number): void {
    this.s = s; const near = this.near; if (this.held >= 0) this.held += dt; if (s.lamp.level !== this.lvl) { if (this.lvl >= 0 && this.held >= 0) this.stop = true; this.lvl = s.lamp.level; } if (!near) this.held = -1; this.nearT = near ? this.nearT + dt : 0;
    const cost = lampCost(s), show = near && cost > 0; setHidden(this.tag, !show); const card = show && s.phase === 'build' && this.nearT > 0.15; setHidden(this.card, !card); if (!show) { this.seat.rest(); return; }
    const l = this.o.def.lamp, c = this.o.project(l.x, l.y + 2.2, l.z), W = innerWidth, H = innerHeight; const st = LAMP_STEPS[s.lamp.level], pd = s.lamp.poured;
    setHtml(this.key, glyphHtml(this.o.input.glyph(0, 'interact'))); setText(this.how, t(this.o.payAtOnce() ? S.plot.pay : S.plot.hold)); setText(this.title, t(st.name)); setText(this.sub, pd > 0 ? `${Math.floor(pd)} / ${cost}` : String(cost)); setVar(this.tag, '--f', q(pd / cost, 200)); setClass(this.tag, 'poor', s.gold < cost - pd); setClass(this.tag, 'pouring', this.pour); this.seat.place(c.x, c.y, s.heroes[this.o.slot], dt);
    if (!card) return; const { x, y } = this.seat.at, left = x > W * 0.52; this.card.style.setProperty('--x', `${x}px`); this.card.style.setProperty('--y', `${Math.round(Math.min(H * 0.62, Math.max(H * 0.36, y + 40)))}px`); setClass(this.card, 'left', left); const sig = `${s.lamp.level}|${cost}|${s.lampMaxHp}`; if (sig === this.sig) return; this.sig = sig;
    const was = LAMP_STEPS[s.lamp.level - 1], row = (k: keyof typeof S.lamp.rows, a: string, b: string): Node | null => (a === b ? null : h('div.up', null, h('dt', null, t(S.lamp.rows[k])), h('dd.num', null, h('span.old', null, a), h('span.arr', null, '→'), b)));
    this.card.replaceChildren(...[h('div.rh', null, h('span.rico', { html: thingIcon(st.icon) }), h('div', null, h('p.role', null, t(S.lamp.step, { n: s.lamp.level + 1, m: LAMP_STEPS.length })), h('h3', null, t(st.name))), h('span.num.big', null, h('span', { html: icon('coin', 'sm') }), cost)), h('p', null, t(st.desc)),
      h('dl.rows', null, row('hp', String(Math.round(s.lampMaxHp)), String(Math.round(s.lampMaxHp + st.hp))), row('r', String(was?.r ?? 0), String(st.r)), row('dazzle', `${Math.round((was?.dazzle ?? 0) * 100)} %`, `${Math.round(st.dazzle * 100)} %`), row('burn', String(was?.burn ?? 0), String(st.burn)), row('spare', t(S.common.no), t(st.spare ? S.common.yes : S.common.no)))].filter((x): x is HTMLElement => !!x));
  }
}
