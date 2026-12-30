/** UI proving ground, shared by the lab (`/?lab=ui&…`, over the real renderer) and the engine-free page (`/?page=ui&…`, plain DOM). Never part of a release build. */
import { PerspectiveCamera, Vector3 } from 'three';
import { setLang } from '@/core/i18n';
import { HERO_IDS, TOWER_IDS, ENEMY_IDS, type LevelId, type TowerId } from '@/sim/types';
import { ENEMIES } from '@/content';
import { RULES } from '@/content/rules';
import { towerCost } from '@/content/towers';
import { loadDef } from '@/levels';
import type { LevelDef } from '@/levels/types';
import { MenuFlow, UI } from '@/ui';
import { h } from '@/ui/dom';
import { UI_ICONS, heroIcon, icon, towerIcon } from '@/ui/icons';
import { pestArt } from '@/ui/pests-art';
import { THING_KEYS, thingIcon } from '@/ui/icons-things';
import { FakeLobby, fakeEnemy, fakeState, fakeTower } from '@/ui/fake';
import { levelInfo } from '@/ui/levels-info';
import { DrawerScreen } from '@/ui/screens/drawer';
import { BenchScreen } from '@/ui/screens/bench';
import { BadgesScreen } from '@/ui/screens/badges';
import { SettingsScreen } from '@/ui/screens/settings';
import { HowScreen } from '@/ui/screens/how';
import { CabinetScreen } from '@/ui/screens/cabinet';

const sheet = (screen: string): HTMLElement | null => {
  const cell = (html: string, name: string, s: number): HTMLElement => h('div', { style: `display:grid;justify-items:center;gap:4px;width:${s * 16 + 20}px;font-size:11px` }, h('div', { html, style: `font-size:${(s * 16) / 1.5}px` }), name);
  const page = (cls: string, ...k: HTMLElement[]): HTMLElement => h('div.' + cls, { style: 'position:absolute;inset:0;padding:16px;display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start' }, k);
  if (screen === 'icons') return page('felt', ...UI_ICONS.map((n) => cell(icon(n), n, 3.4)));
  if (screen === 'icons2') return page('felt', ...TOWER_IDS.flatMap((t) => [cell(towerIcon(t), t, 5), cell(towerIcon(t, 'a'), t + ':a', 5), cell(towerIcon(t, 'b'), t + ':b', 5)]), ...HERO_IDS.map((t) => cell(heroIcon(t), t, 6)), ...TOWER_IDS.map((t) => cell(towerIcon(t, '', 'sm'), t, 1.8)));
  if (screen === 'things') return page('felt', ...THING_KEYS.map((n) => cell(thingIcon(n), n, 4.4)));
  if (screen === 'pests') return page('paper', ...ENEMY_IDS.map((e) => cell(pestArt(e), e, 9.6)), h('div', { style: 'display:flex;gap:8px;background:#16302b;color:#efe6d0;padding:10px;border-radius:6px' }, ENEMY_IDS.map((e) => h('div', { html: pestArt(e, true), style: 'font-size:18px' }))));
  return null;
};

export type Project = (x: number, y: number, z: number) => { x: number; y: number; behind: boolean };
export interface UiDev { face: UI; show(p: URLSearchParams): void; update(dt: number): void }

/** `first`: page parameters that hold for all views (level, scene, still, fresh). */
export function uiDev(root: HTMLElement, stage: HTMLElement, first: URLSearchParams, def: LevelDef, project: Project, bare: boolean): UiDev {
  if (first.has('fresh')) localStorage.clear();
  const face = new UI(root, stage), { store, input } = face; let frames = 0; const still = first.has('still');
  let tick: (dt: number) => void = () => {}; let page: HTMLElement | null = null; const nop = (): void => {};

  function show(p: URLSearchParams): void {
    face.closeAll(); face.stopHud(); page?.remove(); page = null; tick = () => {}; input.solo(); input.slots[0]!.last = p.has('touch') ? 'touch' : p.has('pad') ? 'pad' : 'kbm'; root.classList.toggle('v-nav', p.has('nav'));
    setLang((p.get('lang') as 'en' | 'no') ?? 'en'); store.reset(); store.set('hints', p.has('hints')); if (bare) root.style.background = p.get('bg') === 'dark' ? 'radial-gradient(circle at 50% 60%, #26313b, #0b1016)' : 'linear-gradient(#bcd8e6, #e9e0c4 55%, #a9b77c)';
    const screen = p.get('screen') ?? 'hud', np = Number(p.get('players') ?? 1), couch = Number(p.get('couch') ?? 1); page = sheet(screen); if (page) { root.append(page); return; }
    if (['hud', 'radial', 'branch', 'draft', 'boss', 'touch', 'wave'].includes(screen)) hud(p, screen, np, couch); else menus(p, screen, np, couch);
  }
  function hud(p: URLSearchParams, screen: string, np: number, couch: number): void {
    const s = fakeState(def, Math.max(np, couch)); s.heroes[0].charms = ['waxstring', 'waxstring', 'brasstip', 'baton', 'thorncoat', 'papercrane', 'coldthread']; let after: (() => void) | null = null;
    if (couch > 1) { input.assign(0, { kind: 'kb', scheme: 'left' }); input.assign(1, { kind: 'kb', scheme: 'right' }); s.heroes[1].charms = ['sock', 'hardwood', 'echo']; }
    // just enough of the rules to try building by hand: choose, pour, stand
    const raise = (i: number): void => { const q = s.plots[i]; s.gold -= q.cost - q.poured; s.towers.push(fakeTower(def, i, q.want as TowerId)); Object.assign(q, { want: '', cost: 0, poured: 0 }); };
    const pour = (dt: number): void => { for (let i = 0; i < couch; i++) { const q = s.plots[s.heroes[i].nearPlot]; if (!q?.want || !view.pour(i)) continue; const n = Math.min(Math.max(RULES.pourMin, q.cost * RULES.pourShare) * dt, q.cost - q.poured, s.gold); q.poured += n; s.gold -= n; if (q.poured >= q.cost - 0.01) raise(s.heroes[i].nearPlot); } };
    const view = face.startHud({ def, localSlots: Array.from({ length: couch }, (_, i) => i), project, send: (_s, cmd) => { console.log('[v] cmd', JSON.stringify(cmd)); if ((cmd.t === 'select' || cmd.t === 'build') && !s.towers.some((t) => t.plot === cmd.plot)) { Object.assign(s.plots[cmd.plot], { want: cmd.tower, cost: towerCost(s, cmd.tower) }); if (cmd.t === 'build') raise(cmd.plot); } }, onPreview: nop, onPause: () => { face.pause({ state: s, localSlots: [0], online: false, isHost: true, onResume: nop, onRestart: nop, onQuit: nop, onPhoto: nop }); }, online: np > couch });
    const plot = Number(p.get('plot') ?? 5); if (p.has('gold')) s.gold = Number(p.get('gold'));
    if (p.has('want') && s.plots?.[plot]) Object.assign(s.plots[plot], { want: p.get('want'), cost: 90, poured: Number(p.get('poured') ?? 0) });
    if (screen === 'hud') { s.heroes[0].nearPlot = p.has('near') ? plot : -1; if (np > 1) s.ready[1] = true; }
    if (screen === 'wave' || screen === 'boss' || screen === 'touch') { s.phase = 'wave'; s.heroes[0].qCd = 6.2; s.heroes[0].dashCd = 0.9; s.heroes[0].rCharge = 1; if (np > 2) { s.heroes[2].state = 'down'; s.heroes[2].downT = 12; } after = () => { view.event({ e: 'wave', wave: 4, boss: null }); view.event({ e: 'spawn', id: 1, type: 'pillbug', x: 0, z: 0 }); }; }
    if (screen === 'boss') { s.wave = 12; s.lampHp = 24; s.enemies = [fakeEnemy(9, 'spider', 80, -40)]; s.bossId = 9; after = () => { view.event({ e: 'wave', wave: 12, boss: 'spider' }); view.event({ e: 'lamp', dmg: 2, x: 0, z: 0 }); }; }
    if (screen === 'radial' || screen === 'branch') { s.heroes[0].nearPlot = plot; if (couch > 1) s.heroes[1].nearPlot = Number(p.get('plot2') ?? 1); if (screen === 'branch') { s.towers = [fakeTower(def, plot, (p.get('tower') ?? 'thimble') as TowerId, Number(p.get('lvl') ?? 3) as 3)]; s.gold = 600; } after = () => { for (let i = 0; i < couch; i++) input.tap(i, 'interact'); }; }
    if (screen === 'draft') s.draft = { round: 1, options: s.heroes.map((_, i) => (i ? ['whetstone', 'ricochet', 'gilder'] : ['brasstip', 'baton', 'papercrane'])), picked: s.heroes.map((_, i) => (i === 2 ? 'gilder' : null)), t: 21, price: s.heroes.map(() => 20) };
    let n = 0; tick = (dt) => { if (n === 2) after?.(); n++; s.time += dt; pour(dt); view.update(s, dt, { ping: 42 }); };
  }
  function menus(p: URLSearchParams, screen: string, np: number, couch: number): void {
    if (p.has('progress')) store.update((d) => { d.name = 'Ada'; d.lastLevel = 'stave'; const r = (a: number, b: number, c: number, w = 0) => ({ stars: { calm: a, proper: b, infestation: c }, endlessWave: w, endlessScore: 0, best: 12400 }); d.profile.levels = { cove: r(3, 3, 1, 19), mill: r(3, 2, 0, 14), stave: r(0, 1, 0) }; d.profile.perks = ['yew1', 'varnish1', 'purse1']; d.profile.achievements = ['firstlight', 'untouched', 'shelf1']; (Object.keys(ENEMIES) as (keyof typeof ENEMIES)[]).slice(0, 11).forEach((e, i) => { d.profile.kills[e] = i % 3 === 2 ? 4 : 900; }); });
    const flow = new MenuFlow(face, { lobby: new FakeLobby(), startRun: (r) => console.log('[v] start', JSON.stringify(r)), ...(p.has('live') ? { portrait: nop } : {}) }); const st = fakeState(def, Math.max(np, couch)); st.wave = 12; st.stars = Number(p.get('stars') ?? 3); st.score = 18240; st.levelId = 'cove'; st.towers = [fakeTower(def, 0, 'watch', 4, 'a'), fakeTower(def, 1, 'watch', 4, 'a'), fakeTower(def, 3, 'globe', 2)]; st.stats.byType = { beetle: 80, silverfish: 60 };
    st.heroes.forEach((x, i) => { x.kills = 120 - i * 31; x.damage = 8420 - i * 1900; x.coins = 640 - i * 80; x.revives = i; x.charms = ['waxstring', 'waxstring', 'brasstip', 'baton', 'papercrane']; }); const local = Array.from({ length: couch }, (_, i) => i); tick = () => {};
    const end = (): Parameters<UI['result']>[0] => ({ state: st, def: { ...def, id: 'cove', name: levelInfo('cove').name }, localSlots: local, online: np > 1, isHost: !p.has('guest'), onNext: nop, onRetry: nop, onCabinet: nop, onEndless: nop, onPhoto: nop });
    switch (screen) {
      case 'menu': flow.menu(); break;
      case 'cabinet': flow.menu(); if (p.get('pick')) flow.levelId = p.get('pick') as LevelId; face.open(new CabinetScreen(flow)); break;
      case 'hero': flow.menu(); flow.pickHero(); break;
      case 'couch': flow.menu(); flow.couch(); if (p.has('join')) input.onJoin?.({ kind: 'kb', scheme: 'right' }); break;
      case 'lobby': flow.menu(); flow.lobby(p.get('code') ?? ''); if (p.has('room')) void flow.o.lobby!.create(flow.profile()); break;
      case 'workbench': face.open(new BenchScreen(face)); break; case 'drawer': face.open(new DrawerScreen(face)); break; case 'badges': face.open(new BadgesScreen(face)); break;
      case 'settings': face.open(new SettingsScreen(face, (p.get('tab') ?? 'picture') as 'picture')); break; case 'how': face.open(new HowScreen(face)); break;
      case 'pause': face.pause({ state: st, localSlots: local, online: np > 1, isHost: true, onResume: nop, onRestart: nop, onQuit: nop, onPhoto: nop }); break;
      case 'victory': st.phase = 'victory'; if (p.has('clean')) st.stats.lampDmg = 0; face.result(end()); break; case 'defeat': st.phase = 'defeat'; st.wave = 9; st.stars = 0; face.result(end()); break;
      case 'photo': face.photo({ day: 0.3, aperture: 0.5, focus: 0.4, fov: 28, def, onChange: nop, capture: async () => new Blob(), onExit: nop }); break;
      case 'loading': face.loading({ levelId: (p.get('pick') ?? 'aurora') as LevelId }).progress(0.46); break; case 'fail': face.fail('webgl'); break;
      default: console.warn('no screen', screen);
    }
  }
  return {
    face, show(p) { frames = 0; show(p); },
    // `still=1`: every finite animation jumps to its end, so a screenshot shows the resting state
    update(dt) { face.update(dt); tick(dt); if (still && ++frames > 4) for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless ones */ } } },
  };
}

/** `/?page=ui&screen=…`: the same screens without the renderer. No WebGL, no engine; `pic=1` puts a still photograph (served by tools/shot-ui.mjs) where the diorama would be. */
export async function openUiPage(): Promise<void> {
  const p = new URLSearchParams(location.search), root = document.getElementById('ui')!, stage = document.getElementById('stage')!;
  const def = await loadDef((p.get('level') ?? 'testbed') as LevelId), c = def.camera, cam = new PerspectiveCamera(c.fov, innerWidth / innerHeight, 0.1, 400), v = new Vector3(), k = Math.PI / 180;
  const aim = (): void => { cam.aspect = innerWidth / innerHeight; cam.position.set(Math.sin(c.yaw * k) * Math.cos(c.pitch * k) * c.dist, 1 + Math.sin(c.pitch * k) * c.dist, Math.cos(c.yaw * k) * Math.cos(c.pitch * k) * c.dist); cam.lookAt(0, 1, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; aim(); window.addEventListener('resize', aim);
  if (p.has('pic')) stage.style.background = 'url(/__still) center / cover';
  const dev = uiDev(root, stage, p, def, (x, y, z) => { v.set(x, y, z).project(cam); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, behind: v.z > 1 }; }, !p.has('pic')); await dev.face.ready; dev.show(p);
  (window as unknown as { __ui: unknown }).__ui = { face: dev.face, set: (q: string) => dev.show(new URLSearchParams(q)), async step(sec: number) { for (let i = 0; i < Math.round(sec * 30); i++) dev.update(1 / 30); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } };
  if (p.has('shot')) return; let last = performance.now(); const loop = (t: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; dev.update(dt); }; requestAnimationFrame(loop);
}
