import type { Difficulty, LevelId } from '@/sim/types';
import { CABINET, DIFFICULTIES, DIFFICULTY_IDS, HEROES, difficultyUnlocked, endlessUnlocked, levelStars, totalStars, unlockedLevels } from '@/content';
import { h, t, toRoman } from '../dom';
import { S } from '../strings';
import { heroIcon, icon } from '../icons';
import { hasPreview, isBuilt, levelEmblem, levelInfo, previewUrl, readLevelInfo } from '../levels-info';
import { button, seg, starsEl, uiBus } from '../widgets';
import type { MenuFlow, Party } from '../flow';
import { Screen, headRow } from './screen';
import { LobbyScreen } from './lobby';

/** Level select: the cabinet itself, three shelves of four lit niches; beside it the photograph and label of the chosen one. */
export class CabinetScreen extends Screen {
  private open: Set<LevelId>; private info = false;
  /** choosing: the host picks a diorama for the room, nothing starts from here */
  constructor(private f: MenuFlow, private choosing = false) { super(f.ui, 'cabinet'); this.open = new Set(unlockedLevels(f.ui.store.profile)); f.o.backdrop?.(f.levelId, 'cabinet'); void readLevelInfo().then(() => { if (this.alive && !this.info) { this.info = true; this.rebuild(); } }); }
  private pick(id: LevelId): void { if (id === this.f.levelId) { if (this.open.has(id)) this.root.querySelector<HTMLElement>('[data-k=begin]')?.focus(); return; } this.f.levelId = id; this.f.o.backdrop?.(id, 'cabinet'); this.rebuild(); }
  private photo(id: LevelId, el: HTMLElement): HTMLElement { const i = levelInfo(id); el.style.setProperty('--s0', i.sky[0]); el.style.setProperty('--s1', i.sky[1]); el.style.setProperty('--s2', i.sky[2]); void hasPreview(id).then((ok) => { if (ok) { el.style.setProperty('--pic', `url("${previewUrl(id)}")`); el.classList.add('photo'); } }); return el; }
  private niche(id: LevelId): HTMLElement {
    const lit = this.open.has(id), i = levelInfo(id), n = levelStars(this.ui.store.profile, id), sel = id === this.f.levelId;
    return h('button.niche', { class: `${lit ? '' : 'locked'} ${sel ? 'sel' : ''}`, 'data-k': id, 'data-auto': sel, 'data-snd': lit ? 'dial' : 'deny', 'aria-pressed': String(sel), 'aria-label': `${i.index}. ${t(i.name)}. ${lit ? `${n}/9 ${t(S.common.stars)}` : t(S.cabinet.locked)}`, on: { click: () => this.pick(id), dblclick: () => { if (lit) this.begin(); } } },
      this.photo(id, h('span.box', null, h('span.em', { html: levelEmblem(id) }), lit ? null : h('span.cloth', { class: 'v' + (i.index % 4), html: CLOTH }), h('i.lampglow'), lit && n ? h('span.nst.num', null, String(n), h('span', { html: icon('starSolid') })) : null)), h('span.np', { class: t(i.name).length > 18 ? 'long' : '' }, h('b', null, t(i.name)), h('i.no', null, String(i.index))));
  }
  private begin(): void {
    const f = this.f; if (!this.open.has(f.levelId) || !isBuilt(f.levelId)) { uiBus.sound('deny'); return; }
    if (this.choosing) { f.o.lobby?.setLevel(f.levelId, f.difficulty, f.mode); this.close(); return; } f.begin();
  }
  protected build(): void {
    const f = this.f, p = this.ui.store.profile, C = S.cabinet, id = f.levelId, i = levelInfo(id), lit = this.open.has(id), built = isBuilt(id); const d = this.ui.store.data;
    if (!difficultyUnlocked(p, id, f.difficulty)) f.difficulty = 'proper'; if (f.mode === 'endless' && !endlessUnlocked(p, id)) f.mode = 'campaign'; if (f.mode === 'daily') f.mode = 'campaign';
    const rec = p.levels[id]; const D = DIFFICULTIES[f.difficulty];
    const shelves = h('div.case', null, h('div.cornice'), [0, 1, 2].map((s) => h('div.shelf', null, h('div.niches', null, CABINET.slice(s * 4, s * 4 + 4).map((x) => this.niche(x))), h('div.lip', null, h('span', null, `${toRoman(s + 1)}. ${t(C.shelf[s])}`)))));
    const chooseD = h('div.pickd', { role: 'radiogroup', 'aria-label': t(C.difficulty) }, DIFFICULTY_IDS.map((x) => { const ok = difficultyUnlocked(p, id, x); return h('button.dopt', { role: 'radio', 'data-k': 'd' + x, 'aria-checked': String(x === f.difficulty), disabled: !ok, title: ok ? undefined : t(C.infestLocked), 'data-snd': 'switch', on: { click: () => { f.difficulty = x as Difficulty; this.rebuild(); } } }, h('b', null, t(DIFFICULTIES[x].name)), ok ? starsEl(levelStars(p, id, x)) : h('span', { html: icon('lock', 'sm') })); }));
    const endOk = endlessUnlocked(p, id);
    const modes = seg({ label: t(C.mode), wide: true, value: f.mode, options: [{ v: 'campaign', text: t(C.campaign, { n: i.waves }) }, { v: 'endless', text: t(C.endless), disabled: !endOk, title: endOk ? undefined : t(C.endlessLocked), icon: endOk ? icon('infinity', 'sm') : icon('lock', 'sm') }], on: (v) => { f.mode = v as 'campaign'; this.rebuild(); } });
    const party = seg({ label: t(C.players), wide: true, value: f.party, options: [{ v: 'solo' as Party, text: t(C.solo), icon: icon('person', 'sm') }, { v: 'couch' as Party, text: t(C.couch), icon: icon('people', 'sm') }, ...(f.canOnline ? [{ v: 'online' as Party, text: t(C.online), icon: icon('globeNet', 'sm') }] : [])], on: (v) => { if (v === 'online') { f.o.lobby?.setLevel(f.levelId, f.difficulty, f.mode); f.party = 'online'; this.ui.open(new LobbyScreen(f)); } else if (v === 'couch') { f.party = 'couch'; f.couch(); } else { f.party = 'solo'; f.seats = []; this.ui.input.solo(); this.rebuild(); } } });
    const seats = f.party === 'couch' && f.seats.length ? f.seats : [{ hero: d.hero, color: d.color }];
    const who = h('button.whobtn', { 'data-k': 'hero', 'data-snd': 'open', on: { click: () => (f.party === 'couch' ? f.couch() : f.pickHero()) } }, seats.map((x) => h('span.port.mc', { style: { '--pc': `var(--p${x.color})` }, html: heroIcon(x.hero, 'sm') })), h('span.wt', null, h('b', null, seats.length > 1 ? t(C.couch) : t(HEROES[d.hero].name)), h('small', null, t(C.changeHero))));
    const go = button(this.choosing ? t(C.choose) : built ? t(C.begin) : t(C.soon), { kind: 'brass', size: 'big', disabled: !lit || !built, on: () => this.begin(), snd: 'stamp' }); go.dataset.k = 'begin';
    this.root.append(headRow(t(C.title), () => this.close(), h('span.total.num', { title: t(S.common.stars) }, h('span', { html: icon('starSolid') }), t(C.total, { n: totalStars(p) }))),
      h('div.cabgrid', null, shelves, h('div.detail', { class: lit ? '' : 'islocked' },
        this.photo(id, h('div.bigpic', null, h('span.em', { html: levelEmblem(id) }), lit ? null : h('span.cloth', { html: CLOTH }), h('i.glass'))),
        h('article.paper.ruled.dlabel', null, h('small.fig', null, t(i.place)), h('h2', null, t(i.name)), h('p', null, lit ? t(i.blurb) : t(C.lockedHow)), lit && rec?.endlessWave ? h('p.bestw', null, t(C.bestWave, { n: rec.endlessWave })) : null),
        lit ? h('div.setup', null, chooseD, h('p.ddesc', null, f.mode === 'endless' && endOk ? t(C.bestWave, { n: rec?.endlessWave ?? 0 }) : t(D.desc)), h('div.two', null, modes, this.choosing ? null : party)) : null,
        h('div.go', null, this.choosing ? null : who, go))));
  }
  override onReturn(): void { this.open = new Set(unlockedLevels(this.ui.store.profile)); if (this.f.party === 'online') { this.f.party = 'solo'; } if (this.f.party === 'couch' && this.f.seats.length < 2) { this.f.party = 'solo'; } this.f.o.backdrop?.(this.f.levelId, 'cabinet'); this.rebuild(); }
}
/** a linen dust cloth thrown over the glass: soft folds, stitched hem */
const CLOTH = `<svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true"><path class="cl" d="M-2 -2H102V69C97 74 93 66 88 71S80 78 74 71 64 69 59 74 49 77 44 71 33 68 28 73 18 77 13 70 3 74-2 68Z"/><path class="fd" d="M12-2C15 22 8 44 13 70M30-2C24 24 32 50 28 73M46-2C50 26 40 46 44 71M61-2C56 20 63 52 59 74M76-2C80 24 71 48 74 71M91-2C86 26 92 48 88 71"/><path class="hl" d="M20-2C22 24 15 46 20 74M52-2C55 28 47 50 51 75M83-2C85 24 78 50 81 75"/></svg>`;
