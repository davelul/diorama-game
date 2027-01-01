/** Your hand: the eight towers that come along. Above, the hand in the order of the build menu; below, everything that is learned, by element; beside it the one that is looked at. What the island brings is said at the top, and one line of advice at the foot. Rules: src/content/hand.ts; the page: docs/round4/world.md 5.5 and towers.md 3.3. */
import type { ElementId, LevelId, TowerId } from '@/sim/types';
import { TOWERS } from '@/content';
import { REACTION_NAME } from '@/content/charms';
import { towerPrice } from '@/content/dust';
import { checks, rosterInfo, suggestHand, troublesOf, type RosterInfo } from '@/content/hand';
import { opens } from '@/content/opens';
import { handMax, handNow, knowsTower, setHand, stepsIn, unlockedTowers, untried, type Profile } from '@/content/progress';
import { REACTIONS } from '@/sim/elements';
import { el, h, reducedMotion, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { elementIcon } from '../icons/towers';
import { thingIcon } from '../icons-things';
import { levelInfo } from '../levels-info';
import { pestPic } from '../pictures';
import { button, uiBus } from '../widgets';
import type { MenuFlow } from '../flow';
import { ArmouryScreen, Wallet, badges, lights, signs, towerPic } from './armoury';
import { Screen, headRow } from './screen';

/** the shelves of the page: which, from which column and row on a wide screen, and who stands on them */
const GROUPS: readonly { e: ElementId | ''; row: number; col: number; of: readonly TowerId[] }[] = [
  { e: '', row: 1, col: 1, of: ['watch', 'thimble', 'toybox', 'falcon', 'titan', 'lens', 'portal', 'souls', 'musicbox', 'moneybox', 'moonwell', 'pylon'] }, { e: 'wild', row: 2, col: 5, of: ['pins', 'lavender', 'pixie', 'hex'] },
  { e: 'fire', row: 3, col: 1, of: ['brazier', 'roost', 'mortar'] }, { e: 'frost', row: 3, col: 4, of: ['globe', 'orrery'] }, { e: 'storm', row: 3, col: 6, of: ['leyden', 'wind', 'runes'] },
];
const WHEEL: readonly ElementId[] = ['fire', 'storm', 'wild', 'frost'], AT: Record<ElementId, [number, number]> = { fire: [18, 18], storm: [82, 18], wild: [82, 82], frost: [18, 82] };
const FIVE = ['air', 'crowd', 'shell', 'hold', 'react'] as const;
const covers = (hand: readonly TowerId[]): Record<(typeof FIVE)[number], boolean> => { const c = checks(hand); return { air: c.air > 1, crowd: c.crowd, shell: c.shell, hold: c.hold, react: c.react }; };

export class HandScreen extends Screen {
  private hand: TowerId[]; private sel: TowerId; /** waits for the place it is to have */ private held: TowerId | '' = ''; /** the plate that is being moved along */ private grab = -1; private moved = false; private tip = -1; private purse!: Wallet; private readonly level: LevelId; private readonly roster: RosterInfo | null;
  /** `back`: what happens once the hand is taken, if it is not simply the page before */
  constructor(private f: MenuFlow, private back?: () => void) {
    super(f.ui, 'page hand'); const p = f.ui.store.profile, room = f.o.lobby?.state; this.hand = [...handNow(p)]; this.sel = this.hand[0] ?? 'watch'; this.level = room?.status === 'open' ? room.levelId : f.levelId; this.roster = rosterInfo(this.level); f.look(this.level, 'cabinet');
  }
  private get p(): Profile { return this.ui.store.profile; }
  private get max(): number { return handMax(this.p); }
  /** the others in the room and what they bring */
  private mates(): { name: string; color: number; hand: readonly TowerId[] }[] { const s = this.f.o.lobby?.state; if (s?.status !== 'open') return []; return s.players.filter((x) => x.id !== s.selfId && x.hand?.length).map((x) => ({ name: x.name, color: x.color, hand: x.hand! })); }

  protected build(): void {
    const H = S.hand, p = this.p, full = this.hand.length >= this.max, name = t(levelInfo(this.level).name); this.purse = new Wallet(p); this.root.classList.toggle('holding', !!this.held);
    const kinds = this.roster ? troublesOf(this.roster).slice(0, 3) : [], comes = kinds.length ? h('div.comes', null, h('b', null, name), h('span.cf', null, kinds.map((k) => h('span', { html: pestPic(k.who[0]) }))), h('span', null, t(H.comes, { kinds: kinds.map((k) => t(H.kinds[k.kind])).join(', ') }))) : null;
    const mates = this.mates(), cov = covers(this.hand), lit = new Set(this.hand.map((x) => TOWERS[x].element).filter((e): e is ElementId => !!e));
    const slots = Array.from({ length: 9 }, (_, i) => this.slot(i)), bar = h('div.handbar', null, h('div.slots', { 'aria-label': t(H.title) }, slots), this.wheel(lit), h('div.five', null, FIVE.map((k) => h('span', { class: cov[k] ? 'on' : '', 'data-c': k }, h('i', { html: icon(cov[k] ? 'check' : 'close') }), t(H.five[k]))), mates.length ? h('small', null, this.team(mates)) : null));
    const cell = (id: TowerId, r: number, c: number): HTMLElement => this.pick(id, r, c, mates, full);
    const picks = h('div.picks.scroll', null, GROUPS.map((g) => h('section', { class: `e-${g.e || 'stone'}` }, h('h2', { style: { '--r': g.row * 2 - 1, '--cn': g.col, '--sp': g.e === '' ? 8 : g.of.length } }, g.e ? h('span', { html: elementIcon(g.e) }) : null, g.e ? t(H.element[g.e]) : t(H.stone)), g.of.map((id, i) => cell(id, (g.row + Math.floor((g.col - 1 + i) / 8)) * 2, ((g.col - 1 + i) % 8) + 1)))));
    const T = this.tip >= 0 ? REACTIONS[this.tip] : null, swap = this.held ? h('p.hadv.isswap', { role: 'status' }, towerPic(this.held), h('b', null, t(H.swap))) : T ? h('p.hadv.react', { role: 'status' }, h('span', { html: elementIcon(T.a) + elementIcon(T.b) }), h('b', null, t(REACTION_NAME[this.tip].name)), h('span', null, t(H.reacts[T.id as keyof typeof H.reacts]))) : this.advice(name);
    this.root.append(headRow(t(H.title), () => this.close(), h('div.hrow', null, comes, this.purse.root), t(H.sub)), bar, h('div.handgrid', null, h('div.handleft', null, picks, swap), this.detail(mates)));
  }
  private slot(i: number): HTMLElement {
    const H = S.hand, id = this.hand[i], ninth = i >= this.max; if (ninth) return h('button.hslot.ninth', { 'data-k': `h${i}`, 'data-snd': 'open', title: t(H.ninth), 'aria-label': t(H.ninth), disabled: !opens(this.p).sky, on: { click: () => this.f.open('sky') } }, h('span', { html: icon('star') }));
    const b = h('button.hslot', { class: `${id ? '' : 'empty'} ${id && id === this.sel ? 'sel' : ''} ${i === this.grab ? 'grab' : ''} ${id ? `e-${TOWERS[id].element || 'stone'}` : ''}`, 'data-k': `h${i}`, 'aria-label': id ? `${i + 1}. ${t(TOWERS[id].name)}. ${t(H.move)}` : `${i + 1}. ${t(H.empty)}`, title: id ? t(TOWERS[id].name) : t(H.empty) }, h('i.no.num', null, String(i + 1)), id ? [towerPic(id), h('b.tn', null, t(TOWERS[id].name))] : null);
    this.moves(b, i); return b;
  }
  /** A plate in the bar: press it to look at it or to put the held one there, hold and go left or right to move it, or drag it. */
  private moves(b: HTMLElement, i: number): void {
    const id = this.hand[i]; b.classList.add('holdable'); let x0 = NaN, y0 = 0, drag: HTMLElement | null = null, was = false;
    b.addEventListener('v-hold', ((e: CustomEvent) => { if (e.detail) { if (this.held || !id) { this.press(i); return; } this.grab = i; this.moved = false; b.classList.add('grab'); } else if (this.grab >= 0) { const at = this.grab, m = this.moved; this.grab = -1; if (!m) this.press(at); else { uiBus.sound('tie'); this.rebuild(); } } }) as EventListener);
    b.addEventListener('focus', () => { if (this.grab >= 0 && this.grab !== i && this.ui.root.classList.contains('v-nav')) { const from = this.grab; if (i < this.hand.length) { this.shift(from, i); this.grab = i; this.moved = true; } this.rebuild(); } else if (id && this.ui.root.classList.contains('v-nav') && !this.held) this.look(id); });
    b.addEventListener('pointerdown', (e) => { if (e.button === 0) { x0 = e.clientX; y0 = e.clientY; was = false; } });
    b.addEventListener('pointermove', (e) => { if (Number.isNaN(x0) || !id || this.held) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!drag && Math.hypot(dx, dy) > 9) { drag = b; was = true; b.classList.add('grab'); b.setPointerCapture(e.pointerId); } if (drag) b.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`; });
    const end = (e: PointerEvent, ok: boolean): void => { x0 = NaN; if (!drag) return; drag = null; b.style.transform = ''; b.classList.remove('grab'); if (!ok) return; const to = [...this.root.querySelectorAll<HTMLElement>('.hslot')].findIndex((s) => { const r = s.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20; }); if (to >= 0 && to !== i && to < this.hand.length) { this.shift(i, to); uiBus.sound('tie'); this.rebuild(); } };
    b.addEventListener('pointerup', (e) => end(e, true)); b.addEventListener('pointercancel', (e) => end(e, false)); b.addEventListener('click', () => { if (was) { was = false; return; } this.press(i); });
  }
  private shift(from: number, to: number): void { const [x] = this.hand.splice(from, 1); this.hand.splice(to, 0, x); }
  private press(i: number): void {
    const id = this.hand[i]; if (this.held) { const at = this.root.querySelector(`.picks [data-k="${this.held}"]`)?.getBoundingClientRect(), x = this.held; this.held = ''; this.hand[i] = x; this.sel = x; uiBus.sound('tie'); this.rebuild(); this.fly([x], at ? { [x]: at } : {}); return; }
    if (id) { this.sel = id; uiBus.sound('dial'); this.rebuild(); }
  }
  private wheel(lit: ReadonlySet<ElementId>): HTMLElement {
    const H = S.hand; return h('div.wheel', null, el(`<svg viewBox="0 0 100 100" aria-hidden="true">${REACTIONS.map((r, i) => `<line class="${lit.has(r.a) && lit.has(r.b) ? 'on' : ''} ${this.tip === i ? 'tip' : ''}" x1="${AT[r.a][0]}" y1="${AT[r.a][1]}" x2="${AT[r.b][0]}" y2="${AT[r.b][1]}"/>`).join('')}</svg>`),
      WHEEL.map((e) => h('i', { class: `e-${e} ${lit.has(e) ? 'on' : ''}`, style: { left: `${AT[e][0]}%`, top: `${AT[e][1]}%` }, title: t(H.element[e]), html: elementIcon(e) })),
      REACTIONS.map((r, i) => { if (!lit.has(r.a) || !lit.has(r.b)) return null; const a = AT[r.a], b = AT[r.b], cross = a[0] !== b[0] && a[1] !== b[1], k = cross ? 0.34 : 0.5; return h('button.rx', { 'data-k': `r${i}`, 'aria-pressed': String(this.tip === i), 'aria-label': t(REACTION_NAME[i].name), title: t(REACTION_NAME[i].name), style: { left: `${a[0] + (b[0] - a[0]) * k}%`, top: `${a[1] + (b[1] - a[1]) * k}%` }, 'data-snd': 'switch', on: { click: () => { this.tip = this.tip === i ? -1 : i; this.rebuild(); } } }); }));
  }
  private pick(id: TowerId, r: number, c: number, mates: ReturnType<HandScreen['mates']>, full: boolean): HTMLElement {
    const D = TOWERS[id], own = knowsTower(this.p, id), on = this.hand.includes(id), mate = mates.find((m) => m.hand.includes(id)), isNew = own && untried(this.p).includes(id);
    return h('button.pick', { class: `e-${D.element || 'stone'} ${own ? '' : 'unknown'} ${id === this.sel ? 'sel' : ''} ${this.held === id ? 'held' : ''} ${full && !on ? 'spare' : ''}`, 'data-k': id, 'aria-pressed': String(on), 'data-auto': id === this.sel, style: { '--r': r, '--cn': c }, 'aria-label': `${t(D.name)}. ${own ? t(D.role) : t(S.hand.unknown, { n: towerPrice(id) })}`, on: { click: () => this.toggle(id), focus: () => { if (this.ui.root.classList.contains('v-nav')) this.look(id); }, pointerenter: (e: Event) => { if ((e as PointerEvent).pointerType === 'mouse') this.look(id); } } },
      towerPic(id), h('b.tn', null, t(D.name)), own ? badges(id) : h('span.pricet.num', null, h('span', { html: thingIcon('dust') }), String(towerPrice(id))), on ? h('i.in', { html: icon('check') }) : null, mate ? h('i.pal', { style: { '--pc': `var(--p${mate.color})` }, title: t(S.hand.mate, { name: mate.name }) }) : null, isNew ? h('i.newdot', { title: t(S.hand.fresh) }) : null);
  }
  private look(id: TowerId): void { if (this.sel === id || this.held) return; this.sel = id; for (const e of this.root.querySelectorAll('.pick.sel,.hslot.sel')) e.classList.remove('sel'); this.root.querySelector(`.pick[data-k="${id}"]`)?.classList.add('sel'); const i = this.hand.indexOf(id); if (i >= 0) this.root.querySelector(`.hslot[data-k="h${i}"]`)?.classList.add('sel'); const d = this.root.querySelector('.sidep'); d?.replaceWith(this.detail(this.mates())); }
  private toggle(id: TowerId): void {
    if (!knowsTower(this.p, id)) { uiBus.sound('open'); this.ui.open(new ArmouryScreen(this.f, id)); return; } this.sel = id; this.tip = -1;
    if (this.held) { this.held = this.held === id ? '' : this.hand.includes(id) ? this.held : id; if (this.hand.includes(id)) { this.press(this.hand.indexOf(id)); return; } uiBus.sound('tick'); this.rebuild(); return; }
    const i = this.hand.indexOf(id), at = this.root.querySelector(`.picks [data-k="${id}"]`)?.getBoundingClientRect(); if (i >= 0) { if (this.hand.length === 1) { uiBus.sound('deny'); return; } this.hand.splice(i, 1); uiBus.sound('switch'); this.rebuild(); return; }
    if (this.hand.length < this.max) { this.hand.push(id); uiBus.sound('tie'); this.rebuild(); this.fly([id], at ? { [id]: at } : {}); return; }
    this.held = id; uiBus.sound('tick'); this.rebuild(); if (this.ui.root.classList.contains('v-nav')) this.root.querySelector<HTMLElement>('[data-k=h0]')?.focus({ preventScroll: true });
  }
  /** plates fly from where they stood to their place in the bar, .25 s */
  private fly(ids: readonly TowerId[], from: Partial<Record<TowerId, DOMRect>>): void {
    if (reducedMotion()) return; ids.forEach((id, i) => { const s = this.root.querySelector<HTMLElement>(`.hslot[data-k="h${this.hand.indexOf(id)}"]`), a = from[id]; if (!s || !a) return; const b = s.getBoundingClientRect(); s.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(.9)`, zIndex: 9 }, { transform: 'translate(0,0) scale(1)', zIndex: 9 }], { duration: 250, delay: i * 45, easing: 'cubic-bezier(.2,.8,.3,1.1)', fill: 'backwards' }); });
  }
  private suggest(): void {
    const old = this.hand, at = Object.fromEntries([...this.root.querySelectorAll<HTMLElement>('.pick')].map((e) => [e.dataset.k, e.getBoundingClientRect()])) as Partial<Record<TowerId, DOMRect>>, n = suggestHand(unlockedTowers(this.p), this.roster, this.mates().flatMap((m) => m.hand), untried(this.p), this.max); this.hand = n; this.held = ''; this.tip = -1; uiBus.sound('tie'); this.rebuild(); this.fly(n.filter((x) => !old.includes(x)), at);
  }
  private take(): void { const q = setHand(this.p, this.hand); if (!q) { uiBus.sound('deny'); return; } this.ui.store.setProfile(q); uiBus.sound('stamp'); this.close(); this.back?.(); }

  /** the first that is true */
  private advice(name: string): HTMLElement {
    const A = S.hand.advice, c = checks(this.hand), flies = !!this.roster && troublesOf(this.roster).some((k) => k.kind === 'air'), many = WHEEL.find((e) => this.hand.filter((x) => TOWERS[x].element === e).length >= 3), stone = this.hand.some((x) => !TOWERS[x].element);
    const s = flies && !c.air ? t(A.air, { name }) : !c.road ? t(A.noroad) : this.hand.filter((x) => TOWERS[x].ground).length < 2 ? t(A.up) : many && !stone ? t(A.much, { element: t(S.hand.element[many]).toLowerCase() }) : '';
    return h('p.hadv', { class: s ? 'iswarn' : 'allgood', role: 'status' }, h('span', { html: icon(s ? 'warn' : 'check') }), s || t(A.good));
  }
  private team(mates: ReturnType<HandScreen['mates']>): string { const all = covers([...this.hand, ...mates.flatMap((m) => m.hand)]), n = FIVE.filter((k) => all[k]).length; return n === 5 ? t(S.hand.teamAll) : t(S.hand.team, { n }); }
  private detail(mates: ReturnType<HandScreen['mates']>): HTMLElement {
    const H = S.hand, id = this.sel, D = TOWERS[id], p = this.p, own = knowsTower(p, id), on = this.hand.includes(id), mate = mates.find((m) => m.hand.includes(id)), reach = D.levels[0].range;
    const act = own ? button(t(on ? H.out : H.put), { size: 'small', on: () => this.toggle(id), snd: 'dial' }) : opens(p).armoury ? button(t(S.hero.toArmoury), { size: 'small', snd: 'open', on: () => this.ui.open(new ArmouryScreen(this.f, id)) }) : null; if (act) act.dataset.k = own ? 'put' : 'armoury';
    const sug = button(t(H.suggest), { snd: 'dial', on: () => this.suggest() }), take = button(this.hand.length === 8 ? t(H.take) : t(H.takeN, { n: this.hand.length }), { kind: 'brass', size: 'big', on: () => this.take() }); sug.dataset.k = 'suggest'; take.dataset.k = 'take'; take.removeAttribute('data-snd');
    return h('div.sidep', null, h('article.pnl.paper', null, h('div.dtop', null, towerPic(id, own ? '' : 'veil'), h('div', null, h('h2', null, t(D.name)), h('small', null, t(D.role)), own ? lights(stepsIn(p, id)) : null)), signs(id), h('p.line', null, own ? t(D.desc) : t(H.unknown, { n: towerPrice(id) })), h('dl', null, h('div', null, h('dt', null, t(H.standsL)), h('dd', null, t(H.plot[D.plot]))), reach ? h('div', null, h('dt', null, t(H.reachL)), h('dd', null, String(reach))) : null, h('div', null, h('dt', { html: icon('coin') }), h('dd', null, t(H.price, { n: D.levels[0].cost })))),
      h('p.best', null, h('b', null, t(H.best)), ' ', t(H.when[id])), mate ? h('p.palL', null, h('i.pal', { style: { '--pc': `var(--p${mate.color})` } }), t(H.mate, { name: mate.name })) : null, untried(p).includes(id) ? h('p.freshL', null, t(H.fresh)) : null, act), h('div.go', null, sug, take));
  }
  override onBack(): boolean { if (!this.held) return false; this.held = ''; uiBus.sound('close'); this.rebuild(); return true; }
  override onReturn(): void { const known = unlockedTowers(this.p); this.hand = this.hand.filter((x) => known.includes(x)).slice(0, this.max); for (const x of handNow(this.p)) if (this.hand.length < this.max && !this.hand.includes(x)) this.hand.push(x); this.rebuild(); }
  override tick(dt: number): void { this.purse.tick(dt); }
}
