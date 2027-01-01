/**
 * Two thumbs. One walks: its stick appears where it is put. The other has a stick for the weapon, and round it the abilities, which are pulled the way they should go; the dash, the hand for building, and a small switch for the weapon that fires by itself.
 * The HUD only says where the thumbs are (`input.thumb`, `input.pull`, `virtual`); what comes of it is the Aimer's business.
 */
import { SLOTS, type AbilitySlot, type GameState } from '@/sim/types';
import type { InputManager } from '@/core/input';
import type { Store } from '../store';
import { View, el, h, setAttr, setClass, setHidden, setHtml, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { ARMS } from '../icons/abilities';
import { AbilityDial, Tile, dashPart } from './cluster';

/** Where the middle of each lies, rem from the edge and from the bottom, and how wide it is (controls.md 10.6). With `touchSwap` from the other edge. */
export const THUMB: Readonly<Record<'stick' | AbilitySlot | 'dash' | 'hand' | 'auto', readonly [x: number, y: number, size: number]>> = { stick: [6.25, 7, 8], a: [14.5, 7, 4.25], b: [13.1, 11.6, 4.25], c: [9.35, 14.65, 4.25], r: [4.45, 15.4, 4.75], dash: [13.55, 2.45, 4], hand: [19.25, 4.5, 4.25], auto: [2.2, 11.4, 1.9] };
/** all of it smaller, and nearer to the corner, on a low screen and on one held upright (.thumbs in hud.css) */ export const THUMB_LOW = 0.86;
/** rem: how far the finger may be from the middle of the stick to take hold of it, and how far it is pushed when it is pushed all the way */ const HOLD = 5, FULL = 2.6;
/** rem: a pull this far has been away, and back inside this it is put down again */ export const AWAY = 1.25, HOME = 1;
/** Where the finger is on a tile, and whether letting go now puts the ability away. */
export class Pull {
  x = 0; y = 0; private away = false;
  start(): void { this.x = this.y = 0; this.away = false; }
  to(x: number, y: number): void { this.x = x; this.y = y; if (Math.hypot(x, y) > AWAY) this.away = true; }
  get home(): boolean { return this.away && Math.hypot(this.x, this.y) < HOME; }
}
const remPx = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
export class TouchControls extends View {
  private base!: HTMLElement; private knob!: HTMLElement; private gun!: HTMLElement; private ball!: HTMLElement; private d!: AbilityDial; private dashes!: HTMLElement; private handT!: AbilityDial; private autoB!: HTMLButtonElement; private hero = ''; private id = -1; private pulling: Tile | null = null; readonly pull = new Pull();
  /** a b c r, drawn by the cluster (HeroCluster.update) */ tiles: Tile[] = [];
  constructor(private o: { input: InputManager; slot: number; store: Store; raise(k: AbilitySlot): void }) { super('thumbs'); }
  tile(a: AbilitySlot | 'dash'): HTMLElement { return a === 'dash' ? this.d.root : this.tiles[SLOTS.indexOf(a)].root; }
  get stickRoot(): HTMLElement { return this.gun; } get autoRoot(): HTMLElement { return this.autoB; } get handRoot(): HTMLElement { return this.handT.root; }
  /** all that may not be covered */ get all(): HTMLElement[] { return [this.gun, ...this.tiles.map((x) => x.root), this.d.root]; }
  protected build(): void {
    this.hero = ''; const I = this.o.input, at = (e: HTMLElement, k: keyof typeof THUMB): HTMLElement => { const [x, y, s] = THUMB[k]; e.classList.add('at'); e.style.setProperty('--tx', String(x)); e.style.setProperty('--ty', String(y)); e.style.setProperty('--ts', String(s)); return e; };
    this.knob = h('i.knob'); this.base = h('div.stick', null, this.knob); this.base.hidden = true; this.ball = h('i.ball', { html: icon('bow') }); this.gun = h('div.gun', { role: 'img', 'aria-label': t(S.hud.attack), on: { pointerdown: (e: PointerEvent) => this.aim(e, true), pointermove: (e: PointerEvent) => this.aim(e), pointerup: (e: PointerEvent) => this.rest(e), pointercancel: (e: PointerEvent) => this.rest(e), lostpointercapture: (e: PointerEvent) => this.rest(e), contextmenu: (e: Event) => e.preventDefault() } }, h('i.gring'), this.ball);
    this.tiles = SLOTS.map((k) => { const T = new Tile(k, `t-${k}`, (d, real, e) => this.press(T, d, real, e), () => this.o.raise(k)); T.root.addEventListener('pointermove', (e) => this.move(T, e)); at(T.box, k); return T; });
    this.d = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 't-dash', (d, real) => I.virtual(0, 'dash', d, real)); this.dashes = h('span.gems'); this.d.root.append(this.dashes); this.handT = new AbilityDial('interact', icon('hand'), t(S.hud.hand), 't-hand', (d, real) => I.virtual(0, 'interact', d, real)); this.autoB = h<HTMLButtonElement>('button.autob', { tabindex: -1, 'aria-label': t(S.row.auto), on: { pointerdown: (e: Event) => { e.preventDefault(); I.virtual(0, 'auto', true); I.virtual(0, 'auto', false); } } }, el(icon('autohit')));
    this.root.append(this.base, at(this.gun, 'stick'), at(this.handT.root, 'hand'), ...this.tiles.map((x) => x.box).reverse(), at(this.d.root, 'dash'), at(this.autoB, 'auto')); this.handT.root.hidden = true;
  }
  protected onDispose(): void { this.o.input.thumb.on = false; this.o.input.thumb.x = this.o.input.thumb.y = 0; }
  // ---- the stick of the weapon ----
  private aim(e: PointerEvent, first = false): void {
    if (first) { if (this.id >= 0) return; e.preventDefault(); this.id = e.pointerId; this.gun.setPointerCapture(e.pointerId); } else if (e.pointerId !== this.id) return;
    const b = this.gun.getBoundingClientRect(), full = FULL * remPx() * (b.width / (THUMB.stick[2] * remPx())), T = this.o.input.thumb; let x = (e.clientX - b.left - b.width / 2) / full, y = (e.clientY - b.top - b.height / 2) / full; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    T.on = true; T.x = x; T.y = y; this.gun.classList.add('on'); this.ball.style.transform = `translate(${(x * 62).toFixed(1)}%, ${(y * 62).toFixed(1)}%)`;
  }
  private rest(e: PointerEvent): void { if (e.pointerId !== this.id) return; this.id = -1; const T = this.o.input.thumb; T.on = false; T.x = T.y = 0; this.gun.classList.remove('on'); this.ball.style.transform = ''; }
  // ---- an ability under the finger ----
  private px = 0; private py = 0;
  private press(T: Tile, down: boolean, real: boolean, e?: PointerEvent): void {
    const I = this.o.input; if (down) { this.pulling = T; this.pull.start(); this.px = e?.clientX ?? 0; this.py = e?.clientY ?? 0; I.pull.x = I.pull.y = 0; } else { if (e && real && e.type === 'pointerup') this.move(T, e); this.pulling = null; T.cross(false); T.root.style.removeProperty('translate'); }
    I.virtual(0, T.slot, down, real);
  }
  private move(T: Tile, e: PointerEvent): void { if (this.pulling !== T) return; const r = remPx(), P = this.pull, I = this.o.input; P.to((e.clientX - this.px) / r, (e.clientY - this.py) / r); I.pull.x = P.x; I.pull.y = P.y; const l = Math.hypot(P.x, P.y) || 1, k = Math.min(l, 1.1); T.root.style.translate = `${((P.x / l) * k).toFixed(2)}rem ${((P.y / l) * k).toFixed(2)}rem`; T.cross(P.home); }
  /** where the thumbs are right now; the tiles themselves are filled in by the cluster */
  update(s: GameState): void {
    const I = this.o.input, st = I.stick; setHidden(this.base, !st.active); setClass(this.root, 'swap', I.mirror); if (st.active) { this.base.style.transform = `translate(${st.ox}px, ${st.oy}px)`; const l = Math.hypot(st.x, st.y) || 1, k = Math.min(1, l) * st.r * 0.62; this.knob.style.transform = `translate(${((st.x / l) * k).toFixed(1)}px, ${((st.y / l) * k).toFixed(1)}px)`; }
    const x = s.heroes[this.o.slot]; if (!x) return; const here = x.state === 'alive'; if (x.hero !== this.hero) { this.hero = x.hero; setHtml(this.ball, icon(ARMS[x.hero])); }
    const d = dashPart(x); this.d.update(d.left, 0, here); setClass(this.d.root, 'cool', d.n <= 0 && d.left > 0); this.most = Math.max(this.most, d.n); setHtml(this.dashes, this.most > 1 ? Array.from({ length: this.most }, (_, k) => `<i${k < d.n ? ' class="on"' : ''}></i>`).join('') : '');
    setHidden(this.handT.root, !(here && !s.draft && (x.nearPlot >= 0 || x.nearMech >= 0 || !!x.nearLamp))); const auto = this.o.store.settings.autoAttack.touch; setClass(this.autoB, 'on', auto); setAttr(this.autoB, 'aria-pressed', String(auto)); setClass(this.gun, 'self', auto);
  } private most = 1;
}
