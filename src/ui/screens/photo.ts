import type { LevelDef } from '@/levels/types';
import { h, setHidden, t } from '../dom';
import { S } from '../strings';
import { icon, type UiIcon } from '../icons';
import { button, slider, toggle } from '../widgets';
import { Screen } from './screen';
import { levelColours, levelInfo } from '../levels-info';
import { logoUrl } from '../logo';
import type { UI } from '../ui';

export interface PhotoParams { /** 0..1 through the diorama's day */ day: number; /** 0 = everything sharp … 1 = wide open */ aperture: number; /** 0 near … 1 far; the app may also focus on click */ focus: number; /** degrees */ fov: number }
export interface PhotoOptions extends PhotoParams { onChange(p: PhotoParams): void; capture(): Promise<Blob>; onExit(): void; def?: LevelDef }
/** A camera's controls along the lower edge, and nothing else. The game keeps the pointer for orbiting. */
export class PhotoScreen extends Screen {
  private p: PhotoParams; private first: PhotoParams; private label = true; private bare = false; private panel!: HTMLElement; private note!: HTMLElement; private tapOff: (() => void) | null = null;
  constructor(ui: UI, private o: PhotoOptions) { super(ui, 'photo'); this.p = { day: o.day, aperture: o.aperture, focus: o.focus, fov: o.fov }; this.first = { ...this.p }; }
  /** the game reports a new focus distance after a click in the world */
  setFocus(v: number): void { this.p.focus = v; this.rebuild(); }
  protected build(): void {
    const P = S.photo; const ctl = (k: keyof PhotoParams, ic: UiIcon, l: string, min: number, max: number, step: number, fmt: (v: number) => string): HTMLElement => h('div.pctl', null, h('span', { html: icon(ic) }), h('span.pl', null, l), slider({ label: l, value: this.p[k], min, max, step, fmt, on: (v) => { this.p[k] = v; this.o.onChange({ ...this.p }); } }));
    const clock = (v: number): string => { const m = Math.round((6 + v * 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor((m % 60) / 15) * 15).padStart(2, '0')}`; };
    this.note = h('p.pnote', { role: 'status' }, t(this.help));
    this.panel = h('div.pnl.ink.camera', null, h('div.pgrid', null, ctl('day', 'sun', t(P.day), 0, 1, 0.01, clock), ctl('aperture', 'aperture', t(P.aperture), 0, 1, 0.01, (v) => `f/${(16 * Math.pow(1.4 / 16, v)).toFixed(1)}`), ctl('focus', 'focus', t(P.focus), 0, 1, 0.005, (v) => `${Math.round(v * 100)}`), ctl('fov', 'lens', t(P.fov), 12, 70, 1, (v) => `${Math.round(12 / Math.tan((v * Math.PI) / 360))} mm`)),
      h('div.pside', null, h('div.prow.pframe', null, h('span', null, t(P.frame)), toggle({ label: t(P.frame), value: this.label, on: (v) => { this.label = v; } })), button(t(P.save), { kind: 'brass', icon: 'camera', auto: true, on: () => void this.shoot() }), h('div.prow', null, button(null, { icon: 'reroll', title: t(P.reset), size: 'small', on: () => { this.p = { ...this.first }; this.o.onChange({ ...this.p }); this.rebuild(); } }), button(null, { icon: 'eye', title: t(P.hide), size: 'small', on: () => this.hide(true) }), button(t(P.exit), { back: true, size: 'small', on: () => this.leave() }))));
    this.root.append(this.note, this.panel); setHidden(this.panel, this.bare);
  }
  private get help() { return this.ui.input.device(0) === 'touch' ? S.photo.helpTouch : S.photo.help; }
  private leave(): void { this.close(); this.o.onExit(); }
  private hide(v: boolean): void {
    this.bare = v; this.panel.hidden = v; this.note.textContent = t(v ? S.photo.hidden : this.help); this.note.classList.toggle('brief', v); this.tapOff?.(); this.tapOff = null; if (!v) return;
    // the press that brings the controls back does only that: Esc must not leave as well
    const show = (): void => this.hide(false), key = (e: KeyboardEvent): void => { e.preventDefault(); e.stopImmediatePropagation(); show(); }; const at = performance.now(); let x = 0, y = 0; const dn = (e: PointerEvent): void => { x = e.clientX; y = e.clientY; }; const up = (e: PointerEvent): void => { if (performance.now() - at > 300 && Math.hypot(e.clientX - x, e.clientY - y) < 6) show(); };
    addEventListener('pointerdown', dn, true); addEventListener('pointerup', up, true); addEventListener('keydown', key, true); this.tapOff = () => { removeEventListener('pointerdown', dn, true); removeEventListener('pointerup', up, true); removeEventListener('keydown', key, true); };
  }
  override onBack(): boolean { if (this.bare) this.hide(false); else this.leave(); return true; }
  protected override onDispose(): void { this.tapOff?.(); }
  /** Where the host forbids downloads: hang the picture up large, so it can be saved by hand (right click, long press). */
  private hang(b: Blob): void {
    const src = URL.createObjectURL(b), im = h<HTMLImageElement>('img', { src, alt: '', style: 'max-width:min(92vw,1400px);max-height:80vh;box-shadow:0 1.5rem 4rem #000a;border-radius:2px' });
    const box = h('div', { style: 'position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:1rem;background:#0c1330e6;pointer-events:auto;z-index:20', on: { click: (e: Event) => { if (e.target !== im) { box.remove(); URL.revokeObjectURL(src); } } } }, im, h('p', { style: 'color:#fffdf6;margin:0' }, t(S.photo.byHand)));
    this.root.append(box);
  }
  private async shoot(): Promise<void> {
    this.root.classList.add('flash'); setTimeout(() => this.root.classList.remove('flash'), 400);
    try {
      let b = await this.o.capture(); if (this.label && this.o.def) b = await withLabel(b, this.o.def); if (import.meta.env.VITE_OFFLINE) { this.hang(b); return; }
      const a = h<HTMLAnchorElement>('a'); a.href = URL.createObjectURL(b); const p = (n: number): string => String(n).padStart(2, '0'); const d = new Date();
      a.download = `skyhearth-${this.o.def?.id ?? 'island'}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); this.note.textContent = t(S.photo.saved);
    } catch (e) { console.warn('[ui] photo', e); this.note.textContent = t(S.errors.unknown); }
  }
}
/** The picture on ink and paper: a line of ink round it, below it on a leaning band the island's name, and the name of the game small in the other corner. */
async function withLabel(b: Blob, def: LevelDef): Promise<Blob> {
  const im = await createImageBitmap(b), W = im.width, H = im.height, u = Math.min(W, H * 1.6) / 100, m = u * 2, foot = u * 9.5, c = document.createElement('canvas'); c.width = Math.round(W + m * 2); c.height = Math.round(H + m + foot); const g = c.getContext('2d')!, Y = m + H;
  const poly = (col: string, ...p: [number, number][]): void => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#0c1330'; g.fillRect(m - u * 0.35, m - u * 0.35, W + u * 0.7, H + u * 0.7); g.drawImage(im, m, m);
  // the band bites a little into the picture, so that the two belong together
  g.textBaseline = 'alphabetic'; const name = t(levelInfo(def.id).id === def.id ? levelInfo(def.id).name : def.name); let px = u * 4.4; const font = (): void => { g.font = `400 ${px}px "Dela Gothic One", "Arial Black", sans-serif`; }; font(); while (g.measureText(name).width > W * 0.58 && px > u * 2) { px *= 0.94; font(); } const w = g.measureText(name).width, x = m + u * 2.4, top = Y - u * 1.8, low = Y + u * 5.8, lean = (low - top) * 0.18;
  poly(levelColours(def.id)[0], [0, top + u * 0.9], [x + w + u * 3.8 + lean, top], [x + w + u * 3.8, low + u * 0.5], [0, low + u * 0.9]); poly('#0c1330', [0, top], [x + w + u * 2.6 + lean, top - u * 0.6], [x + w + u * 2.6, low], [0, low]); g.save(); g.transform(1, 0, -0.16, 1, 0, 0); g.fillStyle = '#fffdf6'; g.fillText(name, x + 0.16 * (Y + u * 3.4), Y + u * 3.4); g.restore();
  const lw = u * 17, lg = new Image(); lg.src = logoUrl(Math.round(lw * 2)); try { await lg.decode(); g.drawImage(lg, W + m - lw, Y + u * 2.2, lw, (lw * 254) / 916); } catch { /* the name of the island will do */ }
  return new Promise((res) => c.toBlob((x2) => res(x2 ?? b), 'image/png'));
}
