/** Lower left: your Warden, its health, the ability, the great one and the dash, and what is helping you just now. For thumbs the same tiles lie under the right one, with a stick under the left. */
import { FIGURES } from '../../content/figures';
import type { Action } from '@/core/input';
import { View, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '@/ui/dom';
import { playerSign } from '@/ui/icons';
import { heroPic } from '@/ui/pictures';
import { AbilityDial } from '@/ui/hud/cluster';
import { SHF, type BuffId, type SwarmCommand } from '../../types';
import { abilityClock, abilityTile } from '../abilities';
import { heroName } from '../book';
import { buffIcon, sign, uiIcon, ultIcon } from '../icons';
import { N } from '../strings';
import { KEY_A, isTouch, keyCap, mine, move, type Ctx } from './ctx';

/** the tile an act belongs to */ export type Act = 'a' | 'ult' | 'dash';

const CAST = { t: 'cast', slot: 'a' } as unknown as SwarmCommand;

export class MeCard extends View {
  private face!: HTMLElement; private num!: HTMLElement; private max!: HTMLElement; private bar!: HTMLElement; private ghost!: HTMLElement; private ward!: HTMLElement; private lives!: HTMLElement; private box!: HTMLElement; private a!: AbilityDial; private ult!: AbilityDial; private dash!: AbilityDial; private hero = ''; private hp = -1; private lag = 1; private dev = ''; private flash!: HTMLElement;
  constructor(private c: Ctx) { super('n-me'); }
  protected build(): void {
    this.hero = ''; this.dev = ''; this.hp = -1; this.face = h('div.hface', { role: 'img' }); this.num = h('b.num'); this.max = h('small'); this.bar = h('i.g'); this.ghost = h('i.w'); this.ward = h('i.s'); this.lives = h('span.n-lives'); this.flash = h('b.num.n-delta');
    this.box = h('div.n-hp', null, h('p', null, this.num, this.max, this.lives), h('div.n-hbar', null, this.ghost, this.bar, this.ward), this.flash);
    this.a = new AbilityDial(KEY_A, uiIcon('arrowrain'), t(N.hud.ability), 'aa', (d) => this.act('a', d)); this.a.root.hidden = true; this.ult = new AbilityDial('r', uiIcon('hunt'), 'R', 'ar', (d) => this.act('ult', d)); this.dash = new AbilityDial('dash', uiIcon('dash'), t(N.hud.dash), 'ad', (d) => this.act('dash', d));
    this.root.append(h('div.n-mrow', null, this.face, this.box), h('div.n-tiles', null, this.a.root, this.ult.root, this.dash.root));
  }
  /** through the input when there is one, so that a finger and a key are the same to the game */
  private act(what: Act, down: boolean): void { const i = this.c.input; if (i) i.virtual(0, what === 'ult' ? 'r' : what === 'a' ? KEY_A : 'dash', down); else if (down) this.c.send(what === 'a' ? CAST : { t: what }); }
  tile(a: Act): HTMLElement { return (a === 'dash' ? this.dash : a === 'a' ? this.a : this.ult).root; }
  no(a: Act): void { replay(this.tile(a), 'nope'); }
  hurt(dmg: number): void { replay(this.root, 'hurt'); this.pop(`−${Math.max(1, Math.round(dmg))}`, false); }
  heal(v: number): void { if (v >= 1) this.pop(`+${Math.round(v)}`, true); }
  private pop(s: string, good: boolean): void { setText(this.flash, s); setClass(this.flash, 'plus', good); replay(this.flash, 'on'); }
  update(dt: number): void {
    const x = mine(this.c); if (!x) return; const here = x.state === 'alive';
    if (this.hero !== x.hero) { this.hero = x.hero; const F = FIGURES[x.hero]; this.face.innerHTML = heroPic(x.hero) + (this.c.s.heroes.length > 1 ? playerSign(x.id) : ''); this.face.setAttribute('aria-label', t(heroName(x.hero))); this.ult.icon(ultIcon(x.hero), t(F.ult.name), `${t(F.ult.name)}: ${t(F.ult.desc)}`); const A = abilityTile(x.hero); if (A) this.a.icon(uiIcon(A.icon), t(A.name), `${t(A.name)}: ${t(A.desc)}`); /* the letter stands under it on the first three nights, after that only when one asks */ setClass(this.a.root, 'teach', (this.c.ui?.store.data.swarm.runs ?? 0) < 3); setVar(this.root, '--pc', `var(--p${x.color})`); }
    const hp = Math.max(0, Math.ceil(x.hp)), f = x.maxHp > 0 ? Math.max(0, x.hp / x.maxHp) : 0; if (hp !== this.hp) { this.hp = hp; setText(this.num, hp); } setText(this.max, `/ ${Math.round(x.maxHp)}`); this.lag = f > this.lag ? f : Math.max(f, this.lag - dt * 0.5); move(this.bar, `scaleX(${q(f, 200)})`); move(this.ghost, `scaleX(${q(this.lag, 200)})`); move(this.ward, `scaleX(${q(Math.min(1, x.shield / (x.maxHp || 1)), 100)})`);
    setClass(this.root, 'low', here && f < 0.3); setClass(this.root, 'dead', !here); setHidden(this.lives, x.lives <= 0); if (x.lives > 0) setHtml(this.lives, sign('again', 'sm') + (x.lives > 1 ? `<b class="num">${x.lives}</b>` : ''));
    const A = abilityClock(x, this.c.s.time); setHidden(this.a.root, !A); if (A) { this.a.update(Math.min(1, A.left / A.of), A.left, here); setClass(this.a.root, 'again', A.again && here); }
    this.dash.update(x.dashCdMax > 0 ? Math.max(0, x.dashCd / x.dashCdMax) : 0, x.dashCd > 1.2 ? x.dashCd : 0, here); const on = x.ultT > 0; this.ult.update(on ? 0 : 1 - Math.min(1, x.ult), 0, here); setClass(this.ult.root, 'charged', x.ult >= 0.999 || on); setClass(this.face, 'steady', (x.flags & (SHF.FRENZY | SHF.GIANT)) !== 0);
    const d = this.c.input ? `${this.c.input.device(0)}` : 'kbm'; if (d !== this.dev) { this.dev = d; this.a.key(keyCap(this.c, KEY_A)); this.ult.key(keyCap(this.c, 'r')); this.dash.key(keyCap(this.c, 'dash')); }
  }
}
/** sunfruit, troll cap, ward …: a round picture with its time running out around it */
export class Buffs extends View {
  private m = new Map<BuffId, { el: HTMLElement; ring: HTMLElement; n: HTMLElement }>();
  constructor(private c: Ctx) { super('n-buffs'); }
  protected build(): void { this.m.clear(); }
  update(): void {
    const x = mine(this.c); if (!x) return; if (!x.buffs.length && !this.m.size) return;
    for (const b of x.buffs) { let k = this.m.get(b.id); if (!k) { const ring = h('i.n-ring'), n = h('b.num'), e = h('div.n-buff', { title: t(N.buffs[b.id]), 'aria-label': t(N.buffs[b.id]), html: buffIcon(b.id, 'sm') }, n); e.prepend(ring); k = { el: e, ring, n }; this.m.set(b.id, k); this.root.append(e); } setVar(k.ring, '--f', q(b.dur > 0 ? b.t / b.dur : 1, 40)); setText(k.n, b.t > 99 ? '' : Math.ceil(b.t)); setClass(k.el, 'soon', b.t < 2.5); }
    if (this.m.size > x.buffs.length) for (const [id, k] of this.m) if (!x.buffs.some((b) => b.id === id)) { k.el.remove(); this.m.delete(id); }
  }
}
export class Thumbs extends View {
  private base!: HTMLElement; private knob!: HTMLElement; private d!: AbilityDial; private a!: AbilityDial; private r!: AbilityDial; private hand!: AbilityDial; private hero = '';
  constructor(private c: Ctx) { super('n-touch.touch'.replace('.', ' ')); }
  tile(a: Act): HTMLElement { return (a === 'dash' ? this.d : a === 'a' ? this.a : this.r).root; }
  protected build(): void {
    this.hero = ''; const f = (a: Action) => (down: boolean): void => this.c.input?.virtual(0, a, down); this.knob = h('i.knob'); this.base = h('div.stick', null, this.knob); this.d = new AbilityDial('dash', uiIcon('dash'), t(N.hud.dash), 'td', f('dash')); this.a = new AbilityDial(KEY_A, uiIcon('arrowrain'), t(N.hud.ability), 'n-ta', f(KEY_A)); this.a.root.hidden = true; this.r = new AbilityDial('r', uiIcon('hunt'), 'R', 'n-tr', f('r')); this.hand = new AbilityDial('interact', uiIcon('hand'), t(N.hud.near), 'th', f('interact')); this.root.append(this.base, this.hand.root, this.a.root, this.r.root, this.d.root); this.base.hidden = true;
  }
  update(): void {
    const on = isTouch(this.c); setHidden(this.root, !on); if (!on || !this.c.input) return; const st = this.c.input.stick; setHidden(this.base, !st.active); if (st.active) { move(this.base, `translate(${st.ox}px, ${st.oy}px)`); const l = Math.hypot(st.x, st.y) || 1, k = Math.min(1, l) * st.r * 0.62; move(this.knob, `translate(${((st.x / l) * k).toFixed(1)}px, ${((st.y / l) * k).toFixed(1)}px)`); }
    const x = mine(this.c); if (!x) return; const here = x.state === 'alive'; if (x.hero !== this.hero) { this.hero = x.hero; this.r.icon(ultIcon(x.hero), t(FIGURES[x.hero].ult.name)); const A = abilityTile(x.hero); if (A) this.a.icon(uiIcon(A.icon), t(A.name)); }
    const A = abilityClock(x, this.c.s.time); setHidden(this.a.root, !A); setClass(this.root, 'four', !!A); if (A) { this.a.update(Math.min(1, A.left / A.of), A.left > 1 ? A.left : 0, here); setClass(this.a.root, 'again', A.again && here); }
    this.d.update(x.dashCdMax > 0 ? Math.max(0, x.dashCd / x.dashCdMax) : 0, 0, here); this.r.update(x.ultT > 0 ? 0 : 1 - Math.min(1, x.ult), 0, here); setClass(this.r.root, 'charged', x.ult >= 0.999); setClass(this.hand.root, 'live', here && x.near >= 0);
  }
}
