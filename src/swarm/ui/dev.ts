/** `/?page=night&screen=…` (dev server only): the interface of Night Swarm alone, over a made-up night. No engine, no WebGL. Photographed by `node tools/shot-ui.mjs out --page night "screen=hud" …`. */
import { setLang } from '@/core/i18n';
import { UI } from '@/ui';
import { h } from '@/ui/dom';
import { PASSIVE_IDS, WEAPON_IDS } from '../types';
import { boonIcon, buffIcon, dropIcon, eventIcon, installInks, passiveIcon, relicIcon, shrineIcon, sign, weaponIcon } from './icons';
import { BUFF_ART, DROP_ART, EVENT_ART, SHRINE_ART, SIGN_ART, type Sign } from './icons/finds';
import { BOON_ART, RELIC_ART } from './icons/relics';
import './icons/icons.css';
import { loadStage } from '../stages';
import { createSwarmHud, type SwarmHud } from './hud';
import { HANDS, madeState } from './made';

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
  const first = new URLSearchParams(location.search), root = document.getElementById('ui')!, stage = document.getElementById('stage')!, face = new UI(root, stage); installInks(); await face.ready; const meadow = await loadStage('meadow'); if (first.has('pic')) stage.style.background = 'url(/__still) center / cover'; else stage.style.background = 'radial-gradient(80% 90% at 50% 46%, #7fae6a, #3f6f63 55%, #24406b)';
  let hud: SwarmHud | null = null;
  let page: HTMLElement | null = null, tick: (dt: number) => void = () => {}, frames = 0; const still = first.has('still');
  const show = (p: URLSearchParams): void => {
    frames = 0; tick = () => {}; face.closeAll(); page?.remove(); page = null; hud?.dispose(); hud = null; face.input.menuMode = false; if (p.has('lang')) setLang(p.get('lang') === 'no' ? 'no' : 'en'); const s = p.get('screen') ?? 'icons';
    if (s === 'icons') { page = icons(p.get('which') ?? 'weapons', Number(p.get('px') ?? 96)); root.append(page); return; }
    if (['hud', 'cards', 'chest', 'stall'].includes(s)) {
      const st = madeState(p, meadow), n = st.heroes.length, me = st.heroes[0], W = (): number => innerWidth, H = (): number => innerHeight, k = (): number => Math.max(W() / 46, H() / 28); (face.input as unknown as { slots: { last: string }[] }).slots[0].last = p.get('dev') ?? 'kbm';
      if (s === 'cards') { const why = (p.get('why') ?? 'level') as 'level', hand = HANDS[p.get('hand') ?? why]; st.phase = 'draft'; st.draft = { seq: 1, why, options: st.heroes.map((_, i) => (i ? HANDS.level : hand)), picked: st.heroes.map((_, i) => (i === 2 ? 1 : null)), t: n > 1 ? 9 : -1, more: Number(p.get('more') ?? 0) }; }
      if (s === 'chest') { const k2 = Number(p.get('n') ?? 3); st.phase = 'chest'; st.chest = { seq: 1, by: p.has('other') ? 1 : 0, x: 0, z: 0, prizes: HANDS[`chest${k2}`], gold: k2 * 42, t: 0, dur: 2.5 }; } if (s === 'stall') st.shop = { seq: 1, by: 0, offers: HANDS.stall.map((x, i) => (p.has('sold') && i === 1 ? { ...x, price: -1 } : x)), t: 60 };
      if (p.has('dawn')) { st.time = 900; st.phase = 'victory'; } if (p.has('lost')) st.phase = 'defeat';
      hud = createSwarmHud({ ui: face, root, state: st, stage: meadow, slot: 0, input: face.input, net: n > 1, menu: (w) => console.log('[v] menu ' + w), send: (c) => { console.log('[v] ' + JSON.stringify(c)); if ('seq' in c && c.t === 'pick' && st.draft) st.draft.picked[0] = c.i; if (c.t === 'reroll' && st.draft) { st.draft.seq++; st.draft.options[0] = HANDS.rest; me.rerolls--; } if (c.t === 'close') { st.chest = st.shop = null; st.phase = 'play'; } }, project: (x, y, z) => { const px = W() / 2 + (x - me.x) * k(), py = H() * 0.54 + (z - me.z) * k() * 0.83 - y * k() * 0.56; return { x: px, y: py, on: px > 0 && px < W() && py > 0 && py < H() }; } });
      tick = (dt) => { if (st.phase === 'play' && !p.has('halt')) st.time += dt; hud?.update(st, dt, n > 1 ? { ping: p.has('slow') ? 240 : 40, reconnecting: false, note: '' } : undefined); }; tick(0.001);
      const say = p.get('say'); if (say === 'boss') hud.event({ e: 'boss', id: 901, type: 'spider', x: 0, z: 0 } as never); if (say === 'evolve') hud.event({ e: 'evolve', by: 0, weapon: 'musicbox', x: 0, z: 0 } as never); if (say === 'chance') hud.event({ e: 'up', by: 0, who: -1 } as never); if (say && say in EVENT_ART) hud.event({ e: 'event', id: say, x: 0, z: 0, dur: 20 } as never); if (say === 'dawn' || say === 'elite') hud.event({ e: 'warn', what: say, type: 'stag' } as never);
      if (p.has('slips')) { hud.event({ e: 'pickup', by: 0, kind: 'sugar', value: 1 } as never); hud.event({ e: 'evolve', by: 1, weapon: 'marbles' } as never); hud.event({ e: 'down', by: 1 } as never); } return;
    }
  };
  const update = (dt: number): void => { face.update(dt); tick(dt); if (still && ++frames > 4) for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless ones */ } } };
  show(first); (window as unknown as { __ui: unknown }).__ui = { face, set: (q: string) => show(new URLSearchParams(q)), async step(sec: number) { for (let i = 0; i < Math.round(sec * 30); i++) update(1 / 30); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } };
  if (first.has('shot')) return; let last = performance.now(); const loop = (t: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; update(dt); }; requestAnimationFrame(loop);
}
