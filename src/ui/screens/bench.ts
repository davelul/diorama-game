import { PERKS, canBuyPerk, perksCost, returnPerk, benchStars, type PerkDef } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { thingIcon } from '../icons-things';
import { button, holdButton, uiBus } from '../widgets';
import { Screen, headRow } from './screen';

const GROUPS: PerkDef['group'][] = ['bow', 'body', 'purse', 'lamp', 'tools', 'charms'];
const depth = (p: PerkDef): number => (p.requires && PERKS[p.requires] ? 1 + depth(PERKS[p.requires]!) : 0);
/** Pegboard with painted outlines: what is missing is as easy to see as in any tidy workshop. */
export class BenchScreen extends Screen {
  private sel = ''; private hung = '';
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'page bench'); }
  protected build(): void {
    const B = S.bench, p = this.ui.store.profile, have = benchStars(p) - perksCost(p.perks), all = Object.values(PERKS) as PerkDef[]; this.sel ||= all.find((x) => canBuyPerk(x.id, p.perks, benchStars(p)))?.id ?? all[0].id; const cur = PERKS[this.sel]!;
    const show = (id: string): void => { if (this.sel !== id) { this.sel = id; this.rebuild(); } };
    const tool = (x: PerkDef): HTMLElement => { const own = p.perks.includes(x.id), can = canBuyPerk(x.id, p.perks, benchStars(p)), shut = (!!x.requires && !p.perks.includes(x.requires)) || (!!x.not && p.perks.includes(x.not)); return h('button.tool', { class: `${own ? 'own' : can ? 'can' : ''} ${shut ? 'shut' : ''} ${x.id === this.sel ? 'sel' : ''} ${this.hung === x.id ? 'hung' : ''} ${x.requires ? 'child' : ''}`, 'data-k': x.id, 'data-auto': x.id === this.sel, 'data-snd': 'dial', 'aria-label': `${t(x.name)}. ${t(x.desc)} ${own ? t(B.owned) : t(B.cost, { n: x.cost })}`, on: { click: () => { if (x.id === this.sel && can) this.buy(x.id); else show(x.id); }, focus: () => { if (this.ui.root.classList.contains('v-nav')) show(x.id); } } }, h('span.shape', { html: thingIcon(x.icon) }), x.not && !own ? h('i.orb', null, t(S.lobby.or)) : null, own ? null : h('span.price.num', null, String(x.cost), h('span', { html: icon('starSolid') }))); };
    const own = p.perks.includes(cur.id), can = canBuyPerk(cur.id, p.perks, benchStars(p)); const need = cur.requires && !p.perks.includes(cur.requires) ? PERKS[cur.requires]! : null, other = cur.not ? PERKS[cur.not] : null, barred = !!other && !own && p.perks.includes(other.id);
    const back = own ? perksCost(p.perks) - perksCost(returnPerk(cur.id, p.perks)) : 0, tied = back > cur.cost; const buy = own ? h('div.owned', null, h('p.inuse', null, h('span', { html: icon('check') }), t(B.owned)), button(t(B.back, { n: back }), { size: 'small', snd: 'switch', on: () => this.giveBack(cur.id) }), tied ? h('small', null, t(B.backMore)) : null) : button(barred ? t(B.barred, { name: t(other!.name) }) : need ? t(B.needs, { name: t(need.name) }) : can ? t(B.buy) : t(B.short, { n: cur.cost - have }), { kind: 'brass', size: 'big', disabled: !can, snd: 'stamp', on: () => this.buy(cur.id) }); if (!own) buy.dataset.k = 'buy';
    this.root.append(headRow(t(B.title), () => this.close(), h('span.total.num', null, h('span', { html: icon('starSolid') }), t(B.have, { n: have })), t(B.sub)), h('div.benchgrid', null,
      h('div.scroll.peg', null, GROUPS.map((g) => h('section', null, h('h2', null, t(B.groups[g])), h('div.tools', null, all.filter((x) => x.group === g).sort((a, b) => depth(a) - depth(b)).map(tool))))),
      h('div.benchside', null, h('article.pnl.paper', null, h('span.big', { html: thingIcon(cur.icon) }), h('small.latin', null, t(cur.scope === 'team' ? B.team : B.hero)), h('h2', null, t(cur.name)), h('p', null, t(cur.desc)), other ? h('p.choice', null, h('span', { html: thingIcon(other.icon) }), h('span', null, h('b', null, t(B.either, { name: t(other.name) })), h('small', null, t(other.desc)))) : null), h('div.go', null, buy), p.perks.length ? h('div.undo', null, holdButton(t(B.reset), { size: 'small', on: () => { this.ui.store.update((d) => { d.profile.perks = []; }); this.rebuild(); } }), h('small', null, t(B.resetSub))) : null)));
    this.hung = '';
  }
  private giveBack(id: string): void { this.ui.store.update((d) => { d.profile.perks = returnPerk(id, d.profile.perks); }); this.rebuild(); }
  private buy(id: string): void { const p = this.ui.store.profile; if (!canBuyPerk(id, p.perks, benchStars(p))) { uiBus.sound('deny'); return; } this.ui.store.update((d) => { d.profile.perks = [...d.profile.perks, id]; }); this.hung = id; uiBus.sound('coin'); this.rebuild(); }
}
