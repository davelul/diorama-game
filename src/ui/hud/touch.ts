/** Thumbs: a stick that appears where you put your left thumb, and a fan of tiles under the right one. */
import type { GameState } from '@/sim/types';
import type { InputManager } from '@/core/input';
import { View, h, setClass, setHidden, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, icon } from '../icons';
import { qAbility, qPart, qWait, rAbility } from '@/content/heroes/keys';
import { AbilityDial } from './cluster';

export class TouchControls extends View {
  private base!: HTMLElement; private knob!: HTMLElement; private d!: AbilityDial; private q!: AbilityDial; private r!: AbilityDial; private hand!: HTMLButtonElement; private hero = '';
  constructor(private o: { input: InputManager; slot: number }) { super('touch'); }
  tile(a: 'q' | 'r' | 'dash'): HTMLElement { return (a === 'q' ? this.q : a === 'r' ? this.r : this.d).root; }
  protected build(): void {
    this.hero = ''; const f = (a: 'dash' | 'q' | 'r' | 'interact') => (down: boolean): void => this.o.input.virtual(0, a, down);
    this.knob = h('i.knob'); this.base = h('div.stick', null, this.knob); this.d = new AbilityDial('dash', icon('dash'), t(S.hud.dash), 'td', f('dash')); this.q = new AbilityDial('q', icon('arrowrain'), 'Q', 'tq', f('q')); this.r = new AbilityDial('r', icon('hunt'), 'R', 'tr', f('r'));
    this.hand = new AbilityDial('interact', icon('hand'), t(S.actions.interact), 'th', f('interact')).root; this.root.append(this.base, this.hand, this.r.root, this.q.root, this.d.root); this.base.hidden = true;
  }
  update(s: GameState): void {
    const st = this.o.input.stick; setHidden(this.base, !st.active); if (st.active) { this.base.style.transform = `translate(${st.ox}px, ${st.oy}px)`; const l = Math.hypot(st.x, st.y) || 1, k = Math.min(1, l) * st.r * 0.62; this.knob.style.transform = `translate(${((st.x / l) * k).toFixed(1)}px, ${((st.y / l) * k).toFixed(1)}px)`; }
    const x = s.heroes[this.o.slot]; if (!x) return; const here = x.state === 'alive'; if (x.hero !== this.hero) { this.hero = x.hero; const ic = ABILITY_ICON[x.hero]; this.q.icon(icon(ic.q), t(qAbility(x).name)); this.r.icon(icon(ic.r), t(rAbility(x).name)); }
    this.d.update(x.dashCdMax ? x.dashCd / x.dashCdMax : 0, 0, here); this.q.update(qPart(x), qWait(x), here); this.r.update(Math.max(0, 1 - x.rCharge), 0, here); setClass(this.r.root, 'charged', x.rCharge >= 0.999); setClass(this.hand, 'live', here && (x.nearPlot >= 0 || x.nearMech >= 0 || !!x.nearLamp));
  }
}
