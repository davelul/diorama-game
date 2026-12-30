/**
 * The game as a whole: menus over a living diorama ⇄ runs (solo, couch, online) ⇄ results.
 * Everything here is wiring; rules live in sim, looks in view, words in ui.
 */
import type { Engine } from '@/render/engine';
import type { LevelDef } from '@/levels/types';
import { hasLevel, loadDef } from '@/levels';
import { breathe, GameView } from '@/view/gameview';
import { vfxSettings } from '@/view/vfx';
import { setPlotPreview, type PlotPreview } from '@/view/plots';
import { createLobby, lastRoom, NetError, netErrorText, type NetLaunch, type NetSession } from '@/net';
import { MenuFlow, UI, type RunRequest } from '@/ui';
import { unlockedTowers } from '@/content/progress';
import { audio } from '@/audio';
import { tr } from '@/core/i18n';
import { clamp, damp } from '@/core/math';
import { S } from '@/ui/strings';
import { applyRun, summarise } from '@/content/progress';
import type { LevelId, RunSetup, SimEvent } from '@/sim/types';
import { AutoQuality } from './autoquality';
import { pickGround, project } from './ground';
import { LocalSession, type Session } from './session';
import { PhotoRig } from './photo';
import { Showcase } from './showcase';

interface Run {
  session: Session; net: NetSession | null; view: GameView; def: LevelDef; hud: ReturnType<UI['startHud']>; req: RunRequest;
  endT: number; over: boolean; paused: ReturnType<UI['pause']> | null; photo: PhotoRig | null; slow: number;
  /** guest: the host is waiting in the lobby */ recall?: boolean; /** guest: has been told that the host is gone */ told?: boolean;
}

export class Game {
  readonly ui: UI; readonly flow: MenuFlow; readonly show: Showcase; readonly auto: AutoQuality;
  private lobby = createLobby(); private run: Run | null = null; private loading = 0; private token = 0; private away = false;

  private constructor(readonly engine: Engine) {
    this.ui = new UI(document.getElementById('ui')!, document.getElementById('stage')!);
    this.show = new Showcase(engine); this.auto = new AutoQuality(engine);
    this.flow = new MenuFlow(this.ui, {
      // some hosts (claude.ai artifacts) block WebRTC altogether: offer solo and same-screen play only
      lobby: import.meta.env.VITE_OFFLINE ? null : this.lobby, lastRoom,
      startRun: (req) => { if (!req.online) void this.start(req); },          // online runs arrive through lobby.onLaunch on every machine
      backdrop: (level, view) => { this.show.view = view; void this.show.show(this.pickDisplay(level)); },
      portrait: (hero, rect, color) => this.show.portrait(hero, rect, color ?? this.ui.store.data.color),
    });
    this.ui.onSound = (id) => audio.ui(id);
    this.ui.store.onChange(() => this.applySettings()); this.applySettings();
    this.lobby.runExtras = () => ({ unlockedTowers: unlockedTowers(this.ui.store.profile) });
    this.lobby.onLaunch = (l) => this.launch(l);
    this.lobby.onRunOver = () => {   // guests: the host went back to the lobby. After a finished run they first get their report, then follow; the host cannot start again without them.
      const r = this.run; if (!r?.net) return; if (!r.paused && (r.session.state.phase === 'victory' || r.session.state.phase === 'defeat')) r.recall = true; else this.leave(() => this.flow.lobby());
    };
    this.ui.input.onTap = (x, y, kind) => this.tap(x, y, kind);
    const wake = (): void => { void audio.init(); };
    for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(ev, wake, { once: true, capture: true });
    // nobody at the table: a game of one's own waits, also when it had not quite begun
    const gone = (): void => { this.away = true; this.wait(); }; addEventListener('blur', gone); addEventListener('focus', () => { this.away = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) gone(); else this.away = false; });
    this.ui.input.onPadLost = () => { if (!this.run || this.run.over) return; this.wait(); this.ui.toast(tr(S.hud.padLost)); };
    engine.renderer.domElement.addEventListener('webglcontextlost', () => { this.wait(); let n = 0; const look = (): void => { if (!engine.renderer.getContext().isContextLost()) return; n = document.hidden ? 0 : n + 1; if (n > 3) this.ui.fail('context'); else setTimeout(look, 1000); }; look(); });   // often it comes back by itself, at the latest when the page is in view again
  }
  private wait(): void { const r = this.run; if (r && !r.net && !r.over && !r.paused && !r.photo) this.pause(); }
  static async create(engine: Engine): Promise<Game> { const g = new Game(engine); await g.ui.ready; g.menuScene(); g.flow.start(); return g; }

  // ---------------------------------------------------------------- settings
  private applySettings(): void {
    const s = this.ui.store.settings; audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx, ambience: s.ambience });
    vfxSettings.damageNumbers = s.damageNumbers ? 'all' : 'off'; vfxSettings.shake = this.ui.calm ? 0 : s.shake; vfxSettings.reduceFlashes = this.ui.calm; this.auto.set(s.quality);
  }
  private pickDisplay(id: LevelId | null | undefined): LevelId { return id && hasLevel(id) ? id : hasLevel(this.ui.store.data.lastLevel) ? this.ui.store.data.lastLevel : 'cove'; }
  private menuScene(): void { audio.setScene('menu'); void this.show.show(this.pickDisplay(null)); }

  // ---------------------------------------------------------------- starting
  private async start(req: RunRequest): Promise<void> {
    if (this.loading) return; this.loading++; const me = ++this.token;
    this.flow.close(); audio.prepare(req.setup.levelId); const load = this.ui.loading({ levelId: req.setup.levelId });
    try {
      this.endRun(); await breathe(); const def = await loadDef(req.setup.levelId); load.def(def);
      const session = new LocalSession(req.setup, def, req.localSlots);
      const view = await this.assemble(me, def, () => session, (p) => load.progress(p)); if (!view) return; load.progress(1);
      this.enter({ session, net: null, view, def, req }); void load.done();
    } catch (e) { console.error(e); await load.done(); this.ui.fail('crash', String((e as Error)?.stack ?? e)); }
    finally { this.loading--; }
  }
  private bench: Promise<void> = Promise.resolve(); private made: GameView | null = null;
  /** There is one plinth, so one diorama is put together at a time. Null when a newer run has taken its place meanwhile. */
  private async assemble(me: number, def: LevelDef, open: () => Session, progress: (p: number) => void): Promise<GameView | null> {
    const before = this.bench; let free!: () => void; this.bench = new Promise((r) => { free = r; }); await before;
    try {
      if (me === this.token) await this.show.clear(); if (me !== this.token) return null; this.scrap();
      const session = open(), view = this.made = await GameView.create(this.engine, def, session.state, session.localSlots, progress); progress(0.88);
      view.update(session.state, 1, 0); await this.engine.warmup(); if (me !== this.token) { this.scrap(); return null; } return view;
    } finally { free(); }
  }
  /** Built, but never played. */
  private scrap(): void { this.made?.dispose(); this.made = null; }
  /** Host and guests alike; may also interrupt a run when rejoining. */
  private async launch(l: NetLaunch): Promise<void> {
    this.loading++; const me = ++this.token; this.flow.close(); audio.prepare(l.setup.levelId); const load = this.ui.loading({ levelId: l.setup.levelId });
    try {
      this.endRun(); await breathe(); const def = await loadDef(l.setup.levelId); if (me !== this.token) return; load.def(def); l.progress(0.1);
      let session!: NetSession; const view = await this.assemble(me, def, () => (session = l.createSession(def)), (p) => { load.progress(p); l.progress(p * 0.9); }); if (!view) return; load.progress(1); l.progress(1);
      try { await l.ready(); } catch { if (me !== this.token) return; this.scrap(); await load.done(); if (me === this.token) { this.menuScene(); this.flow.lobby(); } return; }
      if (me !== this.token) return;
      this.enter({ session, net: session, view, def, req: { setup: l.setup, localSlots: session.localSlots, online: true } }); void load.done();
    } catch (e) {
      if (me !== this.token) { console.warn(e); return; }
      if (e instanceof NetError) { await load.done(); this.lobby.leave(); this.leave(() => this.flow.menu()); this.ui.toast(tr(netErrorText[e.code])); return; }
      console.error(e); await load.done(); this.lobby.leave(); this.ui.fail('crash', String((e as Error)?.stack ?? e)); }
    finally { this.loading--; }
  }
  private enter(r: Pick<Run, 'session' | 'net' | 'view' | 'def' | 'req'>): void {
    const { session, net, view, def } = r; const cam = this.engine; this.made = null; this.ghosts = [];
    const hud = this.ui.startHud({
      def, localSlots: session.localSlots, online: !!net, canSpeed: session.isHost,
      send: (slot, cmd) => session.send(slot, cmd), project: (x, y, z) => project(cam, x, y, z),
      onPreview: (i, p) => this.ghost(i, p), onPause: () => this.pause(), pick: (x, y) => pickGround(cam, def, x, y),
    });
    this.run = { ...r, hud, endT: 0, over: false, paused: null, photo: null, slow: 1 };
    this.engine.dof.aperture = 0.25; audio.setScene(def.id);
    const shot = view.ctx.art.beauty?.[0]; if (shot && !this.ui.calm) view.cam.startIntro(shot);
    this.ui.store.update((d) => { d.lastLevel = def.id; });
    net?.net.on((n) => { if (n) hud.toast(tr(n.t === 'joined' ? { en: '{n} joined', no: '{n} ble med' } : n.t === 'back' ? { en: '{n} is back', no: '{n} er tilbake' } : n.t === 'left' ? { en: '{n} left', no: '{n} gikk' } : { en: '{n} lost the connection', no: '{n} mistet forbindelsen' }, { n: n.name })); });
    if (this.away) this.wait();
  }
  /** Two may be choosing at once; closing one's hoop leaves the other's drawing on its plot. */
  private ghosts: (PlotPreview | null)[] = []; private ghost(i: number, p: PlotPreview | null): void { this.ghosts[i] = p; const [a = null, b = null] = this.ghosts.filter((x) => x); setPlotPreview(a); setPlotPreview(b, 1); }

  // ---------------------------------------------------------------- during a run
  private pause(): void {
    const r = this.run; if (!r || r.paused || r.over || r.photo) return; if (!r.net) r.session.paused = true; audio.ui('open');
    r.paused = this.ui.pause({
      state: r.session.state, localSlots: r.session.localSlots, online: !!r.net, isHost: r.session.isHost,
      onResume: () => { r.paused = null; r.session.paused = false; },
      onRestart: () => { r.paused = null; if (r.net) { this.lobby.endRun(); this.lobby.start(); } else void this.start(this.again(r.req)); },
      onQuit: () => { r.paused = null; if (r.net) { if (r.session.isHost) { this.lobby.endRun(); this.leave(() => this.flow.lobby()); } else { this.lobby.leave(); this.leave(() => this.flow.menu()); } } else if (this.unbanked(r)) this.finish(r); else this.leave(() => this.flow.cabinet()); },
      onPhoto: () => { r.paused = null; this.photo(); },
    });
  }
  private photoPage: ReturnType<UI['photo']> | null = null;
  private photo(): void {
    const r = this.run; if (!r) return; if (!r.net) r.session.paused = true; r.hud.setHidden(true);
    const rig = r.photo = new PhotoRig(this.engine, r.view, r.def);
    this.photoPage = this.ui.photo({
      day: this.engine.day, aperture: rig.aperture, focus: rig.focus, fov: rig.fov, onChange: (p) => rig.set(p),
      capture: () => new Promise((ok, no) => { this.engine.render(); this.engine.renderer.domElement.toBlob((b) => (b ? ok(b) : no(new Error('capture'))), 'image/png'); }),
      onExit: () => { this.photoPage = null; rig.end(); r.photo = null; r.session.paused = false; r.hud.setHidden(false); },
    });
  }
  /** The same again, with what has been won since. */
  private again(req: RunRequest): RunRequest { const setup: RunSetup = { ...req.setup, unlockedTowers: req.setup.mode === 'daily' ? undefined : unlockedTowers(this.ui.store.profile), seed: req.setup.mode === 'daily' ? req.setup.seed : (req.setup.seed * 48271 + 11) >>> 0 }; return { ...req, setup }; }
  private finish(r: Run): void {
    r.over = true; this.ui.stopHud(); const s = r.session.state; const go = (id: LevelId): void => { void this.start(this.again({ ...r.req, setup: { ...r.req.setup, levelId: id, mode: 'campaign', mutators: [] } })); };
    this.ui.result({
      state: s, def: r.def, localSlots: r.session.localSlots, online: !!r.net, isHost: r.session.isHost, date: r.req.date,
      onNext: r.net ? undefined : go, onRetry: () => { if (r.net) { this.lobby.endRun(); this.leave(() => this.flow.lobby()); } else void this.start(this.again(r.req)); },
      onCabinet: () => { if (r.net) { this.lobby.leave(); } this.leave(() => this.flow.cabinet()); },
      onEndless: r.net || s.phase !== 'victory' ? undefined : () => { void this.start(this.again({ ...r.req, setup: { ...r.req.setup, mode: 'endless', mutators: [] } })); },
      onLobby: r.net ? () => { if (r.session.isHost) this.lobby.endRun(); this.leave(() => this.flow.lobby()); } : undefined,
    });
  }
  /** An endless run counts however it ends, and so does one that was decided just before the player left. */
  private unbanked(r: Run): boolean { const s = r.session.state; return !r.over && (s.phase === 'victory' || s.phase === 'defeat' || (s.mode === 'endless' && s.wave > 0)); }
  private endRun(): void {
    const r = this.run; if (!r) return; this.run = null; if (this.unbanked(r)) this.ui.store.setProfile(applyRun(this.ui.store.profile, summarise(r.session.state, r.session.localSlots[0], r.req.date)).profile);
    r.photo?.end(); setPlotPreview(null); this.ui.stopHud(); r.view.dispose(); r.session.dispose();
  }
  private leave(then: () => void): void { this.token++; this.endRun(); this.menuScene(); then(); }

  private tap(x: number, y: number, kind: 'mouse' | 'touch'): void {
    const r = this.run; if (!r || r.paused || r.over) return; const hit = pickGround(this.engine, r.def, x, y); if (!hit) return;
    if (r.photo) { this.photoPage?.setFocus(r.photo.focusOn(hit.x, r.def.height(hit.x, hit.z) + 0.6, hit.z)); return; }
    const near = (a: { x: number; z: number }, m: number): boolean => Math.hypot(a.x - hit.x, a.z - hit.z) < m;
    const plot = r.def.plots.findIndex((p) => near(p, 2)); if (plot >= 0) { if (!r.hud.tapPlot(plot)) this.ui.input.moveTo(0, r.def.plots[plot]); return; }
    const mech = r.def.mechs.findIndex((m) => m.kind === 'interact' && near(m, 2.2)); if (mech >= 0) { if (!r.hud.tapMech(mech)) this.ui.input.moveTo(0, r.def.mechs[mech]); return; }
    if (this.ui.store.settings.clickMove && kind === 'mouse') this.ui.input.moveTo(0, hit);
  }

  // ---------------------------------------------------------------- frame
  tick(dt: number): void {
    this.ui.update(dt); this.ui.fps(this.engine.stats.fps); const r = this.run;
    if (!r) { if (!this.loading) { this.show.update(dt); this.auto.update(dt); } else this.engine.update(dt); audio.update(null, dt); return; }
    const { session, view, hud, def } = r, input = this.ui.input, rig = view.cam, c = input.takeCamera();
    if (r.photo) { const m = input.move(0, r.photo.yaw); r.photo.update(dt, c, m); }
    else if (!r.over) { const lim = 180; rig.yawOff = clamp(rig.yawOff + c.yaw, -lim, lim); rig.zoom = clamp(rig.zoom * c.zoom, 0.55, 1.45); }
    else { rig.yawOff += dt * 3.2; rig.zoom = damp(rig.zoom, 1.25, 0.6, dt); }
    const s = session.state;
    if (rig.inIntro && (c.yaw || c.zoom !== 1 || Math.hypot(input.move(0, 0).mx, input.move(0, 0).mz) > 0.2)) rig.skipIntro();
    session.localSlots.forEach((slot, i) => { const free = r.photo || r.over || r.paused; const h = s.heroes[slot]; const m = free || !h ? { mx: 0, mz: 0 } : input.move(i, rig.yaw, h); if (Math.hypot(m.mx, m.mz) > 0.2) rig.skipIntro(); session.setInput(slot, { mx: m.mx, mz: m.mz, pour: !free && !!h && hud.pour(i), focus: 0 }); });
    const ended = s.phase === 'victory' || s.phase === 'defeat'; r.slow = damp(r.slow, ended && r.endT < 1.4 ? 0.35 : 1, 6, dt);
    session.update(r.net ? dt : dt * r.slow); const ev: SimEvent[] = session.drainEvents();
    view.events(ev); for (const e of ev) if (!r.over) hud.event(e); audio.onEvents(ev, session.state, session.localSlots);
    view.update(session.state, session.alpha, dt);
    if (!r.over) hud.update(session.state, dt, r.net ? { ping: r.net.net.rtt, pings: r.net.net.players.map((p) => p.ping), reconnecting: r.net.net.phase === 'reconnecting' } : undefined);
    audio.setListener(this.engine.focus.x, this.engine.focus.z, rig.dist, rig.yaw); audio.update(r.paused || r.photo || (r.over && session.paused) ? null : session.state, dt);
    this.auto.update(dt);
    if (ended && !r.over && !r.paused && !r.photo) { r.endT += dt; if (r.endT > 2.4) this.finish(r); }
    if (r.over && r.recall && (r.endT += dt) > 8.4) { this.leave(() => this.flow.lobby()); return; }
    if (r.over && r.net?.net.error && !r.told) { r.told = true; this.ui.toast(tr(netErrorText[r.net.net.error])); }
    if (r.net && r.net.net.phase === 'ended' && r.net.net.error && !r.over) { const code = r.net.net.error as keyof typeof netErrorText; const text = tr(netErrorText[code] ?? netErrorText.unknown); this.leave(() => this.flow.menu()); this.ui.toast(text); }
  }
}
