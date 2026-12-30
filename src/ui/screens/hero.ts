import type { HeroId } from '@/sim/types';
import { HERO_IDS } from '@/sim/types';
import { HEROES, totalStars, unlockedHeroes } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { ABILITY_ICON, heroIcon, icon } from '../icons';
import { button } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';

/** Four figures; the chosen one stands under a glass bell (the app draws it in 3D there, else an engraving does the job). */
export class HeroScreen extends Screen {
  private hero: HeroId; private color: number; private raf = 0; private bell!: HTMLElement;
  constructor(private f: MenuFlow, private slot = 0, private onPick?: (h: HeroId, color: number) => void, now?: { hero: HeroId; color: number }) { super(f.ui, f.o.portrait ? 'herosel lit' : 'herosel'); const d = f.ui.store.data; this.hero = now?.hero ?? d.hero; this.color = now?.color ?? d.color; f.o.backdrop?.(f.levelId, 'hero'); }
  protected build(): void {
    const H = S.hero, d = HEROES[this.hero], open = unlockedHeroes(this.ui.store.profile), lit = open.includes(this.hero), have = totalStars(this.ui.store.profile); const pc = `var(--p${this.color})`;
    const figs = h('div.figs', { role: 'radiogroup', 'aria-label': t(H.title) }, HERO_IDS.map((id) => { const ok = open.includes(id); return h('button.figbtn', { role: 'radio', 'aria-checked': String(id === this.hero), class: ok ? '' : 'locked', 'data-k': id, 'data-auto': id === this.hero, 'data-snd': 'dial', on: { click: () => { this.hero = id; this.rebuild(); }, focus: () => { if (this.ui.root.classList.contains('v-nav') && this.hero !== id) { this.hero = id; this.rebuild(); } } } }, h('span.port.mc', { style: { '--pc': id === this.hero ? pc : 'var(--brass)' }, html: heroIcon(id) }), h('span.fn', null, h('b', null, t(HEROES[id].name)), ok ? null : h('small', null, h('span', { html: icon('starSolid', 'sm') }), HEROES[id].stars))); }));
    this.bell = h('div.belljar', { style: { '--pc': pc }, class: `${lit ? '' : 'islocked'} ${this.f.o.portrait ? 'live' : ''}` }, h('div.jarfig', { html: this.f.o.portrait ? '' : heroIcon(this.hero) }), h('i.glassdome'), h('i.base'));
    const pips = (n: number): HTMLElement => h('span.pips', { role: 'img', 'aria-label': `${n}/5` }, Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
    const ab = (ic: string, l: string, n: string, x: string): HTMLElement => h('li', null, h('span.abi', { html: ic }), h('div', null, h('b', null, n, h('small', null, l)), h('p', null, x)));
    const ribbons = h('div.ribbons', { role: 'radiogroup', 'aria-label': t(H.colour) }, [0, 1, 2, 3].map((i) => h('button', { role: 'radio', 'aria-checked': String(i === this.color), 'aria-label': t(H.colours[i]), title: t(H.colours[i]), 'data-k': 'c' + i, 'data-snd': 'switch', style: { '--pc': `var(--p${i})` }, on: { click: () => { this.color = i; this.rebuild(); } } })));
    const take = button(lit ? t(H.choose, { name: t(d.name) }) : t(H.unlock, { n: d.stars }), { kind: 'brass', size: 'big', disabled: !lit, snd: 'tie', on: () => { if (this.onPick) this.onPick(this.hero, this.color); else this.f.setHero(this.hero, this.color); this.close(); } }); take.dataset.k = 'take';
    this.root.append(headRow(t(H.title), () => this.close()), h('div.herogrid', null, figs, h('div.jarcol', null, this.bell, ribbons),
      h('div.herocol', null, h('article.paper.ruled.hlabel', null, h('div.scroll.cue', null, h('small.fig', null, t(d.object)), h('h2', null, t(d.name)), h('p', null, t(d.desc)),
        h('dl.rates', null, ([['power', H.power], ['reach', H.reach], ['crowd', H.crowd], ['toughness', H.toughness], ['support', H.support]] as const).map(([k, l]) => h('div', null, h('dt', null, t(l)), h('dd', null, pips(d.ratings[k]))))),
        h('ul.abils', null, ab(icon('bow'), t(H.bow), t(d.bow.name), t(d.bow.desc)), ab(icon(ABILITY_ICON[this.hero].q), t(H.ability), t(d.q.name), t(d.q.desc)), ab(icon(ABILITY_ICON[this.hero].r), t(H.great), t(d.r.name), t(d.r.desc))))),
        h('div.go', null, lit ? null : h('span.have', null, t(H.have, { n: have })), take))));
    void this.slot; this.place();
  }
  private place(): void { const p = this.f.o.portrait; if (!p) return; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => { if (!this.alive || this.root.hidden) return; p(this.hero, this.bell.querySelector('.jarfig')!.getBoundingClientRect(), this.color);
    // the page's dark felt opens softly around the bell, so the figure behind it stands in full light
    const r = this.bell.getBoundingClientRect(), o = this.root.getBoundingClientRect(), k = o.width / (this.root.offsetWidth || 1); const st = this.root.style; st.setProperty('--jx', `${(r.left + r.width / 2 - o.left) / k}px`); st.setProperty('--jy', `${(r.top + r.height * 0.47 - o.top) / k}px`); st.setProperty('--jw', `${(r.width * 0.86) / k}px`); st.setProperty('--jh', `${(r.height * 0.74) / k}px`); }); }
  private sz = ''; override tick(): void { const k = innerWidth + 'x' + innerHeight; if (k !== this.sz) { this.sz = k; this.place(); } }
  protected override onDispose(): void { cancelAnimationFrame(this.raf); this.f.o.portrait?.(null, null, 0); }
}
