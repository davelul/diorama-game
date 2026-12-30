/** Thumbs: a stick that appears where you put your left thumb, and a hand of dials under the right one. */
import type { GameState } from '@/sim/types';
import { HEROES } from '@/content';
import type { InputManager } from '@/core/input';
import { View, el, h, setClass, setHidden, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, icon } from '../icons';
import { AbilityDial } from './cluster';

export class TouchControls extends View {
  private base!: HTMLElement; private knob!: HTMLElement; private d!: AbilityDial; private q!: AbilityDial; private r!: AbilityDial; private hand!: HTMLButtonElement; private hero = '';
  constructor(private o: { input: InputManager; slot: number }) { super('touch'); }
  protected build(): void {
    this.hero = ''; const f = (a: 'dash' | 'q' | 'r' | 'interact') => (down: boolean): void => this.o.input.virtual(0, a, down);
    this.knob = h('i.knob'); this.base = h('div.stick', null, this.knob); this.d = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 'td', f('dash')); this.q = new AbilityDial('q', icon('arrowrain'), 'Q', 'tq', f('q')); this.r = new AbilityDial('r', icon('hunt'), 'R', 'tr', f('r'));
    this.hand = new AbilityDial('interact', icon('hand'), t(S.actions.interact), 'th', f('interact')).root; this.root.append(this.base, this.hand, this.r.root, this.q.root, this.d.root); this.base.hidden = true;
  }
  update(s: GameState): void {
    const st = this.o.input.stick; setHidden(this.base, !st.active); if (st.active) { this.base.style.transform = `translate(${st.ox}px, ${st.oy}px)`; const l = Math.hypot(st.x, st.y) || 1, k = Math.min(1, l) * st.r * 0.62; this.knob.style.transform = `translate(${((st.x / l) * k).toFixed(1)}px, ${((st.y / l) * k).toFixed(1)}px)`; }
    const x = s.heroes[this.o.slot]; if (!x) return; const dead = x.state !== 'alive';
    if (x.hero !== this.hero) { this.hero = x.hero; this.q.root.querySelector('.ico')!.replaceWith(el(icon(ABILITY_ICON[x.hero].q))); this.r.root.querySelector('.ico')!.replaceWith(el(icon(ABILITY_ICON[x.hero].r))); this.q.root.setAttribute('aria-label', t(HEROES[x.hero].q.name)); this.r.root.setAttribute('aria-label', t(HEROES[x.hero].r.name)); }
    this.d.update(x.dashCdMax ? x.dashCd / x.dashCdMax : 0, 0, !dead); this.q.update(x.qCdMax ? x.qCd / x.qCdMax : 0, x.qCd, !dead); this.r.update(1 - x.rCharge, 0, !dead); setClass(this.r.root, 'charged', x.rCharge >= 0.999);
    setClass(this.hand, 'live', !dead && (x.nearPlot >= 0 || x.nearMech >= 0));
  }
}
