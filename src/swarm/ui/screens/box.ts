/** The Knapsack, opened on a flat stone by the camp fire: two flaps with pockets. Point at something and it lies on the sheet beside them, with what the next step costs; press again and it is packed, and sticks up out of the sack with the rest. */
import { el, h, t } from '@/ui/dom';
import { icon } from '@/ui/icons';
import { Screen, headRow } from '@/ui/screens/screen';
import type { UI } from '@/ui';
import { button, uiBus } from '@/ui/widgets';
import { META, META_BY, buyMeta, drawerOpen, refundMeta, spentMeta, type MetaDef } from '../../content/meta';
import type { SwarmProfile } from '../../content/profile';
import { big, gift, soft } from '../book';
import { claim, errand } from '../rules';
import { dropIcon, metaIcon, sackArt } from '../icons';
import { pips } from '../parts/bag';
import { N } from '../strings';

export const price = (p: SwarmProfile, m: MetaDef): number => ((p.meta[m.id] ?? 0) < m.max ? m.cost[p.meta[m.id] ?? 0] : -1);
/** how many things there is gold for */ export const within = (p: SwarmProfile): number => META.filter((m) => { const c = price(p, m); return c >= 0 && c <= p.gold && drawerOpen(p, m.drawer); }).length;
export const purse = (n: number): HTMLElement => h('span.nd-purse.num', { title: t(N.hud.gold) }, el(dropIcon('coin', 'sm')), big(n));
export class BoxScreen extends Screen {
  private sel = ''; private packed = ''; private sure = false;
  constructor(ui: UI) { super(ui, 'page nd-page nd-box'); }
  protected build(): void {
    const B = N.box, p = this.ui.store.data.swarm, spent = spentMeta(p); this.sel ||= META.find((m) => { const c = price(p, m); return c >= 0 && c <= p.gold; })?.id ?? META[0].id; const cur = META_BY[this.sel], n = p.meta[cur.id] ?? 0, cost = price(p, cur), open = drawerOpen(p, cur.drawer), can = open && cost >= 0 && cost <= p.gold;
    const show = (id: string): void => { if (this.sel !== id) { this.sel = id; this.sure = false; this.rebuild(); } };
    const cell = (m: MetaDef): HTMLElement => { const k = p.meta[m.id] ?? 0, c = price(p, m), shut = !drawerOpen(p, m.drawer), ok = !shut && c >= 0 && c <= p.gold;
      return h('button.nd-cell', { class: `${k ? 'has' : ''} ${c < 0 ? 'full' : ok ? 'can' : ''} ${shut ? 'shut' : ''} ${m.id === this.sel ? 'cur' : ''} ${m.id === this.packed ? 'packed' : ''}`, 'data-k': m.id, 'data-auto': m.id === this.sel, 'data-snd': 'dial', 'aria-label': `${t(m.name)}. ${t(m.desc)} ${t(B.step, { n: k, m: m.max })}. ${c < 0 ? t(B.full) : big(c)}`, on: { click: () => { if (this.sel === m.id && ok) this.buy(m.id); else show(m.id); }, focus: () => { if (this.ui.root.classList.contains('v-nav')) show(m.id); } } },
        h('span.nd-ci', { html: metaIcon(m.id) }), h('b', null, soft(t(m.name))), pips(k, m.max), shut ? h('i.nd-lk', { html: icon('lock', 'sm') }) : c < 0 ? h('i.nd-ok', { html: icon('check', 'sm') }) : h('i.nd-pr.num', null, big(c))); };
    const flap = (d: 1 | 2): HTMLElement => h('section.nd-drawer', { class: `f${d} ${drawerOpen(p, d) ? '' : 'shut'}` }, h('h2', null, t(d === 1 ? B.drawer1 : B.drawer2), drawerOpen(p, d) ? null : h('small', null, t(B.drawer2Lock))), h('div.nd-cells', null, META.filter((m) => m.drawer === d).map(cell)));
    /* what is packed stands in two rows, the newest in front */ const has = META.filter((m) => p.meta[m.id]), stand = has.map((m, i) => { const q = has.length, u = q > 1 ? i / (q - 1) - 0.5 : 0, back = i % 2 === 1 && q > 6; return h('span', { class: m.id === this.packed ? 'new' : '', style: { left: `${50 + u * Math.min(46, q * 8)}%`, top: `${(back ? 19 : 31) + Math.abs(u) * 14}%`, zIndex: back ? '0' : '1', '--a': `${Math.round(u * 44)}deg` }, html: metaIcon(m.id) }); });
    const sack = h('div.nd-sack', { 'aria-hidden': 'true' }, h('div', null, el(sackArt(false)), stand, el(sackArt(true))));
    const act = !open ? h('p.nd-why', null, el(icon('lock', 'sm')), t(B.drawer2Lock)) : cost < 0 ? h('p.nd-why.good', null, el(icon('check', 'sm')), t(B.full)) : button(can ? t(B.buy) : t(B.missing, { n: big(cost - p.gold) }), { kind: 'brass', size: 'big', disabled: !can, snd: 'stamp', on: () => this.buy(cur.id) }); act.dataset.k = 'buy'; if (can) act.append(h('span.nd-cost', null, el(dropIcon('coin', 'sm')), big(cost)));
    this.root.append(headRow(t(B.title), () => this.close(), purse(p.gold), t(B.sub)), h('div.nd-two', null, h('div.scroll.nd-drawers', null, flap(1), flap(2)),
      h('div.nd-side', null, h('article.pnl.paper.nd-sheet', null, h('span.nd-bigi', { html: metaIcon(cur.id) }), h('div', null, h('small.latin', null, t(B.step, { n, m: cur.max })), h('h2', null, t(cur.name)), pips(n, cur.max, 'lg'), h('p', null, t(cur.desc)))), h('div.go', null, n ? button(t(B.back), { size: 'small', snd: 'switch', title: t(B.backSub), on: () => this.back(cur.id) }) : null, act), sack,
        spent ? h('div.nd-undo', null, h('p', null, t(B.spent, { n: big(spent) }), h('small', null, t(B.backSub))), button(this.sure ? t(B.backAllSure, { n: big(spent) }) : t(B.backAll), { size: 'small', kind: this.sure ? 'red' : 'green', on: () => { if (!this.sure) { this.sure = true; uiBus.sound('deny'); this.rebuild(); } else this.back(); } })) : h('p.nd-undo.quiet', null, t(B.empty)))));
    this.packed = '';
  }
  private buy(id: string): void { const q = buyMeta(this.ui.store.data.swarm, id); if (!q) { uiBus.sound('deny'); return; } const c = claim(q); this.ui.store.update((d) => { d.swarm = c.profile; }); for (const e of c.done) { const x = errand(e); if (x) this.ui.toast(`${t(N.report.errands)}: ${t(x.name)}. ${x.gives.map((g) => gift(g.kind, g.id, g.n).name).join(', ')}`, 5000); } this.packed = id; this.sure = false; uiBus.sound('coin'); this.rebuild(); }
  private back(id?: string): void { this.ui.store.update((d) => { d.swarm = refundMeta(d.swarm, id); }); this.sure = false; uiBus.sound('coin'); this.rebuild(); }
}
