import { ACHIEVEMENTS, ENEMIES, MUTATORS, isPinned, perksCost, totalStars, unlockedLevels } from '@/content';
import { getLang, setLang } from '@/core/i18n';
import type { EnemyId } from '@/sim/types';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { levelEmblem, levelInfo } from '../levels-info';
import { seg } from '../widgets';
import { today } from '../store';
import type { MenuFlow } from '../flow';
import { Screen } from './screen';
import { CabinetScreen } from './cabinet';
import { BenchScreen } from './bench';
import { DrawerScreen } from './drawer';
import { BadgesScreen } from './badges';
import { SettingsScreen } from './settings';
import { HowScreen } from './how';
import { LobbyScreen } from './lobby';

/** The cabinet's glass door: gold-leaf lettering on the pane, the diorama behind it, and a brass holder with today's card. */
export class MenuScreen extends Screen {
  constructor(private f: MenuFlow) { super(f.ui, 'menu'); }
  protected build(): void {
    const { f, ui } = this, p = ui.store.profile, M = S.menu; const spare = totalStars(p) - perksCost(p.perks); const pins = (Object.keys(ENEMIES) as EnemyId[]).filter((e) => isPinned(p, e)).length;
    const item = (k: string, ic: UiIcon, label: string, on: () => void, note?: string): HTMLElement => h('button.menuitem', { 'data-k': k, 'data-snd': 'open', on: { click: on } }, h('span', { html: icon(ic) }), h('span.mt', null, label), note ? h('em', null, note) : null);
    const started = Object.keys(p.levels).length > 0; const date = today(), d = f.dailySpec(date), best = p.daily[date];
    this.root.setAttribute('aria-label', t(S.title));
    this.root.append(h('div.door', { 'aria-hidden': 'true' }, h('i.rail.l'), h('i.rail.r'), h('i.rail.t'), h('i.rail.b'), h('i.sheen'), h('i.lockplate', null, h('i'))),
      h('div.lettering', null, h('h1', null, t(S.title)), h('p', null, t(S.tagline))),
      h('nav.mlist', null,
        h('button.lead', { 'data-auto': true, 'data-k': 'play', 'data-snd': 'open', on: { click: () => ui.open(new CabinetScreen(f)) } }, h('span.slot.paper', null, h('b', null, t(M.play)), started ? h('small', null, t(M.cont, { name: t(levelInfo(f.levelId).name) })) : null)),
        f.canOnline ? item('online', 'people', t(M.together), () => { f.setParty('online'); ui.open(new LobbyScreen(f)); }) : null,
        item('bench', 'wrench', t(M.bench), () => ui.open(new BenchScreen(ui)), spare > 0 ? t(M.sparePl, { n: spare }) : undefined),
        item('drawer', 'drawer', t(M.drawer), () => ui.open(new DrawerScreen(ui)), pins ? `${pins}/${Object.keys(ENEMIES).length}` : undefined),
        item('badges', 'trophy', t(M.badges), () => ui.open(new BadgesScreen(ui)), p.achievements.length ? `${p.achievements.length}/${ACHIEVEMENTS.length}` : undefined),
        item('how', 'book', t(M.how), () => ui.open(new HowScreen(ui))), item('settings', 'gear', t(M.settings), () => ui.open(new SettingsScreen(ui)))),
      h('button.dailytag', { 'data-k': 'daily', 'data-snd': 'stamp', on: { click: () => f.daily() } }, h('i.string'), h('span.paper.tagcard', null, h('i.eyelet'), h('small.fig', null, t(M.daily)), h('span.dem', { html: levelEmblem(d.levelId) }), h('b', null, t(levelInfo(d.levelId).name)), h('span.dmut', null, d.mutators.map((m) => h('span', null, t(MUTATORS[m]!.name)))), h('small.dbest', null, best ? t(M.dailyBest, { n: best }) : t(M.dailyNone)))),
      h('div.mlang', null, seg({ label: t(S.settings.lang), value: getLang(), options: [{ v: 'no', text: 'Norsk' }, { v: 'en', text: 'English' }], on: (v) => setLang(v as 'en' | 'no') })));
    void unlockedLevels;
  }
  override onBack(): boolean { return true; }
  override onReturn(): void { this.f.setParty('solo'); this.f.settle(); this.f.o.backdrop?.(this.f.levelId, 'menu'); this.rebuild(); }
}
