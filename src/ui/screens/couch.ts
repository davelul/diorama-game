import type { HeroId } from '@/sim/types';
import { HERO_IDS } from '@/sim/types';
import type { Device } from '@/core/input';
import { HEROES, unlockedHeroes } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon } from '../icons';
import { button, richText, uiBus } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';
import { HeroScreen } from './hero';

export interface Seat { device: Device; hero: HeroId; color: number; name: string }
/** Four hooks by the cabinet door. Whoever presses a button gets a coat tag. */
export class CouchScreen extends Screen {
  constructor(private f: MenuFlow) { super(f.ui, 'couch'); if (!f.seats.length) f.seats = [{ device: { kind: 'kb', scheme: 'left' }, hero: f.ui.store.data.hero, color: f.ui.store.data.color, name: '' }]; this.sync(); }
  private same = (a: Device, b: Device): boolean => a.kind === b.kind && (a.kind === 'kb' ? a.scheme === (b as typeof a).scheme : a.kind === 'pad' ? a.index === (b as typeof a).index : true);
  /** one on the keyboard has it whole; two share it */
  private sync(): void { const inp = this.ui.input; for (let i = 0; i < 4; i++) { const s = this.f.seats[i]; if (s) inp.assign(i, s.device); else inp.unassign(i); } }
  private add(d: Device): void {
    const f = this.f; if (f.seats.length >= 4 || f.seats.some((s) => this.same(s.device, d))) return; const used = f.seats.map((s) => s.color), heroes = unlockedHeroes(this.ui.store.profile);
    f.seats.push({ device: d, hero: heroes.find((x) => !f.seats.some((s) => s.hero === x)) ?? heroes[0], color: [0, 1, 2, 3].find((c) => !used.includes(c)) ?? 0, name: '' }); this.sync(); uiBus.sound('tie'); this.rebuild(); this.ui.nav.focusFirst();
  }
  protected override onMount(): void { this.ui.input.onJoin = (d) => this.add(d); }
  protected override onDispose(): void { this.ui.input.onJoin = null; }
  protected build(): void {
    const C = S.couch, f = this.f; const dev = (d: Device): [string, string] => (d.kind === 'pad' ? ['pad', t(C.pad, { n: d.index + 1 })] : d.kind === 'kb' ? ['kbd', t(d.scheme === 'left' ? C.kbLeft : C.kbRight)] : ['kbd', t(C.kb)]);
    const cycle = (s: Seat, n: number): void => { const l = HERO_IDS.filter((x) => unlockedHeroes(this.ui.store.profile).includes(x)); s.hero = l[(l.indexOf(s.hero) + n + l.length) % l.length]; uiBus.sound('dial'); this.rebuild(); };
    const free = (scheme: 'left' | 'right'): boolean => !f.seats.some((x) => x.device.kind === 'kb' && x.device.scheme === scheme);
    this.root.append(headRow(t(C.title), () => this.leave(), null, t(C.sub)), h('div.hooks', null, h('i.board.walnut'), [0, 1, 2, 3].map((i) => {
      const s = f.seats[i]; if (!s) return h('div.hook', { class: i === f.seats.length ? 'next' : '' }, h('i.peg'), i === f.seats.length ? h('div.vacant', null, h('span.port.mc', { html: icon('person') }), h('b', null, t(C.empty)), free('right') ? h('p', null, richText(t(C.join), { key: '<kbd class="key">Enter</kbd>' })) : null, h('small', null, t(C.joinPad)), h('div.joinrow', null, (['left', 'right'] as const).filter(free).map((scheme) => button(t(scheme === 'left' ? C.kbLeft : C.kbRight), { size: 'small', icon: 'kbd', auto: f.seats.length < 2, on: () => this.add({ kind: 'kb', scheme }) })))) : h('div.vacant.dim', null, h('span.port.mc', { html: icon('person') }), h('b', null, t(C.empty))));
      const [ic, l] = dev(s.device); return h('div.hook.taken', { style: { '--pc': `var(--p${s.color})`, '--i': i } }, h('i.peg'), h('i.string'), h('div.paper.coat', null, h('i.eyelet'), h('span.ribbon'), h('small.fig', null, t(S.common.player, { n: i + 1 })), h('div.pickh', null, button(null, { icon: 'back', title: t(S.actions.prev), kind: 'ghost', size: 'small', on: () => cycle(s, -1) }), h('span.port.mc', { html: heroIcon(s.hero) }), button(null, { icon: 'next', title: t(S.actions.next), kind: 'ghost', size: 'small', on: () => cycle(s, 1) })), h('b.hn', null, t(HEROES[s.hero].name)), h('p.dev', null, h('span', { html: icon(ic as 'pad') }), l),
        h('div.crow', null, button(t(C.change), { kind: 'ghost', size: 'small', on: () => this.ui.open(new HeroScreen(f, i, (hero, color) => { const o = f.seats.find((x) => x !== s && x.color === color); if (o) o.color = s.color; s.hero = hero; s.color = color; if (i === 0) f.setHero(hero, color); }, { hero: s.hero, color: s.color })) }), i > 0 || f.seats.length > 1 ? button(t(C.leave), { kind: 'ghost', size: 'small', on: () => { f.seats.splice(i, 1); this.sync(); this.rebuild(); } }) : null)));
    })), h('div.foot', null, button(t(C.start), { kind: 'brass', size: 'big', auto: true, disabled: f.seats.length < 2, on: () => { f.party = 'couch'; this.close(); } })));
  }
  private leave(): void { this.f.setParty('solo'); this.f.seats = []; this.close(); }
  override onReturn(): void { this.rebuild(); }
}
