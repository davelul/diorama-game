import { ACHIEVEMENTS } from '@/content';
import { el, h, t } from '../dom';
import { S } from '../strings';
import { thingIcon } from '../icons-things';
import { icon } from '../icons';
import { Screen, headRow } from './screen';

/** What one has done that others will not believe: crests, the last one won first, then whatever is nearest. */
export class BadgesScreen extends Screen {
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'page badges'); }
  protected build(): void {
    const B = S.badges, p = this.ui.store.profile, won = p.achievements, near = (a: (typeof ACHIEVEMENTS)[number]): number => (a.progress ? Math.min(1, a.progress(p)) : 0), list = [...ACHIEVEMENTS].sort((a, b) => won.indexOf(b.id) - won.indexOf(a.id) || Number(!!a.secret) - Number(!!b.secret) || near(b) - near(a));
    this.root.append(headRow(t(B.title), () => this.close(), h('span.total.num', null, h('span', { html: icon('trophy') }), t(B.n, { n: ACHIEVEMENTS.filter((a) => won.includes(a.id)).length, m: ACHIEVEMENTS.length })), t(B.sub)), h('div.board', null, h('ul.scroll.cue', null, list.map((a, i) => {
      const has = won.includes(a.id), hid = !has && !!a.secret, pr = has || hid ? 0 : near(a);
      return h('li', { class: has ? 'has' : hid ? 'hid' : '', tabindex: 0, 'data-k': a.id, 'data-auto': i === 0 || undefined }, h('span.crest', { html: hid ? icon('lock') : thingIcon(a.icon, '', 'feats') }), h('div', null, h('b', null, t(hid ? B.secret : a.name)), h('p', null, t(hid ? B.secretSub : a.desc)), pr > 0 ? h('span.pbar', { style: { '--p': pr.toFixed(3) }, role: 'img', 'aria-label': `${Math.floor(pr * 100)} %` }, h('i')) : null), h('span.worth.num', { title: t(S.wallet.dust, { n: a.dust }) }, has ? el(icon('check', 'sm')) : el(thingIcon('dust', 'sm', 'stars')), has ? null : a.dust));
    }))));
  }
}
