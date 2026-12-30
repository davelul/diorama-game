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
import '@fontsource-variable/besley/wght.css';
import '@fontsource-variable/familjen-grotesk/wght.css';

const lab: LabFactory = async (engine, p) => {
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
  void engine;
  return { update() { /* static */ } };
};
export default lab;
