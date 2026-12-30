import { ACHIEVEMENTS, CABINET, ENEMIES, MUTATORS, isCleared, isPinned, starsLeft, unlockedLevels } from '@/content';
import { getLang, setLang } from '@/core/i18n';
import type { EnemyId } from '@/sim/types';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { levelColours, levelEmblem, levelInfo } from '../levels-info';
import { logo } from '../logo';
import { heroPic, pestPic } from '../pictures';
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

/** The title: the name, the two games, each alone or with friends, and everything else small underneath. The diorama turns behind it. */
export class MenuScreen extends Screen {
  constructor(private f: MenuFlow) { super(f.ui, 'menu'); }
  protected build(): void {
    const { f, ui } = this, p = ui.store.profile, M = S.menu, d0 = ui.store.data; const spare = starsLeft(p); const pins = (Object.keys(ENEMIES) as EnemyId[]).filter((e) => isPinned(p, e)).length;
    const item = (k: string, ic: UiIcon, label: string, on: () => void, note?: string, hot = false): HTMLElement => h('button.menuitem', { 'data-k': k, 'data-snd': 'open', on: { click: on } }, h('span.mi', { html: icon(ic) }), h('span.mt', null, label, note ? h('em', { class: hot ? 'hot' : '' }, note) : null));
    /** a game: the large part is for playing alone, the small one beside it for playing with friends */
    const way = (g: 'guard' | 'swarm', k: string, pals: string, art: string, title: string, sub: string, on: () => void, withPals: () => void): HTMLElement => h('div.duo', { class: g }, h('button.lead', { 'data-auto': d0.lastGame === g || undefined, 'data-k': k, 'data-snd': 'open', on: { click: on } }, h('i.wdots'), h('span.wart', { 'aria-hidden': 'true', html: art }), h('span.wt', null, h('b', null, title), h('small', null, sub))), h('button.pals', { 'data-k': pals, 'data-snd': 'open', 'aria-label': `${title}, ${t(M.withFriends)}`, on: { click: withPals } }, h('span', { html: icon('people') }), h('small', null, t(M.withFriends))));
    const started = Object.keys(p.levels).length > 0, open = unlockedLevels(p), next = !isCleared(p, f.levelId) ? f.levelId : CABINET.find((id) => open.includes(id) && !isCleared(p, id)); /* the one to play next; none when all are won */ const date = today(), d = f.dailySpec(date), best = p.daily[date], [a, b] = levelColours(d.levelId);
    this.root.setAttribute('aria-label', t(S.title));
    this.root.append(h('i.slab', { 'aria-hidden': 'true' }), h('i.slabdots', { 'aria-hidden': 'true' }),
      h('div.brand', null, h('h1', { 'aria-label': t(S.title), html: logo('biglogo') }), h('p.latin', null, t(S.tagline))),
      h('nav.ways2', null,
        way('guard', 'play', 'online', heroPic(d0.hero), t(M.guard), started && next ? t(M.next, { name: t(levelInfo(next).name) }) : t(M.guardSub), () => { if (next) f.levelId = next; ui.open(new CabinetScreen(f)); }, () => f.together('guard')),
        way('swarm', 'swarm', 'swarm-online', (['hornet', 'dustbunny', 'mouse'] as const).map((x) => pestPic(x)).join(''), t(M.swarm), d0.swarm.runs ? t(M.nightNext, { n: d0.swarm.last.night }) : t(M.swarmSub), () => f.desk(), () => f.together('swarm'))),
      h('nav.mlist', null,
        item('bench', 'wrench', t(M.bench), () => ui.open(new BenchScreen(ui)), spare > 0 ? t(M.sparePl, { n: spare }) : undefined, true),
        item('drawer', 'drawer', t(M.drawer), () => ui.open(new DrawerScreen(ui)), pins ? `${pins}/${Object.keys(ENEMIES).length}` : undefined),
        item('badges', 'trophy', t(M.badges), () => ui.open(new BadgesScreen(ui)), p.achievements.length ? `${p.achievements.length}/${ACHIEVEMENTS.length}` : undefined),
        item('how', 'book', t(M.how), () => ui.open(new HowScreen(ui))), item('settings', 'gear', t(M.settings), () => ui.open(new SettingsScreen(ui)))),
      h('button.dailytag', { 'data-k': 'daily', 'data-snd': 'stamp', style: { '--lv': a, '--lv-2': b }, on: { click: () => f.daily() } }, h('span.dem', { html: levelEmblem(d.levelId) }), h('span.dt', null, h('small.latin', null, t(M.daily)), h('b', null, t(levelInfo(d.levelId).name)), h('span.dmut', null, d.mutators.map((m) => t(MUTATORS[m]!.name)).join(' · ')), h('small', null, best ? t(M.dailyBest, { n: best }) : t(M.dailyNone)))),
      h('div.mlang', null, seg({ label: t(S.settings.lang), value: getLang(), options: [{ v: 'no', text: 'Norsk' }, { v: 'en', text: 'English' }], on: (v) => setLang(v as 'en' | 'no') })));
  }
  override onBack(): boolean { return true; }
  override onReturn(): void { this.f.setParty('solo'); this.f.settle(); this.f.look(this.f.levelId, 'menu'); this.rebuild(); }
}
