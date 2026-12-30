import { getLang, setLang, type L } from '@/core/i18n';
import { DEFAULT_BINDS, keyName, type Action, type Scheme } from '@/core/input';
import { h, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { button, holdButton, seg, slider, toggle, uiBus } from '../widgets';
import { Screen, headRow } from './screen';
import type { Settings } from '../store';
import type { UI } from '../ui';

type Tab = 'picture' | 'sound' | 'play' | 'controls' | 'save';
const TABS: [Tab, UiIcon][] = [['picture', 'eye'], ['sound', 'sound'], ['play', 'flag'], ['controls', 'pad'], ['save', 'book']];
const KEYS: Action[] = ['up', 'down', 'left', 'right', 'interact', 'dash', 'q', 'r', 'ready', 'sell', 'ping', 'speed', 'camLeft', 'camRight'];
const NAMES: Partial<Record<Action, L>> = { ready: S.actions.ready, camLeft: S.actions.camLeft, camRight: S.actions.camRight };

/** The fuse box: one enamel panel with switches and rails. */
export class SettingsScreen extends Screen {
  private tab: Tab = 'picture'; private scheme: Scheme | 'pad' | 'touch' = 'solo'; private stopCap: (() => void) | null = null; private note = '';
  constructor(ui: UI, tab?: Tab) { super(ui, 'settings'); if (tab) this.tab = tab; if (ui.input.device(0) === 'pad') this.scheme = 'pad'; else if (ui.input.device(0) === 'touch') this.scheme = 'touch'; }
  private set<K extends keyof Settings>(k: K, v: Settings[K]): void { this.ui.store.set(k, v); }
  private row(label: string, sub: string | null, ctl: HTMLElement, cls = ''): HTMLElement { return h('div.srow', { class: cls }, h('div.sl', null, h('span', null, label), sub ? h('small', null, sub) : null), h('div.sc', null, ctl)); }
  protected build(): void {
    this.stopCap?.(); this.stopCap = null; const s = this.ui.store.settings, T = S.settings;
    const sw = (k: 'damageNumbers' | 'rumble' | 'clickMove' | 'invertCam' | 'hints' | 'showFps', l: L, sub: L | null = null): HTMLElement => this.row(t(l), sub && t(sub), toggle({ label: t(l), value: s[k], on: (v) => this.set(k, v) }));
    const vol = (k: 'master' | 'music' | 'sfx' | 'ambience', l: L): HTMLElement => this.row(t(l), null, slider({ label: t(l), value: s[k], on: (v) => this.set(k, v) }), 'wide');
    let body: (HTMLElement | null)[] = [];
    if (this.tab === 'picture') body = [
      this.row(t(T.quality), t(T.qualitySub), seg({ label: t(T.quality), value: s.quality, options: (['auto', 'low', 'medium', 'high', 'ultra'] as const).map((v) => ({ v, text: t(T.q[v]) })), on: (v) => this.set('quality', v) }), 'wide'),
      this.row(t(T.uiScale), null, slider({ label: t(T.uiScale), value: s.uiScale, min: 0.85, max: 1.3, step: 0.05, fmt: (v) => `${Math.round(v * 100)} %`, on: (v) => this.lazyScale(v) }), 'wide'),
      this.row(t(T.calm), t(T.calmSub), seg({ label: t(T.calm), value: s.calm, options: [{ v: 'auto', text: t(S.common.auto) }, { v: 'on', text: t(S.common.on) }, { v: 'off', text: t(S.common.off) }], on: (v) => this.set('calm', v as Settings['calm']) })),
      this.row(t(T.shake), null, slider({ label: t(T.shake), value: s.shake, on: (v) => this.set('shake', v) }), 'wide'), sw('showFps', T.fps)];
    if (this.tab === 'sound') body = [vol('master', T.master), vol('music', T.music), vol('sfx', T.sfx), vol('ambience', T.ambience)];
    if (this.tab === 'play') body = [
      this.row(t(T.lang), null, seg({ label: t(T.lang), value: getLang(), options: [{ v: 'no', text: 'Norsk' }, { v: 'en', text: 'English' }], on: (v) => setLang(v as 'en' | 'no') })),
      this.row(t(T.pour), t(T.pourSub), seg({ label: t(T.pour), value: s.pour, options: [{ v: 'hold', text: t(T.pourHold) }, { v: 'tap', text: t(T.pourTap) }], on: (v) => this.set('pour', v as Settings['pour']) })),
      sw('damageNumbers', T.dmg), sw('clickMove', T.clickMove), sw('hints', T.hints, T.hintsSub),
      this.row(t(T.hintsAgain), null, button(t(T.hintsAgain), { size: 'small', on: () => { this.ui.store.forget('hint:'); this.ui.store.set('hints', true); this.rebuild(); } }))];
    if (this.tab === 'controls') body = this.controls();
    if (this.tab === 'save') body = this.records();
    const tabs = h('nav.tabs', { role: 'tablist' }, TABS.map(([id, ic]) => h('button.menuitem', { role: 'tab', 'aria-selected': String(id === this.tab), 'data-k': 'tab' + id, 'data-auto': id === this.tab, 'data-snd': 'switch', on: { click: () => { this.tab = id; this.note = ''; this.rebuild(); } } }, h('span', { html: icon(ic) }), h('span', null, t(T.tabs[id])))));
    this.root.append(headRow(t(T.title), () => this.close()), h('div.plate.fusebox', null, h('i.scr'), h('i.scr'), h('i.scr'), h('i.scr'), tabs, h('div.scroll.sbody.cue', { role: 'tabpanel', class: 't-' + this.tab }, body)));
  }
  /** Rescaling while dragging would pull the slider from under the pointer, so it waits for the hand to rest. */
  private scaleT = 0; private lazyScale(v: number): void { clearTimeout(this.scaleT); this.scaleT = window.setTimeout(() => this.set('uiScale', v), 350); }

  private controls(): HTMLElement[] {
    const T = S.settings, A = S.actions, inp = this.ui.input; const pick = seg({ label: t(T.tabs.controls), value: this.scheme, options: (['solo', 'left', 'right', 'pad', 'touch'] as const).map((v) => ({ v, text: t(T.scheme[v]) })), on: (v) => { this.scheme = v as SettingsScreen['scheme']; this.rebuild(); }, wide: true });
    const line = (what: string, how: string): HTMLElement => h('div.kline', null, h('span', null, what), h('span.kv', null, how)); const cap = (x: string): HTMLElement => h('kbd.key', null, x);
    if (this.scheme === 'pad') return [pick, h('div.klist', null, line(t(A.move), t(A.stickL)), line(t(A.cam), t(A.stickR)), ...([['interact', 'A'], ['dash', 'B'], ['q', 'X'], ['r', 'Y'], ['prev', 'LB'], ['next', 'RB'], ['ping', 'LT'], ['ready', '↑'], ['speed', '↓'], ['sell', '←'], ['pause', 'Start']] as const).map(([a, k]) => h('div.kline', null, h('span', null, t(A[a])), h('span.kv', { html: `<span class="key pad ${k.length > 1 ? 'wide' : ''}">${k}</span>` })))), sweeten(this.row(t(T.rumble), null, toggle({ label: t(T.rumble), value: this.ui.store.settings.rumble, on: (v) => this.set('rumble', v) })))];
    if (this.scheme === 'touch') return [pick, h('div.klist', null, line(t(A.move), t(A.touchMove)), line(t(A.cam), t(A.touchCam)))];
    const sc = this.scheme as Scheme, b = inp.binds[sc];
    return [pick, h('div.klist', null, KEYS.filter((a) => DEFAULT_BINDS[sc][a].length).map((a) => {
      const btn = h('button.bind', { 'data-k': 'b' + a, 'data-snd': 'press', 'aria-label': `${t(NAMES[a] ?? (A as Record<string, L>)[a])}: ${b[a].map(keyName).join(', ')}`, on: { click: () => { this.stopCap?.(); btn.classList.add('wait'); btn.replaceChildren(h('em', null, t(T.rebind))); this.stopCap = inp.captureKey((code) => { this.stopCap = null; if (code) { inp.setBind(sc, a, code); this.ui.store.set('binds', structuredClone(inp.binds)); uiBus.sound('stamp'); } this.rebuild(); }); } } }, b[a].slice(0, 2).map((k) => cap(keyName(k))));
      return h('div.kline', null, h('span', null, t(NAMES[a] ?? (A as Record<string, L>)[a])), btn);
    }), sc === 'solo' ? [line(t(A.zoom), t(A.wheel))] : null),
      h('div.srow', null, h('div.sl', null, h('small', null, t(T.rebindSub))), h('div.sc', null, button(t(T.resetBinds), { size: 'small', on: () => { inp.resetBinds(); this.ui.store.set('binds', {}); this.rebuild(); } }))),
      this.row(t(T.invert), null, toggle({ label: t(T.invert), value: this.ui.store.settings.invertCam, on: (v) => this.set('invertCam', v) }))];
  }
  private records(): (HTMLElement | null)[] {
    const T = S.settings, st = this.ui.store; const box = h<HTMLTextAreaElement>('textarea.field', { rows: 3, placeholder: t(T.importPh), 'aria-label': t(T.import), spellcheck: 'false' }); const msg = h('p.snote', { role: 'status' }, this.note);
    const copy = button(t(T.export), { size: 'small', icon: 'copy', on: () => { const x = st.export(); const ok = (): void => { copy.lastElementChild!.textContent = t(S.common.copied); }; navigator.clipboard?.writeText(x).then(ok, () => { box.value = x; box.select(); }) ?? ((): void => { box.value = x; box.select(); })(); } });
    return [st.persistent ? null : h('p.snote.bad', null, t(T.noStore)), this.row(t(T.export), t(T.exportSub), copy),
      h('div.srow.col', null, h('div.sl', null, h('span', null, t(T.import))), box, h('div.sc', null, msg, button(t(T.importBtn), { size: 'small', on: () => { const ok = st.import(box.value); this.note = t(ok ? T.importOk : T.importBad); uiBus.sound(ok ? 'stamp' : 'deny'); if (ok) this.rebuild(); else msg.textContent = this.note; } }))),
      this.row(t(T.wipe), t(T.wipeSub), holdButton(t(T.wipeSure), { size: 'small', kind: 'red', ms: 1400, on: () => { st.reset(); this.note = ''; this.rebuild(); } }))];
  }
  protected override onDispose(): void { this.stopCap?.(); }
}
const sweeten = (e: HTMLElement): HTMLElement => e;
