/** One local player's instrument: carved cameo in a health ring, three ability dials, charms on a string. Also the small mate row. */
import type { GameState, Hero } from '@/sim/types';
import { HF } from '@/sim/types';
import { CHARMS, HEROES, charmStacks } from '@/content';
import type { Action, InputManager } from '@/core/input';
import { View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, heroIcon, icon } from '../icons';
import { thingIcon } from '../icons-things';
import { glyphHtml, uiBus } from '../widgets';

/** Brass-bezelled button with a cooldown shutter. */
export class AbilityDial {
  readonly root: HTMLButtonElement; private sec: HTMLElement; private kb: HTMLElement; private was = true;
  constructor(readonly action: Action, ico: string, label: string, cls: string, fire: (down: boolean) => void) {
    this.sec = h('b.num.sec'); this.kb = h('span.kb');
    this.root = h<HTMLButtonElement>('button.dialbtn.port', { class: cls, 'aria-label': label, title: label, tabindex: -1, on: { pointerdown: (e: PointerEvent) => { e.preventDefault(); this.root.setPointerCapture(e.pointerId); this.root.classList.add('down'); fire(true); }, pointerup: () => { this.root.classList.remove('down'); fire(false); }, pointercancel: () => { this.root.classList.remove('down'); fire(false); }, contextmenu: (e: Event) => e.preventDefault() } }, el(ico), h('i.shutter'), this.sec, this.kb);
  }
  /** left 0..1 share of the cooldown still to go; secs for the numeral (0 hides it) */
  update(left: number, secs: number, usable: boolean): void {
    setVar(this.root, '--p', q(left, 100)); const ready = left <= 0.001;
    if (ready && !this.was) { replay(this.root, 'rang'); } this.was = ready;
    setClass(this.root, 'cool', !ready); setClass(this.root, 'dead', !usable); setText(this.sec, secs > 0 && !ready ? Math.ceil(secs) : '');
  }
  key(g: string): void { setHtml(this.kb, g); }
}

export class HeroCluster extends View {
  private cameo!: HTMLElement; private hp!: HTMLElement; private hpn!: HTMLElement; private dash!: AbilityDial; private qd!: AbilityDial; private rd!: AbilityDial; private charms!: HTMLElement; private down!: HTMLElement; private hero = ''; private ck = ''; private lastHp = -1;
  constructor(private o: { input: InputManager; inSlot: number; slot: number; side: 'l' | 'r'; compact?: boolean; touch?: boolean }) { super('cluster ' + o.side + (o.compact ? ' compact' : '')); }
  protected build(): void {
    this.hero = ''; this.ck = ''; const fire = (a: Action) => (d: boolean): void => this.o.input.virtual(this.o.inSlot, a, d);
    this.hp = h('i.hpring'); this.hpn = h('b.num.hpn'); this.down = h('b.num.downn'); this.cameo = h('div.cameo.port', { role: 'img' }, this.hp, h('div.face'), this.down, this.hpn);
    this.qd = new AbilityDial('q', icon('arrowrain'), 'Q', 'aq', fire('q')); this.rd = new AbilityDial('r', icon('hunt'), 'R', 'ar', fire('r')); this.dash = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 'ad', fire('dash'));
    this.charms = h('ul.charmstrip', { 'aria-label': t(S.hud.charms) });
    this.root.append(this.cameo, h('div.abil', null, this.qd.root, this.rd.root, this.dash.root), this.charms);
  }
  /** asked for too soon */ notYet(a: 'q' | 'r'): void { replay((a === 'q' ? this.qd : this.rd).root, 'nope'); }
  update(s: GameState): void {
    const x = s.heroes[this.o.slot]; if (!x) return;
    if (this.hero !== x.hero) { this.hero = x.hero; const d = HEROES[x.hero]; this.cameo.querySelector('.face')!.innerHTML = heroIcon(x.hero); this.cameo.setAttribute('aria-label', t(d.name)); for (const [dial, a] of [[this.qd, d.q], [this.rd, d.r]] as const) { const ic = dial.root.querySelector('.ico')!; ic.replaceWith(el(icon(ABILITY_ICON[x.hero][dial === this.qd ? 'q' : 'r']))); dial.root.title = `${t(a.name)} — ${t(a.desc)}`; dial.root.setAttribute('aria-label', t(a.name)); } setVar(this.root, '--pc', `var(--p${x.color})`); }
    const f = x.hp / x.maxHp, dead = x.state !== 'alive'; setVar(this.cameo, '--hp', q(f, 200)); setVar(this.cameo, '--sh', q(x.shield / x.maxHp, 100)); setText(this.hpn, dead ? '' : Math.ceil(x.hp)); setClass(this.cameo, 'low', !dead && f < 0.35); setClass(this.cameo, 'steady', !dead && !!(x.flags & HF.STEADY));
    if (this.lastHp >= 0 && x.hp < this.lastHp - 0.5) replay(this.cameo, 'hurt'); this.lastHp = x.hp;
    setClass(this.root, 'down', dead); setText(this.down, dead ? Math.ceil(x.downT) : '');
    this.qd.update(x.qCdMax ? x.qCd / x.qCdMax : 0, x.qCd, !dead); this.dash.update(x.dashCdMax ? x.dashCd / x.dashCdMax : 0, x.dashCd > 1.2 ? x.dashCd : 0, !dead); this.rd.update(1 - x.rCharge, 0, !dead); setClass(this.rd.root, 'charged', x.rCharge >= 0.999);
    const i = this.o.input, sl = this.o.inSlot; this.qd.key(glyphHtml(i.glyph(sl, 'q'))); this.rd.key(glyphHtml(i.glyph(sl, 'r'))); this.dash.key(glyphHtml(i.glyph(sl, 'dash')));
    const ck = x.charms.join(); if (ck !== this.ck) { this.ck = ck; this.fillCharms(x); }
  }
  private fillCharms(x: Hero): void {
    const st = charmStacks(x.charms); this.charms.replaceChildren(...st.slice(0, 12).map(({ def, n }) => h('li', { class: `r${def.rarity}`, title: `${t(def.name)} — ${t(def.desc)}`, 'aria-label': t(def.name) + (n > 1 ? ` ×${n}` : '') }, el(thingIcon(def.icon, 'sm')), n > 1 ? h('b.num', null, n) : null)));
    void CHARMS;
  }
}

/** A teammate on the right-hand rail. */
export class MateRow extends View {
  private bar!: HTMLElement; private name!: HTMLElement; private tick!: HTMLElement; private cam!: HTMLElement; private png!: HTMLElement; private key = '';
  constructor(readonly slot: number) { super('mate'); }
  protected build(): void {
    this.key = ''; this.cam = h('div.port.mc'); this.name = h('span.mn'); this.bar = h('i.mb', null, h('i')); this.tick = h('span.mt', { html: icon('check'), 'aria-label': t(S.hud.ready) }); this.png = h('span.mp');
    this.root.append(h('div.mx', null, h('div.mr', null, this.name, this.png), this.bar), this.cam, this.tick);
  }
  update(s: GameState, ping?: number): void {
    const x = s.heroes[this.slot]; setHidden(this.root, !x || x.state === 'gone'); if (!x) return; const k = x.hero + x.name + x.color;
    if (k !== this.key) { this.key = k; this.cam.innerHTML = heroIcon(x.hero, 'sm'); setText(this.name, x.name || t(HEROES[x.hero].name)); setVar(this.root, '--pc', `var(--p${x.color})`); }
    setVar(this.bar, '--hp', q(x.hp / x.maxHp, 80)); setClass(this.root, 'down', x.state === 'down'); setText(this.png, x.state === 'down' ? Math.ceil(x.downT) : ping && ping > 140 ? t(S.hud.ping, { n: Math.round(ping) }) : ''); setClass(this.root, 'ready', s.phase === 'build' && !!s.ready[this.slot] && !s.draft);
  }
}
void uiBus;
