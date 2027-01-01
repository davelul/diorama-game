import type { HeroId } from '@/sim/types';
import { abilityOf, abilityText, HEROES, heroesBuilt, starsToOpen, totalStars, unlockedHeroes } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, ARMS, icon } from '../icons';
import { heroPic } from '../pictures';
import { button } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';

/** Six figures: those three who are there from the start (one bow, one sword, one pen) and three who come out of the drawer; the chosen one stands under a glass bell (the app draws it in 3D there, else an engraving does the job). */
export class HeroScreen extends Screen {
  private hero: HeroId; private color: number; private raf = 0; private bell!: HTMLElement;
  constructor(private f: MenuFlow) { super(f.ui, f.o.portrait ? 'page herosel lit' : 'page herosel'); const d = f.ui.store.data; this.hero = d.hero; this.color = d.color; f.look(f.levelId, 'hero'); }
  protected build(): void {
    const H = S.hero, d = HEROES[this.hero], Q = abilityOf(this.hero, d.echo), R = abilityOf(this.hero, 'r'), open = unlockedHeroes(this.ui.store.profile), lit = open.includes(this.hero), have = totalStars(this.ui.store.profile); const pc = `var(--p${this.color})`;
    const figs = h('div.figs', { role: 'radiogroup', 'aria-label': t(H.title) }, heroesBuilt().map((id) => { const ok = open.includes(id); return h('button.figbtn', { role: 'radio', 'aria-checked': String(id === this.hero), class: ok ? '' : 'locked', 'data-k': id, 'data-auto': id === this.hero, 'data-snd': 'dial', on: { click: () => { this.hero = id; this.rebuild(); }, focus: () => { if (this.ui.root.classList.contains('v-nav') && this.hero !== id) { this.hero = id; this.rebuild(); } } } }, h('span.mc', { style: { '--pc': id === this.hero ? pc : 'var(--ink-4)' }, html: heroPic(id) }), h('span.figname', null, h('b', null, t(HEROES[id].name)), ok ? h('small', null, h('span', { html: icon(ARMS[id], 'sm') }), t(H.arms[ARMS[id]])) : h('small', null, h('span', { html: icon('starSolid', 'sm') }), starsToOpen(id)))); }));
    this.bell = h('div.belljar', { style: { '--pc': pc }, class: `${lit ? '' : 'islocked'} ${this.f.o.portrait ? 'live' : ''}` }, h('i.rays'), h('div.jarfig', { html: this.f.o.portrait ? '' : heroPic(this.hero) }));
    const pips = (n: number): HTMLElement => h('span.pips', { role: 'img', 'aria-label': `${n}/5` }, Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
    const ab = (ic: string, l: string, n: string, x: string): HTMLElement => h('li', null, h('span.abi', { html: ic }), h('div', null, h('b', null, n, h('small', null, l)), h('p', null, x)));
    const ribbons = h('div.ribbons', { role: 'radiogroup', 'aria-label': t(H.colour) }, [0, 1, 2, 3].map((i) => h('button', { role: 'radio', 'aria-checked': String(i === this.color), 'aria-label': t(H.colours[i]), title: t(H.colours[i]), 'data-k': 'c' + i, 'data-snd': 'switch', style: { '--pc': `var(--p${i})` }, on: { click: () => { this.color = i; this.rebuild(); } } })));
    const take = button(lit ? t(H.choose, { name: t(d.name) }) : t(H.unlock, { n: starsToOpen(this.hero) }), { kind: 'brass', size: 'big', disabled: !lit, snd: 'tie', on: () => { this.f.setHero(this.hero, this.color); this.close(); } }); take.dataset.k = 'take';
    this.root.append(headRow(t(H.title), () => this.close()), h('div.herogrid', null, figs, h('div.jarcol', null, this.bell, ribbons),
      h('div.herocol', null, h('article.pnl.paper.hlabel', null, h('div.scroll.cue', null, h('small.latin', null, t(d.role)), h('h2', null, t(d.name)), h('p', null, t(d.desc)),
        h('dl.rates', null, ([['power', H.power], ['reach', H.reach], ['crowd', H.crowd], ['control', H.control], ['support', H.support]] as const).map(([k, l]) => h('div', null, h('dt', null, t(l)), h('dd', null, pips(d.ratings[k]))))),
        h('ul.abils', null, ab(icon(ARMS[this.hero]), t(H.arms[ARMS[this.hero]]), t(d.bow.name), t(d.bow.desc)), ab(icon(ABILITY_ICON[this.hero].q), t(H.ability), t(Q.name), t(abilityText(Q, 2))), ab(icon(ABILITY_ICON[this.hero].r), t(H.great), t(R.name), t(abilityText(R, 2)))))),
        h('div.go', null, lit ? null : h('span.have', null, t(H.have, { n: have })), take))));
    this.place();
  }
  private place(): void { const p = this.f.o.portrait; if (!p) return; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => { if (!this.alive || this.root.hidden) return; p(this.hero, this.bell.querySelector('.jarfig')!.getBoundingClientRect(), this.color); }); }
  private sz = ''; override tick(): void { const k = innerWidth + 'x' + innerHeight; if (k !== this.sz) { this.sz = k; this.place(); } }
  protected override onDispose(): void { cancelAnimationFrame(this.raf); this.f.o.portrait?.(null, null, 0); }
}
