import { getLang, setLang, type L } from '@/core/i18n';
import { BIND_ORDER, DEFAULT_BINDS, keyName, type Action, type Glyph, type Scheme } from '@/core/input';
import { h, t } from '../dom';
import { capHtml } from '../hud/plate';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { button, holdButton, seg, slider, toggle, uiBus } from '../widgets';
import { Screen, headRow } from './screen';
import { BINDS_V } from '../settings-save';
import type { Settings } from '../store';
import type { UI } from '../ui';

type Tab = 'picture' | 'sound' | 'play' | 'fight' | 'controls' | 'save';
const TABS: [Tab, UiIcon][] = [['picture', 'eye'], ['sound', 'sound'], ['play', 'flag'], ['fight', 'blade'], ['controls', 'pad'], ['save', 'book']];
/** What may lie on another key, what one fights with first (core/input.ts has the order). The digits stay with the towers, and Esc is Esc. */
const KEYS: readonly Action[] = BIND_ORDER.filter((a) => !/^slot|^prev$|^cancel$/.test(a));
/** On a pad: what there is, in the same order, and how long it wants to be held where one button does two things. */
const PADS: readonly (readonly [Action, ('tap' | 'hold' | 'fully')?])[] = [['attack', 'fully'], ['a'], ['b'], ['c'], ['r'], ['dash'], ['interact'], ['rank'], ['auto', 'hold'], ['ready', 'tap'], ['speed', 'hold'], ['next'], ['prev'], ['sell'], ['ping'], ['pause']];
const nameOf = (a: Action): string => t((S.actions as unknown as Record<string, L>)[a]);

/** The fuse box: one enamel panel with switches and rails. */
export class SettingsScreen extends Screen {
  private tab: Tab = 'picture'; private scheme: Scheme | 'pad' | 'touch' = 'solo'; private stopCap: (() => void) | null = null; private note = '';
  constructor(ui: UI, tab?: Tab) { super(ui, 'page settings'); if (tab) this.tab = tab; if (ui.input.device(0) === 'pad') this.scheme = 'pad'; else if (ui.input.device(0) === 'touch') this.scheme = 'touch'; }
  private set<K extends keyof Settings>(k: K, v: Settings[K]): void { this.ui.store.set(k, v); }
  private row(label: string, sub: string | null, ctl: HTMLElement, cls = ''): HTMLElement { return h('div.srow', { class: cls }, h('div.sl', null, h('span', null, label), sub ? h('small', null, sub) : null), h('div.sc', null, ctl)); }
  protected build(): void {
    this.stopCap?.(); this.stopCap = null; const s = this.ui.store.settings, T = S.settings;
    const sw = (k: 'damageNumbers' | 'rumble' | 'invertCam' | 'hints' | 'showFps' | 'cutin', l: L, sub: L | null = null): HTMLElement => this.row(t(l), sub && t(sub), toggle({ label: t(l), value: s[k], on: (v) => this.set(k, v) }));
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
      this.row(t(S.air.paths), null, seg({ label: t(S.air.paths), value: s.flightPaths, options: (['always', 'build', 'off'] as const).map((v) => ({ v, text: t(S.air.pathsWhen[v]) })), on: (v) => this.set('flightPaths', v) })),
      sw('cutin', T.cutin, T.cutinSub), sw('hints', T.hints, T.hintsSub),
      this.row(t(T.hintsAgain), null, button(t(T.hintsAgain), { size: 'small', on: () => { this.ui.store.forget('hint:'); this.ui.store.set('hints', true); this.rebuild(); } }))];
    if (this.tab === 'fight') body = this.fight();
    if (this.tab === 'controls') body = this.controls();
    if (this.tab === 'save') body = this.records();
    const tabs = h('nav.tabs', { role: 'tablist' }, TABS.map(([id, ic]) => h('button.tabb', { role: 'tab', 'aria-selected': String(id === this.tab), 'data-k': 'tab' + id, 'data-auto': id === this.tab, 'data-snd': 'switch', on: { click: () => { this.tab = id; this.note = ''; this.rebuild(); } } }, h('span', { html: icon(ic) }), h('span', null, t(T.tabs[id])))));
    this.root.append(headRow(t(T.title), () => this.close()), h('div.pnl.paper.fusebox', null, tabs, h('div.scroll.sbody.cue', { role: 'tabpanel', class: 't-' + this.tab }, body)));
  }
  /** Rescaling while dragging would pull the slider from under the pointer, so it waits for the hand to rest. */
  private scaleT = 0; private lazyScale(v: number): void { clearTimeout(this.scaleT); this.scaleT = window.setTimeout(() => this.set('uiScale', v), 350); }

  /** What one fights with. What belongs to the keys and the mouse is not shown to a thumb, and the other way round; the switch for the weapon is the one of whatever is in the hand. */
  private fight(): (HTMLElement | null)[] {
    const s = this.ui.store.settings, T = S.settings, d = this.ui.input.device(0), glass = d === 'touch', mouse = d === 'kbm';
    const sw = (k: 'camLean' | 'hitPause' | 'words' | 'clickWalk' | 'touchSwap' | 'damageNumbers' | 'rumble' | 'autoPoints', l: L, sub: L | null = null): HTMLElement => this.row(t(l), sub && t(sub), toggle({ label: t(l), value: s[k], on: (v) => this.set(k, v) }));
    const how = h('small', { html: glass ? t(T.autoTouch) : t(T.autoSub).replace('{attack}', capHtml(this.ui.input.glyph(0, 'attack'))) });
    return [
      h('div.srow', null, h('div.sl', null, h('span', null, t(T.auto)), how), h('div.sc', null, toggle({ label: t(T.auto), value: s.autoAttack[d], on: (v) => this.set('autoAttack', { ...this.ui.store.settings.autoAttack, [d]: v }) }))),
      // on glass a tap is the quick way, and a pull the one that shows: there is nothing to choose
      glass ? null : this.row(t(T.cast), t(T.castSub), seg({ label: t(T.cast), value: s.castMode, options: [{ v: 'show', text: t(T.castShow) }, { v: 'now', text: t(T.castNow) }], on: (v) => this.set('castMode', v as Settings['castMode']) })),
      this.row(t(T.assist), t(T.assistSub), seg({ label: t(T.assist), value: s.assist, options: (['off', 'light', 'strong'] as const).map((v) => ({ v, text: t(T.assistQ[v]) })), on: (v) => this.set('assist', v) })),
      glass ? sw('touchSwap', T.swap, T.swapSub) : sw('camLean', T.lean), sw('hitPause', T.weight, T.weightSub), mouse ? null : sw('rumble', T.rumble), sw('words', T.words, T.wordsSub), sw('damageNumbers', T.dmg),
      mouse ? sw('clickWalk', T.clickWalk, T.clickWalkSub) : null, sw('autoPoints', T.points, T.pointsSub)];
  }
  private controls(): HTMLElement[] {
    const T = S.settings, A = S.actions, inp = this.ui.input, swap = this.ui.store.settings.touchSwap; const pick = seg({ label: t(T.tabs.controls), value: this.scheme, options: (['solo', 'pad', 'touch'] as const).map((v) => ({ v, text: t(T.scheme[v]) })), on: (v) => { this.scheme = v as SettingsScreen['scheme']; this.rebuild(); }, wide: true });
    const line = (what: string, how: string): HTMLElement => h('div.kline', null, h('span', null, what), h('span.kv', null, how)), caps = (what: string, html: string): HTMLElement => h('div.kline', null, h('span', null, what), h('span.kv', { html })), cap = (g: Glyph | null): string => (g ? capHtml(g) : '');
    if (this.scheme === 'pad') {
      const say = (x: 'tap' | 'hold' | 'fully'): string => `<small>${t(A[x])}</small>`, keys = PADS.map(([a, x]) => caps(nameOf(a), cap(inp.padGlyph(a)) + (x ? say(x) : '')));
      return [pick, h('div.klist', null, line(t(A.move), t(A.stickL)), line(t(A.aim), t(A.stickR)), ...keys, line(t(A.cam), t(A.dpad)), line(t(A.zoom), t(A.dpad)))];
    }
    if (this.scheme === 'touch') return [pick, h('div.klist.one', null, line(t(A.move), t(swap ? A.touchMoveR : A.touchMove)), line(t(A.attack), t(A.touchAttack)), line(t(T.cast), t(A.touchAbility)), line(t(A.drop), t(A.touchDrop)), line(t(A.interact), t(A.touchHand)), line(t(A.cam), t(A.touchCam)))];
    const sc = this.scheme as Scheme, b = inp.binds[sc], key = (k: string): string => cap(inp.keyGlyph(k));
    return [pick, h('div.klist', null, KEYS.filter((a) => DEFAULT_BINDS[sc][a].length).map((a) => {
      const btn = h('button.bind', { 'data-k': 'b' + a, 'data-snd': 'press', 'aria-label': `${nameOf(a)}: ${b[a].map((c) => this.say(c)).join(', ')}`, html: b[a].slice(0, 2).map(key).join(''), on: { click: () => this.capture(btn, sc, a) } });
      return h('div.kline', null, h('span', null, nameOf(a)), btn);
    }), caps(t(A.drop), key('Mouse2') + key('Escape')), caps(t(A.cam), t(A.drag, { a: key(b.camLeft[0]), b: key(b.camRight[0]) })), line(t(A.zoom), t(A.wheel))),
      h('div.srow', null, h('div.sl', null, h('small', null, t(T.rebindSub))), h('div.sc', null, button(t(T.resetBinds), { size: 'small', on: () => { inp.resetBinds(); this.ui.store.set('binds', {}); this.ui.store.set('bindsV', BINDS_V); this.rebuild(); } }))),
      this.row(t(T.invert), null, toggle({ label: t(T.invert), value: this.ui.store.settings.invertCam, on: (v) => this.set('invertCam', v) }))];
  }
  /** A key in words, for who hears the page: the left button and the key L are not the same. */
  private say(code: string): string { const g = this.ui.input.keyGlyph(code); return g.kind === 'mouse' ? t((S.row.mouse as Record<string, L>)[g.label] ?? S.row.mouse.X) : keyName(code); }
  /** The next key or button of the mouse goes to this one. The way out is Esc, or the button beside it, which is no answer to the question. */
  private capture(btn: HTMLElement, sc: Scheme, a: Action): void {
    this.stopCap?.(); const inp = this.ui.input; btn.classList.add('wait'); btn.replaceChildren(h('em', null, t(S.settings.rebind)), h('span.uncap', { 'data-uncap': '' }, t(S.common.cancel)));
    this.stopCap = inp.captureKey((code) => { this.stopCap = null; if (code) { inp.setBind(sc, a, code); this.ui.store.set('bindsV', BINDS_V); this.ui.store.set('binds', structuredClone(inp.binds)); uiBus.sound('stamp'); } this.rebuild(); });
  }
  private records(): (HTMLElement | null)[] {
    const T = S.settings, st = this.ui.store; const box = h<HTMLTextAreaElement>('textarea.field', { rows: 3, placeholder: t(T.importPh), 'aria-label': t(T.import), spellcheck: 'false' }); const msg = h('p.snote', { role: 'status' }, this.note);
    const copier = (label: L, text: () => string): HTMLElement => { const b = button(t(label), { size: 'small', icon: 'copy', on: () => { const x = text(), ok = (): void => { b.lastElementChild!.textContent = t(S.common.copied); }, no = (): void => { box.value = x; box.select(); }; navigator.clipboard?.writeText(x).then(ok, no) ?? no(); } }); return b; }, old = st.exportOld();
    return [st.persistent ? null : h('p.snote.bad', null, t(T.noStore)), this.row(t(T.export), t(T.exportSub), copier(T.export, () => st.export())), old ? this.row(t(T.old), null, copier(T.oldCopy, () => old)) : null,
      h('div.srow.col', null, h('div.sl', null, h('span', null, t(T.import))), box, h('div.sc', null, msg, button(t(T.importBtn), { size: 'small', on: () => { const ok = st.import(box.value); this.note = t(ok ? T.importOk : T.importBad); uiBus.sound(ok ? 'stamp' : 'deny'); if (ok) this.rebuild(); else msg.textContent = this.note; } }))),
      this.row(t(T.wipe), t(T.wipeSub), holdButton(t(T.wipeSure), { size: 'small', kind: 'red', ms: 1400, on: () => { st.reset(); this.note = ''; this.rebuild(); } }))];
  }
  protected override onDispose(): void { this.stopCap?.(); }
}
