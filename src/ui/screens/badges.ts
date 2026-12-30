import { ACHIEVEMENTS } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { thingIcon } from '../icons-things';
import { icon } from '../icons';
import { Screen, headRow } from './screen';

/** Enamel badges on ribbon, pinned to felt. */
export class BadgesScreen extends Screen {
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'badges'); }
  protected build(): void {
    const B = S.badges, p = this.ui.store.profile, got = new Set(p.achievements); const list = [...ACHIEVEMENTS].sort((a, b) => Number(got.has(b.id)) - Number(got.has(a.id)));
    this.root.append(headRow(t(B.title), () => this.close(), h('span.total.num', null, h('span', { html: icon('trophy') }), t(B.n, { n: got.size, m: ACHIEVEMENTS.length })), t(B.sub)), h('div.felt.board', null, h('ul.scroll.cue', null, list.map((a, i) => { const has = got.has(a.id), hid = !has && a.secret; const pr = !has && a.progress ? a.progress(p) : 0; return h('li', { class: has ? 'has' : '', tabindex: 0, 'data-auto': i === 0 }, h('div.medal', null, h('i.rib'), h('span.disc', { html: hid ? icon('lock') : thingIcon(a.icon) })), h('div', null, h('b', null, hid ? t(B.secret) : t(a.name)), h('p', null, hid ? t(B.secretSub) : t(a.desc)), pr > 0 ? h('span.pbar', { style: { '--p': pr.toFixed(3) } }, h('i')) : null)); }))));
  }
}
