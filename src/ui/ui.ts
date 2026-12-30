/** The front of house: owns fonts, materials, the save, input, the stack of screens and the HUD. One per page. */
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/kaisei-tokumin/latin-400.css';
import '@fontsource/kaisei-tokumin/latin-800.css';
import './style/fonts.css';
import './style/base.css';
import './style/brand.css';
import './style/hud.css';
import './style/screens.css';
import { InputManager } from '@/core/input';
import { getLang, onLang } from '@/core/i18n';
import { PLAYER_COLORS } from '@/core/palette';
import type { LevelId } from '@/sim/types';
import type { StageId } from '@/swarm/types';
import type { LevelDef } from '@/levels/types';
import { h, setClass } from './dom';
import { installPatterns } from './patterns';
import { FocusNav } from './nav';
import { rootSize } from './scale';
import { Store } from './store';
import { uiBus, type UiSound } from './widgets';
import { Hud, type HudOptions } from './hud/hud';
import { Screen } from './screens/screen';
import { LoadingScreen } from './screens/loading';
import { FailScreen, type FailKind } from './screens/fail';
import { PauseScreen, type PauseOptions } from './screens/pause';
import { ResultScreen, type ResultOptions } from './screens/result';
import { PhotoScreen, type PhotoOptions } from './screens/photo';

export class UI {
  readonly store = new Store(); readonly input: InputManager; readonly nav: FocusNav; readonly ready: Promise<void>;
  hud: Hud | null = null;
  /** reduced motion is in force */ calm = false;
  private stack: Screen[] = []; private layer: HTMLElement; private onS: (id: UiSound) => void = () => {}; private mq = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(readonly root: HTMLElement, stage: HTMLElement) {
    root.classList.add('v-ui'); PLAYER_COLORS.forEach((c, i) => document.documentElement.style.setProperty(`--p${i}`, c)); this.input = new InputManager(stage); this.nav = new FocusNav(root);
    this.layer = document.createElement('div'); this.layer.className = 'screens'; root.append(this.layer);
    const apply = (): void => this.apply(); this.store.onChange(apply); this.mq.addEventListener('change', apply); addEventListener('resize', apply); apply();
    document.documentElement.lang = getLang() === 'no' ? 'nb' : 'en'; onLang(() => { document.documentElement.lang = getLang() === 'no' ? 'nb' : 'en'; });
    installPatterns(); this.ready = Promise.all(['400 16px "Dela Gothic One"', '400 16px "Kaisei Tokumin"', '560 16px "M PLUS 1 Variable"'].map(async (f) => { try { await document.fonts.load(f); } catch { /* falls back */ } })).then(() => undefined);
    root.addEventListener('click', (e) => { const b = (e.target as Element).closest?.('[data-snd]') as HTMLElement | null; if (b && !(b as HTMLButtonElement).disabled) uiBus.sound(b.dataset.snd as UiSound); });
    let over: Element | null = null; root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = (e.target as Element).closest?.('.btn,.lead,.niche,.menuitem,.tool,.cell,.charm'); if (b && b !== over) uiBus.sound('hover'); over = b; });
    this.input.onNav = (n) => { const slotPad = this.input.device(0) === 'pad'; this.nav.fromPad = slotPad; if (n === 'confirm') this.nav.confirm(); else if (n === 'back') this.back(); else if (n === 'tabNext') this.nav.tab(1); else if (n === 'tabPrev') this.nav.tab(-1); else if (n === 'pause') { if (this.stack.some((s) => s instanceof PauseScreen)) this.back(); } else this.nav.move(n); };
    this.input.onNavUp = () => this.nav.release();
  }
  set onSound(f: (id: UiSound) => void) { this.onS = f; uiBus.sound = (id) => this.onS(id); }
  /** once per frame, before the game reads input */
  private cueT = 0;
  update(dt: number): void {
    this.input.update(dt); const top = this.stack[this.stack.length - 1]; if (!top) return; top.tick(dt);
    if ((this.cueT -= dt) > 0) return; this.cueT = 0.2;   // a few times a second: does a list have more below? then it fades out at the bottom
    for (const e of top.root.querySelectorAll('.cue')) setClass(e, 'more', e.scrollHeight - e.scrollTop - e.clientHeight > 6);
  }

  /** larger letters need the layout of a smaller screen: the px limits in our style sheets grow with the text */
  private brk = 0; private limits = new WeakMap<CSSMediaRule, string>();
  private breaks(k: number): void {
    if (k === this.brk) return; this.brk = k;
    for (const sh of document.styleSheets) { let rules: CSSRuleList; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) { if (!(r instanceof CSSMediaRule)) continue; let m = this.limits.get(r); if (m === undefined) this.limits.set(r, m = r.media.mediaText); if (/\dpx/.test(m)) r.media.mediaText = m.replace(/([\d.]+)px/g, (_, n: string) => `${(Number(n) * k).toFixed(1)}px`); } }
  }

  private lastBinds: unknown = null;
  private apply(): void {
    const s = this.store.settings, w = innerWidth, hgt = innerHeight; this.calm = s.calm === 'on' || (s.calm === 'auto' && this.mq.matches); const de = document.documentElement; de.classList.toggle('v-calm', this.calm);
    const { rem, base } = rootSize(w, hgt, s.uiScale); de.style.fontSize = `${rem.toFixed(2)}px`; this.breaks(Math.max(1, rem / base));
    this.input.invertCam = s.invertCam; this.input.vibrate = s.rumble; if (s.binds !== this.lastBinds) { this.lastBinds = s.binds; this.input.loadBinds(s.binds); }
  }

  // ---- screens ---------------------------------------------------------------------------------------------------
  get top(): Screen | null { return this.stack[this.stack.length - 1] ?? null; }
  open<T extends Screen>(s: T, o: { replace?: boolean } = {}): T {
    const prev = this.top; if (prev) prev.root.hidden = true; if (o.replace && prev) this.drop(prev);
    this.stack.push(s); s.mount(this.layer); this.cover(); this.input.menuMode = !s.passive; this.input.releaseAll(); s.scopeOff = this.nav.push(s.root); if (!s.passive) requestAnimationFrame(() => { if (this.top === s && !s.root.contains(document.activeElement)) { this.nav.focusFirst(); } }); return s;
  }
  private drop(s: Screen): void { const i = this.stack.indexOf(s); if (i >= 0) this.stack.splice(i, 1); s.scopeOff?.(); s.dispose(); }
  close(s: Screen | null = this.top): void {
    if (!s) return; const was = this.top === s; this.drop(s); const t = this.top; if (was && t) { t.root.hidden = false; t.onReturn(); requestAnimationFrame(() => t.refocus()); }
    this.cover(); this.input.menuMode = !!t && !t.passive; this.input.releaseAll();
  }
  /** the HUD's slips, hints and announcements wait while a page is up */
  private cover(): void { const on = this.stack.length > 0; this.root.classList.toggle('v-covered', on); if (this.hud) this.hud.covered = on; if (this.bed) this.bed.covered = on; this.input.freeCam = this.top instanceof PhotoScreen; }
  /** the other game's HUD lies under the screens: news go to it, and it knows when a page covers it */
  lay(bed: { covered: boolean; toast(text: string): void } | null): void { this.bed = bed; if (bed) this.root.append(this.layer); this.cover(); } private bed: { covered: boolean; toast(text: string): void } | null = null;
  closeAll(): void { while (this.stack.length) this.drop(this.top!); this.cover(); this.input.menuMode = false; this.input.releaseAll(); }
  back(): void { const t = this.top; if (t && !t.onBack()) this.nav.back(); }

  // ---- app-facing shortcuts ----------------------------------------------------------------------------------------
  private lastDef: LevelDef | null = null;
  startHud(o: Omit<HudOptions, 'input' | 'store'>): Hud { this.stopHud(); this.lastDef = o.def; this.hud = new Hud({ input: this.input, store: this.store, ...o }); this.hud.mount(this.root); this.root.append(this.layer); this.cover(); return this.hud; }
  stopHud(): void { this.hud?.dispose(); this.hud = null; }
  loading(o: { levelId?: LevelId; def?: LevelDef; stage?: StageId } = {}): LoadingScreen { return this.open(new LoadingScreen(this, o)); }
  pause(o: PauseOptions): PauseScreen { return this.open(new PauseScreen(this, o)); }
  result(o: ResultOptions): ResultScreen { return this.open(new ResultScreen(this, o)); }
  /** `def` (for the museum label on the picture) defaults to the diorama of the last HUD */
  photo(o: PhotoOptions): PhotoScreen { return this.open(new PhotoScreen(this, { def: this.lastDef ?? undefined, ...o })); }
  fail(kind: FailKind, detail?: string): void { this.closeAll(); this.open(new FailScreen(this, kind, detail)); }
  /** a slip of paper at the top, for news outside a run */
  toast(text: string, ms = 5200): void { const bed = this.hud ?? this.bed; if (bed && !bed.covered) { bed.toast(text); return; } this.slip?.remove(); const e = (this.slip = h('div.uislip.paper', { role: 'status' }, text)); this.root.append(e); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 400); }, ms); }
  private slip: HTMLElement | null = null; private meter: HTMLElement | null = null; private meterT = 0;
  /** frames per second in the corner, for those who asked for it */
  fps(n: number): void { const on = this.store.settings.showFps, now = performance.now(); if (!on) { this.meter?.remove(); this.meter = null; return; } if (now < this.meterT) return; this.meterT = now + 400; if (!this.meter) this.root.append((this.meter = h('div.fps.num', { 'aria-hidden': 'true' }))); this.meter.textContent = String(Math.round(n)); }
  webglOk(): boolean { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }
}
