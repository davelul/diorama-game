/** `/?page=night&screen=…` (dev server only): the interface of Night Swarm alone, over a made-up night. No engine, no WebGL. Photographed by `node tools/shot-ui.mjs out --page night "screen=hud" …`. */
import { setLang } from '@/core/i18n';
import { UI } from '@/ui';
import { h } from '@/ui/dom';
import { PASSIVE_IDS, WEAPON_IDS } from '../types';
import { boonIcon, buffIcon, dropIcon, eventIcon, installInks, passiveIcon, relicIcon, shrineIcon, sign, weaponIcon } from './icons';
import { BUFF_ART, DROP_ART, EVENT_ART, SHRINE_ART, SIGN_ART, type Sign } from './icons/finds';
import { BOON_ART, RELIC_ART } from './icons/relics';
import './icons/icons.css';

const cell = (html: string, name: string, px: number): HTMLElement => h('div', { style: `display:grid;justify-items:center;gap:3px;width:${px + 14}px;font-size:10px` }, h('div.sticker', { html, style: `font-size:${px / 1.5}px` }), name);
const sheet = (bg: string, ...k: HTMLElement[]): HTMLElement => h('div', { style: `position:absolute;inset:0;padding:12px;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;color:#fff;background:${bg}` }, k);
const INK = 'linear-gradient(135deg,#5a6fc4,#2b3b85)', keys = <T extends string>(o: Record<T, string>): T[] => Object.keys(o) as T[];
function icons(which: string, px: number): HTMLElement {
  const sm = px < 32 ? 'sm' : '';
  if (which === 'weapons') return sheet(INK, ...WEAPON_IDS.map((w) => cell(weaponIcon(w, false, sm), w, px)));
  if (which === 'evolved') return sheet(INK, ...WEAPON_IDS.map((w) => cell(weaponIcon(w, true, sm), w, px)));
  if (which === 'passives') return sheet(INK, ...PASSIVE_IDS.map((w) => cell(passiveIcon(w, sm), w, px)));
  if (which === 'relics') return sheet(INK, ...keys(RELIC_ART).map((w) => cell(relicIcon(w, sm), w, px)));
  if (which === 'boons') return sheet(INK, ...keys(BOON_ART).map((w) => cell(boonIcon(w, sm), w, px)));
  if (which === 'finds') return sheet(INK, ...keys(DROP_ART).map((w) => cell(dropIcon(w, sm), w, px)), ...keys(BUFF_ART).map((w) => cell(buffIcon(w, sm), w, px)));
  if (which === 'signs') return sheet(INK, ...keys(SHRINE_ART).map((w) => cell(shrineIcon(w, sm), w, px)), ...keys(EVENT_ART).map((w) => cell(eventIcon(w, sm), w, px)), ...(keys(SIGN_ART) as Sign[]).map((w) => cell(sign(w, sm), w, px)));
  return sheet(INK, ...WEAPON_IDS.flatMap((w) => [cell(weaponIcon(w, false, 'sm'), '', 28), cell(weaponIcon(w, true, 'sm'), '', 28)]), ...PASSIVE_IDS.map((w) => cell(passiveIcon(w, 'sm'), '', 28)), ...keys(RELIC_ART).map((w) => cell(relicIcon(w, 'sm'), '', 28)), ...keys(BOON_ART).map((w) => cell(boonIcon(w, 'sm'), '', 28)), ...keys(DROP_ART).map((w) => cell(dropIcon(w, 'sm'), '', 28)), ...keys(SHRINE_ART).map((w) => cell(shrineIcon(w, 'sm'), '', 28)), ...keys(EVENT_ART).map((w) => cell(eventIcon(w, 'sm'), '', 28)), ...(keys(SIGN_ART) as Sign[]).map((w) => cell(sign(w, 'sm'), '', 28)));
}

export async function openNightPage(): Promise<void> {
  const first = new URLSearchParams(location.search), root = document.getElementById('ui')!, stage = document.getElementById('stage')!, face = new UI(root, stage); installInks(); await face.ready;
  let page: HTMLElement | null = null, tick: (dt: number) => void = () => {}, frames = 0; const still = first.has('still');
  const show = (p: URLSearchParams): void => {
    frames = 0; tick = () => {}; face.closeAll(); page?.remove(); page = null; if (p.has('lang')) setLang(p.get('lang') === 'no' ? 'no' : 'en'); const s = p.get('screen') ?? 'icons';
    if (s === 'icons') { page = icons(p.get('which') ?? 'weapons', Number(p.get('px') ?? 96)); root.append(page); return; }
  };
  const update = (dt: number): void => { face.update(dt); tick(dt); if (still && ++frames > 4) for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless ones */ } } };
  show(first); (window as unknown as { __ui: unknown }).__ui = { face, set: (q: string) => show(new URLSearchParams(q)), async step(sec: number) { for (let i = 0; i < Math.round(sec * 30); i++) update(1 / 30); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } };
  if (first.has('shot')) return; let last = performance.now(); const loop = (t: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; update(dt); }; requestAnimationFrame(loop);
}
