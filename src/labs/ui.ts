/** UI proving ground: `/?lab=ui&screen=icons|hud|radial|draft|menu|…&lang=no`. */
import type { LabFactory } from './index';
import { setLang } from '@/core/i18n';
import { HERO_IDS, TOWER_IDS, ENEMY_IDS } from '@/sim/types';
import '@/ui/theme.css';
import { h } from '@/ui/dom';
import { installTextures } from '@/ui/textures';
import { UI_ICONS, heroIcon, icon, towerIcon } from '@/ui/icons';
import { pestArt } from '@/ui/pests-art';
import { THING_KEYS, thingIcon } from '@/ui/icons-things';
import '@/ui/hud.css';
import { fakeEnemy, fakeState, fakeTower } from '@/ui/fake';
import { Hud } from '@/ui/hud/hud';
import { Store } from '@/ui/store';
import { InputManager } from '@/core/input';
import { loadArt, loadDef } from '@/levels';
import { Rng } from '@/core/rng';
import { camFromParams } from './index';
import * as THREE from 'three';
import type { LevelId } from '@/sim/types';
import '@fontsource-variable/besley/wght.css';
import '@fontsource-variable/familjen-grotesk/wght.css';

const lab: LabFactory = async (engine, p) => {
  if (p.has('fresh')) localStorage.clear();
  const ui = document.getElementById('ui')!; ui.classList.add('v-ui'); setLang((p.get('lang') as 'en' | 'no') ?? 'en'); await installTextures();
  const screen = p.get('screen') ?? 'hud';
  if (screen === 'icons') {
    const cell = (html: string, name: string, s = 4): HTMLElement => h('div', { style: `display:grid;justify-items:center;gap:4px;width:${s * 16 + 24}px;font-size:11px` }, h('div', { html, style: `font-size:${s * 16 / 1.5}px` }), name);
    ui.append(h('div.felt', { style: 'position:absolute;inset:0;padding:16px;display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start' }, UI_ICONS.map((n) => cell(icon(n), n, 3.4))));
  } else if (screen === 'icons2') {
    const cell = (html: string, name: string, s = 5): HTMLElement => h('div', { style: `display:grid;justify-items:center;gap:4px;width:${s * 16 + 16}px;font-size:11px` }, h('div', { html, style: `font-size:${s * 16 / 1.5}px` }), name);
    ui.append(h('div.felt', { style: 'position:absolute;inset:0;padding:16px;display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start' }, TOWER_IDS.flatMap((t) => [cell(towerIcon(t), t), cell(towerIcon(t, 'a'), t + ':a'), cell(towerIcon(t, 'b'), t + ':b')]), HERO_IDS.map((t) => cell(heroIcon(t), t, 6)), TOWER_IDS.map((t) => cell(towerIcon(t, '', 'sm'), t, 1.8))));
  } else if (screen === 'things') {
    ui.append(h('div.felt', { style: 'position:absolute;inset:0;padding:16px;display:flex;flex-wrap:wrap;gap:14px;align-content:flex-start' }, THING_KEYS.map((n) => h('div', { style: 'display:grid;justify-items:center;gap:4px;width:92px;font-size:12px' }, h('div', { html: thingIcon(n), style: 'font-size:44px' }), n))));
  } else if (screen === 'pests') {
    ui.append(h('div.paper', { style: 'position:absolute;inset:0;padding:12px;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start' }, ENEMY_IDS.map((e) => h('div', { style: 'width:170px;text-align:center;font-size:12px' }, h('div', { html: pestArt(e), style: 'font-size:106px;display:grid;place-items:center' }), e)), h('div', { style: 'display:flex;gap:8px;background:#16302b;color:#efe6d0;padding:10px;border-radius:6px' }, ENEMY_IDS.map((e) => h('div', { html: pestArt(e, true), style: 'font-size:18px' })))));
  }
  const def = await loadDef((p.get('level') ?? 'testbed') as LevelId); const day = Number(p.get('day') ?? 0.3);
  if (p.has('scene')) { const art = await (await loadArt(def.id))({ def, rng: new Rng(def.id), engine, quality: engine.quality }); engine.scene.add(art.group); engine.setAtmosphere(art.atmosphere); const c = def.camera; camFromParams(engine, p, [c.yaw, c.pitch, c.dist, 0, 1, 0, c.fov]); }
  else { ui.style.background = p.get('bg') === 'dark' ? 'radial-gradient(circle at 50% 60%, #26313b, #0b1016)' : 'linear-gradient(#bcd8e6, #e9e0c4 55%, #a9b77c)'; const c = def.camera; camFromParams(engine, p, [c.yaw, c.pitch, c.dist, 0, 1, 0, c.fov]); engine.camera.updateMatrixWorld(); }
  const v = new THREE.Vector3(); const project = (x: number, y: number, z: number): { x: number; y: number; behind: boolean } => { v.set(x, y, z).project(engine.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, behind: v.z > 1 }; };
  const store = new Store(); const input = new InputManager(document.getElementById('stage')!); const touch = p.has('touch'); if (touch) input.slots[0]!.last = 'touch'; if (p.has('pad')) input.slots[0]!.last = 'pad';
  const np = Number(p.get('players') ?? 1), couch = Number(p.get('couch') ?? 1); let after: (() => void) | null = null;
  if (['hud', 'radial', 'branch', 'draft', 'boss', 'touch', 'wave'].includes(screen)) {
    const s = fakeState(def, Math.max(np, couch)); s.heroes[0].charms = ['waxstring', 'waxstring', 'brasstip', 'baton', 'thorncoat', 'papercrane', 'coldthread'];
    if (couch > 1) { input.assign(0, { kind: 'kb', scheme: 'left' }); input.assign(1, { kind: 'kb', scheme: 'right' }); s.heroes[1].charms = ['sock', 'hardwood', 'echo']; }
    const hud = new Hud({ input, store, def, localSlots: Array.from({ length: couch }, (_, i) => i), project, send: (_s, c) => { console.log('[v] cmd', JSON.stringify(c)); }, onPreview: () => {}, onPause: () => {}, online: np > couch }).mount(ui);
    if (!p.has('hints')) store.set('hints', false);
    const plot = Number(p.get('plot') ?? 5);
    if (screen === 'hud') { s.heroes[0].nearPlot = p.has('near') ? plot : -1; if (np > 1) s.ready[1] = true; }
    if (screen === 'wave' || screen === 'boss' || screen === 'touch') { s.phase = 'wave'; s.heroes[0].qCd = 6.2; s.heroes[0].dashCd = 0.9; s.heroes[0].rCharge = 1; if (np > 2) { s.heroes[2].state = 'down'; s.heroes[2].downT = 12; } after = () => { hud.event({ e: 'wave', wave: 4, boss: null }); hud.event({ e: 'spawn', id: 1, type: 'pillbug', x: 0, z: 0 }); }; }
    if (screen === 'boss') { s.wave = 12; s.lampHp = 24; s.enemies = [fakeEnemy(9, 'spider', 80, -40)]; s.bossId = 9; after = () => { hud.event({ e: 'wave', wave: 12, boss: 'spider' }); hud.event({ e: 'lamp', dmg: 2, x: 0, z: 0 }); }; }
    if (screen === 'radial') { s.heroes[0].nearPlot = plot; after = () => { input.tap(0, 'interact'); }; }
    if (screen === 'branch') { s.heroes[0].nearPlot = plot; s.towers = [fakeTower(def, plot, (p.get('tower') ?? 'thimble') as any, Number(p.get('lvl') ?? 3) as 3)]; s.gold = 600; after = () => { input.tap(0, 'interact'); }; }
    if (screen === 'draft') { s.draft = { round: 1, options: s.heroes.map((_, i) => (i ? ['whetstone', 'ricochet', 'gilder'] : ['brasstip', 'baton', 'papercrane'])), picked: s.heroes.map((_, i) => (i === 2 ? 'gilder' : null)), t: 21, price: s.heroes.map(() => 20) }; }
    let n = 0; return { update(dt) { if (n === 2) after?.(); n++; input.update(dt); s.time += dt; engine.setDay(day); hud.update(s, dt, { ping: 42 }); } };
  }
  return { update() { /* static */ } };
};
export default lab;
