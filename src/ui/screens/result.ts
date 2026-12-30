import type { EnemyId, GameState, LevelId } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { ACHIEVEMENTS, CABINET, DIFFICULTIES, ENEMIES, HEROES, TOWERS, applyRun, summarise, unlockedLevels, type RunGains } from '@/content';
import { h, mmss, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon, towerIcon } from '../icons';
import { thingIcon } from '../icons-things';
import { pestArt } from '../pests-art';
import { levelEmblem, levelInfo } from '../levels-info';
import { button, uiBus } from '../widgets';
import { Screen } from './screen';
import { today } from '../store';
import type { UI } from '../ui';

export interface ResultOptions {
  state: GameState; def: LevelDef; localSlots: number[]; online?: boolean; isHost?: boolean; date?: string;
  onNext?(id: LevelId): void; onRetry(): void; onCabinet(): void; onEndless?(): void; onLobby?(): void; onPhoto?(): void;
}
const STAR = 'M24 5l5.600 12.100 13.200 1.600-9.800 9 2.600 13L24 34.200 12.400 40.700l2.600-13-9.800-9 13.200-1.600Z';
/** The condition report: one large label, three stamps, and what has been added to the collection. */
export class ResultScreen extends Screen {
  readonly gains: RunGains; private won: boolean; private count = 0;
  constructor(ui: UI, private o: ResultOptions) {
    super(ui, 'result'); const r = summarise(o.state, o.localSlots[0], o.state.mode === 'daily' ? o.date ?? today() : o.date); const { profile, gains } = applyRun(ui.store.profile, r); this.gains = gains; this.won = r.won; ui.store.setProfile(profile); this.root.classList.add(r.won ? 'won' : 'lost');
  }
  protected build(): void {
    const { state: s, def, online, isHost } = this.o; const R = S.result; const endless = s.mode === 'endless'; const g = this.gains; const calm = this.count++ > 0 || this.ui.calm; this.root.classList.toggle('still', calm);
    const people = s.heroes.filter((x) => x.kills + x.damage + x.coins > 0 || x.state !== 'gone');
    const stat = (l: string, v: string | number): HTMLElement => h('div', null, h('dt', null, l), h('dd.num', null, v)); const fmt = (n: number): string => Math.round(n).toLocaleString('nb-NO').replace(/\s/g, '\u202f');
    const bite = (Object.entries(s.stats.lampBy ?? {}) as [EnemyId, number][]).sort((a, b) => b[1] - a[1])[0]?.[0]; const tips = this.tips(bite);
    const title = endless ? t(R.endlessOver, { n: s.wave }) : t(this.won ? R.victory : R.defeat); const sub = this.won ? t(s.stars === 3 && !s.stats.lampDmg ? R.untouched : R.notes[Math.max(0, 3 - s.stars)] ?? R.notes[2]) : endless ? '' : t(bite ? R.defeatBy : R.defeatSub, { n: s.wave, m: s.waves, name: bite ? t(ENEMIES[bite].plural) : '' });
    const news: [string, string][] = [...g.levels.map((id) => [levelEmblem(id), t(R.newLevel, { name: t(levelInfo(id).name) })] as [string, string]), ...g.towers.map((x) => [towerIcon(x), t(R.newTower, { name: t(TOWERS[x].name) })] as [string, string]), ...g.heroes.map((x) => [heroIcon(x), t(R.newHero, { name: t(HEROES[x].name) })] as [string, string]), ...(g.endless ? [[icon('infinity'), t(R.newEndless)] as [string, string]] : []), ...g.pinned.map((x) => [pestArt(x), t(R.newPin, { name: t(ENEMIES[x].name) })] as [string, string]), ...g.achievements.map((id) => { const a = ACHIEVEMENTS.find((q) => q.id === id)!; return [thingIcon(a.icon), `${t(a.name)}. ${t(a.desc)}`] as [string, string]; })];
    const next = CABINET[CABINET.indexOf(def.id) + 1]; const canNext = this.won && !!next && unlockedLevels(this.ui.store.profile).includes(next) && !!this.o.onNext && s.mode === 'campaign';
    const guest = online && !isHost;
    const btns = guest ? [h('p.waith', null, t(R.waitHost)), button(t(S.lobby.leave), { back: true, on: () => this.go(this.o.onCabinet) })] : [
      canNext ? button(`${t(R.next)}: ${t(levelInfo(next).name)}`, { kind: 'brass', size: 'big', auto: true, on: () => this.go(() => this.o.onNext!(next)) }) : button(t(this.won ? R.again : R.retry), { kind: 'brass', size: 'big', icon: this.won ? 'reroll' : 'flame', auto: true, on: () => this.go(this.o.onRetry) }),
      canNext ? button(t(R.again), { icon: 'reroll', on: () => this.go(this.o.onRetry) }) : null,
      this.won && this.o.onEndless ? button(t(R.endless), { icon: 'infinity', on: () => this.go(this.o.onEndless!) }) : null,
      this.o.onPhoto ? button(null, { icon: 'camera', title: t(R.photo), on: () => this.go(this.o.onPhoto!) }) : null,
      online && this.o.onLobby ? button(t(R.lobby), { back: true, icon: 'people', on: () => this.go(this.o.onLobby!) }) : button(t(R.cabinet), { back: true, icon: 'cabinet', on: () => this.go(this.o.onCabinet) })];
    this.root.append(h('div.scroll.rwrap', null, h('div.report', null,
      h('section.paper.ruled.rlabel', null, h('small.fig', null, `${t(def.place)} · ${t(DIFFICULTIES[s.difficulty].name)}`), h('p.lname', null, t(def.name)), h('h1', null, title), sub ? h('p.rnote', null, sub) : null,
        s.mode === 'campaign' && this.won ? h('div.rstars', { role: 'img', 'aria-label': t(S.common.starsN, { n: s.stars }) }, [0, 1, 2].map((i) => h('span', { class: i < s.stars ? 'got' : '', style: { '--i': i, '--rot': `${[-9, 4, 11][i]}deg` }, html: `<svg viewBox="0 0 48 48"><path class="bed" d="${STAR}"/>${i < s.stars ? `<g class="ink"><path d="${STAR}"/><circle cx="24" cy="24" r="22.500"/></g>` : ''}</svg>` }))) : null,
        h('dl.rstats', null, endless ? stat(t(R.survived), t(S.common.waveN, { n: s.wave })) : null, stat(t(R.time), mmss(s.stats.time)), stat(t(R.kills), fmt(s.stats.kills)), stat(t(R.built), s.stats.built), h('div', null, h('dt', null, t(R.score)), h('dd.num', null, fmt(s.score), g.record ? h('em.rec', null, t(R.record)) : null))),
        people.length > 1 ? h('table.rteam', null, h('thead', null, h('tr', null, h('th'), [R.kills, R.damage, R.coins, R.revives].map((x) => h('th', { scope: 'col' }, t(x))))), h('tbody', null, people.map((x) => h('tr', { style: { '--pc': `var(--p${x.color})` } }, h('th', { scope: 'row' }, h('span.rib'), h('span', { html: heroIcon(x.hero, 'sm') }), x.name || t(HEROES[x.hero].name)), h('td.num', null, fmt(x.kills)), h('td.num', null, fmt(x.damage)), h('td.num', null, fmt(x.coins)), h('td.num', null, x.revives))))) : null,
        !this.won && !endless ? h('p.rtip', null, h('b', null, `${t(R.tip)}. `), t(tips[(Math.abs(s.seed) + s.stats.kills) % tips.length])) : null),
      news.length ? h('aside.gains', null, h('h2', null, t(R.unlocked)), h('ul', null, news.slice(0, 6).map(([ic, x], i) => h('li.paper.tie', { style: { '--i': i } }, h('i.eyelet'), h('span', { html: ic }), h('p', null, x))))) : null)),
      h('div.foot', null, btns));
    if (!calm && this.won && s.mode === 'campaign') for (let i = 0; i < s.stars; i++) setTimeout(() => { if (this.alive) uiBus.sound('stamp'); }, 620 + i * 420);
  }
  /** What would have helped: against what got through, and only with what this player has. */
  private tips(bite?: EnemyId): readonly L[] {
    const { state: s, def } = this.o, T = S.result.tips, d = bite && ENEMIES[bite]; if (d?.tags.includes('air')) return [T.moths]; if (d && d.armour >= 5 && s.unlocked.includes('lavender')) return [T.armour];
    return [T.steady, T.bend, T.three, T.early, ...(s.unlocked.includes('moneybox') ? [T.money] : []), ...(def.mechs.some((m) => m.kind === 'interact') ? [T.mech] : [])];
  }
  private go(f: () => void): void { this.close(); f(); }
}
