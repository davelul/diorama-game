import type { EnemyId } from '@/sim/types';
import { ENEMIES, enemiesBuilt, isBoss, isFlyer, isPinned, KIN, whyTough, whyWeak, type KinId } from '@/content';
import type { L } from '@/core/i18n';
import { el, h, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { elementPic } from '../icons/abilities';
import { thingIcon } from '../icons-things';
import { pestPic } from '../pictures';
import { Screen, headRow } from './screen';

/** What they do at night is known to the other game, which is a part of its own: it comes when it has been fetched. */
let nights: Partial<Record<EnemyId, L>> | null = null, asked = false;
const readHabits = (then: () => void): void => { if (asked) return; asked = true; void import('@/swarm/content/pests').then((m) => { nights = Object.fromEntries(Object.entries(m.PESTS).map(([k, v]) => [k, v.habit])); then(); }).catch(() => { asked = false; }); };
const FAMILIES: readonly KinId[] = ['goblin', 'slime', 'stone', 'gloom', 'wing'];

/** The book of monsters: one page for each, in families, the big ones in a row of their own. An empty page shows only an outline. */
export class DrawerScreen extends Screen {
  private sel: EnemyId; /** whoever is there at all: nobody is told of one that is still to come */ private readonly all = ((a: readonly EnemyId[]): EnemyId[] => [...FAMILIES.flatMap((f) => a.filter((e) => ENEMIES[e].kin === f && !isBoss(e))), ...a.filter(isBoss)])(enemiesBuilt());
  constructor(ui: ConstructorParameters<typeof Screen>[0]) { super(ui, 'page drawer'); this.sel = this.all.find((e) => ui.store.profile.kills[e]) ?? this.all[0]; readHabits(() => { if (this.alive) this.rebuild(); }); }
  protected build(): void {
    const D = S.drawer, p = this.ui.store.profile, kills = (e: EnemyId): number => p.kills[e] ?? 0, pins = this.all.filter((e) => isPinned(p, e)).length, tray = this.root.querySelector('.tray')?.scrollTop ?? 0;
    const show = (e: EnemyId): void => { if (this.sel !== e) { this.sel = e; const top = this.root.querySelector('.tray')?.scrollTop ?? 0; this.rebuild(); const n = this.root.querySelector('.tray'); if (n) n.scrollTop = top; } };
    const cell = (e: EnemyId): HTMLElement => { const k = kills(e), done = isPinned(p, e), d = ENEMIES[e]; return h('button.cell', { class: `${k ? (done ? 'pinned' : 'seen') : 'unseen'}${isBoss(e) ? ' boss' : ''}${e === this.sel ? ' sel' : ''}`, 'data-k': e, 'data-auto': e === this.sel || undefined, 'data-snd': 'dial', 'aria-label': k ? `${t(d.name)}. ${t(D.kills, { n: k })}` : t(D.unseen), on: { click: () => show(e), focus: () => { if (this.ui.root.classList.contains('v-nav')) show(e); } } }, h('span.bug', { html: pestPic(e) }), isFlyer(e) ? h('i.cwing', { html: thingIcon('wing', 'sm') }) : null, h('span.lab', { class: k && t(d.name).length > 10 ? 'long' : '' }, k ? t(d.name) : '?')); };
    const row = (cls: string, name: L, list: EnemyId[]): HTMLElement | null => (list.length ? h('section.kin', { class: cls }, h('h2', null, t(name), h('small.num', null, `${list.filter((e) => isPinned(p, e)).length}/${list.length}`)), h('div', null, list.map(cell))) : null);
    const e = this.sel, d = ENEMIES[e], k = kills(e), why = whyTough(e), fast = d.speed < 1.5 ? 0 : d.speed < 2.6 ? 1 : d.speed < 3.6 ? 2 : 3, fact = (ic: string, l: string, v: string | number): HTMLElement => h('div', null, el(ic), h('dt', null, l), h('dd', null, v));
    const bite = (cls: string, l: L, el_: typeof d.weak, x: L): HTMLElement => h('div.bite', { class: cls }, h('span', { html: icon(elementPic(el_)) }), h('p', null, h('small', null, t(l)), h('b', null, t(S.element[el_])), h('em', null, t(x))));
    this.root.append(headRow(t(D.title), () => this.close(), h('span.total.num', null, h('span', { html: icon('book') }), h('span.long', null, t(D.pinned, { n: pins, m: this.all.length })), h('span.short', { 'aria-hidden': 'true' }, `${pins}/${this.all.length}`)), t(D.sub)), h('div.drawergrid', null, h('div.scroll.tray.cue', null, FAMILIES.map((f) => row(`k-${f}`, KIN[f].name, this.all.filter((x) => ENEMIES[x].kin === f && !isBoss(x)))), row('k-boss', D.bosses, this.all.filter(isBoss))),
      h('article.pnl.paper.dcard', { class: `k-${d.kin}${k ? '' : ' unseen'}`, 'aria-live': 'polite' }, h('div.scroll.cue', null, h('div.dbig', { class: isPinned(p, e) || !k ? '' : 'seen', html: pestPic(e) }), h('small.dkin', null, t(KIN[d.kin].name)),
        k ? [h('h2', null, t(d.name)), h('p.lead2', null, t(d.trait)), h('p.latin', null, t(d.label)), h('div.bites', null, bite('weak', D.weak, d.weak, whyWeak(e)), d.tough && why ? bite('tough', D.tough, d.tough, why) : h('div.bite.tough', null, h('span', { html: icon('shield') }), h('p', null, h('small', null, t(D.tough)), h('em', null, t(D.toughNone))))),
          h('dl.rows', null, fact(icon('heart'), t(D.health), d.hp), fact(icon('ff'), t(D.speed), t(D.pace[fast])), fact(icon('shield'), t(D.armour), d.armour || t(D.none)), fact(thingIcon(isFlyer(e) ? 'wing' : 'feet'), t(isFlyer(e) ? D.flies : D.walks), '')), nights?.[e] ? h('div.dnight', null, h('b', null, el(icon('moon', 'sm')), t(D.night)), h('p', null, t(nights[e]!))) : null,
          h('p.kc', null, h('span', null, t(D.kills, { n: k.toLocaleString('nb-NO') })), isPinned(p, e) ? null : h('span.toPin', { style: { '--p': Math.min(1, k / d.pinAt) } }, h('i'), t(D.toPin, { n: Math.max(1, d.pinAt - k) })))] : [h('h2', null, t(D.unseen)), h('p', null, t(D.unseenSub))]))));
    if (tray) { const n = this.root.querySelector('.tray'); if (n) n.scrollTop = tray; }
  }
}
