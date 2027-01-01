/**
 * Everything on screen during a run, and the translation of button presses into sim commands. One player per machine.
 *
 *   const hud = new Hud({...}).mount(uiRoot);
 *   each frame:  input.update(dt); setInput(slot, { ...input.move(0, yaw, hero), pour: hud.pour(), focus: 0 }); … hud.update(state, dt);
 *   each event:  hud.event(e)
 */
import type { L } from '@/core/i18n';
import { EF, SLOTS, TOP_LEVEL, type AbilitySlot, type Branch, type Command, type Enemy, type EnemyId, type GameState, type SimEvent, type TowerId } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { bossesIn, ENEMIES, HEROES, TOWERS } from '@/content';
import type { Action, By, InputManager } from '@/core/input';
import { aimUi } from '@/view/boards';
import type { Store } from '../store';
import { CountUp, View, h, q, reducedMotion, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { uiBus } from '../widgets';
import { NextBox, WaveBox } from './wavebox';
import { LampBox, LampMenu } from './lamp';
import { FoePlate, Titles, type CardKind } from './titles';
import { HeroCluster, MateRow } from './cluster';
import { PlotMenu, type PlotPreview, type Projected } from './radial';
import { DraftView } from './draft';
import { EdgeMarks, JAM_ICON, type CardRect } from './edge';
import { Hints } from './hints';
import { Slips } from './slips';
import { Growth } from './growth';
import { SkyBanner } from './skybanner';
import { TouchControls } from './touch';
import { capHtml, Plate } from './plate';

export type { PlotPreview, Projected };
export interface HudOptions {
  input: InputManager; store: Store; def: LevelDef;
  /** the hero slot played on this machine: always exactly one */ localSlots: number[];
  send(slot: number, c: Command): void;
  /** world position → CSS pixels */ project(x: number, y: number, z: number): Projected;
  /** where a gate's notice is on screen, CSS px; null = it has none */ notice?(gate: number): CardRect | null;
  /** ghost to show on a plot while choosing; null clears it */ onPreview(localIndex: number, p: PlotPreview | null): void;
  onPause(): void;
  /** the opening shot is running: nothing points at anything yet */ opening?(): boolean;
  /** may this player change speed? (alone or host) */ canSpeed?: boolean;
  online?: boolean;
  /** screen → ground, for pings under the mouse */ pick?(x: number, y: number): { x: number; z: number } | null;
  /** There is somebody who aims (game/aimer.ts). They hear the keys from the input themselves, every one that nothing up here had a use for, so all that counts is that they are there: without them an ability goes off at once, where the game chooses */ aim?(a: Action, down: boolean): void;
  /** the order in which the player laid the towers in the hand: the digits of the ring. Without it: the hand that is remembered */ hand?(): readonly TowerId[];
}
export interface NetInfo { /** ms */ ping: number; /** per hero slot */ pings?: number[]; reconnecting?: boolean; /** a sentence to show while it is set */ note?: L }

export class Hud extends View {
  readonly slot: number;
  private menu!: PlotMenu; private lampMenu!: LampMenu; private lamp!: LampBox; private wave!: WaveBox; private next!: NextBox; private draft!: DraftView; private cluster!: HeroCluster; private mates = new Map<number, MateRow>(); private titles!: Titles; private foe!: FoePlate; private slips!: Slips; private growth!: Growth; private sky!: SkyBanner; private edges!: EdgeMarks; private hints!: Hints; private touch: TouchControls | null = null; private touchLayer!: HTMLElement;
  private coins!: HTMLElement; private coinN!: HTMLElement; private coinD!: HTMLElement; private count!: CountUp; private lastGold = NaN; private gainT = 0; private gain = 0;
  private mech!: HTMLElement; private mechSeat!: Plate; private mechKey!: HTMLElement; private mechTxt!: HTMLElement; private people!: HTMLElement; private speedB!: HTMLButtonElement; private net!: HTMLElement;
  private s: GameState | null = null; private off: () => void; private lampT = -99; private hidden = false; private kindNow = ''; private last: Enemy[] = [];
  constructor(private o: HudOptions) { super('hud'); this.slot = o.localSlots[0]; this.off = o.input.push((slot, a, d, r, by) => slot === 0 && this.action(a, d, r, by)); }

  private parts(): (View | null | undefined)[] { return [this.menu, this.lampMenu, this.lamp, this.wave, this.next, this.draft, this.cluster, this.titles, this.foe, this.slips, this.edges, this.hints, this.touch, this.growth, this.sky, ...this.mates.values()]; }
  protected build(): void {
    const o = this.o, slot = this.slot, project = o.project, send = (c: Command): void => o.send(slot, c), payAtOnce = (): boolean => o.store.settings.pour === 'tap'; for (const v of this.parts()) v?.dispose(); this.mates.clear(); this.touch = null; this.lastGold = NaN; this.kindNow = '';
    this.coinN = h('b.num'); this.coinD = h('span.num.delta'); this.count = new CountUp(this.coinN); this.coins = h('div.coinbox', { 'aria-label': t(S.hud.coins) }, h('span.cico', { html: icon('coin') }), this.coinN, this.coinD);
    this.speedB = h<HTMLButtonElement>('button.sq', { tabindex: -1, 'aria-label': t(S.hud.speed), title: t(S.hud.speed), html: icon('ff'), 'data-snd': 'switch', on: { click: () => this.toggleSpeed() } }); setHidden(this.speedB, o.canSpeed === false);
    const pause = h('button.sq', { tabindex: -1, 'aria-label': t(S.hud.pause), title: t(S.hud.pause), html: icon('pause'), 'data-snd': 'open', on: { click: () => o.onPause() } }); this.net = h('div.netinfo', { role: 'status' });
    this.people = h('div.people'); this.touchLayer = h('div.touchlayer'); const world = h('div.worldlayer'), tl = h('div.tl'), tr = h('div.tr'), top = h('div.trow'), tc = h('div.tc'), bl = h('div.bl'), over = h('div.overlayer');
    this.mechKey = h('span.kb'); this.mechTxt = h('b'); this.mech = h('button.plottag.mechtag', { tabindex: -1, on: { click: () => this.useMech() } }, h('i.fillbar'), h('span.tico', { html: icon('mech', 'sm') }), this.mechKey, h('span.tt', null, this.mechTxt)); this.mech.hidden = true; world.append(this.mech);
    this.root.append(h('div.vign'), world, tl, tr, tc, bl, over, this.touchLayer);
    this.lamp = new LampBox().mount(tl); tl.append(this.coins, this.people); this.wave = new WaveBox({ def: o.def }).mount(top); top.append(h('div.btns', null, this.speedB, pause)); tr.append(top, this.net); this.next = new NextBox({ input: o.input, slot, onReady: (on) => this.ready(on) }).mount(tr); this.slips = new Slips().mount(tr);
    this.foe = new FoePlate().mount(tc); this.cluster = new HeroCluster({ input: o.input, slot, store: o.store, send, ring: () => this.menuOpen, thumb: () => (this.kindNow === 'touch' ? this.touch : null) }).mount(bl); this.titles = new Titles().mount(over); this.edges = new EdgeMarks({ def: o.def, slot, project, notice: o.notice, corners: () => [tl, tr, bl, this.foe.root, ...(this.touch ? this.touch.all : [])] }).mount(world);
    const at = { project, ground: (x: number, z: number) => o.def.height(x, z), panels: () => this.edges.panels }; this.mechSeat = new Plate(this.mech, at);
    this.menu = new PlotMenu({ input: o.input, slot, def: o.def, send, world: at, project, onPreview: (p) => o.onPreview(0, p), payAtOnce, hand: () => o.hand?.() ?? o.store.profile.hands, choosing: () => this.cluster.choosing }).mount(world); this.lampMenu = new LampMenu({ input: o.input, slot, def: o.def, send, world: at, project, payAtOnce }).mount(world);
    this.hints = new Hints({ store: o.store, input: o.input, def: o.def, slot, project, places: { bell: () => this.next.button, tile: (a) => (a === 'dash' ? (this.touch && this.kindNow === 'touch' ? this.touch.tile(a) : this.cluster.dashRoot) : this.cluster.tile(a).root), plus: () => this.cluster.plus, forms: () => this.cluster.formsRoot, auto: () => (this.touch && this.kindNow === 'touch' ? this.touch.autoRoot : this.cluster.faceRoot), stick: () => this.touch?.stickRoot ?? null, busy: () => this.menuOpen || this.lampMenu.reading, card: () => this.titles.cardUp, reading: () => this.slips.reading, tag: () => this.menu.plate, thumb: () => this.kindNow === 'touch', notices: () => this.edges.notices }, facts: () => ({ held: aimUi.slot ? aimUi.more?.t ?? 0.2 : 0, offers: this.cluster.offers, choosing: this.cluster.choosing, touch: this.kindNow === 'touch' }) }).mount(over);
    this.draft = new DraftView({ input: o.input, slot, send, perks: () => o.store.profile.perks }).mount(this.root);
    const say: Slips['text'] = (...a) => this.slips.text(...a); this.growth = new Growth({ input: o.input, store: o.store, def: o.def, slot, send, project, say }).mount(over); this.sky = new SkyBanner({ store: o.store, def: o.def, slot, project, say }).mount(this.root);   // over the cards
  }
  protected onDispose(): void { this.off(); for (const v of this.parts()) v?.dispose(); }

  /** a page lies over the run: cards wait, their clocks stand still */ covered = false;
  /** MoveInput.pour */
  pour(_i = 0): boolean { return this.menu.pour || this.lampMenu.pour; }
  /** A click/tap landed on this plot in the world. Returns true when it opened or paid something. */
  tapPlot(plot: number): boolean { return this.menu.tapped(plot); }
  tapMech(index: number): boolean { if (this.s?.heroes[this.slot]?.nearMech !== index) return false; this.useMech(); return true; }
  get menuOpen(): boolean { return this.menu.open; }
  setHidden(v: boolean): void { this.hidden = v; setHidden(this.root, v); if (v) this.menu.close(); }
  announce(title: string, line = '', kind: CardKind = 'wave'): void { this.titles.show(title, line, kind); }
  toast(text: string, ico: Parameters<Slips['text']>[1] = 'people'): void { if (text === t(S.row.autoOn) || text === t(S.row.autoOff)) { /* about the row, so it is said at the row */ this.cluster.say(text); return; } this.slips.text(text, ico, text); }

  // ---- actions -----------------------------------------------------------------------------------------------
  /**
   * True = it was for somebody up here. Everything else goes on to whoever aims, lying under us on the stack of the input: the attack, an ability, the switch for the automatic one, and every release, whoever had the press. So nothing of that is ever swallowed here.
   */
  private action(a: Action, down: boolean, rep: boolean, by?: By): boolean {
    const s = this.s; if (!s || this.hidden || this.covered || !down || rep) return false; const send = (c: Command): void => this.o.send(this.slot, c), x = s.heroes[this.slot];
    if (by && this.cluster.press(a, by)) return true; if ((SLOTS as readonly string[]).includes(a)) { if (a === 'c' && x && this.menu.vacant && (x.cR <= 0 || (x.cN <= 0 && x.cCd > 0))) this.hints.book.tell('oldE'); if (this.o.aim) return false; send({ t: 'cast', slot: a as AbilitySlot }); return true; }
    switch (a) {
      case 'dash': send({ t: 'dash' }); return false;
      case 'interact': if (x && x.nearPlot < 0 && x.nearMech >= 0) { this.useMech(); return true; } return false;
      case 'ready': if (s.phase === 'build') { this.ready(!s.ready[this.slot]); uiBus.sound('stamp'); } else if (s.phase === 'wave' && s.canCall) { this.ready(true); uiBus.sound('stamp'); } return false;
      case 'speed': this.toggleSpeed(); return false;
      case 'pause': this.o.onPause(); return true;
      case 'ping': { const g = this.o.input.device(0) === 'kbm' ? this.o.pick?.(this.o.input.pointer.x, this.o.input.pointer.y) : null; if (x) send({ t: 'ping', x: g?.x ?? x.x + Math.sin(x.dir) * 5, z: g?.z ?? x.z + Math.cos(x.dir) * 5, kind: 0 }); return false; }
      default: return false;
    }
  }
  private ready(on: boolean): void { this.o.send(this.slot, { t: 'ready', on }); }
  private toggleSpeed(): void { if (this.o.canSpeed === false || !this.s) return; this.o.send(this.slot, { t: 'speed', v: this.s.speed >= 2 ? 1 : 2 }); }
  private useMech(): void { const x = this.s?.heroes[this.slot]; if (!x || x.nearMech < 0) return; const m = this.s!.mechs[x.nearMech]; if (m && (m.cd > 0 || m.activeT > 0 || m.warnT > 0)) { uiBus.sound('deny'); replay(this.mech, 'nope'); return; } this.o.send(this.slot, { t: 'mech', index: x.nearMech }); }

  // ---- events ------------------------------------------------------------------------------------------------
  event(e: SimEvent): void {
    const s = this.s, mine = (slot: number): boolean => slot === this.slot, who = (slot: number): string => { const x = s?.heroes[slot]; return x ? x.name || t(HEROES[x.hero].name) : ''; }, tower = (id: number): string => { const w = s?.towers.find((x) => x.id === id); return w ? t(TOWERS[w.type].name) : ''; };
    this.growth.event(e); this.sky.event(e); this.cluster.event(e); this.hints.event(e);
    switch (e.e) {
      case 'wave': { const w = S.waves as unknown as Record<string, L>, line = e.boss ? t(S.titles.coming, { name: t(ENEMIES[e.boss].name) }) : s && e.wave === s.waves - 1 ? t(S.waves.nearly) : w[e.wave] ? t(w[e.wave]) : t(S.waves.more[e.wave % S.waves.more.length]); this.titles.show(t(S.common.waveN, { n: e.wave }), line, e.boss ? 'warn' : 'wave'); this.named = e.boss; break; }
      case 'waveclear': this.titles.show(t(S.hud.clear, { n: e.wave }), [e.perfect ? t(S.hud.perfect) : '', e.bonus ? t(S.hud.clearBonus, { n: e.bonus }) : ''].filter(Boolean).join(' · '), 'clear', 1900); if (s && s.mode !== 'endless') for (const b of bossesIn(this.o.def.roster, s.waves, e.wave + 2)) this.slips.omen(b); break;
      case 'entrance': this.titles.bossCard(e.type, e.dur, !!s && s.wave === s.waves); this.shown.add(e.id); this.o.store.once('enemy:' + e.type); break;
      case 'boss': if (!this.shown.has(e.id)) this.titles.bossCard(e.type, 2, !!s && s.wave === s.waves); this.shown.add(e.id); break;
      case 'lamp': this.lampT = s?.time ?? 0; if (s && s.phase === 'wave' && s.lampHp <= s.lampMaxHp * 0.3) this.slips.text('lamp', 'lamp', t(S.hud.lampLow), 2.6, 'bad'); break;
      case 'lampup': this.titles.show(t(S.lamp.done), mine(e.by) || !who(e.by) ? '' : who(e.by), 'clear', 1700); break;
      case 'ember': this.titles.show(t(S.lamp.ember), t(S.lamp.emberSub), 'warn', 2600); break;
      case 'jaws': this.slips.text('jaws', 'lamp', t(S.lamp.jaws, { name: t(ENEMIES[e.type].name) }), e.dur + 0.6, 'bad'); break;
      case 'flare': this.titles.show(t(S.lamp.flare), t(S.lamp.flareSub), 'warn', 2600); break;
      case 'mechwarn': { const d = this.o.def.mechs[e.index]; if (d?.kind === 'periodic') this.explain(d); break; }
      case 'spawn': this.met(e.type); break;
      case 'steal': this.slips.text('steal', 'thief', t(Math.round(e.value) === 1 ? S.hud.stoleOne : S.hud.stole, { n: Math.round(e.value) }), 4, 'bad'); replay(this.coins, 'nope'); break;
      case 'escaped': this.slips.text('steal', 'thief', t(Math.round(e.value) === 1 ? S.hud.escapedOne : S.hud.escaped, { n: Math.round(e.value) }), 4.5, 'bad'); break;
      case 'jam': { const n = tower(e.tower); if (n) this.slips.text('jam' + e.tower, JAM_ICON[e.kind || 'knock'], t(S.jammed[e.kind || 'knock'], { tower: n }), 3.4, 'bad'); break; }
      case 'free': if (e.by >= 0) { const n = tower(e.tower); if (n) this.slips.text('jam' + e.tower, 'wrench', mine(e.by) ? t(S.hud.freed, { tower: n }) : t(S.hud.freedBy, { name: who(e.by), tower: n }), 2.4, 'good'); } break;
      case 'broke': this.slips.text('broke', 'warn', t(S.hud.broke), 3.2, 'bad'); break;
      case 'denied': if (mine(e.by)) { if (e.why === 'cooldown' || e.why === 'target') { this.cluster.denied(e.why); break; } uiBus.sound('deny'); if (e.why === 'gold') { replay(this.coins, 'nope'); this.slips.text('gold', 'coin', t(S.hud.needGold), 1.6); } } break;
      case 'tell': if (e.towers.length) this.edges.warn(e.towers, e.dur); break;
      case 'ping': this.edges.ping(e.x, e.z, e.by); break;
      case 'upgrade': if (e.level >= TOP_LEVEL) { const w = s?.towers.find((y) => y.plot === e.plot), by = w && w.by >= 0 ? w.by : e.by; this.titles.show(t(S.awake[e.tower]), s && s.heroes.length > 1 && !mine(by) ? t(S.wake.by, { name: who(by) }) : '', 'clear', 2600); } break;
      case 'cast': if (e.slot === 'r' && !e.again && mine(e.by) && this.o.store.settings.cutin && !reducedMotion()) this.titles.cutin(e.hero, s?.heroes[e.by]?.color ?? 0); break;
      default: break;
    }
  }
  /** what already has a card needs no slip */ private named: EnemyId | null = null; /** bosses that have had their card */ private shown = new Set<number>();
  private met(id: EnemyId): void { if (id === 'dustling' || id === 'spiderling' || ENEMIES[id].boss) return; if (this.o.store.once('enemy:' + id) && id !== this.named) this.slips.specimen(id); }
  private explain(d: LevelDef['mechs'][number]): void { if (this.o.store.once(`mech:${this.o.def.id}:${d.id}`)) this.slips.mechanism(d.id, t(d.name), t(d.desc)); }

  // ---- frame -------------------------------------------------------------------------------------------------
  update(s: GameState, dt: number, net?: NetInfo): void {
    this.s = s; if (this.hidden) return; const o = this.o, k = o.input.device(0); if (k !== this.kindNow) { this.kindNow = k; setClass(this.root, 'is-touch', k === 'touch'); if (k === 'touch' && !this.touch) this.touch = new TouchControls({ input: o.input, slot: this.slot, store: o.store, raise: (a) => this.cluster.offer(a) }).mount(this.touchLayer); }
    this.lamp.update(s, dt); setClass(this.root, 'danger', s.lampHp <= s.lampMaxHp * 0.3 && s.phase === 'wave');
    this.count.set(Math.floor(s.gold), dt); if (!Number.isNaN(this.lastGold) && s.gold > this.lastGold) { this.gain = this.gainT > 0 ? this.gain + s.gold - this.lastGold : s.gold - this.lastGold; this.gainT = 1.1; replay(this.coins, 'ping'); } this.lastGold = s.gold; this.gainT -= dt; setText(this.coinD, this.gain >= 1 ? `+${Math.round(this.gain)}` : ''); setClass(this.coinD, 'on', this.gainT > 0 && this.gain >= 1);
    this.wave.update(s); this.next.update(s); if (k === 'touch') this.touch?.update(s); this.cluster.update(s, dt);
    for (const x of s.heroes) if (x.id !== this.slot) { let m = this.mates.get(x.id); if (!m) { m = new MateRow(x.id).mount(this.people); this.mates.set(x.id, m); } m.update(s, net?.pings?.[x.id]); }
    this.foes(s); this.menu.update(s, dt); this.lampMenu.update(s, dt); this.mechTag(s, dt); setClass(this.root, 'hooping', this.menuOpen); this.draft.update(s, dt); this.growth.update(s, dt); this.sky.update(s, dt); setClass(this.root, 'drafting', !!s.draft && !this.draft.root.hidden);
    const opening = !!this.o.opening?.(); setHidden(this.edges.root, opening); if (!opening) this.edges.update(s, dt, s.time - this.lampT < 2.6 && s.phase === 'wave', this.last, this.covered ? -1 : this.hints.mech); const k2 = this.covered ? 0 : dt; this.titles.update(k2); this.clear(s); const bossing = this.titles.bossUp; setClass(this.root, 'bossing', bossing); setClass(this.root, 'foed', !this.foe.root.hidden); this.slips.update(bossing ? 0 : k2, this.hints.up); if (!this.covered) this.hints.update(s, dt);
    setClass(this.speedB, 'on', s.speed >= 2); const note = net?.reconnecting ? t(S.hud.connecting) : net?.note ? t(net.note) : net && o.online && net.ping >= 160 ? t(S.hud.ping, { n: Math.round(net.ping) }) : ''; setHidden(this.net, !note); setText(this.net, note); setClass(this.net, 'bad', !!net?.reconnecting); setClass(this.root, 'swap', k === 'touch' && o.input.mirror);
  }
  /** the boss card never stands on your figure */
  private clear(s: GameState): void {
    const x = this.titles.bossUp ? s.heroes[this.slot] : undefined; if (!x) return; const g = this.o.def.height(x.x, x.z), a = this.o.project(x.x, g, x.z), b = this.o.project(x.x, g + 3.3, x.z), w = (a.y - b.y) * 0.3; if (!a.behind) this.titles.keepOff(a.x - w, b.y, a.x + w, a.y + 8);
  }
  /** the boss with the big plate: the one nearest to the Lamp */ private first = 0; private others: Enemy[] = [];
  /** One plate at the top: the boss, else a fine specimen that is out, else the last few. Other bosses have small bars of their own beneath it. */
  private foes(s: GameState): void {
    this.last.length = 0; this.others.length = 0; const L = this.o.def.lamp, far = (e: Enemy): number => Math.hypot(e.x - L.x, e.z - L.z) - (e.id === this.first ? 4 : 0); let boss: Enemy | null = null, elite: Enemy | null = null, out = 0; for (const e of s.enemies) { if (e.flags & EF.INSIDE) continue; out++; if (ENEMIES[e.type].boss || e.id === s.bossId) { this.others.push(e); if (!boss || far(e) < far(boss)) boss = e; } else if (e.flags & EF.ELITE && (!elite || e.hp > elite.hp)) elite = e; }
    this.first = boss?.id ?? 0; const big = this.others.length; if (big) this.others.splice(this.others.indexOf(boss!), 1); this.others.length = Math.min(2, this.others.length);
    if (s.phase === 'wave' && s.waveLeft <= 3 && out >= s.waveLeft) for (const e of s.enemies) if (!(e.flags & EF.INSIDE)) this.last.push(e); const one = boss ?? elite ?? (this.last.length ? this.last.reduce((a, b) => (b.hp > a.hp ? b : a)) : null);
    this.foe.set(one && !(boss && big === 1 && this.titles.naming === boss.type) && !s.draft ? { id: one.type, hp: one.hp / one.maxHp, big: !!boss, note: boss ? (big > 3 ? t(S.hud.alsoN, { n: big - 3 }) : '') : elite ? t(S.hud.elite) : this.last.length === 1 ? t(S.hud.lastOne) : t(S.hud.lastN, { n: this.last.length }) } : null, this.others);
  }
  private mechTag(s: GameState, dt: number): void {
    const x = s.heroes[this.slot], i = x && x.state === 'alive' && x.nearPlot < 0 && !s.draft ? x.nearMech : -1; setHidden(this.mech, i < 0); if (i < 0) { this.mechSeat.rest(); return; } const d = this.o.def.mechs[i], m = s.mechs[i]; if (!d || !m) return; this.explain(d);
    const c = this.o.project(d.x, this.o.def.height(d.x, d.z) + 2.6, d.z); if (!c.behind) this.mechSeat.place(c.x, c.y, x, dt); const busy = m.activeT > 0 || m.warnT > 0, cool = m.cd > 0 && !busy;
    setText(this.mechTxt, busy ? t(S.mech.active) : cool ? t(S.mech.wait, { n: Math.ceil(m.cd) }) : t(d.name)); setHtml(this.mechKey, busy || cool ? '' : capHtml(this.o.input.glyph(0, 'interact'))); setVar(this.mech, '--f', q(cool ? 1 - m.cd / m.cdMax : 0, 100)); setClass(this.mech, 'wait', cool || busy);
  }
}
export type { Branch };
