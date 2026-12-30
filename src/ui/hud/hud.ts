/**
 * Everything on screen during a run, and the translation of button presses into sim commands.
 *
 *   const hud = new Hud({...}).mount(uiRoot);
 *   each frame:  input.update(dt); setInput(slot, { ...input.move(i, yaw, hero), pour: hud.pour(i), focus: 0 }); … hud.update(state, dt);
 *   each event:  hud.event(e)
 */
import type { Branch, Command, EnemyId, GameState, SimEvent } from '@/sim/types';
import type { LevelDef } from '@/levels/types';
import { ENEMIES, HEROES, TOWERS } from '@/content';
import type { Action, InputManager } from '@/core/input';
import type { Store } from '../store';
import { CountUp, View, el, h, q, replay, setClass, setHidden, setHtml, setText, setVar, t } from '../dom';
import { S } from '../strings';
import { icon } from '../icons';
import { glyphHtml, uiBus } from '../widgets';
import { WaveDial } from './dial';
import { HeroCluster, MateRow } from './cluster';
import { PlotMenu, type PlotPreview, type Projected } from './radial';
import { DraftView } from './draft';
import { Announcer, EdgeMarks, Hints, Slips } from './notes';
import { TouchControls } from './touch';

export type { PlotPreview, Projected };
export interface HudOptions {
  input: InputManager; store: Store; def: LevelDef;
  /** hero slots driven on this machine; index = input slot */ localSlots: number[];
  send(slot: number, c: Command): void;
  /** world position → CSS pixels */ project(x: number, y: number, z: number): Projected;
  /** ghost to show on a plot while choosing; null clears it */ onPreview(localIndex: number, p: PlotPreview | null): void;
  onPause(): void;
  /** may this player change speed? (solo or host) */ canSpeed?: boolean;
  online?: boolean;
  /** screen → ground, for pings under the mouse */ pick?(x: number, y: number): { x: number; z: number } | null;
}
export interface NetInfo { /** ms */ ping: number; /** per hero slot */ pings?: number[]; reconnecting?: boolean }

const LAMP = `<svg class="lampart" viewBox="0 0 48 56" aria-hidden="true"><path d="M17 22c-3 2.500-4.500 5.500-4.500 9 0 4 2 7 5 9h13c3-2 5-5 5-9 0-3.500-1.500-6.500-4.500-9 0-5-2-6.500-2-11H19c0 4.500-2 6-2 11Z" fill="#dff0e6" fill-opacity=".16" stroke="#e9f3ea" stroke-opacity=".55" stroke-width="1.200"/><g class="flamebox"><ellipse class="halo" cx="24" cy="29" rx="13" ry="14"/><path class="fl" d="M24 14c4.500 6 7 9.500 7 14a7 7 0 0 1-14 0c0-4.500 2.500-8 7-14Z"/><path class="fl2" d="M24 23c2.500 3 3.500 4.700 3.500 6.700a3.500 3.500 0 0 1-7 0c0-2 1-3.700 3.500-6.700Z"/></g><path d="M16 40h16l1.500 3.500h-19ZM13 44h22v3H13ZM18.500 7h11v3.500h-11Z" fill="url(#dbz)"/><path d="M20 15c-1 4-3.500 5-4 9" stroke="#fff" stroke-opacity=".5" stroke-width="1.300" fill="none"/></svg>`;

export class Hud extends View {
  readonly players: { inSlot: number; slot: number; menu: PlotMenu; mech: HTMLElement; mechKey: HTMLElement; mechTxt: HTMLElement }[] = [];
  private dial!: WaveDial; private draft!: DraftView; private clusters: HeroCluster[] = []; private mates = new Map<number, MateRow>(); private ann!: Announcer; private slips!: Slips; private edges!: EdgeMarks; private hints!: Hints; private touch: TouchControls | null = null; private touchLayer!: HTMLElement;
  private lamp!: HTMLElement; private lampN!: HTMLElement; private coins!: HTMLElement; private coinN!: HTMLElement; private coinDelta!: HTMLElement; private count!: CountUp; private lastGold = NaN; private gainT = 0; private gain = 0;
  private bossBox!: HTMLElement; private bossName!: HTMLElement; private bossLatin!: HTMLElement; private bossId = 0; private rail!: HTMLElement; private speedB!: HTMLButtonElement; private net!: HTMLElement; private warn!: HTMLElement; private downs!: HTMLElement;
  private s: GameState | null = null; private off: (() => void)[] = []; private lampT = -99; private flown = false; private hidden = false; private world!: HTMLElement; private kindNow = '';
  constructor(private o: HudOptions) { super('hud'); this.off.push(o.input.push((slot, a, d, r) => this.action(slot, a, d, r))); }

  protected build(): void {
    const o = this.o; for (const p of this.players) p.menu.dispose(); this.players.length = 0; for (const v of [this.draft, this.dial, this.ann, this.slips, this.edges, this.hints, this.touch, ...this.clusters, ...this.mates.values()]) v?.dispose(); this.clusters = []; this.mates.clear(); this.touch = null; this.lastGold = NaN; this.bossId = 0; this.kindNow = '';
    this.lampN = h('b.num'); this.lamp = h('div.ledger.lampp.plate', { role: 'meter', 'aria-label': t(S.hud.lamp) }, h('div.port', { html: LAMP }), h('div.gauge', null, h('i.g'), h('i.sh')), this.lampN);
    this.coinN = h('b.num'); this.coinDelta = h('span.num.delta'); this.count = new CountUp(this.coinN); this.coins = h('div.ledger.coinp.plate', { 'aria-label': t(S.hud.coins) }, h('div.port.brasscoin', { html: icon('coin') }), this.coinN, this.coinDelta);
    this.speedB = h<HTMLButtonElement>('button.port.sq', { tabindex: -1, 'aria-label': t(S.hud.speed), title: t(S.hud.speed), html: icon('ff'), 'data-snd': 'switch', on: { click: () => this.toggleSpeed() } });
    const pause = h('button.port.sq', { tabindex: -1, 'aria-label': t(S.hud.pause), title: t(S.hud.pause), html: icon('pause'), 'data-snd': 'open', on: { click: () => o.onPause() } });
    this.net = h('div.netinfo'); this.rail = h('div.rail'); this.bossName = h('b'); this.bossLatin = h('i'); this.bossBox = h('div.bossbar.plate', null, h('div.bn', null, this.bossName, this.bossLatin), h('div.bbar', null, h('i'))); this.bossBox.hidden = true;
    this.warn = h('div.lampwarn'); this.downs = h('div.downs'); this.world = h('div.worldlayer'); this.touchLayer = h('div.touchlayer');
    const tl = h('div.tl', null, this.lamp, this.coins), tc = h('div.tc'), tr = h('div.tr', null, h('div.btns', null, this.net, this.speedB, pause), this.rail), bl = h('div.bl'), br = h('div.br'), bc = h('div.bc');
    setHidden(this.speedB, o.canSpeed === false); setClass(this.root, 'duo', o.localSlots.length > 1);
    this.root.append(this.world, h('div.vign'), tl, tr, bl, br, bc, tc, this.touchLayer);
    this.edges = new EdgeMarks({ def: o.def, slots: o.localSlots, project: o.project }).mount(this.world);
    const n = o.localSlots.length;
    o.localSlots.forEach((slot, i) => {
      this.clusters.push(new HeroCluster({ input: o.input, inSlot: i, slot, side: i % 2 ? 'r' : 'l', compact: n > 1 }).mount(n > 1 ? (i % 2 ? br : bl) : bl));
      const menu = new PlotMenu({ input: o.input, inSlot: i, slot, def: o.def, send: (c) => o.send(slot, c), project: o.project, onPreview: (p) => o.onPreview(i, p), payAtOnce: () => o.store.settings.pour === 'tap' }).mount(this.world);
      const mechKey = h('span.kb'), mechTxt = h('b'); const mech = h('button.plottag.plate.mechtag', { tabindex: -1, on: { click: () => this.useMech(i) } }, h('i.fillbar'), h('span.mico', { html: icon('mech', 'sm') }), mechKey, h('span.tt', null, mechTxt)); mech.hidden = true; this.world.append(mech);
      this.players.push({ inSlot: i, slot, menu, mech, mechKey, mechTxt });
    });
    this.dial = new WaveDial({ input: o.input, def: o.def, slots: o.localSlots, onReady: (on) => this.ready(0, on) }).mount(tc); tc.append(this.bossBox); this.ann = new Announcer().mount(tc);
    this.slips = new Slips().mount(tr); this.hints = new Hints({ store: o.store, input: o.input, def: o.def, slot: o.localSlots[0] }).mount(bc);
    this.draft = new DraftView({ input: o.input, players: this.players.map((p) => ({ inSlot: p.inSlot, slot: p.slot })), send: o.send }).mount(this.root);
  }
  protected onDispose(): void { this.off.forEach((f) => f()); for (const p of this.players) p.menu.dispose(); for (const v of [this.draft, this.dial, this.ann, this.slips, this.edges, this.hints, this.touch, ...this.clusters, ...this.mates.values()]) v?.dispose(); }

  /** a page lies over the run: cards wait, their clocks stand still */ covered = false;
  /** MoveInput.pour for local player i. */
  pour(i: number): boolean { return !!this.players[i]?.menu.pour; }
  /** A click/tap landed on this plot in the world. Returns true when it opened or paid something. */
  tapPlot(plot: number, i = 0): boolean { return !!this.players[i]?.menu.tapped(plot); }
  tapMech(index: number, i = 0): boolean { const x = this.s?.heroes[this.players[i]?.slot]; if (x?.nearMech !== index) return false; this.useMech(i); return true; }
  get menuOpen(): boolean { return this.players.some((p) => p.menu.open); }
  setHidden(v: boolean): void { this.hidden = v; setHidden(this.root, v); if (v) for (const p of this.players) p.menu.close(); }
  announce(title: string, line = '', kind: 'wave' | 'boss' | 'clear' | 'warn' = 'wave'): void { this.ann.show(title, line, kind); }
  toast(text: string, ico: Parameters<Slips['text']>[1] = 'people'): void { this.slips.text(text, ico, text); }

  // ---- actions -----------------------------------------------------------------------------------------------
  private action(i: number, a: Action, down: boolean, rep: boolean): boolean {
    const p = this.players[i], s = this.s; if (!p || !s || this.hidden || !down || rep) return false; const send = (c: Command): void => this.o.send(p.slot, c); const x = s.heroes[p.slot];
    switch (a) {
      case 'dash': send({ t: 'dash' }); return false;
      case 'q': send({ t: 'q' }); if (x && x.qCd <= 0) this.hints.used('q'); else this.clusters[i]?.notYet('q'); return false;
      case 'r': send({ t: 'r' }); if (x && x.rCharge >= 1) this.hints.used('r'); else this.clusters[i]?.notYet('r'); return false;
      case 'interact': if (x && x.nearPlot < 0 && x.nearMech >= 0) { this.useMech(i); return true; } return false;
      case 'ready': if (s.phase === 'build') { this.ready(i, !s.ready[p.slot]); uiBus.sound('stamp'); } return false;
      case 'speed': this.toggleSpeed(); return false;
      case 'pause': this.o.onPause(); return true;
      case 'ping': { const g = i === 0 && this.o.input.device(0) === 'kbm' ? this.o.pick?.(this.o.input.pointer.x, this.o.input.pointer.y) : null; if (x) send({ t: 'ping', x: g?.x ?? x.x + Math.sin(x.dir) * 5, z: g?.z ?? x.z + Math.cos(x.dir) * 5, kind: 0 }); return false; }
      default: return false;
    }
  }
  private ready(i: number, on: boolean): void { this.o.send(this.players[i].slot, { t: 'ready', on }); }
  private toggleSpeed(): void { if (this.o.canSpeed === false || !this.s) return; this.o.send(this.players[0].slot, { t: 'speed', v: this.s.speed >= 2 ? 1 : 2 }); }
  private useMech(i: number): void { const p = this.players[i], x = this.s?.heroes[p.slot]; if (!x || x.nearMech < 0) return; const m = this.s!.mechs[x.nearMech]; if (m && (m.cd > 0 || m.activeT > 0 || m.warnT > 0)) { uiBus.sound('deny'); replay(p.mech, 'nope'); return; } this.o.send(p.slot, { t: 'mech', index: x.nearMech }); this.hints.used('mech'); }

  // ---- events ------------------------------------------------------------------------------------------------
  event(e: SimEvent): void {
    const s = this.s; const mine = (slot: number): boolean => this.o.localSlots.includes(slot);
    switch (e.e) {
      case 'wave': { const w = S.waves as unknown as Record<string, { en: string; no: string }>; const line = e.boss ? t(ENEMIES[e.boss].trait) : s && e.wave === s.waves - 1 ? t(S.waves.nearly) : w[e.wave] ? t(w[e.wave]) : t(S.waves.more[e.wave % S.waves.more.length]); this.ann.show(e.boss ? t(ENEMIES[e.boss].name) : t(S.common.waveN, { n: e.wave }), line, e.boss ? 'boss' : 'wave', e.boss ? 4200 : 3000); this.named = e.boss; this.dial.root.classList.remove('rung'); replay(this.dial.root, 'rung'); break; }
      case 'waveclear': this.ann.show(t(S.hud.clear, { n: e.wave }), [e.perfect ? t(S.hud.perfect) : '', e.bonus ? t(S.hud.clearBonus, { n: e.bonus }) : ''].filter(Boolean).join(' · '), 'clear', 2200); break;
      case 'lamp': this.lampT = s?.time ?? 0; replay(this.lamp, 'hurt'); if (s && s.phase === 'wave') this.slips.text('lamp', 'lamp', t(s.lampHp <= s.lampMaxHp * 0.3 ? S.hud.lampLow : S.hud.lampAttack), 2.6, 'bad'); break;
      case 'mechwarn': { const d = this.o.def.mechs[e.index]; if (d?.kind === 'periodic') this.explain(d); break; }
      case 'spawn': this.met(e.type); break;
      case 'steal': this.slips.text('steal', 'coin', t(S.hud.stole, { n: e.value })); replay(this.coins, 'nope'); break;
      case 'jam': { const tw = s?.towers.find((x) => x.id === e.tower); if (tw) this.slips.text('jam', 'warn', t(S.hud.jam, { tower: t(TOWERS[tw.type].name) }), 3.2, 'bad'); break; }
      case 'broke': this.slips.text('broke', 'warn', t(S.hud.broke), 3.2, 'bad'); break;
      case 'denied': if (mine(e.by)) { uiBus.sound('deny'); if (e.why === 'gold') { replay(this.coins, 'nope'); this.slips.text('gold', 'coin', t(S.hud.needGold), 1.6); } } break;
      case 'ping': this.edges.ping(e.x, e.z, e.by); break;
      case 'upgrade': if (mine(e.by)) this.hints.used('upgrade'); break;
      case 'dash': if (mine(e.by)) this.hints.used('dash'); break;
      case 'herodown': if (!mine(e.by) && s) { const x = s.heroes[e.by]; if (x) this.slips.text('down' + e.by, 'person', `${x.name || t(HEROES[x.hero].name)}: ${t(S.hud.downCoop)}`, 3.5, 'bad'); } else this.o.input.rumble(this.o.localSlots.indexOf(e.by), 0.8, 260); break;
      case 'herohit': if (mine(e.by)) this.o.input.rumble(this.o.localSlots.indexOf(e.by), Math.min(0.7, e.dmg / 40), 90); break;
      default: break;
    }
  }
  /** the pest on the sign over the road needs no second card */ private named: EnemyId | null = null;
  private met(id: EnemyId): void { if (id === 'dustling' || id === 'spiderling') return; if (this.o.store.once('enemy:' + id) && id !== this.named) this.slips.specimen(id); }
  private explain(d: LevelDef['mechs'][number]): void { if (this.o.store.once(`mech:${this.o.def.id}:${d.id}`)) this.slips.mechanism(d.id, t(d.name), t(d.desc)); }

  // ---- frame -------------------------------------------------------------------------------------------------
  update(s: GameState, dt: number, net?: NetInfo): void {
    this.s = s; if (this.hidden) return; const o = this.o;
    const k = o.input.device(0); if (k !== this.kindNow) { this.kindNow = k; setClass(this.root, 'is-touch', k === 'touch'); if (k === 'touch' && !this.touch) this.touch = new TouchControls({ input: o.input, slot: o.localSlots[0] }).mount(this.touchLayer); }
    // lamp
    const f = s.lampHp / s.lampMaxHp; setVar(this.lamp, '--hp', q(f, 200)); setVar(this.lamp, '--sh', q((s.lampShield ?? 0) / s.lampMaxHp, 100)); setText(this.lampN, Math.ceil(s.lampHp)); setClass(this.lamp, 'low', f <= 0.3); setClass(this.root, 'danger', f <= 0.3 && s.phase === 'wave');
    // coins
    this.count.set(Math.floor(s.gold), dt); if (!Number.isNaN(this.lastGold) && s.gold > this.lastGold) { this.gain = this.gainT > 0 ? this.gain + s.gold - this.lastGold : s.gold - this.lastGold; this.gainT = 1.1; replay(this.coins, 'ping'); } this.lastGold = s.gold; this.gainT -= dt; setText(this.coinDelta, this.gain >= 1 ? `+${Math.round(this.gain)}` : ''); setClass(this.coinDelta, 'on', this.gainT > 0 && this.gain >= 1);
    this.dial.update(s, dt); this.clusters.forEach((c) => c.update(s)); this.touch?.update(s);
    for (const x of s.heroes) if (!o.localSlots.includes(x.id)) { let m = this.mates.get(x.id); if (!m) { m = new MateRow(x.id).mount(this.rail); this.mates.set(x.id, m); } m.update(s, net?.pings?.[x.id]); }
    // boss
    if (s.bossId !== this.bossId) { this.bossId = s.bossId; const b = s.enemies.find((e) => e.id === s.bossId); setHidden(this.bossBox, !b); if (b) { setText(this.bossName, t(ENEMIES[b.type].name)); setText(this.bossLatin, ENEMIES[b.type].latin); } }
    if (this.bossId) { const b = s.enemies.find((e) => e.id === this.bossId); if (b) setVar(this.bossBox, '--hp', q(b.hp / b.maxHp, 400)); }
    for (const p of this.players) { p.menu.update(s, dt); this.mechTag(p, s); } setClass(this.root, 'hooping', this.menuOpen);
    this.draft.update(s, dt); setClass(this.root, 'drafting', this.draft.root.hidden === false);
    this.edges.update(s, dt, s.time - this.lampT < 2.6 && s.phase === 'wave', this.covered ? -1 : this.hints.mech); const k2 = this.covered ? 0 : dt; this.ann.update(k2); this.slips.update(k2); if (!this.covered) this.hints.update(s, dt); this.revive(s);
    setClass(this.speedB, 'on', s.speed >= 2); setHidden(this.net, !o.online || !net || (!net.reconnecting && net.ping < 140)); if (net && o.online) { setText(this.net, net.reconnecting ? t(S.hud.connecting) : t(S.hud.ping, { n: Math.round(net.ping) })); setClass(this.net, 'bad', !!net.reconnecting); }
    void this.warn; void this.downs; void this.flown;
  }
  private mechTag(p: Hud['players'][number], s: GameState): void {
    const x = s.heroes[p.slot]; const i = x && x.state === 'alive' && x.nearPlot < 0 && !s.draft ? x.nearMech : -1; setHidden(p.mech, i < 0); if (i < 0) return; const d = this.o.def.mechs[i], m = s.mechs[i]; if (!d || !m) return; this.explain(d);
    const c = this.o.project(d.x, this.o.def.height(d.x, d.z) + 2.6, d.z); p.mech.style.transform = `translate(-50%, -100%) translate(${Math.round(c.x)}px, ${Math.round(Math.max(120, c.y))}px)`; const busy = m.activeT > 0 || m.warnT > 0, cool = m.cd > 0 && !busy;
    setText(p.mechTxt, busy ? t(S.mech.active) : cool ? t(S.mech.wait, { n: Math.ceil(m.cd) }) : t(d.name)); setHtml(p.mechKey, busy || cool ? '' : glyphHtml(this.o.input.glyph(p.inSlot, 'interact'))); setVar(p.mech, '--f', q(cool ? 1 - m.cd / m.cdMax : 0, 100)); setClass(p.mech, 'wait', cool || busy);
  }
  private revive(s: GameState): void {
    // teammates: a line under the cluster while someone nearby is being helped up
    for (const p of this.players) { const me = s.heroes[p.slot]; if (me?.state === 'down' && s.phase === 'wave') this.slips.text('self' + p.slot, 'heart', t(S.hud.down, { n: Math.ceil(me.downT) }), 0.4, 'bad'); const near = me && me.state === 'alive' ? s.heroes.find((x) => x.state === 'down' && x.id !== me.id && Math.hypot(x.x - me.x, x.z - me.z) < 4) : undefined; if (near) { const nm = near.name || t(HEROES[near.hero].name); this.slips.text('rev', 'heart', near.reviveP > 0 ? t(S.hud.reviving, { name: nm }) : t(S.hud.revive, { name: nm }), 0.6); } }
  }
}
export type { Branch };
void el;
