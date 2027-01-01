import type { Difficulty, EnemyId, LevelId } from '@/sim/types';
import { CABINET, CAMPAIGN, DIFFICULTIES, DIFFICULTY_IDS, DUST, ENEMIES, HEROES, checks, difficultyUnlocked, endlessUnlocked, handNow, isCleared, levelStars, opens, totalStars, unlockedLevels } from '@/content';
import { getLang, type L } from '@/core/i18n';
import { PLACES, way } from '@/door/places';
import { DRAKE_ART } from '@/door/art';
import { el, h, t } from '../dom';
import { S } from '../strings';
import { icon, towerIcon } from '../icons';
import { sign } from '../icons/places';
import { heroPic, pestPic } from '../pictures';
import { isBuilt, levelColours, levelEmblem, levelInfo, photo, readLevelInfo } from '../levels-info';
import { button, seg, starsEl, uiBus, type UiSound } from '../widgets';
import type { MenuFlow } from '../flow';
import { Screen, headRow } from './screen';
import { Wallet } from './armoury';
import { LID, MAP_SKY, islePic } from './isle';

/** who lies where, for the arrow keys: left, right, up, down (docs/round4/world.md 5.4). '' = nobody, one stays */
const NEAR: Record<string, [string, string, string, string]> = {
  cove: ['', 'mill', 'raincity', ''], mill: ['cove', 'stave', 'oasis', ''], stave: ['mill', 'aurora', 'temple', ''], aurora: ['stave', 'begin', 'garden', ''],
  garden: ['temple', 'begin', 'workshop', 'aurora'], temple: ['oasis', 'garden', 'clouds', 'stave'], oasis: ['raincity', 'temple', 'aquarium', 'mill'], raincity: ['', 'oasis', 'forge', 'cove'],
  forge: ['', 'aquarium', '', 'raincity'], aquarium: ['forge', 'clouds', '', 'oasis'], clouds: ['aquarium', 'workshop', '', 'temple'], workshop: ['clouds', 'begin', '', 'garden'],
};
/** In `seen`: this island has been on the map without its clouds. */
const SEEN = 'isle:';
/** how long an island takes to come out of the clouds, and how long the next one waits; ms */ const WAKE = 1800, NEXT = 500;
/** on a phone held upright: a strip of islands, left and right in turn. In widths of the strip: how far apart, and where the first one begins */ const STEP = 23.9, TOP = 30;
const STAR = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11 2.900-2.900 11 0 2.900 2.900 0 11-2.900 2.900-11 0-2.900-2.900Z"/></svg>';

/** Where to go: a sky with twelve islands in three rows, and a path of light from one to the next. Beside it the picture of the chosen one, who comes there, and on what terms. */
export class CabinetScreen extends Screen {
  private open: Set<LevelId>; private read = false; private waking: LevelId[] = []; private endWake: (() => void) | null = null;
  private side: HTMLElement | null = null; private sky: HTMLElement | null = null; private drake: HTMLElement | null = null; /** the page on a phone: is the lower half up */ private up = false;
  /** choosing: the host picks an island for the room, nothing starts from here */
  constructor(private f: MenuFlow, private choosing = false) {
    super(f.ui, 'page cabinet'); this.open = new Set(unlockedLevels(f.ui.store.profile)); this.lifted(); f.look(f.levelId, 'cabinet');
    void readLevelInfo().then(() => { if (this.alive && !this.read) { this.read = true; this.again(); } });
  }
  /** Which islands have come out of the clouds since one was here last. On the very first visit none: they simply are there. */
  private lifted(): void {
    const st = this.ui.store, all = [...this.open], fresh = all.filter((id) => !st.seen(SEEN + id)); if (!fresh.length) { this.waking = []; return; }
    this.waking = fresh.length === all.length ? [] : fresh; st.update((d) => { for (const id of fresh) d.seen.push(SEEN + id); });
  }
  private pick(id: LevelId): void {
    if (!this.up && this.strip) this.raise(true);
    if (id === this.f.levelId) { if (this.open.has(id)) this.root.querySelector<HTMLElement>('[data-k=begin]')?.focus({ preventScroll: true }); return; } this.f.levelId = id; this.f.look(id, 'cabinet'); this.turn();
  }
  /** Another one is chosen: the islands stay, the light, the little dragon and the sky move over to it, and the page beside them is exchanged. The new picture comes up over the old one. */
  private turn(): void {
    const id = this.f.levelId, old = this.side, was = old?.querySelector<HTMLElement>('.bigpic'); for (const n of this.root.querySelectorAll<HTMLElement>('.niche')) { const on = n.dataset.k === id; n.classList.toggle('sel', on); n.setAttribute('aria-pressed', String(on)); }
    this.paint(); const fresh = this.detail(); if (was && !this.ui.calm) { const under = h('i.was'); under.style.cssText = was.style.cssText; fresh.querySelector('.bigpic')!.prepend(under); setTimeout(() => under.remove(), 420); } old?.replaceWith(fresh); this.side = fresh; this.show();
  }
  /** the sky wears the colours of the chosen island, and the dragon flies there */
  private paint(): void {
    const id = this.f.levelId, s = levelInfo(id).sky, [x, y, w] = PLACES[id], i = CABINET.indexOf(id), d = this.drake; s.forEach((c, k) => this.sky?.style.setProperty(`--s${k}`, c)); if (!d) return;
    const from = Number(d.dataset.x ?? x); d.classList.toggle('back', x < from || (x === from && d.classList.contains('back'))); d.dataset.x = String(x); d.style.cssText = `--x:${x};--y:${y};--w:${w};--i:${i};--px:${i % 2 ? 73 : 27}`;
  }
  /** on a phone: the chosen one into the part of the sky that can be seen */
  private show(smooth = true): void { if (this.strip) this.root.querySelector<HTMLElement>('.niche.sel')?.scrollIntoView({ block: this.up ? 'start' : 'center', behavior: smooth && !this.ui.calm ? 'smooth' : 'auto' }); }
  /** the strip of a phone held upright: the style sheet decides */ private get strip(): boolean { const g = this.root.querySelector('.grip'); return !!g && getComputedStyle(g).display !== 'none'; }
  private raise(up: boolean): void { this.up = up; this.root.classList.toggle('up', up); this.show(); }
  private photo(id: LevelId, e: HTMLElement): HTMLElement { const [a, b] = levelColours(id); e.style.setProperty('--lv', a); e.style.setProperty('--lv-2', b); photo(e, id); return e; }
  private niche(id: LevelId, i: number): HTMLElement {
    const f = this.f, p = this.ui.store.profile, C = S.cabinet, lit = this.open.has(id), info = levelInfo(id), won = isCleared(p, id), next = lit && !won && id === this.next, wakes = this.waking.indexOf(id), today = opens(p).daily && f.dailySpec().levelId === id, sel = id === f.levelId, [x, y, w] = PLACES[id], [le, ri, u, d] = NEAR[id];
    const says = [`${info.index}. ${t(info.name)}`, lit ? (won ? `${t(C.saved)}, ${t(S.common.starsN, { n: levelStars(p, id, f.difficulty) })}` : next ? t(C.nextUp) : '') : t(C.locked), today ? t(C.today) : ''].filter(Boolean).join('. ');
    return h('button.niche.isle', { class: [lit ? '' : 'locked', won ? 'saved' : '', next ? 'upnext' : '', sel ? 'sel' : '', today ? 'daily' : '', wakes >= 0 ? 'waking' : ''].join(' '), style: { '--x': x, '--y': y, '--w': w, '--i': i, '--px': i % 2 ? 73 : 27, '--wd': `${Math.max(0, wakes) * NEXT}ms`, '--bob': `${5 + ((i * 7) % 12) / 4}s`, '--ph': `${-((i * 13) % 17) / 3}s` },
      'data-k': id, 'data-auto': sel, 'data-left': le || id, 'data-right': ri || id, 'data-up': u || id, 'data-down': d || id, 'data-snd': lit ? 'dial' : 'deny', 'aria-pressed': String(sel), 'aria-label': says, on: { click: () => this.pick(id), dblclick: () => { if (lit) this.begin(); } } },
      h('span.box', null, h('span.glow'), islePic(id), lit && wakes < 0 ? null : [h('span.cl.a', { html: LID }), h('span.cl.b', { html: LID })]),
      lit ? h('span.em', { html: STAR }) : null, today ? h('span.comet', { html: sign('comet') }) : null,
      h('span.np', null, h('b', null, t(info.name)), lit ? h('span.nst', { html: this.dots(id) }) : null));
  }
  private dots(id: LevelId): string { const n = levelStars(this.ui.store.profile, id, this.f.difficulty); return [0, 1, 2].map((i) => icon('starSolid', i < n ? 'sm' : 'sm no')).join(''); }
  /** the one to play next: the first that is open and not saved */
  private get next(): LevelId | undefined { return CABINET.find((id) => this.open.has(id) && !isCleared(this.ui.store.profile, id)); }
  /** The path of light: behind you it runs, ahead of you it is dotted. `strip`: for the phone */
  private path(strip: boolean): HTMLElement {
    const p = this.ui.store.profile, at = (id: LevelId, i: number): readonly number[] => (strip ? [i % 2 ? 73 : 27, TOP + i * STEP] : PLACES[id]), on: string[] = [], off: string[] = []; CABINET.slice(1).forEach((id, i) => (isCleared(p, CABINET[i]) ? on : off).push(way(at(CABINET[i], i), at(id, i + 1))));
    return el(`<svg class="mway${strip ? ' strip' : ''}" viewBox="0 0 100 ${strip ? TOP + 11 * STEP + 26 : 100}" preserveAspectRatio="none" aria-hidden="true"><path class="off" d="${off.join('')}"/><path class="halo" d="${on.join('')}"/><path class="on" d="${on.join('')}"/></svg>`);
  }
  private begin(): void {
    const f = this.f; if (!this.open.has(f.levelId) || !isBuilt(f.levelId)) { uiBus.sound('deny'); return; }
    if (this.choosing) { f.o.lobby?.setLevel(f.levelId, f.difficulty, f.mode); this.close(); return; } f.begin();
  }
  protected build(): void {
    const C = S.cabinet, p = this.ui.store.profile; this.sky = h('div.msky', { html: MAP_SKY, 'aria-hidden': 'true' }); this.drake = h('div.mfly', { 'aria-hidden': 'true', html: `<i><b>${DRAKE_ART}</b></i>` }); this.side = this.detail();
    const map = h('div.case', null, h('div.isles', null, this.path(false), this.path(true), C.shelf.map((x, i) => h('h2', { class: `r${i}` }, t(x))), CABINET.map((id, i) => this.niche(id, i)), this.drake));
    this.root.classList.toggle('up', this.up); this.root.append(this.sky, h('i.mside', { 'aria-hidden': 'true' }), headRow(t(C.title), () => this.back(), h('div.mwallet', null, h('span.total.num', { title: t(S.common.stars) }, h('span', { html: icon('starSolid') }), h('span.all', null, t(C.total, { n: totalStars(p) })), h('span.few', null, String(totalStars(p)))), opens(p).armoury ? new Wallet(p, 'dust').root : null)), h('div.cabgrid', null, map, this.side), h('p.sr', { role: 'status', 'aria-live': 'polite' }, this.waking.length ? t(C.waking) : ''));
    this.paint(); requestAnimationFrame(() => this.show(false)); this.wake();
  }
  /** The clouds slide off what has opened. Any key or touch ends it. */
  private wake(): void {
    this.endWake?.(); if (!this.waking.length) return; const all = this.waking.length; if (this.ui.calm) { this.done(); return; }
    const ring = setTimeout(() => uiBus.sound('map_wake' as UiSound), 250), over = setTimeout(() => this.endWake?.(), WAKE + (all - 1) * NEXT + 200), any = (): void => this.endWake?.();
    this.endWake = () => { clearTimeout(ring); clearTimeout(over); removeEventListener('keydown', any, true); removeEventListener('pointerdown', any, true); this.endWake = null; this.done(); };
    addEventListener('keydown', any, true); addEventListener('pointerdown', any, true);
  }
  private done(): void { this.waking = []; for (const n of this.root.querySelectorAll('.niche.waking')) { n.classList.remove('waking'); n.querySelectorAll('.cl').forEach((c) => c.remove()); } }
  /** the page beside the map once more, with the focus where it was */
  private again(): void { this.remember(() => { const e = this.detail(); this.side?.replaceWith(e); this.side = e; }); }
  /** who comes here, at most six: what flies and the large ones first in line for a place, then in the order they come */
  private guests(id: LevelId): EnemyId[] {
    const r = (CAMPAIGN as Record<string, (typeof CAMPAIGN)['cove']>)[id]?.roster; if (!r) return []; const all = [...new Set<EnemyId>([...r.intro.map((x) => x.enemy), ...(r.miniboss ? [r.miniboss.enemy] : []), r.boss.enemy])], big = (e: EnemyId): boolean => e === r.boss.enemy || e === r.miniboss?.enemy;
    const keep = new Set([...all].sort((a, b) => Number(big(b)) - Number(big(a)) || Number(ENEMIES[b].alt > 0) - Number(ENEMIES[a].alt > 0)).slice(0, 6)); return all.filter((e) => keep.has(e));
  }
  /** picture, a few lines, what waits there, and the terms */
  private detail(): HTMLElement {
    const f = this.f, st = this.ui.store, p = st.profile, d = st.data, C = S.cabinet, id = f.levelId, i = levelInfo(id), lit = this.open.has(id), built = isBuilt(id), may = opens(p);
    if (!difficultyUnlocked(p, id, f.difficulty)) f.difficulty = 'proper'; if (f.mode === 'endless' && !endlessUnlocked(p, id)) f.mode = 'campaign'; if (f.mode === 'daily') f.mode = 'campaign';
    const rec = p.levels[id], D = DIFFICULTIES[f.difficulty], num = (n: number): string => String(n).replace('.', getLang() === 'no' ? ',' : '.'), fact = (x: Parameters<typeof sign>[0], text: string): HTMLElement => h('li', null, h('span', { html: sign(x) }), text);
    const chooseD = h('div.pickd', { role: 'radiogroup', 'aria-label': t(C.difficulty) }, DIFFICULTY_IDS.map((x, k) => { const ok = difficultyUnlocked(p, id, x); return h('button.dopt', { role: 'radio', 'data-k': 'd' + x, 'data-left': k ? undefined : id, 'aria-checked': String(x === f.difficulty), disabled: !ok, title: ok ? undefined : t(C.infestLocked), 'data-snd': 'switch', on: { click: () => { f.difficulty = x as Difficulty; this.again(); for (const n of this.root.querySelectorAll<HTMLElement>('.nst')) n.innerHTML = this.dots(n.closest<HTMLElement>('.niche')!.dataset.k as LevelId); } } }, h('b', null, t(DIFFICULTIES[x].name)), ok ? starsEl(levelStars(p, id, x)) : h('span', { html: icon('lock', 'sm') })); }));
    const endOk = endlessUnlocked(p, id), modes = seg({ label: t(C.mode), wide: true, value: f.mode, options: [{ v: 'campaign', text: t(C.campaign, { n: i.waves }) }, { v: 'endless', text: t(C.endless), disabled: !endOk, title: endOk ? undefined : t(C.endlessLocked), icon: endOk ? icon('infinity', 'sm') : icon('lock', 'sm') }], on: (v) => { f.mode = v as 'campaign'; this.again(); } });
    const hand = handNow(p), who = this.guests(id), deaf = lit && may.hand && !checks(hand).air && who.some((e) => ENEMIES[e].alt > 0);
    const hero = h('button.whobtn', { 'data-k': 'hero', 'data-snd': 'open', 'data-left': id, on: { click: () => f.pickHero() } }, h('span.mc', { style: { '--pc': `var(--p${d.color})` }, html: heroPic(d.hero) }), h('span.wt', null, h('b', null, t(HEROES[d.hero].name)), h('small', null, t(C.changeHero))));
    const mine = may.hand ? h('button.handbtn', { 'data-k': 'hand', 'data-snd': 'open', class: deaf ? 'deaf' : '', 'aria-label': t(C.changeHand), title: t(C.changeHand), on: { click: () => f.open('hand') } }, hand.map((x) => h('i', { html: towerIcon(x, '', 'sm') }))) : null;
    const go = button(this.choosing ? t(C.choose) : built ? t(C.begin) : t(C.soon), { kind: 'brass', size: 'big', disabled: !lit || !built, on: () => this.begin(), snd: 'stamp' }); go.dataset.k = 'begin'; go.dataset.left = id;
    const gates = i.gates ? [fact('gate', t(i.gates === 1 ? C.gate1 : C.gates, { n: i.gates })), ...(i.air ? [fact('airgate', t(C.airGates, { n: i.air }))] : [])] : [], wonder = (i.wonders ?? []).map((x: L) => t(x)).join(' · ');
    return h('div.detail', { class: lit ? '' : 'islocked' },
      h('button.grip', { 'data-k': 'grip', 'aria-expanded': String(this.up), 'aria-label': t(C.close), 'data-snd': 'dial', on: { click: () => this.raise(!this.up) } }, h('i', { html: icon('chevUp') }), h('span', null, h('b', null, t(i.name)), h('small.latin', null, t(lit ? i.place : C.locked)))),
      this.photo(id, h('div.bigpic', null, h('span.em', { html: levelEmblem(id) }), h('i.dots'), h('div.bt', null, h('h2', null, t(i.name)), h('small.latin', null, t(i.place))))),
      h('p.blurb.latin', null, lit ? t(i.blurb) : [h('b', null, `${t(C.locked)}. `), t(C.lockedHow)]),
      lit ? [
        h('ul.facts', null, gates, wonder ? h('li.won', { title: t(C.wonder, { name: wonder }) }, h('span', { html: sign('wonder') }), h('b', null, wonder)) : null),
        h('ul.guests', { 'aria-label': t(C.who) }, who.map((e) => h('li', { class: ENEMIES[e].alt > 0 ? 'flies' : '', title: t(ENEMIES[e].name) }, h('span', { html: pestPic(e) }), ENEMIES[e].alt > 0 ? h('i.wing', { html: icon('wing', 'sm') }) : null))),
        h('div.setup', null, chooseD, h('p.ddesc', null, t(D.desc), may.armoury ? h('b', null, ` ${t(C.dustTimes, { n: num(DUST.diff[f.difficulty]) })}`) : null), modes, rec?.endlessWave ? h('p.bestw', null, t(C.bestWave, { n: rec.endlessWave })) : null),
        deaf ? h('p.deafnote', { role: 'note' }, t(C.noAir, { name: t(i.name) })) : null] : null,
      h('div.go', null, this.choosing ? null : [hero, mine], go));
  }
  /** on a phone "back" first lays the page down again */
  private back(): void { if (this.up && this.strip) { this.raise(false); return; } this.close(); }
  override onReturn(): void { this.open = new Set(unlockedLevels(this.ui.store.profile)); this.lifted(); this.f.look(this.f.levelId, 'cabinet'); this.rebuild(); }
  protected override onDispose(): void { this.endWake?.(); }
}
