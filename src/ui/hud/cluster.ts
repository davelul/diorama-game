/** Lower left: your figure, its three abilities on leaning tiles, and the charms tied to the bow. Also the small row for a friend. */
import type { GameState, Hero } from '@/sim/types';
import { HF } from '@/sim/types';
import { HEROES, charmStacks } from '@/content';
import type { Action, InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, icon, playerSign } from '../icons';
import { qAbility, qPart, qText, qWait, rAbility, rText } from '@/content/heroes/keys';
import { heroPic } from '../pictures';
import { thingIcon } from '../icons-things';
import { glyphHtml } from '../widgets';

/** A tile that fills up while it recovers. */
export class AbilityDial {
  readonly root: HTMLButtonElement; private sec: HTMLElement; private kb: HTMLElement; private was = true;
  constructor(readonly action: Action, ico: string, label: string, cls: string, fire: (down: boolean) => void) {
    this.sec = h('b.num.sec'); this.kb = h('span.kb'); const up = (): void => { this.root.classList.remove('down'); fire(false); };
    this.root = h<HTMLButtonElement>('button.tile', { class: cls, 'aria-label': label, title: label, tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.root.setPointerCapture(e.pointerId); this.root.classList.add('down'); fire(true); }, pointerup: up, pointercancel: up, contextmenu: (e: Event) => e.preventDefault() } }, h('i.face', null, h('i.fillup')), el(ico), this.sec, this.kb);
  }
  icon(html: string, label: string, title = label): void { this.root.querySelector('.ico')!.replaceWith(el(html)); this.root.title = title; this.root.setAttribute('aria-label', label); }
  /** left 0..1 share still to go; secs for the numeral (0 hides it) */
  update(left: number, secs: number, usable: boolean): void {
    setVar(this.root, '--p', q(1 - left, 100)); const ready = left <= 0.001; if (ready && !this.was) replay(this.root, 'rang'); this.was = ready;
    setClass(this.root, 'cool', !ready); setClass(this.root, 'dead', !usable); setText(this.sec, secs > 0 && !ready ? Math.ceil(secs) : '');
  }
  key(g: string): void { setHtml(this.kb, g); }
}

export class HeroCluster extends View {
  private face!: HTMLElement; private dash!: AbilityDial; private qd!: AbilityDial; private rd!: AbilityDial; private charms!: HTMLElement; private hero = ''; private many = false; private ck = '';
  constructor(private o: { input: InputManager; slot: number }) { super('cluster'); }
  protected build(): void {
    this.hero = ''; this.ck = ''; const fire = (a: Action) => (d: boolean): void => this.o.input.virtual(0, a, d); this.face = h('div.hface', { role: 'img' });
    this.qd = new AbilityDial('q', icon('arrowrain'), 'Q', 'aq', fire('q')); this.rd = new AbilityDial('r', icon('hunt'), 'R', 'ar', fire('r')); this.dash = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 'ad', fire('dash')); this.charms = h('ul.charmstrip', { 'aria-label': t(S.hud.charms) });
    this.root.append(this.charms, h('div.crow', null, this.face, this.qd.root, this.rd.root, this.dash.root));
  }
  /** asked for too soon */ notYet(a: 'q' | 'r'): void { replay((a === 'q' ? this.qd : this.rd).root, 'nope'); }
  /** where a hint about an ability points */ tile(a: 'q' | 'r' | 'dash'): HTMLElement { return (a === 'q' ? this.qd : a === 'r' ? this.rd : this.dash).root; }
  update(s: GameState): void {
    const x = s.heroes[this.o.slot]; if (!x) return; const here = x.state === 'alive', i = this.o.input, many = s.heroes.length > 1;
    if (this.hero !== x.hero || this.many !== many) { this.hero = x.hero; this.many = many; const d = HEROES[x.hero], ic = ABILITY_ICON[x.hero], Q = qAbility(x), R = rAbility(x); this.face.innerHTML = heroPic(x.hero) + (many ? playerSign(x.id) : ''); this.face.setAttribute('aria-label', t(d.name)); this.qd.icon(icon(ic.q), t(Q.name), `${t(Q.name)}: ${t(qText(x))}`); this.rd.icon(icon(ic.r), t(R.name), `${t(R.name)}: ${t(rText(x))}`); setVar(this.root, '--pc', `var(--p${x.color})`); }
    setClass(this.face, 'steady', here && !!(x.flags & HF.STEADY)); this.qd.update(qPart(x), qWait(x), here); this.dash.update(x.dashCdMax ? x.dashCd / x.dashCdMax : 0, x.dashCd > 1.2 ? x.dashCd : 0, here); this.rd.update(Math.max(0, 1 - x.rCharge), 0, here); setClass(this.rd.root, 'charged', x.rCharge >= 0.999);
    this.qd.key(glyphHtml(i.glyph(0, 'q'))); this.rd.key(glyphHtml(i.glyph(0, 'r'))); this.dash.key(glyphHtml(i.glyph(0, 'dash'))); const ck = x.charms.join(); if (ck !== this.ck) { this.ck = ck; this.fill(x); }
  }
  private fill(x: Hero): void {
    const st = charmStacks(x.charms), max = 9; this.charms.replaceChildren(...st.slice(0, max).map(({ def, n }) => h('li', { class: `r${def.rarity}`, title: `${t(def.name)}: ${t(def.desc)}`, 'aria-label': t(def.name) + (n > 1 ? ` ×${n}` : '') }, el(thingIcon(def.icon, 'sm')), n > 1 ? h('b.num', null, n) : null))); if (st.length > max) this.charms.append(h('li.more.num', null, `+${st.length - max}`));
  }
}

/** A friend, under the coins: who, and what they are up to right now. */
export class MateRow extends View {
  private name!: HTMLElement; private cam!: HTMLElement; private note!: HTMLElement; private key = '';
  constructor(readonly slot: number) { super('mate'); }
  protected build(): void { this.key = ''; this.cam = h('span.mc'); this.name = h('b.mn'); this.note = h('small.mp'); this.root.append(this.cam, h('span.mx', null, this.name, this.note), h('span.mok', { html: icon('check', 'sm'), 'aria-label': t(S.hud.ready) })); }
  update(s: GameState, ping?: number): void {
    const x = s.heroes[this.slot]; setHidden(this.root, !x || x.state === 'gone'); if (!x) return; const k = x.hero + x.name + x.color; if (k !== this.key) { this.key = k; this.cam.innerHTML = heroPic(x.hero); this.name.innerHTML = playerSign(x.id); this.name.append(x.name || t(HEROES[x.hero].name)); setVar(this.root, '--pc', `var(--p${x.color})`); }
    const ready = s.phase === 'build' && !!s.ready[this.slot] && !s.draft; setClass(this.root, 'ready', ready); setClass(this.root, 'charged', x.rCharge >= 0.999);
    setText(this.note, ping && ping > 140 ? t(S.hud.ping, { n: Math.round(ping) }) : x.flags & HF.FREEING ? t(S.hud.mateFrees) : x.flags & HF.POURING ? t(S.hud.matePours) : x.rCharge >= 0.999 ? t(rAbility(x).name) : '');
  }
}
