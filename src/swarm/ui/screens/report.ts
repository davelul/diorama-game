/** After a night: how it went, what did the work, what is brought home and what has opened. The numbers count up while the new things land one after another; any press skips to the end. */
import { ENEMIES } from '@/content';
import { CountUp, el, h, mmss, setClass, t } from '@/ui/dom';
import { photo, tintNight } from '@/ui/levels-info';
import { heroPic } from '@/ui/pictures';
import { icon, playerSign } from '@/ui/icons';
import { Screen } from '@/ui/screens/screen';
import type { UI } from '@/ui';
import { button, uiBus } from '@/ui/widgets';
import { MASTERY_MAX, masteryOf } from '../../content/figures';
import { twist } from '../../content/nights';
import type { NightReport } from '../../content/profile';
import type { SwarmHero } from '../../types';
import type { NightReportOptions } from '../api';
import { big, gift, playerName, weaponName, weaponTint } from '../book';
import { STAGE_NAMES, errand, nextNight, readStages } from '../rules';
import { dropIcon, placeArt, sign, weaponIcon } from '../icons';
import { N } from '../strings';
import { BoxScreen } from './box';

export class NightReportScreen extends Screen {
  private t = 0; private counts: [CountUp, number][] = []; private bar!: HTMLElement; private mlv!: HTMLElement; private xp = { from: 0, to: 0 }; private lvl = 0; private items: HTMLElement[] = []; private on = 0; private done = false; private times = 0; private pick: number;
  constructor(ui: UI, private o: NightReportOptions) {
    super(ui, 'result nd-report'); this.pick = o.slot; tintNight(o.stage.id); photo(this.root, o.stage.id); this.root.classList.add(o.report.won ? 'won' : 'lost'); if (o.state.heroes.length > 1) this.root.classList.add('many'); if (o.report.unlocked.some((u) => u.kind === 'stage')) void readStages().then(() => { if (this.alive && !this.root.hidden) this.rebuild(); });
    this.root.addEventListener('pointerdown', (e) => { if (!this.done && !(e.target as Element).closest('button')) this.skip(); });
  }
  private skip(): void { this.t = 99; this.tick(0); }
  protected build(): void {
    const { state: s, stage, report: r } = this.o, R = N.report, calm = this.times++ > 0 || this.ui.calm, me = s.heroes[this.o.slot], pick = <T>(a: readonly T[]): T => a[(s.seed + Math.floor(r.time)) % a.length], people = s.heroes.filter((x) => x.kills + x.damage > 0 || x.state !== 'gone'), many = people.length > 1; this.counts = []; this.items = []; this.on = 0; this.done = false; if (calm) this.t = 99;
    const count = (v: number, f = big): HTMLElement => { const e = h('span', null, f(0)); this.counts.push([new CountUp(e, f), v]); return e; };
    const title = r.mode === 'endless' ? t(R.endless, { t: mmss(r.time) }) : t(r.won ? R.won : R.lost), sub = r.mode === 'endless' ? t(R.endlessSub) : r.won ? t(pick(R.wonSub)) : r.time >= s.dawn ? t(R.lostLast) : t(pick(R.lostSub), { t: mmss(Math.max(0, Math.ceil(s.dawn - r.time))) }), hurt = !r.won ? s.stats.hurtBy?.[this.o.slot] : undefined;
    const rec = this.o.before.runs > 0 && r.score > (this.o.before.best[r.stage]?.score ?? 0); const stat = (l: string, v: Node | string, cls = ''): HTMLElement => h('div', { class: cls }, h('dt', null, l), h('dd.num', null, v));
    const main = h('div.report', null, h('header.rhead', null, h('p.rwhere', null, h('b', null, t(STAGE_NAMES[stage.id])), h('span', null, r.mode === 'daily' ? t(N.start.daily) : r.mode === 'endless' ? t(N.start.endless) : `${t(N.start.title, { n: r.night })}: ${t(twist(r.night).name)}`)), h('h1', null, title), h('p.rnote.latin', null, sub)),
      h('dl.rstats', null, h('div.main', null, h('dt', null, t(R.score)), h('dd.num', null, count(r.score), rec ? h('em.rec', null, t(R.record)) : null)), stat(t(R.time), !rec && r.best && this.o.before.runs ? h('span', null, mmss(r.time), h('em.rec', null, t(R.record))) : mmss(r.time)), stat(t(R.level), String(s.level)), stat(t(R.kills), count(me.kills)), hurt && ENEMIES[hurt] ? stat(t(R.hurtBy, { name: '' }).replace(': ', ''), t(ENEMIES[hurt].name), 'txt') : null),
      many ? this.team(people) : null, this.work(s.heroes[this.pick] ?? me, many));
    const guest = this.o.online && !this.o.isHost, go = (f: () => void) => (): void => { this.close(); f(); }, B = (l: string, k: string, x: Parameters<typeof button>[1]): HTMLElement => { const b = button(l, x); b.dataset.k = k; return b; };
    /* won (also when one stayed out afterwards): the big button is the next night; this one again is an ordinary button, for a host it is the way back to the room */
    const to = r.won && this.o.setup.mode === 'night' && !guest ? nextNight(this.o.profile, r) : null, room = this.o.online && !!this.o.onLobby && !guest;
    const on = (): void => { if (!to) return; this.ui.store.update((d) => { d.swarm.last = { ...d.swarm.last, ...to }; }); this.close(); this.o.onNext(to.stage, to.night); };
    const first = guest ? h('p.waith', null, t(R.waitHost)) : to ? B(to.stage === r.stage ? t(R.nextNight, { n: to.night, name: t(twist(to.night).name) }) : t(R.nextPlace, { n: to.night, name: t(STAGE_NAMES[to.stage]) }), 'next', { kind: 'brass', size: 'big', icon: 'moon', auto: true, on }) : B(t(R.again), 'again', { kind: 'brass', size: 'big', icon: r.won ? 'moon' : 'flame', auto: true, on: go(this.o.onAgain) });
    const box = B(t(R.box), 'box', { on: () => this.ui.open(new BoxScreen(this.ui)) }), btns = [first, to && !room ? B(t(R.same), 'again', { icon: 'reroll', on: go(this.o.onAgain) }) : null, box, room ? B(t(R.room), 'room', { icon: 'people', on: go(this.o.onLobby!) }) : !this.o.online ? B(t(R.desk), 'desk', { on: go(this.o.onDesk) }) : null, B(t(R.home), 'home', { icon: 'home', back: true, on: go(this.o.onHome) })];
    box.prepend(el(sign('sack'))); btns.find((b) => b?.dataset.k === 'desk')?.prepend(el(sign('camp'))); this.root.append(h('i.rpic', { html: placeArt(stage.id) }), h('i.rband'), h('i.rdots'), h('div.scroll.rwrap', null, main, this.home(r)), h('div.foot', null, btns)); this.tick(0);
  }
  /** what did the work: the weapons of one Warden, longest bar first */
  private work(x: SwarmHero, many: boolean): HTMLElement | null {
    const list = [...x.weapons].sort((a, b) => b.damage - a.damage), sum = list.reduce((a, w) => a + w.damage, 0), rest = Math.max(0, x.damage - sum), all = Math.max(1, sum + rest), top = Math.max(1, list[0]?.damage ?? 1, rest); if (!list.length) return null;
    const row = (ic: string, name: string, v: number, tint: string, i: number, evo = false): HTMLElement => h('li', { class: evo ? 'evo' : '', style: { '--i': i, '--p': (v / top).toFixed(3), '--hue': tint } }, h('span', { html: ic }), h('b', null, name), h('i.nd-wbar', null, h('i')), h('span.num', null, big(v)), h('small', null, `${Math.round((v / all) * 100)}\u00a0%`));
    return h('section.nd-work', null, h('h2', null, t(N.report.damage), many ? h('small', { style: { '--pc': `var(--p${x.color})` } }, el(playerSign(x.id)), playerName(x)) : null), h('ul', null, list.map((w, i) => row(weaponIcon(w.id, w.evolved, 'sm'), t(weaponName(w.id, w.evolved)), w.damage, weaponTint(w.id), i, w.evolved)), rest > all * 0.01 ? row(sign('time', 'sm'), t(N.report.others), rest, '#c3cde0', list.length) : null));
  }
  private team(people: SwarmHero[]): HTMLElement {
    const R = N.report, best = (f: (x: SwarmHero) => number): number => Math.max(...people.map(f)), rows: [string, (x: SwarmHero) => number][] = [[t(R.kills), (x) => x.kills], [t(R.damage).length > 14 ? t(N.pause.damage) : t(R.damage), (x) => x.damage], [t(N.hud.gold), (x) => x.gold], [t(N.pause.healed), (x) => x.healed]];
    return h('div.nd-team', { role: 'radiogroup', 'aria-label': t(R.team), style: { '--n': people.length } }, people.map((x) => h('button.nd-mcol', { role: 'radio', 'aria-checked': String(x.id === this.pick), 'data-k': 'm' + x.id, 'data-snd': 'dial', style: { '--pc': `var(--p${x.color})` }, on: { click: () => { this.pick = x.id; this.rebuild(); } } }, h('span.nd-mh', null, h('span.mc', { html: heroPic(x.hero) }), h('b.nd-mname', null, el(playerSign(x.id)), playerName(x))), h('dl', null, rows.map(([l, f]) => h('div', { class: f(x) === best(f) && f(x) > 0 ? 'top' : '' }, h('dt', null, l), h('dd.num', null, big(f(x)))))), h('span.nd-micons', null, x.weapons.map((w) => h('span', { title: t(weaponName(w.id, w.evolved)), html: weaponIcon(w.id, w.evolved, 'sm') }))))));
  }
  /** what one carries home */
  private home(r: NightReport): HTMLElement {
    const R = N.report, x1 = this.o.profile.heroes[r.hero]?.xp ?? 0, x0 = this.o.before.heroes[r.hero]?.xp ?? Math.max(0, x1 - r.mastery.xp), m0 = masteryOf(x0), ge = h('b.num', null, '0'); this.counts.push([new CountUp(ge, big), r.gold]); this.xp = { from: x0, to: Math.max(x0, x1) }; this.lvl = m0.level; this.bar = h('i'); this.mlv = h('b.num', null, String(m0.level));
    const E = r.errands.map(errand).filter((x) => !!x), news = r.unlocked.map((u) => { const { icon: ic, name } = gift(u.kind, u.id); const k = u.kind; return h('li', { class: 'k-' + k }, h('span', { html: ic }), h('p', null, r.unlocked.length > 3 && (k === 'weapon' || k === 'passive' || k === 'relic') ? [h('small', null, t(N.cards.kind[k])), h('b', null, name)] : t(R.unlocked[k], { name }))); }), errands = E.map((e) => h('li.done', null, h('span', { html: icon('check') }), h('p', null, h('b', null, t(e!.name)), h('small', null, t(e!.desc))))); const head = (l: string): HTMLElement => h('h2', null, h('span', null, l)), h1 = head(t(R.errands)), h2 = head(t(R.news)); /* many: names only, side by side */ const lots = errands.length > 3; this.items = [...(errands.length ? [h1, ...errands] : []), ...(news.length ? [h2, ...news] : [])];
    return h('aside.gains.nd-home', null, h('div.nd-purseb', null, el(dropIcon('coin')), h('div', null, h('small', null, t(R.gold)), ge)), h('div.nd-mast', null, h('span.mc', { style: { '--pc': `var(--p${this.o.state.heroes[this.o.slot].color})` }, html: heroPic(r.hero) }), h('div', null, h('small', null, t(R.mastery), ' ', this.mlv), h('div.nd-xbar', null, this.bar))),
      errands.length ? h1 : null, errands.length ? h('ul', { class: lots ? 'lots' : '' }, errands) : null, news.length ? h2 : null, news.length ? h('ul', { class: news.length > 3 ? 'lots' : '' }, news) : null, !errands.length && !news.length ? h('p.latin.nd-dull', null, t(R.nothing)) : null);
  }
  override tick(dt: number): void {
    if (this.done) return; this.t += dt; const k = Math.min(1, Math.max(0, (this.t - 0.35) / 0.9)), e = 1 - (1 - k) ** 3; for (const [c, v] of this.counts) { c.set(v * e, 1); if (k >= 1) c.snap(); }
    const m = masteryOf(this.xp.from + (this.xp.to - this.xp.from) * e); if (m.level !== this.lvl) { this.lvl = m.level; this.mlv.textContent = String(m.level); if (this.t < 90) { uiBus.sound('tie'); this.mlv.classList.remove('up'); void this.mlv.offsetWidth; this.mlv.classList.add('up'); } } this.bar.style.transform = `scaleX(${m.level >= MASTERY_MAX || !m.need ? 1 : Math.min(1, m.into / m.need).toFixed(3)})`;
    const n = Math.min(this.items.length, Math.floor(Math.max(0, this.t - 1) / Math.min(0.22, 2.6 / Math.max(1, this.items.length)))); while (this.on < n) { const e = this.items[this.on++], box = e.closest<HTMLElement>('.nd-home')!; setClass(e, 'on', true); /* a low window: the column follows what lands in it */ if (box.scrollHeight > box.clientHeight + 4) box.scrollTop = Math.max(box.scrollTop, e.getBoundingClientRect().bottom - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight + 6); if (this.t < 90) uiBus.sound('stamp'); } if (k >= 1 && this.on >= this.items.length) this.done = true;
  }
}
