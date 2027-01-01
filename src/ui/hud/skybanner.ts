/**
 * Everything the HUD says aloud about the air (docs/round4/monsters.md, 12.5, 12.6 and 12.8): the horn, the banner, and the word of advice when nothing that stands here reaches them.
 * The banner is an element of its own and not in the queue of titles: a boss card would push it out. It stands over everything, cards too. What it knows comes from game/skynews.ts; what it alone knows, where the camera looks, it writes there: the side each way comes from (`skySides`).
 */
import type { LevelDef } from '@/levels/types';
import type { GameState, SimEvent, TowerId } from '@/sim/types';
import { ENEMIES } from '@/content';
import { TOWERS } from '@/content/towers';
import { Path, gateS } from '@/sim/path';
import { airAnswer, airCover, airHelp, flyersOf, forgetSky, hangSky, HORN, hornNow, sideOf, skyLook, skySides, turned, type SkyRoute } from '@/game/skynews';
import { View, el, h, replay, setClass, setHidden, setText, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { pestArt } from '../pests-art';
import type { Store } from '../store';
import { uiBus } from '../widgets';
import { kindList, sideMark } from './wavebox';
import type { Projected } from './radial';
import type { Slips } from './slips';

export interface SkyBannerOptions {
  store: Store; def: LevelDef; slot: number; project(x: number, y: number, z: number): Projected;
  /** a slip in the corner: what it is about, sign, text, seconds */ say: Slips['text'];
}
/** the banner stands so long, and a second way inside that time is added to it */ const STAND = 3;
/** at most so many words of advice in a run, each so long */ const ADVICE = 3, READ = 9;
/** a boss in the air: the horn a second time, lower, after so long */ const AGAIN = 1.25;
const horn = (low = false): void => { (uiBus.sound as (id: string) => void)(low ? 'horn_air_low' : 'horn_air'); };

export class SkyBanner extends View {
  private gates: { x: number; y: number; z: number }[] = []; private sideT = 0; private box!: HTMLElement; private live!: HTMLElement; private t = 0; private key = ''; private low = 0;
  private run = ''; private told = 0; private calm = 0; private asked = { start: false, late: false }; private said = ''; /** seconds the word still stands */ private left = 0;
  constructor(protected o: SkyBannerOptions) { super('skybanner'); }
  protected build(): void {
    const { def } = this.o; this.gates = def.airPaths.map((p) => { const { x, z } = new Path(p.pts, p.width).at(gateS(p)); return { x, z, y: p.gate?.y ?? def.height(x, z) + 2.3 }; });
    this.t = this.sideT = this.low = 0; this.key = ''; this.box = h('div.skb', { 'aria-hidden': 'true' }); this.box.hidden = true; this.live = h('span.sr', { 'aria-live': 'polite' }); this.root.append(this.box, this.live); skySides.length = 0;
  }
  update(s: GameState, dt: number): void {
    const def = this.o.def, n = def.airPaths.length, run = `${s.levelId}:${s.seed}:${s.mode}`; if (run !== this.run) { this.run = run; this.told = this.calm = 0; this.said = ''; this.left = 0; } this.left -= dt; skyLook.paths = this.o.store.settings.flightPaths; skyLook.hush = !!this.root.parentElement?.hidden; if (!n) return;
    if ((this.sideT -= dt) <= 0 || skySides.length !== n) { this.sideT = 0.5; this.sides(s); } const ways = hangSky(s, def.paths.length, n);
    if (hornNow(s, dt)) { const now = this.near(ways), boss = now.some((r) => r.boss); horn(); if (boss) this.low = AGAIN; else if (now.some((r) => r.full)) this.show(now); setText(this.live, this.sentence(now)); }
    if (this.low > 0 && (this.low -= dt) <= 0) horn(true);
    if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.hide(); else { const now = this.near(ways); if (now.length) { this.fill(now); } } } this.advice(s);
  }
  event(e: SimEvent): void { if (e.e === 'phase' && (e.phase === 'victory' || e.phase === 'defeat')) { this.hide(); forgetSky(); } }
  protected override onDispose(): void { forgetSky(); skySides.length = 0; skyLook.at = null; skyLook.on = skyLook.hush = false; }

  /** Where everything lies as this screen sees it: 0 = away from the camera, 90 = to the right. Measured on the picture, so that it is right however the camera is turned. */
  private sides(s: GameState): void {
    const me = s.heroes[this.o.slot] ?? { x: 0, z: 0 }, { project, def } = this.o, y = def.height(me.x, me.z), p = project(me.x, y, me.z), a = project(me.x + 1, y, me.z), b = project(me.x, y, me.z + 1); let rx = a.x - p.x, rz = b.x - p.x; const l = Math.hypot(rx, rz); if (!(l > 1e-6) || p.behind) { rx = 1; rz = 0; } else { rx /= l; rz /= l; }
    this.gates.forEach((g, k) => { /* the middle of an island is 0, 0 */ const deg = (Math.atan2(g.x * rx + g.z * rz, g.x * rz - g.z * rx) * 180) / Math.PI, was = skySides[k]; skySides[k] = { deg: turned(deg), side: sideOf(deg, was?.side), x: g.x, z: g.z }; }); skySides.length = this.gates.length;
  }
  /** the ways somebody is about to come out of, or is on */
  private near(ways: readonly SkyRoute[]): SkyRoute[] { return ways.filter((r) => r.n > 0 && (r.out > 0 || (r.eta >= 0 && r.eta <= HORN.at + 0.4))); }
  private sentence(now: readonly SkyRoute[]): string { return now.map((r) => t(S.air.aria, { side: t(S.air.sides[skySides[r.k]?.side ?? 'far']), kinds: kindList(r.kinds, true, 9) })).join('. '); }
  private show(now: readonly SkyRoute[]): void { this.t = STAND; this.key = ''; this.fill(now); setHidden(this.box, false); setClass(this.box, 'out', false); replay(this.box, 'in'); }
  private fill(now: readonly SkyRoute[]): void {
    const key = now.map((r) => r.k + (skySides[r.k]?.side ?? '')).join(); if (key === this.key) return; if (this.key) { if (now.length < this.key.split(',').length) return; this.t = Math.max(this.t, STAND * 0.7); } this.key = key;
    const m = new Map<SkyRoute['kinds'][number]['enemy'], number>(); for (const r of now) for (const x of r.kinds) m.set(x.enemy, (m.get(x.enemy) ?? 0) + x.n); const all = [...m].sort((a, b) => ENEMIES[b[0]].cost - ENEMIES[a[0]].cost);
    this.box.replaceChildren(h('i.bg'), h('i.chev', null, h('i')), el(icon('wing')), h('b.disp', null, t(S.air.title)), h('span.skk', null, ...all.slice(0, 3).map(([id, n]) => h('span', null, el(pestArt(id, true)), h('b.num', null, n)))), h('span.froms', null, now.map((r) => sideMark(r.k))), el(icon('wing', 'mir'))); setText(this.live, this.sentence(now));
  }
  private hide(): void { this.t = 0; this.key = ''; if (this.box.hidden) return; setClass(this.box, 'out', true); setTimeout(() => { if (this.t <= 0) setHidden(this.box, true); }, 260); }

  /** Nothing here reaches the air, and wings come next: who could help. When the calm begins, once more with ten seconds left if it was not said then, and never more than a few times in a run. */
  private advice(s: GameState): void {
    if (s.phase !== 'build') { this.calm = 0; this.end(); return; } if (this.calm !== s.wave) { this.calm = s.wave; this.asked = { start: false, late: false }; this.end(); } const answer = this.said || !this.asked.start || (!this.asked.late && s.buildT >= 0 && s.buildT <= 10) ? airAnswer(s) : '';
    if (this.said) { if (answer !== 'none') this.end(); return; } const late = s.buildT >= 0 && s.buildT <= 10; if (this.asked.start && (this.asked.late || !late)) return; this.asked.start = true; if (late) this.asked.late = true;
    if (answer !== 'none' || this.told >= ADVICE) return; this.told++; this.asked.late = true; /* a phone on its side has no room for it; the card says it there */ if (innerHeight <= 560) return; this.left = READ; this.said = innerWidth > 620 ? `${t(S.air.none)}. ${this.words(s)}` : this.words(s); this.o.say('noair', 'noreach', this.said, READ, 'bad');
  }
  private end(): void { if (this.said && this.left > 0.2) this.o.say('noair', 'noreach', this.said, 0.01, 'bad'); this.said = ''; this.left = 0; }
  private words(s: GameState): string {
    const kinds = kindList(flyersOf(s.nextWave, 1)[0].map((x) => ({ ...x, n: 2 })), false), { own, mate } = airHelp(s, this.o.slot), name = (x: TowerId): string => t(TOWERS[x].name), [a, b] = own.map(name);
    if (b) return t(airCover(s).heroes ? S.air.help2 : S.air.two, { kinds, a, b }); if (a) return t(S.air.one, { kinds, a }); if (mate) return t(S.air.mate, { kinds, name: s.heroes[mate.slot].name, a: name(mate.tower) });
    return t(s.heroes.filter((x) => x.state !== 'gone').length > 1 ? S.air.ours : S.air.yours, { kinds });
  }
}
