import { CABINET, HEROES, MUTATORS, PERKS, benchStars, canBuyPerk, goalOf, goalPrice, heroOfDay, isCleared, knowsTower, opens, starsLeft, towerOpen, towerPrice, towersBuilt, unlockedLevels, weekLeft, weekOf, weekSpecimen } from '@/content';
import { getLang, setLang } from '@/core/i18n';
import { TOWER_IDS } from '@/sim/types';
import { HEARTH_ART } from '@/door/art';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { sign } from '../icons/places';
import { levelColours, levelInfo } from '../levels-info';
import { logo } from '../logo';
import { heroPic } from '../pictures';
import { seg } from '../widgets';
import { today } from '../store';
import type { MenuFlow } from '../flow';
import { Screen } from './screen';
import { CabinetScreen } from './cabinet';
import { MOST, giftCard, gifts } from './gifts';
import { islePic } from './isle';

/** the two strips at the end of the large buttons: the Hearth against the evening, and the moon with the wings of a bat */
const DUSK = `<svg class="wstrip" viewBox="0 0 144 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#16245c" d="M-60-60H210V170H-60Z"/><path fill="#2a3f8c" d="M-60 58 30 40 90 52 210 20V170H-60Z"/><g fill="#ffbe3e"><circle cx="76" cy="50" r="74" opacity=".16"/><circle cx="76" cy="50" r="54" opacity=".2"/><circle cx="76" cy="50" r="38" opacity=".28"/></g><path fill="#fff" d="M22 14l2 2-2 2-2-2ZM44 34l1.500 1.500-1.500 1.500-1.500-1.500ZM124 12l2.500 2.500-2.500 2.500-2.500-2.500ZM132 44l1.500 1.500-1.500 1.500-1.500-1.500ZM14 52l1.500 1.500-1.500 1.500-1.500-1.500Z"/><svg x="26" y="-9" width="100" height="157" viewBox="0 0 300 470">${HEARTH_ART.slice(HEARTH_ART.indexOf('>') + 1)}</svg>`;
const BATMOON = `<svg class="wstrip" viewBox="0 0 144 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#1b1244" d="M-60-60H210V170H-60Z"/><path fill="#33236f" d="M-60 74 40 58 120 70 210 50V170H-60Z"/><circle cx="74" cy="48" r="46" fill="#ffd76a" opacity=".16"/><g stroke="#0c0826" stroke-width="3.500" stroke-linejoin="round"><path fill="#7a4fd0" d="M58 40C44 20 26 12 4 14 12 20 16 27 16 35 24 33 31 36 34 43 40 41 47 44 50 52 54 50 57 50 60 53ZM90 40C104 20 122 12 144 14 136 20 132 27 132 35 124 33 117 36 114 43 108 41 101 44 98 52 94 50 91 50 88 53Z"/><path fill="#a884f2" stroke="none" d="M55 38C43 24 29 17 14 17 22 22 26 27 28 32 36 30 42 33 45 38 49 37 53 39 56 43ZM93 38C105 24 119 17 134 17 126 22 122 27 120 32 112 30 106 33 103 38 99 37 95 39 92 43Z"/><circle cx="74" cy="48" r="28" fill="#ffe27a"/></g><path fill="#fff6c4" d="M74 22a26 26 0 0 0-22 40C50 44 58 30 78 22.500Z"/><path fill="#e8b23c" d="M84 74a26 26 0 0 0 16-26 30 30 0 0 1-24 26Z"/><g fill="#0c0826"><path d="M60 44l11 5-3 4.500-7-1ZM88 44l-11 5 3 4.500 7-1Z"/><path d="M62 58c8 5 16 5 24 0-2 8-6 12-12 12s-10-4-12-12Z"/></g><path fill="#fff" d="M67 60.500l2.500 5 2.500-4ZM81 60.500l-2.500 5-2.500-4Z"/><path fill="#0c0826" d="M108 78c3-4 6-4 8 0 2-4 5-4 8 0-3 0-5 1-8 5-3-4-5-5-8-5ZM24 70c2-3 5-3 6.500 0 1.500-3 4.500-3 6.500 0-2.500 0-4 1-6.500 4-2.500-3-4-4-6.500-4Z"/></svg>`;

/** The title: the name, the two games, each alone or with friends, and everything else small underneath. An island hangs behind it. What somebody has not got yet is not there (content/opens.ts). */
export class MenuScreen extends Screen {
  /** how many plates have been put away on this visit */ private given = 0; private corner: HTMLElement | null = null;
  constructor(private f: MenuFlow) { super(f.ui, 'menu'); }
  /** stars that lie loose and a place for one of them */
  private get starry(): boolean { const p = this.ui.store.profile; return starsLeft(p) > 0 && Object.keys(PERKS).some((id) => !p.perks.includes(id) && canBuyPerk(id, p.perks, benchStars(p))); }
  /** a tower one has not got and can pay, or the thing one is saving for */
  private get rich(): boolean { const p = this.ui.store.profile, built = towersBuilt(), goal = goalOf(p); return TOWER_IDS.some((x) => built.includes(x) && !knowsTower(p, x) && towerOpen(p, x) && p.dust >= towerPrice(x)) || (!!goal && p.dust >= goalPrice(p, goal) && goalPrice(p, goal) > 0); }
  protected build(): void {
    const { f, ui } = this, p = ui.store.profile, M = S.menu, d0 = ui.store.data, open = opens(p);
    /** a game: the large part is for playing alone, the small one beside it for playing with friends */
    const way = (g: 'guard' | 'swarm', k: string, pals: string, strip: string, title: string, sub: string, on: () => void, near: Record<string, string>): HTMLElement => h('div.duo', { class: g }, h('button.lead', { 'data-auto': d0.lastGame === g || undefined, 'data-k': k, 'data-snd': 'open', 'data-right': pals, ...near, on: { click: on } }, h('i.wpic', { html: strip }), h('span.wt', null, h('b', null, title), h('small', null, sub))), h('button.pals', { 'data-k': pals, 'data-snd': 'open', 'data-left': k, 'aria-label': `${title}, ${t(M.withFriends)}`, on: { click: () => f.together(g) } }, h('span', { html: icon('people') }), h('small', null, t(M.withFriends))));
    const started = Object.keys(p.levels).length > 0, may = unlockedLevels(p), next = may.includes(f.levelId) && !isCleared(p, f.levelId) ? f.levelId : CABINET.find((id) => may.includes(id) && !isCleared(p, id)); /* the one to play next; none when all are won */
    const items: [string, string, string, boolean][] = [...(open.sky ? [['bench', sign('sky'), t(M.bench), this.starry]] : []), ...(open.armoury ? [['armoury', sign('armoury'), t(M.armoury), this.rich]] : []), ['drawer', sign('bestiary'), t(M.drawer), false], ...(open.feats ? [['badges', sign('feats'), t(M.badges), false]] : []), ['how', icon('book'), t(M.how), false], ['settings', icon('gear'), t(M.settings), false]] as [string, string, string, boolean][];
    const list = h('nav.mlist', { class: items.length > 3 ? '' : 'few' }, items.map(([k, art, label, dot], i) => h('button.menuitem', { 'data-k': k, 'data-snd': 'open', 'data-up': i < 3 ? 'swarm' : undefined, 'data-right': i % 3 === 2 || i === items.length - 1 ? 'corner' : undefined, title: label, on: { click: () => f.open(k) } }, h('span.mi', { html: art }, dot ? h('i.newdot') : null), h('span.mt', null, label), dot ? h('span.sr', null, t(M.newHere)) : null)));
    this.root.setAttribute('aria-label', t(S.title)); this.corner = h('div.corner');
    this.root.append(h('i.slab', { 'aria-hidden': 'true' }), h('i.slabdots', { 'aria-hidden': 'true' }),
      h('div.brand', null, h('h1', { 'aria-label': t(S.title), html: logo('biglogo') }), h('p.latin', null, t(S.tagline))),
      h('nav.ways2', null,
        way('guard', 'play', 'online', DUSK, t(M.guard), started && next ? t(M.next, { name: t(levelInfo(next).name) }) : t(M.guardSub), () => { if (next) f.levelId = next; ui.open(new CabinetScreen(f)); }, { 'data-down': 'swarm' }),
        way('swarm', 'swarm', 'swarm-online', BATMOON, t(M.swarm), d0.swarm.runs ? t(M.nightNext, { n: d0.swarm.last.night }) : t(M.swarmSub), () => f.desk(), { 'data-up': 'play', 'data-down': items[0][0] })),
      list, this.corner,
      h('div.mlang', null, seg({ label: t(S.settings.lang), value: getLang(), options: [{ v: 'no', text: 'Norsk' }, { v: 'en', text: 'English' }], on: (v) => setLang(v as 'en' | 'no') })));
    this.fill();
  }
  /** The corner: a plate with something new, and when there is none, the tags of the day and the week. */
  private fill(): void {
    const c = this.corner, { f, ui } = this; if (!c) return; const had = c.contains(document.activeElement), g = this.given < MOST ? gifts(ui.store)[0] : undefined, may = opens(ui.store.profile);
    c.replaceChildren(...(g ? [giftCard(ui.store, g, (page) => { this.given += g.risen ? 0 : 1; if (ui.store.profile.runs <= 1) this.given = MOST; this.fill(); if (page) f.open(page); })] : [may.weekly ? this.week() : '', may.daily ? this.day() : ''].filter(Boolean)));
    c.classList.toggle('new', !!g); const to = c.querySelector<HTMLElement>('[data-k=gift-ok],[data-k=daily]')?.dataset.k; for (const b of this.root.querySelectorAll<HTMLElement>('[data-right]')) if (b.closest('.mlist') || b.matches('.pals')) { if (to) b.dataset.right = to; else delete b.dataset.right; }
    if (had) (c.querySelector<HTMLElement>('button') ?? this.root.querySelector<HTMLElement>('[data-auto]'))?.focus({ preventScroll: true });
  }
  private day(): HTMLElement {
    const { f, ui } = this, M = S.menu, date = today(), d = f.dailySpec(date), best = ui.store.profile.daily[date], who = heroOfDay(date), [a, b] = levelColours(d.levelId), name = t(M.dailyWith, { name: t(HEROES[who].name) });
    return h('button.dailytag', { 'data-k': 'daily', 'data-snd': 'stamp', 'data-left': 'settings', class: best ? 'done' : '', style: { '--lv': a, '--lv-2': b }, on: { click: () => f.daily() } }, islePic(d.levelId), h('span.dt', null, h('small.latin', null, t(M.daily)), h('b', null, t(levelInfo(d.levelId).name)), h('span.dmut', null, d.mutators.map((m) => h('span', null, t(MUTATORS[m]!.name)))), h('small.dbest', null, best ? [h('i', { html: icon('check', 'sm') }), t(M.dailyBest, { n: best })] : t(M.dailyNone))), h('span.dwho', { title: name }, h('span.mc', { html: heroPic(who) }), h('span.sr', null, name)));
  }
  private week(): HTMLElement {
    const { f, ui } = this, W = S.week, now = new Date().toISOString().slice(0, 10), key = weekOf(now), d = weekSpecimen(key, CABINET), best = ui.store.profile.daily[key], left = weekLeft(now), [a, b] = levelColours(d.levelId);
    return h('button.dailytag.weekly', { 'data-k': 'weekly', 'data-snd': 'stamp', 'data-left': 'settings', title: t(W.sub), style: { '--lv': a, '--lv-2': b }, on: { click: () => f.weekly() } }, islePic(d.levelId), h('span.dt', null, h('small.latin', null, t(W.title)), h('b', null, t(levelInfo(d.levelId).name)), h('span.dmut', null, d.mutators.map((m) => h('span', null, t(MUTATORS[m]!.name)))), h('small.dbest', null, best ? t(W.best, { n: best }) : left === 1 ? t(W.left1) : t(W.left, { n: left }))));
  }
  override onBack(): boolean { return true; }
  override onReturn(): void { this.f.setParty('solo'); this.f.settle(); this.f.look(this.f.levelId, 'menu'); this.rebuild(); }
}
