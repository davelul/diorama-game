/** What one carries: six weapons that fill up again, six passive things, and the curiosities. Rebuilt when something in it changes, otherwise only the fill moves. */
import { View, h, replay, setClass, t } from '@/ui/dom';
import type { OwnedWeapon, SwarmHero } from '../../types';
import { rulesOf } from '../../content/nights';
import { MAX_PASSIVE, MAX_WEAPON, hopes, passiveName, relicName, tooEarly, weaponName } from '../book';
import { passiveIcon, relicIcon, weaponIcon } from '../icons';
import { N } from '../strings';
import { mine, move, type Ctx } from './ctx';

export const pips = (n: number, max: number, cls = ''): HTMLElement => h('span.n-pips', { class: cls }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
export class Bag extends View {
  private fills: HTMLElement[] = []; private cells: HTMLElement[] = []; private key = -1; private last: number[] = []; private t = 0; private more = 8; private slots = 6;
  constructor(private c: Ctx) { super('n-bag'); }
  protected build(): void { this.slots = rulesOf(this.c.s).slots; this.key = -1; this.fills = []; this.cells = []; }
  /** a number that changes when anything one owns does; no text is made */
  private sum(x: SwarmHero): number { let k = x.relics.length * 7919 + x.weapons.length * 104729 + x.passives.length; for (const w of x.weapons) k = (k * 31 + w.level * 3 + (w.evolved ? 1 : 0)) % 2147483647; for (const p of x.passives) k = (k * 37 + p.level) % 2147483647; return k; }
  update(dt: number): void {
    const x = mine(this.c); if (!x) return; if ((this.t -= dt) <= 0) { this.t = 0.15; const k = this.sum(x) + (tooEarly(this.c.s.time, x) ? 0 : 0.5); if (k !== this.key) { this.key = k; this.fill(x); } }
    for (let i = 0; i < this.fills.length; i++) { const w = x.weapons[i]; if (!w) continue; const p = w.cdMax > 0.05 ? 1 - Math.min(1, Math.max(0, w.cd / w.cdMax)) : 1, q = Math.round(p * 24) / 24; move(this.fills[i], `scaleY(${q})`); if (q < (this.last[i] ?? 0) - 0.5 && w.cdMax > 0.9) { const c = this.cells[i], odd = c.classList.contains('fired'); c.classList.toggle('fired', !odd); c.classList.toggle('fired2', odd); /* two names for one hop: it begins again without asking the browser to lay out the page */ } this.last[i] = q; }
  }
  private fill(x: SwarmHero): void {
    this.fills = []; this.cells = []; const H = hopes(x), W = Array.from({ length: Math.max(this.slots, x.weapons.length) }, (_, i) => this.weapon(x.weapons[i], H[i]?.ready && !tooEarly(this.c.s.time, x))), P = Array.from({ length: Math.max(this.slots, x.passives.length) }, (_, i) => { const p = x.passives[i]; return p ? h('li.n-p', { title: t(passiveName(p.id)), 'aria-label': `${t(passiveName(p.id))}, ${p.level}`, html: passiveIcon(p.id, 'sm') }, pips(p.level, MAX_PASSIVE)) : h('li.n-p.nil'); });
    const R = x.relics.slice(0, this.more).map((id) => h('li', { title: t(relicName(id)), 'aria-label': t(relicName(id)), html: relicIcon(id, 'sm') })); if (x.relics.length > this.more) R.push(h('li.num', null, `+${x.relics.length - this.more}`));
    this.root.replaceChildren(h('ul.n-ws', { 'aria-label': t(N.hud.weapons) }, W), h('ul.n-ps', { 'aria-label': t(N.hud.passives) }, P), ...(R.length ? [h('ul.n-rs', { 'aria-label': t(N.hud.relics) }, R)] : []));
  }
  private weapon(w: OwnedWeapon | undefined, ready = false): HTMLElement {
    if (!w) return h('li.n-w.nil'); const f = h('i.n-cd'); const cell = h('li.n-w', { class: `${w.evolved ? 'evo' : ''}${ready ? ' ready' : ''}`, title: t(weaponName(w.id, w.evolved)), 'aria-label': `${t(weaponName(w.id, w.evolved))}, ${w.level}` }, h('i.n-face', null, f), h('span', { html: weaponIcon(w.id, w.evolved, 'sm') }), w.evolved ? h('i.n-gem') : pips(w.level, MAX_WEAPON)); this.fills.push(f); this.cells.push(cell); return cell;
  }
  /** something new came in: that tile hops */ hop(id: string): void { const x = mine(this.c); if (!x) return; this.t = 0; this.update(0); const i = x.weapons.findIndex((w) => w.id === id); if (i >= 0 && this.cells[i]) { this.cells[i].classList.remove('fired', 'fired2'); replay(this.cells[i], 'new'); } }
}
