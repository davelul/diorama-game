import type { Difficulty, LevelId } from '@/sim/types';
import { CABINET, DIFFICULTIES, DIFFICULTY_IDS, HEROES, difficultyUnlocked, endlessUnlocked, levelStars, totalStars, unlockedLevels } from '@/content';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { heroPic } from '../pictures';
import { isBuilt, levelColours, levelEmblem, levelInfo, photo, readLevelInfo } from '../levels-info';
import { button, seg, starsEl, uiBus } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';

/** Level select: the cabinet itself, three shelves of four lit niches; beside it the photograph and label of the chosen one. */
export class CabinetScreen extends Screen {
  private open: Set<LevelId>; private info = false;
  /** choosing: the host picks a diorama for the room, nothing starts from here */
  constructor(private f: MenuFlow, private choosing = false) { super(f.ui, 'page cabinet'); this.open = new Set(unlockedLevels(f.ui.store.profile)); f.look(f.levelId, 'cabinet'); void readLevelInfo().then(() => { if (this.alive && !this.info) { this.info = true; this.rebuild(); } }); }
  private side: HTMLElement | null = null;
  private pick(id: LevelId): void { if (id === this.f.levelId) { if (this.open.has(id)) this.root.querySelector<HTMLElement>('[data-k=begin]')?.focus(); return; } this.f.levelId = id; this.f.look(id, 'cabinet'); this.turn(); }
  /** Another one is chosen: the shelves stay as they are, only the ring moves and the label is exchanged. The new picture comes up over the old one. */
  private turn(): void {
    const id = this.f.levelId, old = this.side, was = old?.querySelector<HTMLElement>('.bigpic'); for (const n of this.root.querySelectorAll<HTMLElement>('.niche')) { const on = n.dataset.k === id; n.classList.toggle('sel', on); n.setAttribute('aria-pressed', String(on)); }
    const fresh = this.detail(); if (was && !this.ui.calm) { const under = h('i.was'); under.style.cssText = was.style.cssText; fresh.querySelector('.bigpic')!.prepend(under); setTimeout(() => under.remove(), 420); } old?.replaceWith(fresh); this.side = fresh;
  }
  private photo(id: LevelId, el: HTMLElement): HTMLElement { const [a, b] = levelColours(id); el.style.setProperty('--lv', a); el.style.setProperty('--lv-2', b); photo(el, id); return el; }
  private niche(id: LevelId): HTMLElement {
    const lit = this.open.has(id), i = levelInfo(id), /* long words may be parted, or a phone writes them in six pixels */ name = t(i.name).replace(/^(Stavkirke|Nordlys)(?=[a-z])/, '$1\u00AD'), n = levelStars(this.ui.store.profile, id), sel = id === this.f.levelId;
    return this.photo(id, h('button.niche', { class: `${lit ? '' : 'locked'} ${sel ? 'sel' : ''}`, 'data-k': id, 'data-auto': sel, 'data-snd': lit ? 'dial' : 'deny', 'aria-pressed': String(sel), 'aria-label': `${i.index}. ${t(i.name)}. ${lit ? `${n}/9 ${t(S.common.stars)}` : t(S.cabinet.locked)}`, on: { click: () => this.pick(id), dblclick: () => { if (lit) this.begin(); } } },
      h('span.box', null, h('span.em', { html: levelEmblem(id) }), lit ? null : h('span.lk', { html: icon('lock') })), h('span.no.num', null, String(i.index)), lit && n ? h('span.nst.num', null, String(n), h('span', { html: icon('starSolid') })) : null, h('span.np', null, h('b', { style: { '--n': Math.max(8, Math.ceil(name.length / 2) + 1, ...name.split(/[ \u00AD]/).map((w, k, all) => w.length + (k < all.length - 1 && name.includes('\u00AD') ? 1 : 0))) } }, name)))) as HTMLElement;
  }
  private begin(): void {
    const f = this.f; if (!this.open.has(f.levelId) || !isBuilt(f.levelId)) { uiBus.sound('deny'); return; }
    if (this.choosing) { f.o.lobby?.setLevel(f.levelId, f.difficulty, f.mode); this.close(); return; } f.begin();
  }
  protected build(): void {
    const C = S.cabinet, shelves = h('div.case', null, [0, 1, 2].map((s) => h('section.shelf', null, h('h2.latin', null, t(C.shelf[s])), h('div.niches', null, CABINET.slice(s * 4, s * 4 + 4).map((x) => this.niche(x))))));
    this.side = this.detail(); this.root.append(headRow(t(C.title), () => this.close(), h('span.total.num', { title: t(S.common.stars) }, h('span', { html: icon('starSolid') }), t(C.total, { n: totalStars(this.ui.store.profile) }))), h('div.cabgrid', null, shelves, this.side));
  }
  /** picture, label and terms of the chosen one */
  private detail(): HTMLElement {
    const f = this.f, p = this.ui.store.profile, C = S.cabinet, id = f.levelId, i = levelInfo(id), lit = this.open.has(id), built = isBuilt(id); const d = this.ui.store.data, again = (): void => { this.remember(() => { const e = this.detail(); this.side!.replaceWith(e); this.side = e; }); };
    if (!difficultyUnlocked(p, id, f.difficulty)) f.difficulty = 'proper'; if (f.mode === 'endless' && !endlessUnlocked(p, id)) f.mode = 'campaign'; if (f.mode === 'daily') f.mode = 'campaign';
    const rec = p.levels[id]; const D = DIFFICULTIES[f.difficulty];
    const chooseD = h('div.pickd', { role: 'radiogroup', 'aria-label': t(C.difficulty) }, DIFFICULTY_IDS.map((x) => { const ok = difficultyUnlocked(p, id, x); return h('button.dopt', { role: 'radio', 'data-k': 'd' + x, 'aria-checked': String(x === f.difficulty), disabled: !ok, title: ok ? undefined : t(C.infestLocked), 'data-snd': 'switch', on: { click: () => { f.difficulty = x as Difficulty; again(); } } }, h('b', null, t(DIFFICULTIES[x].name)), ok ? starsEl(levelStars(p, id, x)) : h('span', { html: icon('lock', 'sm') })); }));
    const endOk = endlessUnlocked(p, id);
    const modes = seg({ label: t(C.mode), wide: true, value: f.mode, options: [{ v: 'campaign', text: t(C.campaign, { n: i.waves }) }, { v: 'endless', text: t(C.endless), disabled: !endOk, title: endOk ? undefined : t(C.endlessLocked), icon: endOk ? icon('infinity', 'sm') : icon('lock', 'sm') }], on: (v) => { f.mode = v as 'campaign'; again(); } });
    const who = h('button.whobtn', { 'data-k': 'hero', 'data-snd': 'open', on: { click: () => f.pickHero() } }, h('span.mc', { style: { '--pc': `var(--p${d.color})` }, html: heroPic(d.hero) }), h('span.wt', null, h('b', null, t(HEROES[d.hero].name)), h('small', null, t(C.changeHero))));
    const go = button(this.choosing ? t(C.choose) : built ? t(C.begin) : t(C.soon), { kind: 'brass', size: 'big', disabled: !lit || !built, on: () => this.begin(), snd: 'stamp' }); go.dataset.k = 'begin';
    return h('div.detail', { class: lit ? '' : 'islocked' },
      this.photo(id, h('div.bigpic', null, h('span.em', { html: levelEmblem(id) }), lit ? null : h('span.lk', { html: icon('lock') }), h('i.dots'), h('div.bt', null, h('small.latin', null, t(i.place)), h('h2', null, t(i.name))))),
      h('p.blurb.latin', null, lit ? t(i.blurb) : t(C.lockedHow)),
      lit ? h('div.setup', null, chooseD, h('p.ddesc', null, t(D.desc)), modes, h('p.bestw', null, rec?.endlessWave ? t(C.bestWave, { n: rec.endlessWave }) : endOk ? '' : t(C.endlessLocked))) : null,
      h('div.go', null, this.choosing ? null : who, go));
  }
  override onReturn(): void { this.open = new Set(unlockedLevels(this.ui.store.profile)); this.f.look(this.f.levelId, 'cabinet'); this.rebuild(); }
}
