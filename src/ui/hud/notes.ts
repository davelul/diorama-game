/** Things you are told while you play: slips along the right edge, markers in the world and at the edge of the picture, and the first-run hints that point at what they mean. */
import type { Enemy, EnemyId, GameState, JamKind } from '@/sim/types';
import { EF, HF } from '@/sim/types';
import type { L } from '@/core/i18n';
import type { LevelDef } from '@/levels/types';
import { BOSS_TIP, ENEMIES, HEROES, lampCost, upgradeCost } from '@/content';
import type { InputManager } from '@/core/input';
import { Path, gateS } from '@/sim/path';
import type { Store } from '../store';
import { View, el, h, q, replay, setClass, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { heroIcon, icon, playerSign, type UiIcon } from '../icons';
import { pestArt } from '../pests-art';
import { glyphHtml, richText, uiBus } from '../widgets';
import { NOTICE_H, noticeWidth } from '../notice';
import type { Projected } from './radial';

/** Slips along the right edge. */
export class Slips extends View {
  private list: { el: HTMLElement; t: number; key: string }[] = []; /** cards to read: two at a time and never beside a hint, the rest wait their turn */ private held = 0; private queue: { el: HTMLElement; t: number; key: string }[] = [];
  constructor() { super('slips'); this.root.setAttribute('aria-live', 'polite'); }
  protected build(): void { this.list = []; this.queue = []; }
  /** a card to read is up */ get reading(): boolean { return this.cards > 0; }
  private get cards(): number { let n = 0; for (const x of this.list) if (x.el.classList.contains('spec')) n++; return n; }
  add(key: string, node: HTMLElement, secs = 4): void { const same = this.list.find((x) => x.key === key); if (same) { same.t = secs; return; } if (this.list.length >= 4) this.drop(this.list[0]); this.list.push({ el: node, t: secs, key }); this.root.append(node); }
  text(key: string, ico: UiIcon, s: string, secs = 3.2, kind = ''): void { const same = this.list.find((x) => x.key === key)?.el; if (same) { /* the same matter, but perhaps better or worse news by now */ setText(same.lastElementChild as HTMLElement, s); same.className = `slip ${kind}`; same.firstElementChild?.replaceWith(el(icon(ico, 'sm'))); } this.add(key, h('div.slip', { class: kind }, el(icon(ico, 'sm')), h('span', null, s)), secs); }
  private card(key: string, art: string, small: L, title: string, text: string, secs: number): void { const has = (x: { key: string }): boolean => x.key === key; if (this.list.some(has) || this.queue.some(has)) return; this.queue.push({ key, t: secs, el: h('div.slip.spec.pnl.paper', null, h('div.pin', { html: art }), h('div', null, h('small', null, t(small)), h('b', null, title), h('span', null, text))) }); }
  specimen(id: EnemyId): void { const e = ENEMIES[id]; this.card('new' + id, pestArt(id), S.hud.firstSeen, t(e.name), t(e.trait), 7); }
  /** a boss two waves from now, and what to have ready */ omen(id: EnemyId): void { const tip = BOSS_TIP[id]; if (tip) this.card('omen' + id, pestArt(id), S.hud.omen, t(ENEMIES[id].name), t(tip), 9); }
  /** the works of the diorama, the first time they matter */ mechanism(id: string, name: string, desc: string): void { this.card('mech' + id, icon('mech'), S.mech.label, name, desc, 9); }
  private drop(x: { el: HTMLElement }): void { x.el.classList.add('out'); setTimeout(() => x.el.remove(), 200); this.list = this.list.filter((y) => y !== x); }
  /** `hold`: a hint is up, so new cards wait (but not for ever) */
  update(dt: number, hold = false): void {
    for (let i = this.list.length - 1; i >= 0; i--) { const x = this.list[i]; x.t -= dt; if (x.t <= 0) this.drop(x); }
    this.held = hold && this.queue.length ? this.held + dt : 0;
    if (this.queue.length && this.cards < 2 && (!hold || this.held > 14)) { this.held = 0; const x = this.queue.shift()!; this.add(x.key, x.el, x.t); }
  }
}

export const JAM_ICON: Record<Exclude<JamKind, ''>, UiIcon> = { glue: 'oil', web: 'web', sting: 'sting', dust: 'warn', knock: 'wrench' };
interface Mark { el: HTMLElement; arrow: HTMLElement; /** half its size, for wide ones */ hw?: number; hh?: number; /** where it is drawn (at the edge it glides) */ x?: number; y?: number; /** signs of gates: place along the rim, and the side it dodged to */ s?: number; dir?: number }
/** a gate's notice on screen, CSS px (src/view/gates-signs.ts) */
export interface CardRect { x0: number; y0: number; x1: number; y1: number; behind: boolean }
/** Markers over things in the world that slide along the edge of the picture when the thing is outside it. */
export class EdgeMarks extends View {
  private m = new Map<string, Mark>(); private pings: { x: number; z: number; t: number; by: number; id: number }[] = []; private pid = 0; private seen = new Set<string>(); private jamMax = new Map<number, number>(); private warned = new Map<number, number>(); private mouths: { x: number; y: number; z: number }[] | null = null;
  private taken: number[] = []; private solid: DOMRect[] = []; private solidT = 0; private dt = 0; /** the panels in the corners */ get panels(): readonly DOMRect[] { return this.solid; }
  /** what every gate says about the wave to come, the same list as on its notice */ private lists: { key: string; boss: boolean; list: { enemy: EnemyId; count: number }[] }[] = []; private away: boolean[] = [];
  /** what a hint must not cover: left, top, right, bottom of every notice that can be seen and of every sign for one that cannot */ readonly notices: number[] = [];
  constructor(private o: { def: LevelDef; slot: number; /** where a gate's notice hangs */ notice?(gate: number): CardRect | null; project(x: number, y: number, z: number): Projected; /** the panels in the corners */ corners(): HTMLElement[] }) { super('edges'); }
  protected build(): void { this.m.clear(); this.away = []; }
  ping(x: number, z: number, by: number): void { this.pings.push({ x, z, t: 4, by, id: ++this.pid }); }
  /** a boss is about to hit these towers */ warn(towers: readonly number[], secs: number): void { for (const id of towers) this.warned.set(id, secs); }
  /** where each gate opens, roads first, then the routes in the air */
  private gate(i: number): { x: number; y: number; z: number } | undefined {
    this.mouths ??= [...this.o.def.paths, ...this.o.def.airPaths].map((p, k) => { const n = gateS(p), { x, z } = new Path(p.pts, p.width).at(n), g = this.o.def.height(x, z); return { x, z, y: k < this.o.def.paths.length ? g + 1.4 : p.gate?.y ?? g + 2.3 }; });
    return this.mouths[i];
  }
  /** `always`: also while it can be seen, `lift` px above the point */
  private put(key: string, x: number, y: number, z: number, html: () => string, cls: string, always = false, color = '', lift = 38): Mark | null {
    const p = this.o.project(x, y, z), W = innerWidth, H = innerHeight, pad = 44, top = 58; const off = p.behind || p.x < pad * 0.5 || p.x > W - pad * 0.5 || p.y < 14 || p.y > H - 20; if (!off && !always) return null; this.seen.add(key);
    let k = this.m.get(key); if (!k) { const arrow = h('i.arr'); k = { el: h('div.edge', { class: cls }, h('i.disc', { html: html() }), arrow), arrow }; if (color) k.el.style.setProperty('--pc', color); this.m.set(key, k); this.root.append(k.el); }
    let px = p.x, py = p.y; const cx = W / 2, cy = H / 2; if (p.behind) { px = 2 * cx - px; py = H + 200; } const dx = px - cx, dy = py - cy; let ex = px, ey = Math.max(34, py - lift);
    if (off) { const s = Math.min((W / 2 - pad) / (Math.abs(dx) || 1), (dy < 0 ? H / 2 - top : H / 2 - pad) / (Math.abs(dy) || 1)); ex = cx + dx * s; ey = cy + dy * s; for (const r of this.solid) if (ex > r.left - 34 && ex < r.right + 34 && ey > r.top - 34 && ey < r.bottom + 34) { const right = r.left > cx, low = r.top > cy, ny = low ? r.top - 36 : r.bottom + 36, nx = right ? r.left - 36 : r.right + 36; if (Math.abs(ny - ey) <= Math.abs(nx - ex)) ey = ny; else ex = nx; break; } const T = this.taken; for (let i = 0; i < T.length; i += 4) if (Math.abs(T[i] - ex) < 17 + T[i + 2] && Math.abs(T[i + 1] - ey) < 17 + T[i + 3]) { if (ex < pad * 2 || ex > W - pad * 2) ey = T[i + 1] + (ey > cy ? -36 : 36); else ex = T[i] + (ex > cx ? -36 : 36); } T.push(ex, ey, 17, 17); }
    if (off && k.x !== undefined && k.y !== undefined) { const g = 1 - Math.exp(-14 * this.dt); ex = k.x + (ex - k.x) * g; ey = k.y + (ey - k.y) * g; } k.x = off ? ex : undefined; k.y = off ? ey : undefined; setClass(k.el, 'off', off); k.el.style.transform = `translate(${Math.round(ex)}px, ${Math.round(ey)}px)`; if (off) setVar(k.arrow, '--r', `${Math.round((Math.atan2(dx, -dy) * 180) / Math.PI)}deg`); return k;
  }
  /** The gates hang out their own notices in the calm before a wave. Here only those are drawn that nobody can see: outside the picture or behind a panel. One sign at the edge, with the same pests and numbers. */
  private gates(s: GameState): void {
    const N = this.notices; N.length = 0; if (s.phase !== 'build' || s.draft) return; const W = innerWidth, H = innerHeight;
    for (let i = 0; i < this.lists.length; i++) {
      const l = this.lists[i]; if (!l?.list.length) continue; let c = this.o.notice?.(i) ?? null;
      if (!c) { /* no card of its own: as if one hung in the opening */ const at = this.gate(i); if (!at) continue; const a = this.o.project(at.x, at.y, at.z), b = this.o.project(at.x, at.y - NOTICE_H * 0.95, at.z), hgt = Math.max(8, b.y - a.y), hw = (hgt / NOTICE_H) * noticeWidth(Math.min(3, l.list.length)) * 0.5; c = { x0: a.x - hw, x1: a.x + hw, y0: a.y, y1: a.y + hgt, behind: a.behind }; }
      const { x0, y0, x1, y1, behind } = c, mid = (x0 + x1) / 2;
      const part = (l0: number, t0: number, r0: number, b0: number): number => Math.max(0, Math.min(x1, r0) - Math.max(x0, l0)) * Math.max(0, Math.min(y1, b0) - Math.max(y0, t0)); let free = behind ? 0 : part(0, 0, W, H); if (free) for (const r of this.solid) free -= part(r.left, r.top, r.right, r.bottom);
      const share = free / Math.max(1, (y1 - y0) * (x1 - x0)), gone = (this.away[i] = share < (this.away[i] ? 0.85 : 0.7)); if (!gone) { N.push(x0, y0, x1, y1); continue; }
      this.sign('n' + i + l.key, l, behind ? W - mid : mid, behind ? H + 400 : (y0 + y1) / 2);
    }
  }
  private sign(key: string, l: { boss: boolean; list: { enemy: EnemyId; count: number }[] }, tx: number, ty: number): void {
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2; this.seen.add(key); let k = this.m.get(key);
    if (!k) { const arrow = h('i.arr'), card = h('div.gcard', null, l.list.slice(0, 3).map((n) => h('span', { class: ENEMIES[n.enemy].boss ? 'boss' : '' }, el(pestArt(n.enemy, true)), n.count > 1 ? h('b.num', null, n.count) : null))); k = { el: h('div.edge.off.gate', { class: l.boss ? 'bad' : '' }, card, arrow), arrow }; this.m.set(key, k); this.root.append(k.el); k.hw = card.offsetWidth / 2; k.hh = card.offsetHeight / 2; }
    // on the rim of the picture where the line to the gate leaves it; if that place is taken, the nearest free one along the rim. It keeps to the side it dodged to unless the other one is much nearer, and it glides
    const hw = k.hw || 30, hh = k.hh || 18, mx = hw + 18, my = hh + 18, w = Math.max(1, W - 2 * mx), v = Math.max(1, H - 2 * my), round = 2 * (w + v), dx = tx - cx || 1e-3, dy = ty - cy || 1e-3, f = Math.min(w / 2 / Math.abs(dx), v / 2 / Math.abs(dy)), px = dx * f + w / 2, py = dy * f + v / 2;
    const s0 = py <= 0.5 ? px : px >= w - 0.5 ? w + py : py >= v - 0.5 ? w + v + (w - px) : 2 * w + v + (v - py); let ex = 0, ey = 0, to = s0;
    const spot = (at: number): number => { const q = ((at % round) + round) % round; if (q < w) { ex = q; ey = 0; } else if (q < w + v) { ex = w; ey = q - w; } else if (q < 2 * w + v) { ex = 2 * w + v - q; ey = v; } else { ex = 0; ey = round - q; } ex += mx; ey += my; return q; };
    const dodge = (sign: number): number => { for (let n = 8; n < round / 2; n += 8) { spot(s0 + sign * n); if (this.free(ex, ey, hw, hh)) return n; } return round; };
    spot(s0); if (!this.free(ex, ey, hw, hh)) { const a = dodge(1), b = dodge(-1), d = k.dir ?? 0, dir = a - (d > 0 ? 90 : 0) <= b - (d < 0 ? 90 : 0) ? 1 : -1, n = dir > 0 ? a : b; k.dir = dir; if (n < round) to = s0 + dir * n; }
    spot(to); this.taken.push(ex, ey, hw, hh); if (k.s !== undefined) { const d = ((((to - k.s) % round) + round * 1.5) % round) - round / 2; const most = round * 0.3 * this.dt; to = k.s + Math.max(-most, Math.min(most, d * (1 - Math.exp(-9 * this.dt)))); } k.s = spot(to); /* on its way past a panel it is not seen under it */ let over = false; for (const r of this.solid) over ||= ex + hw > r.left && ex - hw < r.right && ey + hh > r.top && ey - hh < r.bottom; setClass(k.el, 'under', over); this.notices.push(ex - hw - 4, ey - hh - 4, ex + hw + 4, ey + hh + 4);
    const ax = tx - ex, ay = ty - ey, d = Math.hypot(ax, ay) || 1, u = Math.min((hw + 9) / (Math.abs(ax / d) || 1e-3), (hh + 9) / (Math.abs(ay / d) || 1e-3)); k.el.style.transform = `translate(${Math.round(ex)}px, ${Math.round(ey)}px)`; k.arrow.style.transform = `translate(${Math.round((ax / d) * u)}px, ${Math.round((ay / d) * u)}px) rotate(${Math.round((Math.atan2(ax, -ay) * 180) / Math.PI)}deg)`;
  }
  private free(x: number, y: number, hw: number, hh: number): boolean {
    for (const r of this.solid) if (x + hw + 18 > r.left && x - hw - 18 < r.right && y + hh + 18 > r.top && y - hh - 18 < r.bottom) return false;
    const T = this.taken; for (let i = 0; i < T.length; i += 4) if (Math.abs(T[i] - x) < hw + 6 + T[i + 2] && Math.abs(T[i + 1] - y) < hh + 6 + T[i + 3]) return false; return true;
  }
  /** the wave to come, sorted by the gate it comes out of, dearest first: the way src/view/gates.ts does it */
  private sort(s: GameState): void {
    const roads = this.o.def.paths.length, air = Math.max(1, this.o.def.airPaths.length); this.lists = []; if (s.phase !== 'build') return;
    for (const n of s.nextWave) { const i = ENEMIES[n.enemy].alt > 0 ? roads + (n.path % air) : n.path % roads, l = (this.lists[i] ??= { key: '', boss: false, list: [] }), o = l.list.find((q) => q.enemy === n.enemy); if (o) o.count += n.count; else l.list.push({ enemy: n.enemy, count: n.count }); }
    for (const l of this.lists) if (l) { const worth = (e: EnemyId): number => ENEMIES[e].cost * (ENEMIES[e].boss ? 99 : 1); l.list.sort((a, b) => worth(b.enemy) - worth(a.enemy)); l.key = l.list.map((n) => n.enemy + n.count).join(); l.boss = !!ENEMIES[l.list[0].enemy].boss; }
  }
  /** `last`: the pests to point at because hardly any are left · `mech`: the mechanism a hint is talking about, or -1 */
  update(s: GameState, dt: number, lampHurt: boolean, last: readonly Enemy[], mech = -1): void {
    this.dt = dt;
    if ((this.solidT -= dt) <= 0) { this.solidT = 0.5; this.solid = this.o.corners().map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0); this.sort(s); /* a turned phone or a resized window changes the type size */ this.m.forEach((k) => { if (k.hw) { const c = k.el.firstElementChild as HTMLElement; k.hw = c.offsetWidth / 2; k.hh = c.offsetHeight / 2; } }); }
    const y = (x: number, z: number): number => this.o.def.height(x, z); this.seen.clear(); this.taken.length = 0; const l = this.o.def.lamp, d = this.o.def.mechs[mech]; if (d) this.put('mech', d.x, y(d.x, d.z) + 2.6, d.z, () => icon('mech', 'sm'), 'mechm', true);
    if (lampHurt) this.put('lamp', l.x, l.y + 1.4, l.z, () => icon('lamp', 'sm'), 'bad');
    for (const e of s.enemies) {
      if (e.flags & EF.INSIDE) continue; const boss = e.id === s.bossId || !!ENEMIES[e.type].boss, loaded = !!(e.flags & EF.LOADED), elite = !!(e.flags & EF.ELITE); if (!boss && !loaded && !elite && !last.includes(e)) continue;
      this.put((loaded ? 'c' : 'e') + e.id, e.x, y(e.x, e.z) + Math.max(0, e.alt) + 1, e.z, () => (loaded ? icon('coin', 'sm') : pestArt(e.type, true)), boss ? 'bad big' : loaded ? 'loot' : elite ? 'elite' : 'last', loaded, '', 46);
    }
    for (const w of s.towers) {
      if (!(w.disabledT > 0)) { this.jamMax.delete(w.id); continue; } const m = Math.max(this.jamMax.get(w.id) ?? 0, w.disabledT); this.jamMax.set(w.id, m); const k = this.put(`j${w.id}${w.jam}`, w.x, y(w.x, w.z) + 2.6, w.z, () => icon(JAM_ICON[w.jam || 'knock'], 'sm'), 'jam', true, '', 20); if (k) setVar(k.el, '--f', q(w.disabledT / m, 60));
    }
    for (const [id, left] of this.warned) { const w = left > dt ? s.towers.find((q) => q.id === id) : undefined; if (!w || w.disabledT > 0) { this.warned.delete(id); continue; } this.warned.set(id, left - dt); this.put('t' + id, w.x, y(w.x, w.z) + 2.6, w.z, () => icon('warn', 'sm'), 'bad warned', true, '', 20); }
    // where the next ones come out, if that is outside the picture
    this.gates(s); if (s.gates && s.phase === 'wave' && !s.draft) for (let i = 0; i < s.gates.length; i++) { const g = s.gates[i]; if (!g.next || g.eta < 0 || g.eta > 4) continue; const m = this.gate(i); if (m) this.put('g' + i, m.x, m.y, m.z, () => pestArt(g.next as EnemyId, true), g.boss ? 'bad' : 'coming'); }
    for (const x of s.heroes) if (x.state !== 'gone' && x.id !== this.o.slot) this.put('h' + x.id, x.x, y(x.x, x.z) + 1, x.z, () => heroIcon(x.hero, 'sm') + playerSign(x.id), 'mateoff', false, `var(--p${x.color})`);
    for (const p of this.pings) { p.t -= dt; this.put('p' + p.id, p.x, y(p.x, p.z) + 0.6, p.z, () => icon('ping', 'sm') + playerSign(p.by), 'pinged', true, `var(--p${s.heroes[p.by]?.color ?? 0})`); } this.pings = this.pings.filter((p) => p.t > 0);
    for (const [k, v] of this.m) if (!this.seen.has(k)) { v.el.remove(); this.m.delete(k); }
  }
}

type HintId = 'move' | 'plot' | 'build' | 'pour' | 'lamp' | 'ready' | 'melee' | 'coins' | 'steady' | 'ability' | 'jam' | 'thief' | 'dash' | 'upgrade' | 'lampup' | 'mech' | 'ult';
/** the way to a first wave: one after the other, and each stays until it is done */ const FIRST: HintId[] = ['move', 'plot', 'build', 'pour'];
const ORDER: HintId[] = ['move', 'plot', 'build', 'pour', 'lamp', 'ready', 'melee', 'coins', 'jam', 'thief', 'steady', 'ability', 'dash', 'upgrade', 'lampup', 'mech', 'ult'];
export interface HintPlaces { bell(): HTMLElement; tile(a: 'q' | 'r' | 'dash'): HTMLElement; /** a menu is open in the world */ busy(): boolean; /** a title card lies low on the left */ card(): boolean; /** a specimen card is up: only one thing to read at a time */ reading(): boolean; /** the foot of the price plate over a build site, on the screen */ tag(): { x: number; y: number; w: number; h: number } | null; /** round buttons for the right thumb are up */ thumb(): boolean; /** the notices at the gates and the signs for them: left, top, right, bottom of each */ notices(): readonly number[] }
/** First-run notes, one at a time, each beside the thing it is about. It appears when it becomes true and leaves when you have done it. */
export class Hints extends View {
  private cur: HintId | null = null; private txt!: HTMLElement; private card!: HTMLElement; private ring!: HTMLElement; private walked = 0; private steadyT = 0; private shownT = 0; private gap = 0.8; private kind = ''; private spot = 0; /** out of the way of something else to read: its clock stands still */ private waits = false; private under = false; /** the picture's width when it was measured */ private wide = 0; private w = 0; private hgt = 0;
  constructor(private o: { store: Store; input: InputManager; def: LevelDef; slot: number; places: HintPlaces; project(x: number, y: number, z: number): Projected }) { super('hints'); }
  protected build(): void {
    this.txt = h('p', { 'aria-live': 'polite' }); this.ring = h('i.hring'); this.card = h('div.hint.pnl.paper', null, this.txt, h('div.hb', null, h('button.hx', { tabindex: -1, on: { click: () => this.finish() } }, t(S.hints.dismiss)), h('button.hx.quiet', { tabindex: -1, on: { click: () => { this.o.store.set('hints', false); this.hide(); } } }, t(S.hints.skip))), h('i.tail'), h('i.hgo')); this.card.hidden = this.ring.hidden = true; this.root.append(this.ring, this.card); this.cur = null;
  }
  get up(): boolean { return this.cur !== null; }
  /** the mechanism being pointed out right now, or -1 */
  get mech(): number { return this.cur === 'mech' ? this.o.def.mechs.findIndex((m) => m.kind === 'interact') : -1; }
  private done(id: HintId): boolean { return this.o.store.seen('hint:' + id); }
  private finish(): void { if (this.cur) this.o.store.once('hint:' + this.cur); this.hide(); this.gap = 1.2; }
  /** it was up long enough to be read: done with */ private read(): boolean { if (!this.cur || this.shownT < 3 || FIRST.includes(this.cur)) return false; this.finish(); return true; }
  private hide(): void { this.cur = null; this.ring.hidden = true; if (!this.card.hidden) { this.card.classList.add('out'); setTimeout(() => { if (!this.cur) this.card.hidden = true; this.card.classList.remove('out'); }, 160); } }
  used(a: 'dash' | 'q' | 'r' | 'mech' | 'upgrade' | 'lampup'): void { const id: HintId = a === 'q' ? 'ability' : a === 'r' ? 'ult' : a; this.o.store.once('hint:' + id); if (this.cur === id) { this.hide(); this.gap = 1.2; } }

  update(s: GameState, dt: number): void {
    if (!this.o.store.settings.hints || s.draft || s.phase === 'victory' || s.phase === 'defeat') { if (this.cur && !this.read()) this.hide(); return; }
    const x = s.heroes[this.o.slot]; if (!x) return; this.walked += x.moving * dt; if (x.flags & HF.STEADY && s.phase === 'wave') this.steadyT += dt;
    const mine = s.towers.length > 0, near = x.nearPlot >= 0, want = near && !!s.plots?.[x.nearPlot]?.want, fight = s.phase === 'wave';
    const W: Record<HintId, [when: boolean, ok: boolean]> = {
      move: [true, this.walked > 0.4 || near || mine], plot: [!mine, near || mine], build: [!mine && near, want || mine], pour: [!mine && want, mine], lamp: [mine && s.wave <= 2, false], ready: [mine && s.phase === 'build' && (s.buildT > 5 || s.buildT < 0) && s.wave <= 2, fight],
      coins: [fight && s.pickups.reduce((n, p) => n + (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin') ? p.value : 0), 0) >= 12, false], jam: [s.towers.some((w) => w.disabledT > 2), false], thief: [s.enemies.some((e) => e.flags & EF.LOADED), false],
      melee: [fight && x.hero === 'saga', false], steady: [fight && s.waveLeft > 3 && x.hero !== 'saga', this.steadyT > 2.5], dash: [fight && s.wave >= 2, x.dashT > 0], ability: [fight && x.qCd <= 0 && s.enemies.length >= 4, false], upgrade: [s.wave >= 2 && s.towers.some((w) => w.level < 3 && s.gold >= upgradeCost(s, w)), s.towers.some((w) => w.level > 1)], lampup: [s.wave >= 3 && s.phase === 'build' && lampCost(s) > 0 && s.gold >= lampCost(s), (s.lamp?.level ?? 0) > 0],
      mech: [this.o.def.mechs.some((m) => m.kind === 'interact') && (x.nearMech >= 0 || s.wave >= 3), s.stats.mechs > 0], ult: [x.rCharge >= 1 && fight, false],
    };
    if (this.cur) {
      if (!this.waits) this.shownT += dt; const [when, ok] = W[this.cur];
      if (ok && (this.shownT > 2.5 || FIRST.includes(this.cur) || this.cur === 'ready')) { this.o.store.once('hint:' + this.cur); uiBus.sound('stamp'); this.hide(); this.gap = 0.6; }
      else if (!when && this.shownT > 2) { if (!this.read()) this.hide(); this.gap = 0.5; } else if (this.cur === 'lamp' ? this.shownT > 6 : this.shownT > 12 && this.cur !== 'ready' && !FIRST.includes(this.cur)) this.finish();
      if (this.cur) { if (this.o.input.device(0) !== this.kind) this.write(x.hero, s.buildT < 0); this.place(s); } return;
    }
    this.gap -= dt; if (this.gap > 0) return;
    for (const id of ORDER) { if (this.done(id) || (!FIRST.includes(id) && (this.o.places.card() || this.o.places.reading()))) continue; const [when, ok] = W[id]; if (ok) { this.o.store.once('hint:' + id); continue; } if (when) { this.cur = id; this.shownT = 0; this.write(x.hero, s.buildT < 0); this.card.hidden = false; this.card.classList.remove('out'); replay(this.card, 'in'); this.place(s); return; } if (FIRST.includes(id) && !mine) return; }
  }
  /** Beside its subject: `above` when the words should stand over it. A DOM place wins over the world. */
  private place(s: GameState): void {
    const id = this.cur!, x = s.heroes[this.o.slot], P = this.o.places, H = (a: number, b: number): number => this.o.def.height(a, b); const tile = id === 'ability' || id === 'ult' || id === 'dash', aside = P.busy() || (tile && P.card()); setClass(this.card, 'aside', aside); this.waits = aside; if (aside) { this.ring.hidden = true; return; }
    let at: { x: number; y: number } | null = null, below = false, ring = false, side = false, under = false; const w3 = (a: number, y: number, b: number): void => { const p = this.o.project(a, y, b); at = p.behind ? { x: innerWidth - p.x, y: innerHeight + 400 } : p; };
    if (id === 'ready') { const r = P.bell().getBoundingClientRect(); at = { x: r.left, y: r.top + r.height / 2 }; side = true; } else if (tile) { const r = P.tile(id === 'ability' ? 'q' : id === 'ult' ? 'r' : 'dash').getBoundingClientRect(); if (r.width) at = { x: r.left + r.width / 2, y: r.top - 6 }; }
    else if (id === 'plot') { let b = -1, bd = 1e9; this.o.def.plots.forEach((p, i) => { if (p.kind !== 'std' || s.towers.some((w) => w.plot === i)) return; const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = i; } }); const p = this.o.def.plots[b]; if (p) { w3(p.x, H(p.x, p.z) + 0.6, p.z); ring = true; } }
    else if (id === 'build' || id === 'pour') { const p = this.o.def.plots[x.nearPlot]; if (p) { w3(p.x, H(p.x, p.z), p.z); below = true; } } else if (id === 'lamp' || id === 'lampup') { const l = this.o.def.lamp; w3(l.x, l.y + 2, l.z); ring = true; }
    else if (id === 'coins') { let b: (typeof s.pickups)[number] | null = null, bd = 1e9; for (const p of s.pickups) if (p.to < 0 && (p.kind === 'coin' || p.kind === 'bigcoin')) { const d = Math.hypot(p.x - x.x, p.z - x.z); if (d < bd) { bd = d; b = p; } } if (b) { w3(b.x, H(b.x, b.z) + 0.6, b.z); ring = true; } }
    else if (id === 'jam') { const w = s.towers.find((y) => y.disabledT > 0); if (w) w3(w.x, H(w.x, w.z) + 4, w.z); } else if (id === 'thief') { const e = s.enemies.find((y) => y.flags & EF.LOADED); if (e) w3(e.x, H(e.x, e.z) + 2.4, e.z); }
    else if (id === 'upgrade') { const w = s.towers.filter((y) => y.level < 3).sort((a, b) => a.level - b.level)[0]; if (w) w3(w.x, H(w.x, w.z) + 3.4, w.z); } else if (id === 'mech') { const d = this.o.def.mechs[this.mech]; if (d) w3(d.x, H(d.x, d.z) + 4.6, d.z); } else { w3(x.x, H(x.x, x.z), x.z); below = true; }
    const vw = innerWidth, vh = innerHeight; if (this.shownT < 0.4 || !this.w || this.wide !== vw) { this.wide = vw; this.w = this.card.offsetWidth; this.hgt = this.card.offsetHeight; } const w = this.w, hh = this.hgt, rem = parseFloat(document.documentElement.style.fontSize) || 16, A = at as { x: number; y: number } | null;
    let cx = A ? A.x - w / 2 : (vw - w) / 2, cy = A ? A.y - hh - 1.4 * rem : vh - hh - 2 * rem, spot = 0; if (A && side) {
      cx = A.x - w - 1.5 * rem; cy = A.y - hh / 2; const T = P.tag(); if (T && T.x + T.w / 2 > cx - 8 && T.x - T.w / 2 < cx + w && T.y > cy - 8 && T.y - T.h < cy + hh + 8) this.under = true;
      if (this.under) { /* a plate is in the way: under the box instead, and it stays there */ const r = P.bell().getBoundingClientRect(); A.x = r.left + r.width / 2; A.y = r.bottom; side = false; under = true; cx = Math.min(vw - w - rem, A.x - w / 2); cy = r.bottom + 1.75 * rem; }
    } const off = !A || A.x < 0 || A.x > vw || A.y < 0 || A.y > vh;
    if (!side && !under && !tile) {
      // four places around the subject (below or above first, then the other, right, left); the one that covers least wins, and it is kept as long as nothing better turns up
      const p = this.o.project(x.x, H(x.x, x.z) + 0.9, x.z), hx = p.behind ? -1e4 : p.x, hy = p.y, tag = P.tag(), thumb = P.thumb(), keys = (thumb ? 10 : 23) * rem, beside = !!A && Math.abs(hx - A.x) < 7 * rem && Math.abs(hy - A.y) < hh; let best = 1e9;
      const X = (k: number): number => Math.max(rem, Math.min(vw - w - rem, !A ? cx : k < 2 ? A.x - w / 2 : k === 2 ? (beside ? Math.max(A.x, hx) : A.x) + 2.75 * rem : (beside ? Math.min(A.x, hx) : A.x) - 2.75 * rem - w)), Y = (k: number): number => Math.max(rem, Math.min(vh - hh - rem, !A ? cy : k > 1 ? Math.max(A.y - hh / 2, tag && Math.abs(tag.x - A.x) < 9 * rem && tag.y < A.y + rem ? tag.y + 0.5 * rem : 0) : (k === 0) === below ? A.y + 3 * rem : A.y - hh - 1.4 * rem));
      const over = (a: number, b: number, x0: number, y0: number, x1: number, y1: number): number => (a < x1 && a + w > x0 && b < y1 && b + hh > y0 ? 1 : 0);
      const notes = P.notices(), onNotes = (a: number, b: number): number => { let n = 0; for (let i = 0; i < notes.length; i += 4) n += over(a, b, notes[i], notes[i + 1], notes[i + 2], notes[i + 3]); return n; };
      const cost = (k: number): number => { const a = X(k), b = Y(k); return 2 * onNotes(a, b) + 3 * (over(a, b, 0, 0, 21 * rem, 8.5 * rem) + over(a, b, vw - 19 * rem, 0, vw, 15 * rem) + over(a, b, 0, vh - 7 * rem, keys, vh) + (thumb ? over(a, b, vw - 11.75 * rem, vh - 11.25 * rem, vw, vh) : 0)) + 2 * over(a, b, hx - 1.25 * rem, hy - 2 * rem, hx + 1.25 * rem, hy + 1.25 * rem) + (tag ? 2 * over(a, b, tag.x - 9.5 * rem, tag.y - 2.5 * rem, tag.x + 9.5 * rem, tag.y + 0.25 * rem) : 0) + (A && !off ? 2 * over(a, b, A.x - 0.75 * rem, A.y - 0.5 * rem, A.x + 0.75 * rem, A.y + 0.5 * rem) : 0) + (k ? 0.1 * k : 0) - (k === this.spot && this.shownT > 0.1 ? 0.5 : 0); };
      for (let k = 0; k < 4; k++) { const c = cost(k); if (c < best) { best = c; spot = k; } } this.spot = spot; cx = X(spot); cy = Y(spot);
      if (best > 2.4) { if (cx + w > vw - 19 * rem && cy < 15 * rem) cy = 15 * rem; if (cx < 21 * rem && cy < 8.5 * rem) cy = 8.5 * rem; if (cx < keys && cy + hh > vh - 7 * rem) cy = vh - 7 * rem - hh; if (thumb && cx + w > vw - 11.75 * rem && cy + hh > vh - 11.25 * rem) { if (vh - 11.25 * rem - hh > (cx + w > vw - 19 * rem ? 15 : 1) * rem) cy = vh - 11.25 * rem - hh; else cx = vw - 11.75 * rem - w; } }   // nothing free: at least never over the Lamp's number, the bell or the buttons
    } else { cx = Math.max(rem, Math.min(vw - w - rem, cx)); cy = Math.max(rem, Math.min(vh - hh - rem, cy)); }
    below = under || (!!A && !side && !tile && spot < 2 && cy > A.y); const left = spot === 3 && !off, right = spot === 2 && !off;
    this.card.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px)`; setClass(this.card, 'below', below); setClass(this.card, 'side', side || left); setClass(this.card, 'rside', right); if ((left || right) && A) setVar(this.card, '--ty', `${Math.round(Math.max(1.2 * rem, Math.min(hh - 1.2 * rem, A.y - cy)))}px`); else if (side) setVar(this.card, '--ty', '50%'); setClass(this.card, 'loose', off); setClass(this.card, 'away', off && !!A); if (off && A) setVar(this.card, '--go', `${Math.round((Math.atan2(A.x - cx - w / 2, cy + hh / 2 - A.y) * 180) / Math.PI)}deg`); if (A) setVar(this.card, '--tx', `${Math.round(Math.max(1.4 * rem, Math.min(w - 1.4 * rem, A.x - cx)))}px`);
    this.ring.hidden = !ring || off; if (ring && A) this.ring.style.translate = `${Math.round(A.x)}px ${Math.round(A.y)}px`;   // not `transform`: the ring's own `scale` would move it
  }
  private write(hero: keyof typeof HEROES, waits: boolean): void {
    const i = this.o.input, H = HEROES[hero], T = S.hints; this.kind = i.device(0); const touch = this.kind === 'touch'; const g = (a: Parameters<InputManager['glyph']>[1]): string => glyphHtml(i.glyph(0, a)), nm = (s: string, k: string): string => `${k} <b>${s}</b>`;
    const table: Record<HintId, L> = { move: touch ? T.moveTouch : T.move, plot: T.plot, build: touch ? T.buildTouch : T.build, pour: touch ? T.pourTouch : T.pour, lamp: T.lamp, ready: waits ? (touch ? T.firstTouch : T.first) : touch ? T.readyTouch : T.ready, coins: T.coins, jam: T.jam, thief: T.thief, melee: T.melee, steady: T.steady, dash: touch ? T.dashTouch : T.dash, ability: T.ability, upgrade: T.upgrade, lampup: T.lampup, mech: touch ? T.mechTouch : T.mech, ult: T.ult };
    const move = this.kind === 'pad' ? `<b>${t(S.actions.stickL)}</b>` : g('up') + g('left') + g('down') + g('right'); this.txt.replaceChildren(richText(t(table[this.cur!]), { move, interact: g('interact'), ready: g('ready'), dash: g('dash'), q: nm(t(H.q.name), g('q')), r: nm(t(H.r.name), g('r')) })); this.w = 0;
  }
}
