import { ENEMY_IDS, type EnemyId } from '@/sim/types';
import { ENEMIES, isPinned } from '@/content';
import { getLang } from '@/core/i18n';
import { h, t } from '../dom';
import { S } from '../strings';
import { pestArt } from '../pests-art';
import { icon } from '../icons';
import { Screen, headRow } from './screen';

/** An entomologist's drawer: felt compartments, brass pins, small labels, and gaps that itch. */
export class DrawerScreen extends Screen {
  private sel: EnemyId;
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'drawer'); this.sel = ENEMY_IDS.find((e) => ui.store.profile.kills[e]) ?? ENEMY_IDS[0]; }
  protected build(): void {
    const D = S.drawer, p = this.ui.store.profile; const kills = (e: EnemyId): number => p.kills[e] ?? 0; const pins = ENEMY_IDS.filter((e) => isPinned(p, e)).length; const show = (e: EnemyId): void => { if (this.sel !== e) { this.sel = e; this.rebuild(); } };
    const cell = (e: EnemyId): HTMLElement => { const k = kills(e), pin = isPinned(p, e), d = ENEMIES[e]; return h('button.cell', { class: `${k ? '' : 'unseen'} ${pin ? 'pinned' : ''} ${d.boss || e === 'stag' ? 'boss' : ''} ${e === this.sel ? 'sel' : ''}`, 'data-k': e, 'data-auto': e === this.sel, 'data-snd': 'dial', 'aria-label': k ? `${t(d.name)}. ${t(D.kills, { n: k })}` : t(D.unseen), on: { click: () => show(e), focus: () => { if (this.ui.root.classList.contains('v-nav')) show(e); } } }, h('span.bug', { html: pestArt(e).replace('class="ico pest', `class="ico pest ${k ? '' : 'sil'}`) }), pin ? h('i.pinhead') : null, h('span.lab', null, k ? t(d.name) : '?')); };
    const e = this.sel, d = ENEMIES[e], k = kills(e); const row = (l: string, v: string | number): HTMLElement => h('div', null, h('dt', null, l), h('dd.num', null, v));
    this.root.append(headRow(t(D.title), () => this.close(), h('span.total.num', null, h('span', { html: icon('pin') }), t(D.pinned, { n: pins, m: ENEMY_IDS.length })), t(D.sub)), h('div.drawergrid', null, h('div.traybox.walnut', null, h('div.scroll.tray.felt', null, ENEMY_IDS.map(cell)), h('i.pull')),
      h('article.paper.ruled.dcard', null, h('div.scroll.cue', null, h('div.dbig', { html: pestArt(e).replace('class="ico pest', `class="ico pest ${k ? '' : 'sil'}`) }),
        k ? [h('small.fig', null, d.latin), h('h2', null, t(d.name)), h('p.lead2', null, t(d.trait)), h('p', null, t(d.label)), h('dl.rows', null, row(t(D.health), d.hp), row(t(D.speed), d.speed.toFixed(1).replace('.', getLang() === 'no' ? ',' : '.')), row(t(D.armour), d.armour || t(D.none)), row(t(D.bounty), d.bounty)), h('p.kc', null, isPinned(p, e) ? t(D.kills, { n: k }) : t(D.toPin, { n: Math.max(1, d.pinAt - k) }))] : [h('h2', null, t(D.unseen)), h('p', null, t(D.unseenSub))]))));
  }
}
