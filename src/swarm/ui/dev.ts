/** `/?page=night&screen=…` (dev server only): the interface of the Night Horde alone, over a made-up night. No engine, no WebGL. Photographed by `node tools/shot-ui.mjs out --page night "screen=hud" …`. */
import { setLang } from '@/core/i18n';
import { UI } from '@/ui';
import { h } from '@/ui/dom';
import { PASSIVE_IDS, WEAPON_IDS, type WeaponId } from '../types';
import { boonIcon, buffIcon, dropIcon, eventIcon, installInks, metaIcon, moonArt, passiveIcon, placeArt, relicIcon, shrineIcon, sign, vowIcon, weaponIcon } from './icons';
import { META_ART, VOW_ART } from './icons/meta';
import { BUFF_ART, DROP_ART, EVENT_ART, SHRINE_ART, SIGN_ART, type Sign } from './icons/finds';
import { BOON_ART, RELIC_ART } from './icons/relics';
import { EVOLVED_ART, WEAPON_ART } from './icons/weapons';
import './icons/icons.css';
import { loadStage } from '../stages';
import { createSwarmHud, type SwarmHud } from './hud';
import { HANDS, madeProfile, madeReport, madeSetup, madeState } from './made';
import { MenuFlow } from '@/ui';
import { FakeLobby } from '@/ui/fake';
import { nightPages, openAlbum, openBox, openDesk, openErrands } from './index';
import { VowScreen } from './screens/vows';
import { FIGURES } from '../content/figures';
import { ABILITY_OF } from './abilities';
import { playTable, type DevTable } from './dev-play';

const cell = (html: string, name: string, px: number): HTMLElement => h('div', { style: `display:grid;justify-items:center;gap:3px;width:${px + 14}px;font-size:10px` }, h('div.sticker', { html, style: `font-size:${px / 1.5}px` }), name);
const sheet = (bg: string, ...k: HTMLElement[]): HTMLElement => h('div', { style: `position:absolute;inset:0;padding:12px;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;color:#fff;background:${bg}` }, k);
const INK = 'linear-gradient(135deg,#5a6fc4,#2b3b85)', keys = <T extends string>(o: Record<T, string>): T[] => Object.keys(o) as T[];
function icons(which: string, px: number): HTMLElement {
  const sm = px < 32 ? 'sm' : '';
  if (which === 'weapons') return sheet(INK, ...keys(WEAPON_ART).map((w) => cell(weaponIcon(w as WeaponId, false, sm), w, px)));
  if (which === 'evolved') return sheet(INK, ...keys(EVOLVED_ART).map((w) => cell(weaponIcon(w as WeaponId, true, sm), w, px)));
  if (which === 'passives') return sheet(INK, ...PASSIVE_IDS.map((w) => cell(passiveIcon(w, sm), w, px)));
  if (which === 'relics') return sheet(INK, ...keys(RELIC_ART).map((w) => cell(relicIcon(w, sm), w, px)));
  if (which === 'boons') return sheet(INK, ...keys(BOON_ART).map((w) => cell(boonIcon(w, sm), w, px)));
  if (which === 'finds') return sheet(INK, ...keys(DROP_ART).map((w) => cell(dropIcon(w, sm), w, px)), ...keys(BUFF_ART).map((w) => cell(buffIcon(w, sm), w, px)));
  if (which === 'places') return h('div', { style: 'position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;background:#0c1330' }, (['meadow', 'pines', 'fells', 'dunes', 'cinders', 'attic'] as const).map((x) => h('div', { html: placeArt(x), style: 'min-height:0;overflow:hidden;display:grid' })));
  if (which === 'meta') return sheet(INK, ...keys(META_ART).map((w) => cell(metaIcon(w, sm), w, px)), ...keys(VOW_ART).map((w) => cell(vowIcon(w, sm), w, px)), ...Array.from({ length: 10 }, (_, i) => cell(moonArt(i + 1), String(i + 1), px)));
  if (which === 'signs') return sheet(INK, ...keys(SHRINE_ART).map((w) => cell(shrineIcon(w, sm), w, px)), ...keys(EVENT_ART).map((w) => cell(eventIcon(w, sm), w, px)), ...(keys(SIGN_ART) as Sign[]).map((w) => cell(sign(w, sm), w, px)));
  return sheet(INK, ...WEAPON_IDS.flatMap((w) => [cell(weaponIcon(w, false, 'sm'), '', 28), cell(weaponIcon(w, true, 'sm'), '', 28)]), ...PASSIVE_IDS.map((w) => cell(passiveIcon(w, 'sm'), '', 28)), ...keys(RELIC_ART).map((w) => cell(relicIcon(w, 'sm'), '', 28)), ...keys(BOON_ART).map((w) => cell(boonIcon(w, 'sm'), '', 28)), ...keys(DROP_ART).map((w) => cell(dropIcon(w, 'sm'), '', 28)), ...keys(SHRINE_ART).map((w) => cell(shrineIcon(w, 'sm'), '', 28)), ...keys(EVENT_ART).map((w) => cell(eventIcon(w, 'sm'), '', 28)), ...(keys(SIGN_ART) as Sign[]).map((w) => cell(sign(w, 'sm'), '', 28)));
}

export async function openNightPage(): Promise<void> {
  const first = new URLSearchParams(location.search), root = document.getElementById('ui')!, stage = document.getElementById('stage')!, face = new UI(root, stage); installInks(); /* until the rules know who has which ability, this page does */ if (!first.has('plain')) for (const [id, a] of Object.entries(ABILITY_OF)) { const F = (FIGURES as Record<string, { ability?: string } | undefined>)[id]; if (F) F.ability ??= a; } await face.ready; const meadow = await loadStage('meadow'); if (first.has('pic')) stage.style.background = 'url(/__still) center / cover'; else stage.style.background = 'radial-gradient(80% 90% at 50% 46%, #7fae6a, #3f6f63 55%, #24406b)';
  let hud: SwarmHud | null = null, table: DevTable | null = null;
  let page: HTMLElement | null = null, tick: (dt: number) => void = () => {}, frames = 0; const still = first.has('still');
  const show = (p: URLSearchParams): void => {
    frames = 0; tick = () => {}; face.closeAll(); page?.remove(); page = null; hud?.dispose(); hud = null; table?.dispose(); table = null; face.input.menuMode = false; if (p.has('lang')) setLang(p.get('lang') === 'no' ? 'no' : 'en'); const s = p.get('screen') ?? 'icons';
    if (s === 'icons') { page = icons(p.get('which') ?? 'weapons', Number(p.get('px') ?? 96)); root.append(page); return; }
    /* the real thing without pictures: p= the save, stage, night, mode, desk = begin at the Camp, join=CODE */
    if (s === 'play') { const T = (table = playTable(face)); (window as unknown as { __play: unknown }).__play = T; tick = (dt) => T.tick(dt); face.input.menuMode = true; if (p.has('p')) face.store.update((d) => { d.swarm = madeProfile(p.get('p')!); }); if (p.has('hero')) face.store.update((d) => { d.hero = p.get('hero') as 'linnea'; }); if (p.has('join')) T.flow.lobby(p.get('join')!); else if (p.has('desk')) T.flow.nightDesk(); else if (p.has('room')) T.flow.together('swarm'); else T.flow.beginSwarm({ stage: (p.get('stage') ?? 'meadow') as 'meadow', night: Number(p.get('night') ?? 1), mode: (p.get('mode') ?? 'night') as 'night', vows: p.get('vows')?.split(',') ?? [], seed: Number(p.get('seed') ?? 7) }); return; }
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
    const full = p.get('p') ?? '1', st = madeState(p, meadow), nop = (w: string) => (): void => console.log('[v] ' + w); face.store.update((d) => { d.swarm = madeProfile(full); d.hero = (p.get('hero') ?? 'linnea') as 'linnea'; d.color = 0; d.name = 'Kari'; if (p.has('vows')) d.swarm.last.vows = p.get('vows')!.split(','); if (p.has('stage')) d.swarm.last.stage = p.get('stage') as 'meadow'; });
    const lobby = new FakeLobby(), net = st.heroes.length > 1, flow = new MenuFlow(face, { lobby, startRun: nop('run'), startNight: (r) => console.log('[v] night ' + JSON.stringify(r)), desk: openDesk }), base = { state: st, stage: meadow, slot: 0, online: net, isHost: !p.has('guest') }; if (p.has('nav')) root.classList.add('v-nav'); else root.classList.remove('v-nav'); face.input.menuMode = true;
    if (s === 'pause') { if (p.has('hurt')) st.stats.hurtBy = ['stag']; nightPages.pause(face, { ...base, onResume: nop('resume'), onRestart: nop('restart'), onQuit: nop('quit'), onInvite: async () => 'KLOKK', onLobby: nop('lobby'), lobby: null }); }
    if (s === 'report') { const setup = madeSetup(p); if (p.has('lost')) { st.phase = 'defeat'; st.time = 733; st.stats.hurtBy = ['stag']; } nightPages.report(face, { ...base, setup, report: madeReport(p, st), before: madeProfile('1'), profile: (() => { const q = madeProfile('1'), r = q.heroes[st.heroes[0].hero]; if (r) r.xp += 740; if (!p.has('lost')) { q.nights[meadow.id] = Math.max(setup.night, q.nights[meadow.id] ?? 0); if (setup.night === 10) q.nights.pines = 0; } return q; })(), onAgain: nop('again'), onNext: (a, n) => console.log(`[v] next ${a} ${n}`), onDesk: nop('desk'), onHome: nop('home'), onLobby: nop('lobby') }); }
    if (s === 'desk') openDesk(flow, { room: p.has('room') }); if (s === 'box') openBox(face); if (s === 'errands') openErrands(face); if (s === 'album') openAlbum(face); if (s === 'vows') face.open(new VowScreen(face, p.get('vows')?.split(',') ?? [], () => {}));
    if (p.has('click')) for (const k of p.get('click')!.split(',')) root.querySelector<HTMLElement>(`[data-k="${k}"]`)?.click(); if (p.has('focus')) root.querySelector<HTMLElement>(`[data-k="${p.get('focus')}"]`)?.focus();
  };
  const update = (dt: number): void => { face.update(dt); tick(dt); if (still && ++frames > 4) for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless ones */ } } };
  show(first); (window as unknown as { __ui: unknown }).__ui = { face, set: (q: string) => show(new URLSearchParams(q)), async step(sec: number) { for (let i = 0; i < Math.round(sec * 30); i++) update(1 / 30); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } };
  if (first.has('shot')) return; let last = performance.now(); const loop = (t: number): void => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; update(dt); }; requestAnimationFrame(loop);
}
